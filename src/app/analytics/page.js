import { runBigQueryQuery, getGcpDetails } from '@/lib/gcp.js';
import { 
  RevenueTrendChart, CategoryPerformanceChart, 
  TopProductsChart, CustomerGrowthChart 
} from '@/components/dashboard-charts.js';
import { BarChart3, TrendingUp, DollarSign, Award, ArrowUpRight } from 'lucide-react';

export const revalidate = 0;

export default async function AnalyticsPage() {
  const gcp = await getGcpDetails();
  let monthlyTrend = [];
  let categoryPerformance = [];
  let topProducts = [];
  let customerGrowth = [];
  let topCustomers = [];
  let dataSource = '';

  try {
    // 1. Monthly sales
    const trendRes = await runBigQueryQuery(`
      SELECT 
        SUBSTR(order_date, 1, 7) as month,
        SUM(amount) as revenue,
        COUNT(*) as orders_count
      FROM orders 
      WHERE status = 'Completed'
      GROUP BY month 
      ORDER BY month ASC
    `);
    monthlyTrend = trendRes.rows;

    // 2. Category shares
    const catRes = await runBigQueryQuery(`
      SELECT 
        p.category, 
        SUM(o.amount) as revenue 
      FROM orders o
      JOIN products p ON o.product_id = p.product_id 
      WHERE o.status = 'Completed'
      GROUP BY p.category
      ORDER BY revenue DESC
    `);
    categoryPerformance = catRes.rows;

    // 3. Top Products
    const topProdRes = await runBigQueryQuery(`
      SELECT 
        p.product_name, 
        p.category,
        SUM(o.quantity) as units_sold,
        SUM(o.amount) as revenue
      FROM orders o
      JOIN products p ON o.product_id = p.product_id 
      WHERE o.status = 'Completed'
      GROUP BY p.product_id, p.product_name, p.category
      ORDER BY revenue DESC
      LIMIT 5
    `);
    topProducts = topProdRes.rows;

    // 4. Customer Growth
    const growthRes = await runBigQueryQuery(`
      SELECT 
        SUBSTR(created_at, 1, 10) as date, 
        COUNT(*) as daily_count 
      FROM customers 
      GROUP BY date 
      ORDER BY date ASC
    `);
    customerGrowth = growthRes.rows;

    // 5. Top Customers by Revenue (Complex SQL JOIN and Aggregation)
    const topCustRes = await runBigQueryQuery(`
      SELECT 
        c.customer_name, 
        c.city, 
        c.country, 
        SUM(o.amount) as total_spent, 
        COUNT(o.order_id) as total_orders
      FROM orders o
      JOIN customers c ON o.customer_id = c.customer_id
      WHERE o.status = 'Completed'
      GROUP BY o.customer_id, c.customer_name, c.city, c.country
      ORDER BY total_spent DESC
      LIMIT 5
    `);
    topCustomers = topCustRes.rows;
    dataSource = trendRes.source;

  } catch (err) {
    console.error("Analytics queries failed:", err);
  }

  // Calculate quick values
  const totalRev = monthlyTrend.reduce((sum, item) => sum + item.revenue, 0);
  const totalOrders = monthlyTrend.reduce((sum, item) => sum + item.orders_count, 0);
  const avgOrderVal = totalOrders > 0 ? totalRev / totalOrders : 0;

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <BarChart3 className="w-8 h-8 text-indigo-500" />
            <span>Business Intelligence & Analytics</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Aggregated analytical reporting of revenues, customers acquisition, and category performance.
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

      {/* Quick stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Gross Transaction value</span>
            <h3 className="text-2xl font-bold text-white mt-1">${Math.round(totalRev).toLocaleString()}</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Basket Value Average</span>
            <h3 className="text-2xl font-bold text-white mt-1">${avgOrderVal.toFixed(2)}</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Top Category Share</span>
            <h3 className="text-xl font-bold text-white mt-1">{categoryPerformance[0]?.category || 'N/A'}</h3>
          </div>
        </div>
      </div>

      {/* Visual charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card rounded-2xl p-6 border border-zinc-800">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-6">Revenue Trend Over Time</h2>
          <RevenueTrendChart data={monthlyTrend} />
        </div>

        <div className="glass-card rounded-2xl p-6 border border-zinc-800">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-6">Sales Category Distribution</h2>
          <CategoryPerformanceChart data={categoryPerformance} />
        </div>
      </div>

      {/* Tables grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Top Customers */}
        <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-2">
          <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/20">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Top 5 Customers by Spend</h2>
            <span className="text-xs text-zinc-500 font-semibold">SQL Inner Join</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
                <tr>
                  <th className="px-6 py-4">Customer Name</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4 text-center">Orders</th>
                  <th className="px-6 py-4 text-right">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {topCustomers.map((cust, idx) => (
                  <tr key={idx} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">{cust.customer_name}</td>
                    <td className="px-6 py-4 text-zinc-400">{cust.city}, <span className="text-zinc-500">{cust.country}</span></td>
                    <td className="px-6 py-4 text-center text-zinc-400 font-semibold">{cust.total_orders}</td>
                    <td className="px-6 py-4 text-right text-emerald-400 font-bold">${cust.total_spent.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Top Products */}
        <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800 bg-zinc-950/20">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Top Sellers List</h2>
          </div>
          <div className="p-6 space-y-4">
            {topProducts.map((prod, idx) => (
              <div key={idx} className="flex justify-between items-center text-sm border-b border-zinc-850 pb-3 last:border-0 last:pb-0">
                <div>
                  <h4 className="font-semibold text-white truncate max-w-[150px]">{prod.product_name}</h4>
                  <span className="text-[10px] text-zinc-500 font-semibold uppercase">{prod.category}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-emerald-400 block">${prod.revenue.toFixed(2)}</span>
                  <span className="text-[10px] text-zinc-500 font-semibold">{prod.units_sold} Units Sold</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
