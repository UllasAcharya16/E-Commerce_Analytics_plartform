import LineageGraph from '@/components/lineage-graph.js';
import { GitBranch } from 'lucide-react';

export default function DataLineagePage() {
  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <GitBranch className="w-8 h-8 text-indigo-500" />
            <span>Data Lineage Graph</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Track data flow from GCS CSV sources, through BigQuery processing, views, forecasting, and Looker dashboards.
          </p>
        </div>
      </div>

      {/* Lineage Graph */}
      <LineageGraph />
    </div>
  );
}
