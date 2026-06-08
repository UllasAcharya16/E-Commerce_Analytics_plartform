import { NextResponse } from 'next/server';
import { seedDatabase } from '@/lib/seed.js';
import { writeCloudLog } from '@/lib/gcp.js';

export async function POST() {
  try {
    seedDatabase();
    await writeCloudLog('System', 'Platform database reset and reseeded successfully', 'Success');
    return NextResponse.json({ success: true, message: 'Database successfully reseeded.' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
