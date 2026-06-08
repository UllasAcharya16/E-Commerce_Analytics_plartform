'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Folder, FileText, UploadCloud, Play, 
  CheckCircle, AlertTriangle, Download, ArrowRight, Loader2 
} from 'lucide-react';

export default function LakeExplorer({ files, bucketName, isGcp }) {
  const router = useRouter();
  const [activeFolder, setActiveFolder] = useState('raw');
  const [ingesting, setIngesting] = useState({});
  const [messages, setMessages] = useState({});

  const filteredFiles = files.filter(f => f.folder === activeFolder);

  const triggerIngest = async (filepath, targetTable) => {
    setIngesting(prev => ({ ...prev, [filepath]: true }));
    setMessages(prev => ({ ...prev, [filepath]: null }));

    try {
      const res = await fetch('/api/load-gcs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: filepath, targetTable })
      });
      const data = await res.json();
      
      if (res.ok) {
        setMessages(prev => ({ 
          ...prev, 
          [filepath]: { type: 'success', text: data.message || 'Successfully loaded into BigQuery!' } 
        }));
        router.refresh();
      } else {
        setMessages(prev => ({ 
          ...prev, 
          [filepath]: { type: 'error', text: data.error || 'Failed to trigger ingestion pipeline.' } 
        }));
      }
    } catch (err) {
      setMessages(prev => ({ 
        ...prev, 
        [filepath]: { type: 'error', text: 'Network error occurred during pipeline run.' } 
      }));
    } finally {
      setIngesting(prev => ({ ...prev, [filepath]: false }));
    }
  };

  const getTargetTable = (filepath) => {
    if (filepath.includes('customer')) return 'customers';
    if (filepath.includes('product')) return 'products';
    if (filepath.includes('order')) return 'orders';
    return 'unknown';
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-6">
      {/* Folder Navigation Tabs */}
      <div className="flex space-x-4 border-b border-zinc-800 pb-px">
        {['raw', 'processed', 'archive'].map((folder) => (
          <button
            key={folder}
            onClick={() => setActiveFolder(folder)}
            className={`flex items-center space-x-2 px-4 py-2 border-b-2 font-bold text-sm tracking-wider uppercase transition-all cursor-pointer ${
              activeFolder === folder
                ? 'border-indigo-500 text-indigo-400 font-extrabold'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Folder className="w-4 h-4" />
            <span>{folder}/</span>
          </button>
        ))}
      </div>

      {/* Connection Wizard Alert Banner */}
      {!isGcp && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex items-start space-x-3 text-xs leading-normal">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-bold text-white uppercase tracking-wider">Simulated Cloud Data Lake</h4>
            <p className="text-zinc-400">
              The platform is running in offline replica mode. Ingestion triggers will execute local transfers to SQLite tables and write standard audit trails. Configure GCS credentials in Settings to link real storage.
            </p>
          </div>
        </div>
      )}

      {/* Files Directory List */}
      <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950/20">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Bucket: gs://{bucketName}/{activeFolder}/</h3>
          <span className="text-[10px] text-zinc-500 font-semibold">{filteredFiles.length} Object(s) Listed</span>
        </div>
        
        <div className="divide-y divide-zinc-850">
          {filteredFiles.map((file) => {
            const targetTable = getTargetTable(file.path);
            const msg = messages[file.path];
            const isLoadable = activeFolder === 'raw' && targetTable !== 'unknown';

            return (
              <div key={file.id} className="p-6 hover:bg-zinc-900/10 transition-all">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  {/* File Metadata */}
                  <div className="flex items-center space-x-3.5">
                    <div className="p-3 bg-zinc-950 border border-zinc-850 text-indigo-400 rounded-xl">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">{file.path.split('/').pop()}</h4>
                      <div className="flex items-center space-x-3 text-[10px] text-zinc-500 mt-1 font-semibold">
                        <span>SIZE: {formatBytes(file.file_size_bytes)}</span>
                        <span>•</span>
                        <span>ROWS: {file.row_count}</span>
                        <span>•</span>
                        <span>MODIFIED: {new Date(file.uploaded_at).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center space-x-3 shrink-0">
                    <a
                      href={`/csv-lake/${file.path.split('/').pop()}`}
                      download
                      className="flex items-center space-x-1.5 border border-zinc-800 hover:bg-zinc-900 text-zinc-400 hover:text-white font-bold text-xs px-3.5 py-2 rounded-lg transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </a>

                    {isLoadable && (
                      <button
                        onClick={() => triggerIngest(file.path, targetTable)}
                        disabled={ingesting[file.path]}
                        className="flex items-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-white font-bold text-xs px-4 py-2 rounded-lg transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                      >
                        {ingesting[file.path] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        <span>Load Table</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Pipeline logs messages */}
                {msg && (
                  <div className={`mt-4 p-3 rounded-lg border text-xs flex items-center space-x-2 ${
                    msg.type === 'success' 
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                      : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                  }`}>
                    {msg.type === 'success' ? (
                      <CheckCircle className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span className="font-semibold">{msg.text}</span>
                  </div>
                )}
              </div>
            );
          })}
          {filteredFiles.length === 0 && (
            <div className="py-16 text-center text-zinc-500 text-sm italic">
              No files archived in this folder hierarchy.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
