import { listGcsFiles, getGcpDetails } from '@/lib/gcp.js';
import LakeExplorer from '@/components/lake-explorer.js';
import { HardDrive } from 'lucide-react';

export const revalidate = 0;

export default async function DataLakePage() {
  const gcp = await getGcpDetails();
  const files = await listGcsFiles();

  return (
    <div className="space-y-8">
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center space-x-2">
            <HardDrive className="w-8 h-8 text-indigo-500" />
            <span>Data Lake Explorer</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Simulate or query Google Cloud Storage (GCS) files. Organize ingestion formats inside raw, processed, and archive folders.
          </p>
        </div>
        <div className="flex items-center space-x-2 bg-zinc-900 border border-zinc-800 px-4 py-2 rounded-xl text-xs">
          <span className="text-zinc-500">Storage Class:</span>
          <span className="text-indigo-400 font-bold">{gcp.isConfigured ? 'Real GCS Bucket' : 'Simulated Lake (SQLite)'}</span>
        </div>
      </div>

      {/* Main Lake Explorer */}
      <LakeExplorer files={files} bucketName={gcp.bucketName} isGcp={gcp.isConfigured} />
    </div>
  );
}
