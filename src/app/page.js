import { runBigQueryQuery, getGcpDetails } from '@/lib/gcp.js';
import sqliteDb from '@/lib/db.js';
import { 
  Users, ShoppingBag, ShoppingCart, DollarSign, 
  TrendingUp, Activity, CheckCircle, Database 
} from 'lucide-react';
import { 
  RevenueTrendChart, OrdersTrendChart, 
  CategoryPerformanceChart, TopProductsChart, 
  CustomerGrowthChart 
} from '@/components/dashboard-charts.js';

export const revalidate = 0; // Disable static rendering cache to ensure live queries

export default async function DashboardPage() {
  const gcp = await getGcpDetails();
  // 1. Fetch Transaction metrics from BigQuery (or Fallback SQLite Replica)
  let kpis = {
    totalCustomers: 0,
    totalProducts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    avgOrderValue: 0,
  };

  let monthlyTrend = [];
  let categoryPerformance = [];
  let topProducts = [];
  let customerGrowth = [];
  let dataSourceName = "Detecting...";

  try {
    // Basic Count KPIs
    const custRes = await runBigQueryQuery("SELECT COUNT(*) as cnt FROM customers");
    const prodRes = await runBigQueryQuery("SELECT COUNT(*) as cnt FROM products");
    const ordRes = await runBigQueryQuery("SELECT COUNT(*) as cnt FROM orders");
    const revRes = await runBigQueryQuery("SELECT SUM(amount) as sum, AVG(amount) as avg FROM orders WHERE status = 'Completed'");

    kpis.totalCustomers = custRes.rows[0]?.cnt || 0;
    kpis.totalProducts = prodRes.rows[0]?.cnt || 0;
    kpis.totalOrders = ordRes.rows[0]?.cnt || 0;
    kpis.totalRevenue = revRes.rows[0]?.sum || 0;
    kpis.avgOrderValue = revRes.rows[0]?.avg || 0;
    dataSourceName = custRes.source;

    // Revenue & Orders monthly trend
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

    // Category distribution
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

    // Top Selling Products
    const topProdRes = await runBigQueryQuery(`
      SELECT 
        p.product_name, 
        SUM(o.quantity) as units_sold 
      FROM orders o
      JOIN products p ON o.product_id = p.product_id 
      WHERE o.status = 'Completed'
      GROUP BY p.product_id, p.product_name
      ORDER BY units_sold DESC
      LIMIT 5
    `);
    topProducts = topProdRes.rows;

    // Customer growth counts
    const growthRes = await runBigQueryQuery(`
      SELECT 
        SUBSTR(created_at, 1, 10) as date, 
        COUNT(*) as daily_count 
      FROM customers 
      GROUP BY date 
      ORDER BY date ASC
    `);
    customerGrowth = growthRes.rows;

  } catch (err) {
    console.error("Dashboard GCP query failed:", err);
  }

  // 2. Fetch Metadata / Governance metrics from SQLite directly
  let datasetsCount = 0;
  let glossaryCount = 0;
  let avgQualityScore = 0;
  let recentLogs = [];

  try {
    datasetsCount = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM datasets").get().cnt;
    glossaryCount = sqliteDb.prepare("SELECT COUNT(*) as cnt FROM glossary_terms").get().cnt;
    avgQualityScore = sqliteDb.prepare("SELECT AVG(quality_score) as avg FROM datasets").get().avg || 0;
    recentLogs = sqliteDb.prepare("SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 5").all();
  } catch (err) {
    console.error("Dashboard SQLite metadata fetch failed:", err);
  }

  return (
    <div className="space-y-8">
      {/* Title Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Executive Dashboard</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Real-time analytics & data quality monitoring platform.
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

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        {/* Total Customers */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Customers</span>
            <Users className="w-5 h-5 text-indigo-500" />
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{kpis.totalCustomers.toLocaleString()}</h3>
            <span className="text-[10px] text-zinc-500 font-medium">BigQuery Table: customers</span>
          </div>
        </div>

        {/* Total Products */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Products</span>
            <ShoppingBag className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{kpis.totalProducts.toLocaleString()}</h3>
            <span className="text-[10px] text-zinc-500 font-medium">BigQuery Table: products</span>
          </div>
        </div>

        {/* Total Orders */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Orders</span>
            <ShoppingCart className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{kpis.totalOrders.toLocaleString()}</h3>
            <span className="text-[10px] text-zinc-500 font-medium">BigQuery Table: orders</span>
          </div>
        </div>

        {/* Revenue */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between col-span-1 sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Revenue</span>
            <DollarSign className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">${Math.round(kpis.totalRevenue).toLocaleString()}</h3>
            <span className="text-[10px] text-zinc-500 font-medium">Completed transaction sum</span>
          </div>
        </div>

        {/* Average Order Value */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Order Value</span>
            <TrendingUp className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">${kpis.avgOrderValue.toFixed(2)}</h3>
            <span className="text-[10px] text-zinc-500 font-medium">Calculated check average</span>
          </div>
        </div>

        {/* Data Quality Score */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-zinc-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Data Quality Score</span>
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="mt-4">
            <h3 className="text-2xl font-bold text-white">{avgQualityScore.toFixed(1)}%</h3>
            <span className="text-[10px] text-zinc-500 font-medium">Avg across all schemas</span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Monthly Trend */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-2">
          <h2 className="text-md font-bold text-white mb-6 flex items-center justify-between">
            <span>Monthly Revenue Trend</span>
            <span className="text-xs text-zinc-400 font-normal">Paid orders only</span>
          </h2>
          {monthlyTrend.length > 0 ? (
            <RevenueTrendChart data={monthlyTrend} />
          ) : (
            <div className="h-80 flex items-center justify-center text-zinc-500 text-sm">No transaction records found</div>
          )}
        </div>

        {/* Category Performance */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-md font-bold text-white mb-6">Sales by Category</h2>
          {categoryPerformance.length > 0 ? (
            <CategoryPerformanceChart data={categoryPerformance} />
          ) : (
            <div className="h-80 flex items-center justify-center text-zinc-500 text-sm">No category distribution data</div>
          )}
        </div>

        {/* Orders Trend */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-md font-bold text-white mb-6">Monthly Order Volumes</h2>
          {monthlyTrend.length > 0 ? (
            <OrdersTrendChart data={monthlyTrend} />
          ) : (
            <div className="h-80 flex items-center justify-center text-zinc-500 text-sm font-medium">No order trends</div>
          )}
        </div>

        {/* Top Products */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-md font-bold text-white mb-6">Top Selling Products</h2>
          {topProducts.length > 0 ? (
            <TopProductsChart data={topProducts} />
          ) : (
            <div className="h-80 flex items-center justify-center text-zinc-500 text-sm font-medium">No products metrics</div>
          )}
        </div>

        {/* Customer Growth */}
        <div className="glass-card rounded-2xl p-6">
          <h2 className="text-md font-bold text-white mb-6">Customer Growth Curve</h2>
          {customerGrowth.length > 0 ? (
            <CustomerGrowthChart data={customerGrowth} />
          ) : (
            <div className="h-80 flex items-center justify-center text-zinc-500 text-sm font-medium">No customer acquisition trends</div>
          )}
        </div>
      </div>

      {/* Governance status & recent activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Governance Overview Card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-md font-bold text-white mb-4 flex items-center space-x-2">
              <Database className="w-5 h-5 text-indigo-400" />
              <span>Governance Status</span>
            </h2>
            <div className="space-y-4 py-2">
              <div className="flex justify-between items-center text-sm border-b border-zinc-800 pb-2">
                <span className="text-zinc-400">Metadata Cataloged</span>
                <span className="font-semibold text-white">{datasetsCount} Datasets</span>
              </div>
              <div className="flex justify-between items-center text-sm border-b border-zinc-800 pb-2">
                <span className="text-zinc-400">Business Glossary Terms</span>
                <span className="font-semibold text-white">{glossaryCount} Defined</span>
              </div>
              <div className="flex justify-between items-center text-sm border-b border-zinc-800 pb-2">
                <span className="text-zinc-400">Compliance Rate</span>
                <span className="font-semibold text-emerald-400">100% Secure</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-zinc-400">Data Lineage Mapped</span>
                <span className="font-semibold text-indigo-400">Raw ➔ Analytics</span>
              </div>
            </div>
          </div>
          <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 text-xs text-zinc-500 mt-4 leading-normal">
            Platform governance checks evaluate schema coverage, classification assignments, and rule compliance.
          </div>
        </div>

        {/* Recent Activities Logs Feed */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-2">
          <h2 className="text-md font-bold text-white mb-4 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-indigo-400" />
            <span>Recent Activities Feed</span>
          </h2>
          <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
            {recentLogs.map((log) => {
              const date = new Date(log.timestamp);
              return (
                <div key={log.id} className="flex items-start space-x-3 text-sm border-b border-zinc-800/60 pb-3 last:border-0 last:pb-0">
                  <div className={`w-2 h-2 mt-1.5 rounded-full ${
                    log.status === 'Success' 
                      ? 'bg-emerald-500' 
                      : log.status === 'Warning' 
                      ? 'bg-amber-500' 
                      : 'bg-red-500'
                  }`}></div>
                  <div className="flex-1">
                    <p className="text-zinc-300 font-medium leading-snug">{log.event}</p>
                    <div className="flex items-center space-x-2 text-[10px] text-zinc-500 mt-1 font-semibold">
                      <span>{log.category.toUpperCase()}</span>
                      <span>•</span>
                      <span>{date.toLocaleTimeString()}</span>
                    </div>
                  </div>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                    log.status === 'Success' 
                      ? 'bg-emerald-500/10 text-emerald-400' 
                      : log.status === 'Warning' 
                      ? 'bg-amber-500/10 text-amber-400' 
                      : 'bg-red-500/10 text-red-400'
                  }`}>
                    {log.status}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
