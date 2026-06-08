import sqliteDb from '@/lib/db.js';
import SearchFilter from '@/components/search-filter.js';
import Link from 'next/link';
import { Database, Shield, CheckCircle, ArrowRight } from 'lucide-react';

export const revalidate = 0;

export default async function CatalogPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const search = resolvedParams.search || '';
  const classification = resolvedParams.classification || '';

  // Fetch Datasets from SQLite metadata
  let query = "SELECT * FROM datasets WHERE 1=1";
  const params = {};
  if (search) {
    query += " AND (name LIKE :search OR description LIKE :search OR owner LIKE :search)";
    params.search = `%${search}%`;
  }
  if (classification) {
    query += " AND classification = :classification";
    params.classification = classification;
  }
  query += " ORDER BY id ASC";

  let datasets = [];
  try {
    datasets = sqliteDb.prepare(query).all(params);
  } catch (err) {
    console.error("Failed to query catalog datasets:", err);
  }

  const filterOptions = [
    {
      key: 'classification',
      label: 'All Classifications',
      options: [
        { name: 'Public', value: 'Public' },
        { name: 'Internal', value: 'Internal' },
        { name: 'Confidential', value: 'Confidential' },
        { name: 'Restricted', value: 'Restricted' }
      ]
    }
  ];

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Data Catalog</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Browse and govern company data assets, schemas, structures, and metadata classifications.
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <SearchFilter placeholder="Search datasets by name, owner, or description..." filterOptions={filterOptions} />

      {/* Datasets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {datasets.map((dataset) => (
          <div key={dataset.id} className="glass-card rounded-2xl p-6 flex flex-col justify-between border border-zinc-800 hover:border-zinc-700 transition-all group">
            <div>
              {/* Header Badge */}
              <div className="flex justify-between items-start mb-4">
                <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl">
                  <Database className="w-5 h-5" />
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                  dataset.classification === 'Public'
                    ? 'bg-emerald-500/10 text-emerald-400'
                    : dataset.classification === 'Internal'
                    ? 'bg-blue-500/10 text-blue-400'
                    : dataset.classification === 'Confidential'
                    ? 'bg-amber-500/10 text-amber-400'
                    : 'bg-rose-500/10 text-rose-500 animate-pulse'
                }`}>
                  {dataset.classification}
                </span>
              </div>

              {/* Title & Description */}
              <h3 className="text-md font-bold text-white group-hover:text-indigo-400 transition-colors">
                {dataset.name}
              </h3>
              <p className="text-zinc-400 text-xs mt-2 line-clamp-2 leading-relaxed">
                {dataset.description}
              </p>

              {/* Statistics Grid */}
              <div className="grid grid-cols-2 gap-4 mt-6 border-y border-zinc-850 py-3 text-xs">
                <div>
                  <span className="text-zinc-500 font-semibold block uppercase tracking-wider text-[9px]">Row Count</span>
                  <span className="text-zinc-300 font-bold text-sm">{dataset.rows_count.toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-zinc-500 font-semibold block uppercase tracking-wider text-[9px]">Columns</span>
                  <span className="text-zinc-300 font-bold text-sm">{dataset.columns_count} Fields</span>
                </div>
              </div>

              {/* Metadata Details */}
              <div className="space-y-2 mt-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Steward Owner:</span>
                  <span className="text-zinc-300 font-semibold">{dataset.owner}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Storage Location:</span>
                  <span className="text-zinc-300 font-semibold truncate max-w-[150px]">{dataset.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Data Quality:</span>
                  <span className={`font-bold ${
                    dataset.quality_score >= 98 
                      ? 'text-emerald-400' 
                      : dataset.quality_score >= 95 
                      ? 'text-amber-400' 
                      : 'text-rose-500'
                  }`}>{dataset.quality_score.toFixed(1)}%</span>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-6 pt-4 border-t border-zinc-850 flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-medium">Updated: {new Date(dataset.last_updated).toLocaleDateString()}</span>
              <Link href={`/catalog/${dataset.id}`} className="text-indigo-400 group-hover:text-indigo-300 transition-all font-bold flex items-center space-x-1">
                <span>View Schema</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        ))}
        {datasets.length === 0 && (
          <div className="col-span-full py-16 text-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-2xl glass-card">
            No datasets matched the catalog filter queries.
          </div>
        )}
      </div>
    </div>
  );
}
