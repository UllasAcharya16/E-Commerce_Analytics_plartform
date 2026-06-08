import { GraduationCap, BookOpen, Layers, Terminal, Compass, HelpCircle } from 'lucide-react';

const TOPICS = [
  {
    title: 'Google Cloud Storage (GCS)',
    service: 'Google Cloud Storage',
    position: 'Data Lake (Raw Ingestion / Landing Zone)',
    what: 'Object storage service designed to store unstructured data files (e.g. CSVs, JSONs, Parquet, images) at scale.',
    why: 'Acting as a raw Landing Zone (Data Lake) where logs, transactional database dumps, and partner files are dumped before validation or loading. It separates compute (BigQuery) from storage, reducing operational costs.',
    workflow: 'CSVs of customers and orders are uploaded daily via SFTP or Cloud Pub/Sub into a GCS bucket folder (e.g., gs://ecommerce-data-lake/raw/customers_20260608.csv). An Event Arc trigger detects the file and starts a load job.',
    interview: 'For high-frequency raw uploads, prefer Avro or Parquet over CSV because they preserve data types, support schema evolution, and enable faster partition scanning. Organize buckets using partition hierarchies (e.g., /year=2026/month=06/).'
  },
  {
    title: 'BigQuery Data Warehouse',
    service: 'Google Cloud BigQuery',
    position: 'Data Warehouse (Analytics & Aggregation)',
    what: 'A fully managed, serverless, highly scalable SQL analytics warehouse with a built-in query processing engine.',
    why: 'Allows analyzing terabytes of transactional e-commerce records (customers, orders, products) in seconds using SQL without managing servers. Charges separately for storage and queries (per TB scanned).',
    workflow: 'A pipeline loads validated GCS customer CSV files into BQ tables. Data analysts write SQL queries joining tables to compute monthly margins or product seller rankings.',
    interview: 'Explain how partition columns (e.g. partition by DATE(order_date)) and clustering columns (e.g. cluster by product_id) optimize query costs. Clustering organizes adjacent rows physically, reducing bytes scanned and execution time.'
  },
  {
    title: 'Data Catalog & Metadata Management',
    service: 'Dataplex Catalog (formerly Data Catalog)',
    position: 'Data Governance (Discoverability)',
    what: 'A fully managed and highly scalable metadata management service that helps organizations quickly discover, classify, and understand their data.',
    why: 'Allows users (analysts, scientists, engineers) to search for assets across the enterprise catalog, view database columns, description tags, and identify data stewards.',
    workflow: 'A data engineer creates the catalog dataset metadata table in a central schema repo. The catalog indexes descriptions, owner groups, and classifications dynamically.',
    interview: 'Describe how Data Catalog automatically indexes GCP assets (BigQuery, Pub/Sub, Cloud Storage) and allows writing custom entry groups for on-prem databases (e.g. PostgreSQL or Oracle) via APIs.'
  },
  {
    title: 'Business Glossary',
    service: 'Dataplex Business Glossary',
    position: 'Data Governance (Definitions)',
    what: 'A centralized directory mapping business terminology (e.g. Net Revenue, Customer Lifetime Value) to physical columns in the warehouse.',
    why: 'Resolves definitions discrepancies. Ensures that Finance and Marketing teams calculate KPIs (like Revenue) using the same filters and columns.',
    workflow: 'Data Steward creates glossary terms (e.g. "Revenue"). Maps it to order tables where payment_status is Completed to avoid summing unpaid or failed checkouts.',
    interview: 'If asked how to resolve discrepancies, explain how a Business Glossary aligns terminology, linking a business term directly to BQ table columns using Dataplex Glossary mappings.'
  },
  {
    title: 'Policy Tags & Column-Level Security (CLS)',
    service: 'BigQuery Column-Level Security (Data Catalog Taxonomies)',
    position: 'Data Security (Access Control)',
    what: 'Security framework that restricts access to specific sensitive columns in a table based on user identities and group roles.',
    why: 'Protects PII (Personally Identifiable Information) like email, phone numbers, and financial details. Restricts access dynamically (allowing masking or total block).',
    workflow: 'Steward applies the policy tag taxonomy "Confidential" to BQ customer emails. Admin roles can read it, while Intern roles see masked text: "••••••••".',
    interview: 'CLS is applied by creating a Taxonomy of Policy Tags, binding tags to BQ schema fields, and assigning IAM roles (e.g., Fine-Grained Reader) to specific AD groups or users.'
  },
  {
    title: 'Data Quality Framework',
    service: 'Dataplex Data Quality (Auto DQ)',
    position: 'Data Ingestion & Integrity',
    what: 'A system of assertions and validation checks evaluating data completeness, uniqueness, and value validity.',
    why: 'Ensures database reliability. Catches bad payloads (e.g., negative prices, null emails, duplicate IDs) before they corrupt dashboard metrics.',
    workflow: 'A quality scan runs daily checking order amount values. A rule fails if amount is negative, blocking downstream ETL jobs and writing warning logs.',
    interview: 'Explain how you run DQ. Dataplex supports rule configuration files (YAML) to define rules (null checks, regex matches) and logs assertions results straight to BigQuery tables for monitoring.'
  },
  {
    title: 'Data Lineage',
    service: 'Dataplex Lineage API',
    position: 'Data Pipeline (Traceability)',
    what: 'An automated tracking system illustrating the lineage of data assets—from files, to warehouse joins, and Looker dashboards.',
    why: 'Assists in impact analysis (seeing what dashboards break if a column is deleted) and debugging (tracing anomalies back to the source CSV).',
    workflow: 'The Lineage API logs that customers and products CSV tables flow into a BigQuery joins task, which outputs orders, which feeds Looker dashboard views.',
    interview: 'BigQuery automatically captures lineage for SQL operations. For custom spark/airflow jobs, you push lineage events via the Dataplex Lineage API using Client Libraries.'
  },
  {
    title: 'Dataplex Lakes & Zones',
    service: 'Google Cloud Dataplex',
    position: 'Data Mesh Management',
    what: 'A governance platform organizing cloud data into logical Lakes (e.g. Sales Lake) and Zones (Raw, Curated, Sandbox).',
    why: 'Standardizes access control, data quality checks, and metadata cataloging across multiple storage buckets and datasets without copying data.',
    workflow: 'Lakes are divided into Raw Zone (holds raw CSV files in GCS) and Curated Zone (holds cleaned, partitioned Parquet tables and BQ tables).',
    interview: 'A Dataplex Lake represents a domain. A Raw Zone contains raw unstructured/semi-structured files. A Curated Zone contains structured, verified, optimized data assets.'
  },
  {
    title: 'Looker Studio Integration',
    service: 'Looker Studio / Looker',
    position: 'Data Consumer (Visualization / BI)',
    what: 'Business Intelligence (BI) visualization tool that connects to BigQuery to build interactive dashboards and reports.',
    why: 'Translates warehouse data into business decisions. BI dashboards are accessed by executives and marketing teams to track sales and orders volumes.',
    workflow: 'An analyst connects Looker Studio to BigQuery dataset views. Graphs map Monthly Sales trends, Category distributions, and Customer Growth.',
    interview: 'Looker Studio queries BQ using cache tables or live connections. For heavy tables, build pre-aggregated materialized tables to prevent slow dashboard loading and high BQ costs.'
  },
  {
    title: 'BigQuery ML (BQML)',
    service: 'BigQuery Machine Learning',
    position: 'Data Analytics (Predictive Modeling)',
    what: 'A service enabling analysts to build and train Machine Learning models inside BigQuery using standard SQL queries.',
    why: 'Saves time by executing ML models (e.g., linear regression, time-series forecasting) directly where the data is, avoiding pipeline extracts.',
    workflow: 'Engineers write: CREATE OR REPLACE MODEL `ecommerce.forecast` OPTIONS(model_type="linear_reg") AS SELECT monthly_revenue... prediction forecast outputs are queried using ML.FORECAST.',
    interview: 'Explain BQML models training. You run standard SQL statements specifying OPTIONS like model_type="ARIMA_PLUS" for forecasting, or "LOGISTIC_REG" for classifications. BigQuery handles training in the background.'
  },
  {
    title: 'Cloud Logging & Monitoring',
    service: 'Google Cloud Logging & Cloud Monitoring',
    position: 'Security & Operations (Audits)',
    what: 'Centralized services to ingest, audit, and analyze system logs, and monitor cloud resources metrics.',
    why: 'Maintains compliance. Audit logs trace who accessed what table, alerts highlight job errors, and latency metric charts help scale database sizes.',
    workflow: 'An intern attempts to read restricted card tokens. A blocked query event logs to Cloud Logging. An alert policy triggers an email to data security stewards.',
    interview: 'Cloud Logging stores audit logs (Data Access Logs, Admin Activity Logs). To create alerts, set up Metric-Based Alerts inside Cloud Monitoring or trigger Cloud Functions from Logging filters.'
  }
];

