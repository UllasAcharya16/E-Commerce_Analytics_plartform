import { NextResponse } from 'next/server';
import { loadGcsToBigQuery } from '@/lib/gcp.js';

export async function POST(request) {
  try {
    const { filename, targetTable } = await request.json();
    if (!filename || !targetTable) {
      return NextResponse.json({ error: 'filename and targetTable are required' }, { status: 400 });
    }

    const result = await loadGcsToBigQuery(filename, targetTable);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
