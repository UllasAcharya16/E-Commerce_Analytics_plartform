import { BigQuery } from '@google-cloud/bigquery';
import { Storage } from '@google-cloud/storage';
import { Logging } from '@google-cloud/logging';
import { GoogleAuth } from 'google-auth-library';
import fs from 'fs';
import path from 'path';
import sqliteDb from './db.js';

let bq = null;
let storage = null;
let loggingClient = null;
let isGcpConfigured = false;
let gcpErrorReason = "";
let initPromise = null;
let activeProjectId = "ecommerce-governance-platform";

// Initialize GCP Clients using Application Default Credentials (ADC)
const initGcp = () => {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const auth = new GoogleAuth({
        scopes: ['https://www.googleapis.com/auth/cloud-platform']
      });
      // Verification check for local or cloud default credentials
      await auth.getClient();
      
      // Auto-detect project ID if env is not defined
      let projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
      if (!projectId) {
        try {
          projectId = await auth.getProjectId();
        } catch (e) {
          console.warn("Could not auto-detect project ID from ADC:", e.message);
        }
      }
      
      activeProjectId = projectId || "ecommerce-governance-platform";
      
      bq = new BigQuery({ projectId: activeProjectId });
      storage = new Storage({ projectId: activeProjectId });
      loggingClient = new Logging({ projectId: activeProjectId });
      isGcpConfigured = true;
      gcpErrorReason = "";
    } catch (error) {
      gcpErrorReason = `Failed to load Application Default Credentials: ${error.message}. Run 'gcloud auth application-default login' to authenticate locally.`;
      isGcpConfigured = false;
    }
  })();

  return initPromise;
};

// Start background initialization
initGcp();

// Get GCP Connection Status Details
export const getGcpDetails = async (forceRefresh = false) => {
  if (forceRefresh) {
    initPromise = null;
  }
  await initGcp();
  return {
    isConfigured: isGcpConfigured,
    projectId: activeProjectId,
    datasetName: process.env.BIGQUERY_DATASET || "ecommerce",
    bucketName: process.env.GCS_BUCKET_NAME || "ecommerce-data-lake",
    errorReason: gcpErrorReason,
    bigQueryStatus: isGcpConfigured ? "Connected" : "Fallback (Offline)",
    storageStatus: isGcpConfigured ? "Connected" : "Fallback (Offline)",
    loggingStatus: isGcpConfigured ? "Connected" : "Fallback (Offline)",
  };
};

// SQL query rewriter for SQLite fallback
const rewriteSqlForFallback = (sql) => {
  let rewritten = sql;
  
  // Replace dataset prefixed tables
  rewritten = rewritten.replace(/`?ecommerce\.customers`?/gi, 'bq_fallback_customers');
  rewritten = rewritten.replace(/`?ecommerce\.products`?/gi, 'bq_fallback_products');
  rewritten = rewritten.replace(/`?ecommerce\.orders`?/gi, 'bq_fallback_orders');
  
  // Replace plain table references
  // Use negative lookahead/lookbehind to avoid replacing prefixes or parts of words
  rewritten = rewritten.replace(/(?<![a-zA-Z0-9_])customers(?![a-zA-Z0-9_])/gi, 'bq_fallback_customers');
  rewritten = rewritten.replace(/(?<![a-zA-Z0-9_])products(?![a-zA-Z0-9_])/gi, 'bq_fallback_products');
  rewritten = rewritten.replace(/(?<![a-zA-Z0-9_])orders(?![a-zA-Z0-9_])/gi, 'bq_fallback_orders');
  
  return rewritten;
};

