import { NextResponse } from 'next/server';
import sqliteDb from '@/lib/db.js';
import { writeCloudLog } from '@/lib/gcp.js';

export async function GET() {
  try {
    const terms = sqliteDb.prepare("SELECT * FROM glossary_terms").all();
    return NextResponse.json(terms);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const { term, definition, meaning, owner, related_terms } = await request.json();
    if (!term || !definition) {
      return NextResponse.json({ error: 'Term and definition are required' }, { status: 400 });
    }

    const id = `gloss-${Math.random().toString(36).substring(7)}`;
    sqliteDb.prepare(`
      INSERT INTO glossary_terms (id, term, definition, meaning, owner, related_terms)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, term, definition, meaning || '', owner || 'Data Governance Team', JSON.stringify(related_terms || []));

    await writeCloudLog(
      'Governance Event',
      `New glossary term created: "${term}"`,
      'Success'
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
