'use client';

import { useState, useEffect } from 'react';
import { 
  Cloud, CloudOff, RefreshCw, Key, Shield, 
  Database, Loader2, CheckCircle2, AlertOctagon 
} from 'lucide-react';

export default function SettingsPanel() {
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [dbMessage, setDbMessage] = useState('');
  const [gcpDetails, setGcpDetails] = useState({
    isConfigured: false,
    projectId: 'commerceflow',
    datasetName: 'ecommerce',
    bucketName: 'ecommerce-data-lake',
    errorReason: '',
    bigQueryStatus: 'Unchecked',
    storageStatus: 'Unchecked'
  });

  const [activeRole, setActiveRole] = useState('Admin');

  useEffect(() => {
    // Read simulated role from localStorage on mount
    const savedRole = localStorage.getItem('commerceflow_role');
    if (savedRole) {
      setActiveRole(savedRole);
    }
    fetchConnection();
  }, []);

  const fetchConnection = async () => {
    setTesting(true);
    try {
      const res = await fetch('/api/setup');
      if (res.ok) {
        const data = await res.json();
        setGcpDetails(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTesting(false);
    }
  };

  const changeRole = (role) => {
    setActiveRole(role);
    localStorage.setItem('commerceflow_role', role);
    // Reload page to propagate changes to other views
    window.location.reload();
  };

  const handleReseed = async () => {
    if (!confirm('Are you sure you want to reset and reseed the CommerceFlow SQLite database? All custom glossary terms and logs will be reset.')) {
      return;
    }
    setLoading(true);
    setDbMessage('');
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setDbMessage('Database reset successfully. Schema and e-commerce records reseeded.');
      } else {
        setDbMessage(data.error || 'Failed to reseed database.');
      }
    } catch (err) {
      setDbMessage('A network error occurred while resetting the database.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Split grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Role Simulator and DB Reset */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Simulated Roles Selector */}
          <div className="glass-card rounded-2xl p-6 border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2 pb-3 border-b border-zinc-850">
              <Shield className="w-4.5 h-4.5 text-indigo-400" />
              <span>Identity & Access Simulator (IAM Roles)</span>
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Toggle the simulated active IAM identity role. This alters column-level security restrictions and details access logs in real-time.
            </p>
            <div className="grid grid-cols-3 gap-4 pt-2">
              {['Admin', 'Analyst', 'Intern'].map((role) => (
                <button
                  key={role}
                  onClick={() => changeRole(role)}
                  className={`py-3.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    activeRole === role
                      ? 'bg-indigo-600 border-indigo-500 text-white shadow shadow-indigo-600/10'
                      : 'bg-zinc-950/40 border-zinc-850 text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {role} Mode
                </button>
              ))}
            </div>
            
            {/* Visual warning */}
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 text-xs text-zinc-500 leading-relaxed">
              <span className="font-bold text-white block mb-1">Masking rules active:</span>
              {activeRole === 'Admin' && 'Admin Mode: Has unrestricted Fine-Grained Reader rights. All PII and credit tokens are fully visible.'}
              {activeRole === 'Analyst' && 'Analyst Mode: Confidential data fields (email) are masked. Restricted columns are fully hidden.'}
              {activeRole === 'Intern' && 'Intern Mode: Emails are masked as "••••••••". restricted card tokens trigger ACCESS_DENIED flags and generate compliance alert audits.'}
            </div>
          </div>

          {/* SQLite Database reset panel */}
          <div className="glass-card rounded-2xl p-6 border border-zinc-800 space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center space-x-2 pb-3 border-b border-zinc-850">
              <Database className="w-4.5 h-4.5 text-indigo-400" />
              <span>SQLite Metadata Storage Management</span>
            </h3>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Rebuild the local relational tables structure. This deletes custom logs, resets quality scores, and restores the 100 customer, 50 product, and 500 order records to default values.
            </p>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-2">
              <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">File: data/commerceflow.db</span>
              <button
                onClick={handleReseed}
                disabled={loading}
                className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-white font-bold text-xs px-4 py-2.5 rounded-lg transition-all cursor-pointer shadow shadow-indigo-600/10"
              >
                {loading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Reset SQLite Database</span>
              </button>
            </div>

            {dbMessage && (
              <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg text-xs font-semibold">
                {dbMessage}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: GCP Connection Wizard */}
        <div className="glass-card rounded-2xl p-6 border border-zinc-800 h-fit space-y-6">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider pb-3 border-b border-zinc-850">
            Google Cloud Platform Setup
          </h3>
          
          <div className="space-y-4 text-xs">
            {/* Project ID */}
            <div className="flex justify-between items-center py-2 border-b border-zinc-850">
              <span className="text-zinc-500">GCP Project ID:</span>
              <span className="text-white font-semibold font-mono">{gcpDetails.projectId}</span>
            </div>

            {/* Dataset */}
            <div className="flex justify-between items-center py-2 border-b border-zinc-850">
              <span className="text-zinc-500">BigQuery Dataset:</span>
              <span className="text-white font-semibold font-mono">{gcpDetails.datasetName}</span>
            </div>

            {/* Bucket */}
            <div className="flex justify-between items-center py-2 border-b border-zinc-850">
              <span className="text-zinc-500">GCS Bucket Name:</span>
              <span className="text-white font-semibold font-mono">{gcpDetails.bucketName}</span>
            </div>

            {/* BQ Status */}
            <div className="flex justify-between items-center py-2 border-b border-zinc-850">
              <span className="text-zinc-500">BigQuery Client:</span>
              <span className={`font-bold uppercase tracking-wider text-[10px] ${
                gcpDetails.isConfigured ? 'text-emerald-400' : 'text-amber-500'
              }`}>{gcpDetails.bigQueryStatus}</span>
            </div>

            {/* GCS Status */}
            <div className="flex justify-between items-center py-2">
              <span className="text-zinc-500">Storage API:</span>
              <span className={`font-bold uppercase tracking-wider text-[10px] ${
                gcpDetails.isConfigured ? 'text-emerald-400' : 'text-amber-500'
              }`}>{gcpDetails.storageStatus}</span>
            </div>
          </div>

          {/* Test button */}
          <button
            onClick={fetchConnection}
            disabled={testing}
            className="w-full flex items-center justify-center space-x-1.5 border border-zinc-800 hover:bg-zinc-900 text-zinc-400 hover:text-white font-bold text-xs py-2.5 rounded-lg transition-all cursor-pointer"
          >
            {testing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>Test Connection Status</span>
          </button>

          {/* Setup Help instructions */}
          {!gcpDetails.isConfigured && (
            <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-855 text-xs text-zinc-500 space-y-2 leading-relaxed font-medium">
              <span className="font-bold text-white flex items-center space-x-1">
                <Key className="w-3.5 h-3.5 text-indigo-400" />
                <span>Onboarding Steps</span>
              </span>
              <ol className="list-decimal pl-4 space-y-1">
                <li>Install the Google Cloud SDK (gcloud CLI) on your local machine.</li>
                <li>Run the authentication command in your terminal:</li>
                <li className="font-mono text-[10px] bg-zinc-900 border border-zinc-800 p-1.5 rounded my-1 select-all text-indigo-400 block font-bold">gcloud auth application-default login</li>
                <li>Set environment variables in .env.local:</li>
                <ul className="list-disc pl-4 mt-1 font-mono text-[10px] text-zinc-400 space-y-0.5">
                  <li>GOOGLE_CLOUD_PROJECT_ID</li>
                  <li>BIGQUERY_DATASET</li>
                  <li>GCS_BUCKET_NAME</li>
                </ul>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
