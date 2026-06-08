import sqliteDb from '@/lib/db.js';
import { getGcpDetails } from '@/lib/gcp.js';
import WarehouseExplorer from '@/components/warehouse-explorer.js';
import { Server } from 'lucide-react';

export const revalidate = 0;

export default async function DataWarehousePage() {
  const gcp = await getGcpDetails();
  
  // Fetch warehouse datasets (customers, products, orders)
  let datasets = [];
  try {
    datasets = sqliteDb.prepare(`
      SELECT * FROM datasets 
      WHERE id IN ('customer_master', 'product_catalog', 'sales_transactions')
      ORDER BY id ASC
    `).all();
  } catch (err) {
    console.error("Warehouse datasets query failed:", err);
  }

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <Server className="w-8 h-8 text-indigo-500" />
            <span>Data Warehouse (BigQuery)</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Simulate or query Google Cloud BigQuery datasets. Run real analytics queries with safe execution controls.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-xs">
          <span className="text-zinc-500">Query Host:</span>
          <span className="text-indigo-400 font-bold">{gcp.isConfigured ? `BigQuery (${gcp.projectId})` : 'Simulated Replica (SQLite)'}</span>
        </div>
      </div>

      {/* Warehouse Dashboard and Playground */}
      <WarehouseExplorer datasets={datasets} isGcp={gcp.isConfigured} />
    </div>
  );
}
