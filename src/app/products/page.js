import { runBigQueryQuery, getGcpDetails } from '@/lib/gcp.js';
import SearchFilter from '@/components/search-filter.js';
import { ShoppingBag, Box, Tag, AlertTriangle } from 'lucide-react';

export const revalidate = 0;

export default async function ProductsPage({ searchParams }) {
  const gcp = await getGcpDetails();
  const resolvedParams = await searchParams;
  const search = resolvedParams.search || '';
  const category = resolvedParams.category || '';

  // 1. Fetch Products
  let query = `SELECT * FROM products WHERE 1=1`;
  if (search) {
    query += ` AND (product_name LIKE '%${search}%' OR category LIKE '%${search}%')`;
  }
  if (category) {
    query += ` AND category = '${category}'`;
  }
  query += ` ORDER BY product_id ASC LIMIT 100`;

  let products = [];
  let categoryStats = [];
  let lowStockProducts = [];
  let totalProductsCount = 0;
  let dataSource = '';

  try {
    const prodRes = await runBigQueryQuery(query);
    products = prodRes.rows;
    dataSource = prodRes.source;

    // Fetch Total counts
    const countRes = await runBigQueryQuery("SELECT COUNT(*) as count FROM products");
    totalProductsCount = countRes.rows[0]?.count || 0;

    // Fetch Category stats
    const catRes = await runBigQueryQuery(`
      SELECT category, COUNT(*) as count, AVG(price) as avg_price 
      FROM products 
      GROUP BY category
    `);
    categoryStats = catRes.rows;

    // Fetch low stock products (stock < 30)
    const lowStockRes = await runBigQueryQuery(`
      SELECT * FROM products 
      WHERE stock < 30 
      ORDER BY stock ASC 
      LIMIT 5
    `);
    lowStockProducts = lowStockRes.rows;
  } catch (err) {
    console.error("Products query error:", err);
  }

  const filterOptions = [
    {
      key: 'category',
      label: 'All Categories',
      options: categoryStats.map(c => ({ name: `${c.category} (${c.count})`, value: c.category }))
    }
  ];

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Product Catalog</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Browse items list, monitor physical stock levels, and audit category pricing.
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
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Total Product Items</span>
            <h3 className="text-2xl font-bold text-white mt-1">{totalProductsCount.toLocaleString()}</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <Box className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Category Lines</span>
            <h3 className="text-2xl font-bold text-white mt-1">{categoryStats.length} Classes</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-red-500/10 text-red-400 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Low Stock Warnings</span>
            <h3 className="text-2xl font-bold text-white mt-1">{lowStockProducts.length} Items</h3>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="space-y-4">
        <SearchFilter placeholder="Search by product name or category..." filterOptions={filterOptions} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Products Table */}
          <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-2">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Product Inventory</h2>
              <span className="text-xs text-zinc-500 font-semibold">Showing {products.length} results</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Product Name</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4 text-right">Price</th>
                    <th className="px-6 py-4 text-right">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {products.map((p) => (
                    <tr key={p.product_id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="px-6 py-4 font-bold text-indigo-400 text-xs">{p.product_id}</td>
                      <td className="px-6 py-4 font-semibold text-white">{p.product_name}</td>
                      <td className="px-6 py-4 text-zinc-400">
                        <span className="text-xs bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full font-medium">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right text-white font-semibold">${p.price.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right">
                        <span className={`font-semibold ${
                          p.stock < 30 
                            ? 'text-rose-500 font-bold' 
                            : p.stock < 60 
                            ? 'text-amber-500' 
                            : 'text-emerald-400'
                        }`}>
                          {p.stock}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-zinc-500 text-sm">
                        No products match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side Panels */}
          <div className="space-y-6">
            {/* Stock Alerts panel */}
            <div className="glass-card rounded-2xl p-6 border border-zinc-800">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span>Restock Required</span>
              </h2>
              <div className="space-y-3.5">
                {lowStockProducts.map((p) => (
                  <div key={p.product_id} className="flex justify-between items-center text-sm border-b border-zinc-800/60 pb-2 last:border-0 last:pb-0">
                    <div>
                      <p className="font-semibold text-white truncate max-w-[150px]">{p.product_name}</p>
                      <span className="text-[10px] text-zinc-500 font-semibold uppercase">{p.category}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-rose-500 block">{p.stock} Left</span>
                      <span className="text-[10px] text-zinc-500 font-medium">SKU: {p.product_id}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Category summary stats */}
            <div className="glass-card rounded-2xl p-6 border border-zinc-800">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Pricing by Category</h2>
              <div className="space-y-4">
                {categoryStats.map((c) => (
                  <div key={c.category} className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2">
                      <Tag className="w-3.5 h-3.5 text-zinc-500" />
                      <span className="text-zinc-400 font-medium">{c.category}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-white block">${c.avg_price.toFixed(2)}</span>
                      <span className="text-[10px] text-zinc-500 font-medium">Average Unit Price</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
