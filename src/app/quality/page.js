import sqliteDb from '@/lib/db.js';
import QualityChecker from '@/components/quality-checker.js';
import { ShieldCheck } from 'lucide-react';

export const revalidate = 0;

export default async function DataQualityPage() {
  // Fetch initial rules from SQLite
  let rules = [];
  try {
    rules = sqliteDb.prepare("SELECT * FROM quality_rules").all();
  } catch (err) {
    console.error("Failed to query quality rules:", err);
  }

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <ShieldCheck className="w-8 h-8 text-indigo-500" />
            <span>Data Quality Framework</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Validate column constraints, monitor null parameters, unique indexes, and audit fail flags.
          </p>
        </div>
      </div>

      {/* Main Checker Panel */}
      <QualityChecker initialRules={rules} />
    </div>
  );
}
