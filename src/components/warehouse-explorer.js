'use client';

import { useState } from 'react';
import { Play, Loader2, Database, AlertCircle, Sparkles, Terminal } from 'lucide-react';

const SAMPLE_QUERIES = [
  {
    name: 'Revenue by Category',
    sql: `SELECT p.category, SUM(o.amount) as total_revenue, COUNT(o.order_id) as total_sold
FROM orders o
JOIN products p ON o.product_id = p.product_id
WHERE o.status = 'Completed'
GROUP BY p.category
ORDER BY total_revenue DESC`
  },
  {
    name: 'Top 5 Selling Products',
    sql: `SELECT p.product_name, p.category, SUM(o.quantity) as units_sold, SUM(o.amount) as revenue
FROM orders o
JOIN products p ON o.product_id = p.product_id
WHERE o.status = 'Completed'
GROUP BY p.product_id, p.product_name, p.category
ORDER BY revenue DESC
LIMIT 5`
  },
  {
    name: 'Monthly Revenue Trend',
    sql: `SELECT SUBSTR(order_date, 1, 7) as month, SUM(amount) as monthly_revenue, COUNT(*) as orders_count
FROM orders
WHERE status = 'Completed'
GROUP BY month
ORDER BY month ASC`
  },
  {
    name: 'Customer Growth Count',
    sql: `SELECT SUBSTR(created_at, 1, 10) as signup_date, COUNT(*) as daily_signups
FROM customers
GROUP BY signup_date
ORDER BY signup_date ASC`
  },
  {
    name: 'Order Status Metrics',
    sql: `SELECT status, COUNT(*) as total_orders, AVG(amount) as avg_amount
FROM orders
GROUP BY status`
  }
];

export default function WarehouseExplorer({ datasets, initialSql, isGcp }) {
  const [sql, setSql] = useState(initialSql || SAMPLE_QUERIES[0].sql);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const runQuery = async () => {
    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: sql })
      });
      const data = await res.json();

      if (res.ok) {
        setResults(data);
      } else {
        setError(data.error || 'Failed to execute query.');
      }
    } catch (err) {
      setError('A network error occurred. Check connection settings.');
    } finally {
      setLoading(false);
    }
  };

  const loadSample = (sampleSql) => {
    setSql(sampleSql);
    setError(null);
    setResults(null);
  };

  return (
    <div className="space-y-8">
      {/* Visual Workspace Datasets Tree */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {datasets.map((ds) => (
          <div key={ds.id} className="glass-card rounded-2xl p-5 border border-zinc-800">
            <div className="flex justify-between items-start">
              <span className="text-[10px] bg-zinc-950 border border-zinc-850 px-2 py-0.5 rounded font-bold uppercase tracking-wider text-indigo-400">
                BigQuery Table
              </span>
              <span className="text-[10px] text-zinc-500 font-semibold uppercase">{ds.id === 'sales_transactions' ? 'orders' : ds.id === 'customer_master' ? 'customers' : 'products'}</span>
            </div>
            <h4 className="font-bold text-white mt-3 text-sm">{ds.name}</h4>
            <div className="grid grid-cols-3 text-xs mt-4 pt-3 border-t border-zinc-850 text-zinc-500 font-medium">
              <div>
                <span>Rows</span>
                <p className="font-bold text-zinc-300 mt-0.5">{ds.rows_count}</p>
              </div>
              <div>
                <span>Columns</span>
                <p className="font-bold text-zinc-300 mt-0.5">{ds.columns_count}</p>
              </div>
              <div>
                <span>Type</span>
                <p className="font-bold text-zinc-300 mt-0.5">BigQuery</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* SQL Playground split */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Queries Selector list */}
        <div className="glass-card rounded-2xl p-5 border border-zinc-800 h-fit space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5 pb-2 border-b border-zinc-800">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Sample Analytics Queries</span>
          </h3>
          <div className="space-y-1.5">
            {SAMPLE_QUERIES.map((q) => (
              <button
                key={q.name}
                onClick={() => loadSample(q.sql)}
                className="w-full text-left text-xs text-zinc-400 hover:text-white bg-zinc-950/40 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-800 p-2.5 rounded-lg transition-all font-medium cursor-pointer truncate block"
              >
                {q.name}
              </button>
            ))}
          </div>
          <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-850 text-[10px] text-zinc-500 leading-normal font-medium">
            SELECT checks enforce BQ Cost Safe Mode: automatic limits apply, preventing accidental full table scans.
          </div>
        </div>

        {/* Right Query Workspace Pane */}
        <div className="lg:col-span-3 space-y-6">
          {/* Query Editor Box */}
          <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/20">
              <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-2">
                <Terminal className="w-4 h-4 text-indigo-400" />
                <span>SQL Workspace Editor</span>
              </span>
              <button
                onClick={runQuery}
                disabled={loading}
                className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-white font-bold text-xs px-4 py-2 rounded-lg transition-all shadow shadow-indigo-600/10 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>Run Query</span>
              </button>
            </div>
            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              className="w-full h-44 bg-zinc-950 p-5 font-mono text-xs text-emerald-400 border-none focus:outline-none focus:ring-0 resize-none leading-relaxed"
            ></textarea>
          </div>

          {/* Errors panel */}
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 p-4 rounded-xl flex items-start space-x-3 text-xs leading-normal">
              <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-white uppercase">SQL Execution Error</h4>
                <p className="text-zinc-400 mt-1 font-mono text-[11px]">{error}</p>
              </div>
            </div>
          )}

          {/* Results Grid Table */}
          {results && (
            <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden">
              {/* Header metrics */}
              <div className="px-6 py-4 border-b border-zinc-800 flex flex-col sm:flex-row justify-between sm:items-center gap-2 bg-zinc-950/20 text-xs">
                <span className="font-bold text-white uppercase tracking-wider">Query Execution Output</span>
                <div className="flex items-center gap-4 text-zinc-500 font-semibold uppercase text-[10px]">
                  <span>Engine: <b className="text-zinc-400">{results.source}</b></span>
                  <span>•</span>
                  <span>Rows: <b className="text-zinc-400">{results.rowsProcessed}</b></span>
                  <span>•</span>
                  <span>Scanned: <b className="text-zinc-400">{results.estimatedBytes} Bytes</b></span>
                </div>
              </div>

              {/* Data Table */}
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs">
                  <thead className="bg-zinc-950/80 text-zinc-400 text-[10px] font-bold uppercase border-b border-zinc-850 sticky top-0">
                    <tr>
                      {results.rows.length > 0 && Object.keys(results.rows[0]).map((key) => (
                        <th key={key} className="px-6 py-3">{key}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 font-mono text-[11px]">
                    {results.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                        {Object.values(row).map((val, cellIdx) => (
                          <td key={cellIdx} className="px-6 py-3.5 text-zinc-300">
                            {typeof val === 'number' && val % 1 !== 0 
                              ? val.toFixed(2) 
                              : val === null 
                              ? 'NULL' 
                              : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                    {results.rows.length === 0 && (
                      <tr>
                        <td className="px-6 py-8 text-center text-zinc-500 italic">
                          Query returned empty result set.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
