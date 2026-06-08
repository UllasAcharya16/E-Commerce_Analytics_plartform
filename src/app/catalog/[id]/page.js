import sqliteDb from '@/lib/db.js';
import Link from 'next/link';
import { 
  Database, User, Shield, ShieldCheck, CheckCircle2, 
  XCircle, GitBranch, ArrowLeft, Info, HelpCircle
} from 'lucide-react';

export const revalidate = 0;

export default async function DatasetDetailPage({ params }) {
  const { id } = await params;

  // 1. Fetch Dataset Details
  let dataset = null;
  try {
    dataset = sqliteDb.prepare("SELECT * FROM datasets WHERE id = ?").get(id);
  } catch (err) {
    console.error("Failed to query catalog dataset:", err);
  }

  // 2. Fetch Dataset Rules
  let rules = [];
  try {
    rules = sqliteDb.prepare("SELECT * FROM quality_rules WHERE dataset_id = ?").all(id);
  } catch (err) {
    console.error("Failed to query catalog dataset rules:", err);
  }

  if (!dataset) {
    return (
      <div className="py-16 text-center space-y-4">
        <Database className="w-12 h-12 text-zinc-650 mx-auto" />
        <h2 className="text-xl font-bold text-white">Dataset Not Found</h2>
        <p className="text-zinc-500 text-sm">The requested dataset does not exist in the CommerceFlow Catalog.</p>
        <Link href="/catalog" className="text-indigo-400 font-semibold text-sm inline-flex items-center space-x-1.5 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Catalog</span>
        </Link>
      </div>
    );
  }

  const fields = JSON.parse(dataset.schema_fields);

  return (
    <div className="space-y-8">
      {/* Back to catalog button */}
      <Link href="/catalog" className="text-zinc-500 hover:text-zinc-300 font-semibold text-sm inline-flex items-center space-x-1.5 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Data Catalog</span>
      </Link>

      {/* Dataset Details Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-850 pb-6">
        <div>
          <div className="flex items-center space-x-3">
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
              dataset.classification === 'Public'
                ? 'bg-emerald-500/10 text-emerald-400'
                : dataset.classification === 'Internal'
                ? 'bg-blue-500/10 text-blue-400'
                : dataset.classification === 'Confidential'
                ? 'bg-amber-500/10 text-amber-400'
                : 'bg-rose-500/10 text-rose-500'
            }`}>
              {dataset.classification}
            </span>
            <span className="text-xs text-zinc-500 font-semibold">{dataset.location}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mt-1">{dataset.name}</h1>
          <p className="text-zinc-400 text-sm mt-2 max-w-3xl leading-relaxed">{dataset.description}</p>
        </div>
        
        {/* KPI Panel */}
        <div className="flex items-center space-x-4 bg-zinc-900 border border-zinc-800 p-4 rounded-2xl w-fit">
          <div className="text-center px-4 border-r border-zinc-800">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Quality Score</span>
            <p className={`text-xl font-bold ${
              dataset.quality_score >= 98 ? 'text-emerald-400' : 'text-amber-400'
            }`}>{dataset.quality_score.toFixed(1)}%</p>
          </div>
          <div className="text-center px-4">
            <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Row Count</span>
            <p className="text-xl font-bold text-white">{dataset.rows_count.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Metadata panel cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-card rounded-xl p-4 flex items-center space-x-3 text-sm">
          <User className="w-5 h-5 text-indigo-400" />
          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase">Steward Owner</span>
            <p className="text-white font-semibold mt-0.5">{dataset.owner}</p>
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center space-x-3 text-sm">
          <Database className="w-5 h-5 text-indigo-400" />
          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase">Source Engine</span>
            <p className="text-white font-semibold mt-0.5">{dataset.location.split(' ')[0]}</p>
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center space-x-3 text-sm">
          <Shield className="w-5 h-5 text-indigo-400" />
          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase">Policy Level</span>
            <p className="text-white font-semibold mt-0.5">{dataset.classification}</p>
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center space-x-3 text-sm">
          <CheckCircle2 className="w-5 h-5 text-indigo-400" />
          <div>
            <span className="text-[10px] text-zinc-500 font-bold uppercase">Last Updated</span>
            <p className="text-white font-semibold mt-0.5">
              {new Date(dataset.last_updated).toLocaleDateString()} {new Date(dataset.last_updated).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </p>
          </div>
        </div>
      </div>

      {/* Schema and DQ grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Schema fields list */}
        <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-2">
          <div className="px-6 py-4 border-b border-zinc-800">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Schema Dictionary ({fields.length} columns)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
                <tr>
                  <th className="px-6 py-4">Field Name</th>
                  <th className="px-6 py-4">Data Type</th>
                  <th className="px-6 py-4">Security Classification</th>
                  <th className="px-6 py-4">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {fields.map((field) => (
                  <tr key={field.name} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">{field.name}</td>
                    <td className="px-6 py-4 text-xs font-mono text-indigo-400 font-bold">{field.type}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                        field.classification === 'Public'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : field.classification === 'Internal'
                          ? 'bg-blue-500/10 text-blue-400'
                          : field.classification === 'Confidential'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-rose-500/10 text-rose-500 animate-pulse'
                      }`}>
                        {field.classification}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-400 leading-normal">{field.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Data Quality Assertions */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 border border-zinc-800 h-fit">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center justify-between">
              <span>Quality Assertions</span>
              <span className="text-[10px] bg-indigo-600 px-1.5 py-0.5 rounded font-bold text-white uppercase">
                {rules.filter(r => r.status === 'Passed').length}/{rules.length} Passed
              </span>
            </h2>
            <div className="space-y-4">
              {rules.map((rule) => (
                <div key={rule.id} className="border-b border-zinc-850 pb-3 last:border-0 last:pb-0">
                  <div className="flex justify-between items-start text-xs">
                    <div>
                      <h4 className="font-bold text-white">{rule.rule_name}</h4>
                      <p className="text-[10px] font-mono text-zinc-500 mt-1 font-semibold">{rule.rule_value}</p>
                    </div>
                    {rule.status === 'Passed' ? (
                      <div className="flex items-center space-x-1 text-emerald-400 font-semibold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Pass</span>
                      </div>
                    ) : (
                      <div className="flex items-center space-x-1 text-rose-500 font-bold">
                        <XCircle className="w-4 h-4" />
                        <span>Fail</span>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 text-[10px] text-zinc-500 mt-2 font-medium">
                    <span>Passed: <b className="text-zinc-400 font-semibold">{rule.pass_count}</b></span>
                    <span>Failed: <b className="text-zinc-400 font-semibold">{rule.fail_count}</b></span>
                  </div>
                </div>
              ))}
              {rules.length === 0 && (
                <p className="text-xs text-zinc-500 italic py-4 text-center">No active quality assertions defined for this dataset.</p>
              )}
            </div>
          </div>

          {/* Relationship lineage preview panel */}
          <div className="glass-card rounded-2xl p-6 border border-zinc-800">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center space-x-2">
              <GitBranch className="w-4 h-4 text-indigo-400" />
              <span>Lineage Relationship</span>
            </h2>
            
            {/* Simple visual ASCII/Box flow based on current dataset */}
            <div className="flex flex-col items-center py-4 space-y-4">
              {/* Upstream Raw */}
              <div className="px-4 py-2 bg-zinc-950 rounded-lg border border-zinc-850 text-xs font-semibold text-zinc-400">
                GCS Lake: raw/{id === 'customer_master' ? 'customers' : id === 'product_catalog' ? 'products' : 'orders'}.csv
              </div>
              <div className="h-4 w-px bg-zinc-850 relative">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
              </div>
              {/* This dataset */}
              <div className="px-5 py-2.5 bg-indigo-600/10 text-indigo-400 rounded-lg border border-indigo-500/20 text-xs font-bold ring-1 ring-indigo-500/10">
                BigQuery Table: {id}
              </div>
              <div className="h-4 w-px bg-zinc-850 relative">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-indigo-500"></div>
              </div>
              {/* Downstream Dashboard */}
              <div className="px-4 py-2 bg-zinc-950 rounded-lg border border-zinc-850 text-xs font-semibold text-zinc-400">
                Looker Studio: E-Commerce Dashboard
              </div>
            </div>
            
            <div className="text-center mt-2 border-t border-zinc-850 pt-3">
              <Link href="/lineage" className="text-indigo-400 hover:text-indigo-300 font-bold text-xs inline-flex items-center space-x-1">
                <span>View Full Lineage Graph</span>
                <span>➔</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
