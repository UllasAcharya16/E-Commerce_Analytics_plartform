import sqliteDb from '@/lib/db.js';
import { Activity, AlertOctagon, CheckCircle2, ShieldAlert, Heart, RefreshCw } from 'lucide-react';

export const revalidate = 0;

export default async function MonitoringPage() {
  let logs = [];
  let stats = {
    total: 0,
    success: 0,
    warning: 0,
    failed: 0,
  };

  try {
    logs = sqliteDb.prepare("SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100").all();
    
    // Aggregate logs
    stats.total = logs.length;
    stats.success = logs.filter(l => l.status === 'Success').length;
    stats.warning = logs.filter(l => l.status === 'Warning').length;
    stats.failed = logs.filter(l => l.status === 'Failed').length;
  } catch (err) {
    console.error("Failed to query audit logs:", err);
  }

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <Activity className="w-8 h-8 text-indigo-500" />
            <span>Monitoring Console</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Track pipeline runs, SQL queries, schema governance actions, and system anomalies in GCP Cloud Logging.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-xs text-white">
          <span className="text-zinc-500 font-semibold">Service Log Status:</span>
          <span className="text-emerald-400 font-bold flex items-center gap-1">
            <Heart className="w-3.5 h-3.5 fill-emerald-500 text-emerald-500 animate-pulse" />
            <span>Healthy</span>
          </span>
        </div>
      </div>

      {/* Health Counter metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Total Recorded Logs</span>
          <h3 className="text-3xl font-black text-white mt-2">{stats.total}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">Audit logs capacity limits apply</p>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Success Operations</span>
          <h3 className="text-3xl font-black text-emerald-400 mt-2">{stats.success}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">Normal execution logs</p>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Active Warnings</span>
          <h3 className="text-3xl font-black text-amber-500 mt-2">{stats.warning}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">Non-critical constraints fails</p>
        </div>

        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">System Failures</span>
          <h3 className="text-3xl font-black text-rose-500 mt-2">{stats.failed}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">Blocked queries / pipeline faults</p>
        </div>
      </div>

      {/* Split section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Audit Logs Grid */}
        <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-2">
          <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/20">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">Cloud Logging Event Stream</h2>
            <span className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-400 font-bold px-2 py-0.5 rounded flex items-center gap-1 uppercase">
              <RefreshCw className="w-3 h-3 text-indigo-400" />
              <span>Real-Time Stream</span>
            </span>
          </div>

          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-950/80 text-zinc-400 text-[10px] font-bold uppercase border-b border-zinc-850 sticky top-0">
                <tr>
                  <th className="px-6 py-3.5">Timestamp</th>
                  <th className="px-6 py-3.5">Category</th>
                  <th className="px-6 py-3.5">Event details</th>
                  <th className="px-6 py-3.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {logs.map((log) => {
                  const date = new Date(log.timestamp);
                  return (
                    <tr key={log.id} className="hover:bg-zinc-900/30 transition-colors">
                      <td className="px-6 py-4 text-zinc-500 font-medium whitespace-nowrap">
                        {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] bg-zinc-900 border border-zinc-850 text-zinc-400 font-bold px-2.5 py-0.5 rounded-full uppercase">
                          {log.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-zinc-300 max-w-sm truncate font-medium">{log.event}</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                          log.status === 'Success'
                            ? 'bg-emerald-500/10 text-emerald-400'
                            : log.status === 'Warning'
                            ? 'bg-amber-500/10 text-amber-400'
                            : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Alert Center */}
        <div className="glass-card rounded-2xl p-6 border border-zinc-800 h-fit space-y-6">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center space-x-2">
            <AlertOctagon className="w-5 h-5 text-indigo-400" />
            <span>Anomaly Alert Center</span>
          </h2>
          <div className="space-y-4">
            {/* Warning block 1 */}
            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl space-y-2 text-xs leading-normal">
              <div className="flex items-center justify-between font-bold text-white uppercase">
                <span className="flex items-center space-x-1.5 text-amber-400">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Quality Warning</span>
                </span>
                <span>rule-004</span>
              </div>
              <p className="text-zinc-400">
                Rule check failed on <b>sales_transactions.amount &gt; 0</b> (2 records flagged). Investigate transaction database orders items check.
              </p>
            </div>

            {/* Warning block 2 */}
            <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-xl space-y-2 text-xs leading-normal">
              <div className="flex items-center justify-between font-bold text-white uppercase">
                <span className="flex items-center space-x-1.5 text-indigo-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Scheduled Sync</span>
                </span>
                <span>SYS-SYNC</span>
              </div>
              <p className="text-zinc-400">
                Data Lake storage buckets synchronized. No missing partition files detected in raw files explorer path.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