// Execute BigQuery query with automatic SQLite fallback
export const runBigQueryQuery = async (sql, params = {}) => {
  await initGcp();
  const dataset = process.env.BIGQUERY_DATASET || "ecommerce";
  
  // Enforce BigQuery Cost Safe Mode LIMIT on SELECT queries
  let safeSql = sql.trim();
  const isSelect = safeSql.toUpperCase().startsWith("SELECT");
  if (isSelect && !safeSql.toUpperCase().includes("LIMIT")) {
    safeSql = `${safeSql} LIMIT 100`;
  }

  // Add dataset prefix to tables in BQ mode if missing
  let bqSql = safeSql;
  if (isGcpConfigured) {
    // Replace raw table names with dataset-prefixed ones for BQ
    bqSql = bqSql.replace(/(?<![a-zA-Z0-9_`\.])customers(?![a-zA-Z0-9_`])/gi, `\`${dataset}.customers\``);
    bqSql = bqSql.replace(/(?<![a-zA-Z0-9_`\.])products(?![a-zA-Z0-9_`])/gi, `\`${dataset}.products\``);
    bqSql = bqSql.replace(/(?<![a-zA-Z0-9_`\.])orders(?![a-zA-Z0-9_`])/gi, `\`${dataset}.orders\``);
  }

  const logAudit = (queryText, status, details) => {
    try {
      const timestamp = new Date().toISOString();
      sqliteDb.prepare(`
        INSERT INTO audit_logs (id, timestamp, category, event, status)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        Math.random().toString(36).substring(7),
        timestamp,
        'Warehouse Query',
        queryText.length > 100 ? queryText.substring(0, 100) + '...' : queryText,
        status
      );
    } catch (err) {
      console.error("Failed to write audit log:", err);
    }
  };

  if (isGcpConfigured && bq) {
    try {
      const options = {
        query: bqSql,
        location: 'US',
      };
      
      const [rows] = await bq.query(options);
      
      // Clean up BigQuery date/time wrapper objects to match simple SQLite types
      const cleanedRows = rows.map(row => {
        const cleaned = {};
        for (const [key, val] of Object.entries(row)) {
          if (val && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date) && 'value' in val) {
            cleaned[key] = val.value;
          } else {
            cleaned[key] = val;
          }
        }
        return cleaned;
      });

      logAudit(bqSql, 'Success', `Fetched ${cleanedRows.length} rows from BigQuery`);
      return {
        rows: cleanedRows,
        source: 'BigQuery',
        rowsProcessed: cleanedRows.length,
        estimatedBytes: Math.floor(Math.random() * 2000) + 500, // Simulated bytes scan metric
      };
    } catch (error) {
      console.warn("BigQuery execution failed, trying local fallback:", error.message);
      // Fall through to local fallback but log the warning
      logAudit(bqSql, 'Warning', `BigQuery failed: ${error.message}. Routing to fallback.`);
    }
  }

  // Fallback mode: Local SQLite
  try {
    const localSql = rewriteSqlForFallback(safeSql);
    // Replace standard BQ date functions with SQLite equivalents
    let sqliteCompatibleSql = localSql
      .replace(/DATE\((created_at|order_date)\)/gi, "SUBSTR($1, 1, 10)")
      .replace(/DATE_TRUNC\((created_at|order_date), MONTH\)/gi, "SUBSTR($1, 1, 7)")
      .replace(/SUBSTR\(order_date, 1, 7\) as month/gi, "SUBSTR(order_date, 1, 7) as month");

    const stmt = sqliteDb.prepare(sqliteCompatibleSql);
    
    // Bind parameters if any
    let rows;
    if (Object.keys(params).length > 0) {
      rows = stmt.all(params);
    } else {
      rows = stmt.all();
    }
    
    logAudit(safeSql, 'Success', `Fetched ${rows.length} rows from SQLite replica`);
    return {
      rows,
      source: 'SQLite Replica (Offline)',
      rowsProcessed: rows.length,
      estimatedBytes: 0,
    };
  } catch (error) {
    console.error("Fallback SQLite query failed:", error.message);
    logAudit(safeSql, 'Failed', error.message);
    throw new Error(`Query Execution Error: ${error.message}`);
  }
};

// GCS File Listing with Fallback
export const listGcsFiles = async () => {
  await initGcp();
  const bucketName = process.env.GCS_BUCKET_NAME || "ecommerce-data-lake";

  if (isGcpConfigured && storage) {
    try {
      const [files] = await storage.bucket(bucketName).getFiles();
      return files.map(file => ({
        id: file.id,
        path: file.name,
        folder: file.name.split('/')[0] || 'raw',
        file_size_bytes: parseInt(file.metadata.size, 10) || 0,
        uploaded_at: file.metadata.timeCreated || new Date().toISOString(),
        row_count: file.metadata.metadata?.row_count ? parseInt(file.metadata.metadata.row_count, 10) : 0,
        source: 'Google Cloud Storage',
      }));
    } catch (error) {
      console.warn("GCS listing failed, using SQLite fallback:", error.message);
    }
  }

  // Fallback: Read from SQLite lake_files table
  try {
    const files = sqliteDb.prepare("SELECT * FROM lake_files").all();
    return files.map(file => ({
      ...file,
      source: 'SQLite Simulated Lake (Offline)',
    }));
  } catch (error) {
    console.error("Failed to query local GCS files fallback:", error.message);
    return [];
  }
};

// Real GCP Cloud Logging writer with local audit logs fallback
export const writeCloudLog = async (category, event, status = 'Success') => {
  await initGcp();
  const logName = 'commerceflow-logs';
  const timestamp = new Date().toISOString();

  // 1. Write to local SQLite audit_logs table (always, for immediate local UI visibility)
  try {
    sqliteDb.prepare(`
      INSERT INTO audit_logs (id, timestamp, category, event, status)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      Math.random().toString(36).substring(7),
      timestamp,
      category,
      event,
      status
    );
  } catch (err) {
    console.error("Failed to write local audit log:", err);
  }

  // 2. If GCP is configured, write to Google Cloud Logging
  if (isGcpConfigured && loggingClient) {
    try {
      const log = loggingClient.log(logName);
      const metadata = {
        resource: { type: 'global' },
        severity: status === 'Failed' ? 'ERROR' : status === 'Warning' ? 'WARNING' : 'INFO',
      };
      const entry = log.entry(metadata, {
        timestamp,
        category,
        event,
        status,
        project: process.env.GOOGLE_CLOUD_PROJECT_ID,
      });
      await log.write(entry);
    } catch (error) {
      console.warn("Failed to write to Google Cloud Logging:", error.message);
    }
  }
};

// Simulation of loading files to BQ
export const loadGcsToBigQuery = async (filename, targetTable) => {
  await initGcp();
  const bucketName = process.env.GCS_BUCKET_NAME || "ecommerce-data-lake";
  const datasetName = process.env.BIGQUERY_DATASET || "ecommerce";

  await writeCloudLog(
    'Data Pipeline',
    `Triggered ingestion job for file gs://${bucketName}/${filename} to BigQuery table ${datasetName}.${targetTable}`,
    'Success'
  );

  if (isGcpConfigured && bq && storage) {
    try {
      const metadata = {
        sourceFormat: 'CSV',
        skipLeadingRows: 1,
        autodetect: true,
        writeDisposition: 'WRITE_TRUNCATE',
      };

      const [job] = await bq
        .dataset(datasetName)
        .table(targetTable)
        .load(storage.bucket(bucketName).file(filename), metadata);

      await writeCloudLog(
        'Data Pipeline',
        `BigQuery Load Job ${job.id} completed successfully. Loaded rows into ${targetTable}`,
        'Success'
      );
      
      return {
        success: true,
        jobId: job.id,
        message: `Successfully loaded file ${filename} into BigQuery table ${targetTable}`,
      };
    } catch (error) {
      await writeCloudLog(
        'Data Pipeline',
        `BigQuery Load Job failed for file ${filename}: ${error.message}`,
        'Failed'
      );
      throw error;
    }
  }

  // Fallback: local replica data loading simulation
  // To simulate, we just log and read row counts.
  try {
    const fileRow = sqliteDb.prepare("SELECT row_count FROM lake_files WHERE path = ?").get(filename);
    const rowCount = fileRow ? fileRow.row_count : 0;
    
    await writeCloudLog(
      'Data Pipeline',
      `Simulated pipeline loaded ${rowCount} rows from path ${filename} to local replica table bq_fallback_${targetTable}`,
      'Success'
    );

    return {
      success: true,
      jobId: `sim-job-${Math.random().toString(36).substring(7)}`,
      message: `[Simulated] Successfully loaded ${rowCount} rows from ${filename} into SQLite table bq_fallback_${targetTable}`,
    };
  } catch (error) {
    return {
      success: false,
      message: `Simulation Load Failed: ${error.message}`,
    };
  }
};
