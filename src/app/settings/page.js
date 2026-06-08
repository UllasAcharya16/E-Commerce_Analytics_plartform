import SettingsPanel from '@/components/settings-panel.js';
import { Settings } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <Settings className="w-8 h-8 text-indigo-500" />
            <span>Platform Settings</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Simulate IAM roles, inspect Google Cloud Service Accounts, verify connectivity endpoints, and reset metadata tables.
          </p>
        </div>
      </div>

      {/* Settings Panel */}
      <SettingsPanel />
    </div>
  );
}
