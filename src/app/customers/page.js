import { runBigQueryQuery, getGcpDetails } from '@/lib/gcp.js';
import SearchFilter from '@/components/search-filter.js';
import { Users, MapPin, Calendar, Mail } from 'lucide-react';

export const revalidate = 0;

export default async function CustomersPage({ searchParams }) {
  const gcp = await getGcpDetails();
  const resolvedParams = await searchParams;
  const search = resolvedParams.search || '';
  const country = resolvedParams.country || '';

  // 1. Fetch Customers Directory
  let query = `SELECT * FROM customers WHERE 1=1`;
  const params = {};
  
  if (search) {
    query += ` AND (customer_name LIKE '%${search}%' OR email LIKE '%${search}%' OR city LIKE '%${search}%')`;
  }
  if (country) {
    query += ` AND country = '${country}'`;
  }
  query += ` ORDER BY created_at DESC LIMIT 100`;

  let customers = [];
  let geoDistribution = [];
  let totalCustomers = 0;
  let dataSource = '';

  try {
    const custRes = await runBigQueryQuery(query);
    customers = custRes.rows;
    dataSource = custRes.source;

    // Fetch total customer metrics
    const countRes = await runBigQueryQuery("SELECT COUNT(*) as count FROM customers");
    totalCustomers = countRes.rows[0]?.count || 0;

    // Fetch Geo Distribution
    const geoRes = await runBigQueryQuery(`
      SELECT country, COUNT(*) as count 
      FROM customers 
      GROUP BY country 
      ORDER BY count DESC
    `);
    geoDistribution = geoRes.rows;
  } catch (err) {
    console.error("Customers query error:", err);
  }

  // Define filters
  const filterOptions = [
    {
      key: 'country',
      label: 'All Countries',
      options: geoDistribution.map(g => ({ name: `${g.country} (${g.count})`, value: g.country }))
    }
  ];

  return (
    <div className="space-y-8">
      {/* Title block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Customer Directory</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Monitor customer demographics, profile metrics, and global acquisitions.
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

      {/* Stats Summary Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Total Customer Records</span>
            <h3 className="text-2xl font-bold text-white mt-1">{totalCustomers.toLocaleString()}</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Active Markets</span>
            <h3 className="text-2xl font-bold text-white mt-1">{geoDistribution.length} Countries</h3>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 flex items-center space-x-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Latest Registration</span>
            <h3 className="text-sm font-semibold text-white mt-2">
              {customers[0] ? new Date(customers[0].created_at).toLocaleDateString() : 'N/A'}
            </h3>
          </div>
        </div>
      </div>

      {/* Search and Grid block */}
      <div className="space-y-4">
        <SearchFilter placeholder="Search by name, email, or city..." filterOptions={filterOptions} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Customers List Grid */}
          <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-2">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center">
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">Customer Registry</h2>
              <span className="text-xs text-zinc-500 font-semibold">Showing {customers.length} results</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
                  <tr>
                    <th className="px-6 py-4">ID</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Email</th>
                    <th className="px-6 py-4">Location</th>
                    <th className="px-6 py-4">Registration Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {customers.map((cust) => (
                    <tr key={cust.customer_id} className="hover:bg-zinc-900/40 transition-colors">
                      <td className="px-6 py-4 font-bold text-indigo-400 text-xs">{cust.customer_id}</td>
                      <td className="px-6 py-4 font-semibold text-white">{cust.customer_name}</td>
                      <td className="px-6 py-4 text-zinc-400 flex items-center space-x-1.5 truncate">
                        <Mail className="w-3.5 h-3.5 text-zinc-600" />
                        <span>{cust.email}</span>
                      </td>
                      <td className="px-6 py-4 text-zinc-400">
                        {cust.city}, <span className="text-zinc-500 font-medium">{cust.country}</span>
                      </td>
                      <td className="px-6 py-4 text-xs text-zinc-500">
                        {new Date(cust.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center text-zinc-500 text-sm">
                        No customers match the current filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Side Demographic Details panel */}
          <div className="glass-card rounded-2xl p-6 h-fit">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Geographic Distribution</h2>
            <div className="space-y-4">
              {geoDistribution.map((geo, index) => {
                const percentage = totalCustomers > 0 ? (geo.count / totalCustomers) * 100 : 0;
                return (
                  <div key={geo.country} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-zinc-300 font-semibold">{geo.country}</span>
                      <span className="text-zinc-500">{geo.count} ({percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-950 rounded-full overflow-hidden border border-zinc-850">
                      <div 
                        className="h-full bg-indigo-500 rounded-full" 
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
