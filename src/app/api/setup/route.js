import { NextResponse } from 'next/server';
import { getGcpDetails } from '@/lib/gcp.js';

export async function GET() {
  try {
    const details = await getGcpDetails(true); // Force refresh GCP client connection checks
    return NextResponse.json(details);
  } catch (error) {
    return NextResponse.json({ 
      isConfigured: false, 
      projectId: 'error', 
      errorReason: error.message,
      bigQueryStatus: 'Error',
      storageStatus: 'Error',
      loggingStatus: 'Error'
    }, { status: 500 });
  }
}
