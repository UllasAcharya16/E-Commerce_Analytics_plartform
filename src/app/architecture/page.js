import { Compass, Database, HardDrive, Cpu, BarChart3, Brain, ArrowDown } from 'lucide-react';

export default function ArchitecturePage() {
  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <Compass className="w-8 h-8 text-indigo-500" />
            <span>Platform Data Architecture</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Visual pipeline flowchart. Trace transactional checkouts data ingestion from Landing Data Lakes to BigQuery, analytical transformations, and consumer dashboards.
          </p>
        </div>
      </div>

      {/* SVG Pipeline Graph */}
      <div className="glass-card rounded-2xl p-8 border border-zinc-800 flex flex-col items-center justify-center overflow-x-auto min-h-[500px]">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-8 text-center">
          CommerceFlow Enterprise Pipeline Data Flow
        </h3>

        {/* Vertical Pipeline Flowchart */}
        <div className="flex flex-col items-center w-[600px] text-center space-y-6">
          {/* Step 1: Landing Ingestion GCS */}
          <div className="flex items-center space-x-4 bg-zinc-950 p-4 rounded-xl border border-zinc-850 w-full hover:border-zinc-700 transition-all">
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-lg">
              <HardDrive className="w-6 h-6" />
            </div>
            <div className="text-left flex-1">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Step 1: Landing Data Lake (GCS)</h4>
              <p className="text-zinc-400 text-[11px] mt-0.5 font-normal">Daily transactional exports stored as gs://ecommerce-data-lake/raw/orders.csv</p>
            </div>
          </div>

          <ArrowDown className="w-5 h-5 text-indigo-500" />

          {/* Step 2: Ingestion & Raw Database */}
          <div className="flex items-center space-x-4 bg-zinc-950 p-4 rounded-xl border border-zinc-850 w-full hover:border-zinc-700 transition-all">
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg">
              <Database className="w-6 h-6" />
            </div>
            <div className="text-left flex-1">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Step 2: Raw Warehouse Ingestion (BigQuery)</h4>
              <p className="text-zinc-400 text-[11px] mt-0.5 font-normal">Dataplex Auto-loads schemas. BigQuery hosts raw replica tables (ecommerce.raw_orders)</p>
            </div>
          </div>

          <ArrowDown className="w-5 h-5 text-indigo-500" />

          {/* Step 3: Transformation / dbt layer */}
          <div className="flex items-center space-x-4 bg-zinc-950 p-4 rounded-xl border border-zinc-850 w-full hover:border-zinc-700 transition-all">
            <div className="p-3 bg-purple-500/10 text-purple-400 rounded-lg">
              <Cpu className="w-6 h-6" />
            </div>
            <div className="text-left flex-1">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Step 3: Analytical Modeling & Transformations (dbt/SQL)</h4>
              <p className="text-zinc-400 text-[11px] mt-0.5 font-normal">Joins raw orders with products pricing, maps glossary rules, and updates quality score metrics</p>
            </div>
          </div>

          <ArrowDown className="w-5 h-5 text-indigo-500" />

          {/* Step 4: Consumers (BI and ML splits) */}
          <div className="grid grid-cols-2 gap-6 w-full">
            {/* Looker dashboard */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 hover:border-zinc-700 transition-all text-center flex flex-col items-center justify-center">
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-lg mb-2 w-fit">
                <BarChart3 className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Looker Studio</h4>
              <p className="text-zinc-500 text-[10px] mt-1 font-medium">Monthly revenue curves & KPI report dashboard</p>
            </div>

            {/* BQML Prediction */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 hover:border-zinc-700 transition-all text-center flex flex-col items-center justify-center">
              <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg mb-2 w-fit">
                <Brain className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">BigQuery ML</h4>
              <p className="text-zinc-500 text-[10px] mt-1 font-medium">Sales Predictions Regression models forecasting</p>
            </div>
          </div>
        </div>
      </div>

      {/* Core Architectural best practices checklist */}
      <div className="glass-card rounded-2xl p-6 border border-zinc-800">
        <h2 className="text-md font-bold text-white uppercase tracking-wider mb-4">Pipeline Design Highlights</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs leading-relaxed text-zinc-400">
          <div className="space-y-1">
            <h4 className="font-bold text-white">1. Decoupled Compute & Storage</h4>
            <p className="font-normal">Storing multi-TB raw transaction logs in GCS objects reduces costs. Ingesting tables only when queried optimizes processing overheads.</p>
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-white">2. Auto Metadata Indexing</h4>
            <p className="font-normal">Dataplex automatically catalogues schemas of tables, tracking modifications histories, data stewardship, and policy tags assignments.</p>
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-white">3. Masked Column Compliance</h4>
            <p className="font-normal">Column-Level security policies (Confidential tags) are enforced dynamically at the database query layer, shielding customer emails and PII fields.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