export default function LearningPage() {
  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <GraduationCap className="w-8 h-8 text-indigo-500" />
            <span>GCP Data Engineering Learning Center</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Deep-dive into core data engineering concepts, architectural positions, and Google Cloud equivalents. Use these templates for Niveus, GCP, and interview preparation.
          </p>
        </div>
      </div>

      {/* Grid of Topics */}
      <div className="grid grid-cols-1 gap-6">
        {TOPICS.map((topic, index) => (
          <div key={index} className="glass-card rounded-2xl p-6 border border-zinc-800 space-y-4">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-zinc-855 pb-3 gap-2">
              <h2 className="text-base font-bold text-white flex items-center space-x-2">
                <span className="w-5 h-5 bg-indigo-500/10 text-indigo-400 rounded flex items-center justify-center font-mono text-xs font-bold">
                  {index + 1}
                </span>
                <span>{topic.title}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[9px] bg-indigo-600 px-2.5 py-0.5 rounded font-bold text-white uppercase">
                  {topic.service}
                </span>
                <span className="text-[9px] bg-zinc-900 border border-zinc-800 px-2.5 py-0.5 rounded font-bold text-zinc-400 uppercase">
                  {topic.position}
                </span>
              </div>
            </div>

            {/* Explanations Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs leading-relaxed">
              {/* Left Column: What & Why */}
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">What it is</span>
                  <p className="text-zinc-300 font-normal">{topic.what}</p>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">Why companies use it</span>
                  <p className="text-zinc-400 font-normal">{topic.why}</p>
                </div>
              </div>

              {/* Right Column: Workflow & Interview Key */}
              <div className="space-y-3">
                <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850">
                  <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider flex items-center space-x-1.5 mb-1.5">
                    <Compass className="w-3 h-3 text-indigo-400" />
                    <span>Real-World Data Ingestion Workflow</span>
                  </span>
                  <p className="text-zinc-400 font-normal">{topic.workflow}</p>
                </div>
                <div className="bg-indigo-600/5 p-4 rounded-xl border border-indigo-500/10 ring-1 ring-indigo-500/5">
                  <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider flex items-center space-x-1.5 mb-1.5">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Interview Key Concept & Best Practices</span>
                  </span>
                  <p className="text-zinc-300 font-normal">{topic.interview}</p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
