import { runBigQueryQuery, getGcpDetails } from '@/lib/gcp.js';
import SearchFilter from '@/components/search-filter.js';
import { ShoppingCart, DollarSign, Clock, CheckCircle } from 'lucide-react';

export const revalidate = 0;

export default async function OrdersPage({ searchParams }) {
  const gcp = await getGcpDetails();
  const resolvedParams = await searchParams;
  const search = resolvedParams.search || '';
  const status = resolvedParams.status || '';

  // 1. Fetch Orders joined with Customer Name and Product Name
  let query = `
    SELECT o.order_id, o.customer_id, o.product_id, o.quantity, o.amount, o.status, o.order_date,
           c.customer_name, p.product_name
    FROM orders o
    JOIN customers c ON o.customer_id = c.customer_id
    JOIN products p ON o.product_id = p.product_id
    WHERE 1=1
  `;
  
  if (search) {
    query += ` AND (o.order_id LIKE '%${search}%' OR o.customer_id LIKE '%${search}%' OR c.customer_name LIKE '%${search}%' OR p.product_name LIKE '%${search}%')`;
  }
  if (status) {
    query += ` AND o.status = '${status}'`;
  }
  query += ` ORDER BY o.order_date DESC LIMIT 100`;

  let orders = [];
  let statusStats = [];
  let totalVolume = 0;
  let dataSource = '';

  try {
    const ordersRes = await runBigQueryQuery(query);
    orders = ordersRes.rows;
    dataSource = ordersRes.source;

    // Fetch Status aggregates
    const statusRes = await runBigQueryQuery(`
      SELECT status, COUNT(*) as count, SUM(amount) as revenue 
      FROM orders 
      GROUP BY status
    `);
    statusStats = statusRes.rows;

    // Get aggregate volume for completed checkouts
    const completedStats = statusStats.find(s => s.status === 'Completed');
    totalVolume = completedStats ? completedStats.revenue : 0;

  } catch (err) {
    console.error("Orders query error:", err);
  }

  const filterOptions = [
    {
      key: 'status',
      label: 'All Statuses',
      options: [
        { name: 'Completed', value: 'Completed' },
        { name: 'Processing', value: 'Processing' },
        { name: 'Cancelled', value: 'Cancelled' }
      ]
    }
  ];

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Order Management</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Track customer sales checkouts, transactional revenues, and shipping status.
          </p>
        </div>
        {gcp.isConfigured ? (
          <div className="flex flex-wrap items-center gap-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-xs">
            <div className="flex items-center space-x-1">
              <span className="text-zinc-500 font-semibold">Data Source:</span>
              <span className="text-emerald-400 font-bold">BigQuery</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div className="flex items-center space-x-1">
              <span className="text-zinc-500 font-semibold">Dataset:</span>
              <span className="text-zinc-300 font-bold font-mono">{gcp.datasetName}</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div className="flex items-center space-x-1">
              <span className="text-zinc-500 font-semibold">Project:</span>
              <span className="text-indigo-400 font-bold font-mono">{gcp.projectId}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center space-x-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-xs">
            <span className="text-zinc-500 font-semibold">Data Source:</span>
            <span className="text-amber-500 font-bold">SQLite Replica (Offline)</span>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Total Checkouts</span>
            <h3 className="text-2xl font-bold text-white mt-1">
              {statusStats.reduce((sum, item) => sum + item.count, 0).toLocaleString()}
            </h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Settled Revenue</span>
            <h3 className="text-2xl font-bold text-white mt-1">${Math.round(totalVolume).toLocaleString()}</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Pending Orders</span>
            <h3 className="text-2xl font-bold text-white mt-1">
              {statusStats.find(s => s.status === 'Processing')?.count || 0}
            </h3>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="space-y-4">
        <SearchFilter placeholder="Search by Order ID, Customer, or Product..." filterOptions={filterOptions} />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Orders Table */}
          <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-3">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Transaction Ledger</h2>
              <span className="text-xs text-zinc-500 font-semibold">Showing {orders.length} orders</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
                  <tr>
                    <th className="px-6 py-4">Order ID</th>
                    <th className="px-6 py-4">Customer</th>
                    <th className="px-6 py-4">Product</th>
                    <th className="px-6 py-4 text-center">Qty</th>
                    <th className="px-6 py-4 text-right">Amount</th>
                    <th className="px-6 py-4 text-center">Status</th>
                    <th className="px-6 py-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {orders.map((o) => (
                    <tr key={o.order_id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="px-6 py-4 font-bold text-indigo-400 text-xs">{o.order_id}</td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-white">{o.customer_name}</div>
                        <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">{o.customer_id}</span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-zinc-300 font-medium truncate max-w-[150px]">{o.product_name}</div>
                        <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider">{o.product_id}</span>
                      </td>
                      <td className="px-6 py-4 text-center text-zinc-400 font-semibold">{o.quantity}</td>
                      <td className="px-6 py-4 text-right text-white font-bold">${o.amount.toFixed(2)}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                          o.status === 'Completed'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : o.status === 'Processing'
                            ? 'bg-amber-500/15 text-amber-400 animate-pulse'
                            : 'bg-rose-500/15 text-rose-500'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-zinc-500">
                        {new Date(o.order_date).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {orders.length === 0 && (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-zinc-500 text-sm">
                        No orders match the current search filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Status Breakdown Side panel */}
          <div className="glass-card rounded-2xl p-6 border border-zinc-800 h-fit">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-indigo-400" />
              <span>Status Audits</span>
            </h2>
            <div className="space-y-4">
              {statusStats.map((stat) => (
                <div key={stat.status} className="border-b border-zinc-800/60 pb-3 last:border-0 last:pb-0">
                  <div className="flex justify-between items-center text-sm">
                    <span className={`text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                      stat.status === 'Completed'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : stat.status === 'Processing'
                        ? 'bg-amber-500/10 text-amber-400'
                        : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      {stat.status}
                    </span>
                    <span className="font-semibold text-white">{stat.count} Orders</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-zinc-500 mt-2">
                    <span>Aggregated Value:</span>
                    <span className="font-bold text-zinc-400">${Math.round(stat.revenue || 0).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
