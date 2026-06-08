import sqliteDb from '@/lib/db.js';
import { Shield, ShieldAlert, CheckCircle, Lock, AlertTriangle } from 'lucide-react';

export const revalidate = 0;

export default async function GovernanceCenterPage() {
  // 1. Fetch all datasets to scan schemas and extract fields metadata
  let datasets = [];
  let sensitiveFields = [];
  let classificationCounts = { Public: 0, Internal: 0, Confidential: 0, Restricted: 0 };

  try {
    datasets = sqliteDb.prepare("SELECT * FROM datasets").all();
    
    datasets.forEach(dataset => {
      const fields = JSON.parse(dataset.schema_fields);
      fields.forEach(field => {
        // Increment classification count
        const cls = field.classification || 'Public';
        classificationCounts[cls] = (classificationCounts[cls] || 0) + 1;

        // If field is Confidential or Restricted, add to sensitive fields list
        if (cls === 'Confidential' || cls === 'Restricted') {
          sensitiveFields.push({
            datasetId: dataset.id,
            datasetName: dataset.name,
            columnName: field.name,
            type: field.type,
            classification: cls,
            owner: dataset.owner,
            description: field.description
          });
        }
      });
    });
  } catch (err) {
    console.error("Failed to query catalog datasets:", err);
  }

  // 2. Fetch recent governance logs
  let governanceLogs = [];
  try {
    governanceLogs = sqliteDb.prepare(`
      SELECT * FROM audit_logs 
      WHERE category = 'Governance' OR category = 'Security Alert'
      ORDER BY timestamp DESC 
      LIMIT 5
    `).all();
  } catch (err) {
    console.error("Failed to query governance logs:", err);
  }

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <Shield className="w-8 h-8 text-indigo-500" />
            <span>Governance Center</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Map security policy tag classifications, monitor columns masking, and inspect data access logs.
          </p>
        </div>
      </div>

      {/* Classification counts grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Public */}
        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Public Fields</span>
          <h3 className="text-3xl font-black text-emerald-400 mt-2">{classificationCounts.Public}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">Free access, no mask tags</p>
        </div>

        {/* Internal */}
        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Internal Fields</span>
          <h3 className="text-3xl font-black text-blue-400 mt-2">{classificationCounts.Internal}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">Internal team queries only</p>
        </div>

        {/* Confidential */}
        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Confidential Fields</span>
          <h3 className="text-3xl font-black text-amber-500 mt-2">{classificationCounts.Confidential}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">PII data (Masked for Interns)</p>
        </div>

        {/* Restricted */}
        <div className="glass-card rounded-2xl p-5 border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Restricted Fields</span>
          <h3 className="text-3xl font-black text-rose-500 mt-2">{classificationCounts.Restricted}</h3>
          <p className="text-[10px] text-zinc-500 font-medium mt-1">PCI compliance, strict access</p>
        </div>
      </div>

      {/* Detailed Sensitive fields and logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Sensitive fields dictionary */}
        <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden lg:col-span-2">
          <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/20">
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">PII & Sensitive Columns Index</h2>
            <span className="text-xs text-zinc-500 font-semibold">{sensitiveFields.length} Flags Detected</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
                <tr>
                  <th className="px-6 py-4">Dataset</th>
                  <th className="px-6 py-4">Column Name</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4">Policy Tag</th>
                  <th className="px-6 py-4">Owner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {sensitiveFields.map((field, idx) => (
                  <tr key={idx} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">{field.datasetName}</td>
                    <td className="px-6 py-4 font-mono text-xs text-zinc-300 font-bold">{field.columnName}</td>
                    <td className="px-6 py-4 font-mono text-xs text-indigo-400">{field.type}</td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                        field.classification === 'Confidential'
                          ? 'bg-amber-500/10 text-amber-400'
                          : 'bg-rose-500/10 text-rose-500 animate-pulse'
                      }`}>
                        {field.classification}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-400">{field.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Security & compliance audits */}
        <div className="glass-card rounded-2xl p-6 border border-zinc-800 h-fit space-y-6">
          <div>
            <h2 className="text-sm font-bold text-white uppercase tracking-wider mb-4 flex items-center space-x-2">
              <ShieldAlert className="w-4.5 h-4.5 text-indigo-400" />
              <span>Policy Audit Logs</span>
            </h2>
            <div className="space-y-4">
              {governanceLogs.map((log) => {
                const date = new Date(log.timestamp);
                return (
                  <div key={log.id} className="border-b border-zinc-850 pb-3 last:border-0 last:pb-0 text-xs">
                    <div className="flex justify-between items-start">
                      <p className="font-bold text-zinc-300 leading-normal">{log.event}</p>
                      <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                        log.status === 'Success' 
                          ? 'bg-emerald-500/10 text-emerald-400' 
                          : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {log.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-2 font-semibold">
                      <span>{log.category.toUpperCase()}</span>
                      <span>{date.toLocaleDateString()} {date.toLocaleTimeString()}</span>
                    </div>
                  </div>
                );
              })}
              {governanceLogs.length === 0 && (
                <p className="text-zinc-500 text-xs italic py-4 text-center">No compliance audit logs recorded.</p>
              )}
            </div>
          </div>

          <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 text-xs space-y-2">
            <h4 className="font-bold text-white flex items-center space-x-1">
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Column Masking Status</span>
            </h4>
            <p className="text-zinc-500 leading-normal font-medium">
              Sensitive fields tagged with <b>Confidential</b> (like customers.email) are automatically masked for Analyst and Intern roles to satisfy HIPAA & GDPR compliance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
