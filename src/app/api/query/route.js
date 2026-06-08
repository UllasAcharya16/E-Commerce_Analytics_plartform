import { NextResponse } from 'next/server';
import { runBigQueryQuery, writeCloudLog } from '@/lib/gcp.js';

export async function POST(request) {
  try {
    const { query } = await request.json();
    if (!query) {
      return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    const trimmedQuery = query.trim();
    if (!trimmedQuery.toUpperCase().startsWith('SELECT')) {
      await writeCloudLog(
        'Security Alert',
        `Unauthorized DDL/DML attempt blocked: ${trimmedQuery.substring(0, 50)}...`,
        'Warning'
      );
      return NextResponse.json({ 
        error: 'Security Policy Blocked: Only SELECT queries are permitted on this playground.' 
      }, { status: 403 });
    }

    const result = await runBigQueryQuery(trimmedQuery);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
