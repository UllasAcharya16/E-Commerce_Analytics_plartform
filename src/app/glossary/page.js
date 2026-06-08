import sqliteDb from '@/lib/db.js';
import SearchFilter from '@/components/search-filter.js';
import AddGlossaryTerm from '@/components/add-glossary-term.js';
import { BookOpen, User, GitCommit, FileText } from 'lucide-react';

export const revalidate = 0;

export default async function GlossaryPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const search = resolvedParams.search || '';

  // Fetch terms from SQLite
  let query = "SELECT * FROM glossary_terms WHERE 1=1";
  const params = {};
  if (search) {
    query += " AND (term LIKE :search OR definition LIKE :search OR meaning LIKE :search)";
    params.search = `%${search}%`;
  }
  query += " ORDER BY term ASC";

  let terms = [];
  try {
    terms = sqliteDb.prepare(query).all(params);
  } catch (err) {
    console.error("Failed to query glossary terms:", err);
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Business Glossary</h1>
          <p className="text-zinc-400 text-sm mt-1">
            Establish a common business language and define data owners, formulas, and terminology rules.
          </p>
        </div>
        <AddGlossaryTerm />
      </div>

      {/* Search Filter */}
      <SearchFilter placeholder="Search terms by name, definition, or formulas..." />

      {/* Terms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {terms.map((term) => {
          let related = [];
          try {
            related = JSON.parse(term.related_terms);
          } catch (e) {
            related = [];
          }

          return (
            <div key={term.id} className="glass-card rounded-2xl p-6 flex flex-col justify-between border border-zinc-800 hover:border-zinc-750 transition-all">
              <div className="space-y-4">
                {/* Title and Owner */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                      <BookOpen className="w-4.5 h-4.5" />
                    </div>
                    <h3 className="text-lg font-bold text-white tracking-tight">{term.term}</h3>
                  </div>
                  <div className="flex items-center space-x-1.5 text-xs text-zinc-500 font-semibold bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-lg">
                    <User className="w-3.5 h-3.5 text-zinc-500" />
                    <span>{term.owner}</span>
                  </div>
                </div>

                {/* Definition */}
                <div>
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block mb-1">Business Definition</span>
                  <p className="text-zinc-300 text-sm leading-relaxed">{term.definition}</p>
                </div>

                {/* In-depth Meaning */}
                {term.meaning && (
                  <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850">
                    <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider flex items-center space-x-1.5 mb-1.5">
                      <FileText className="w-3 h-3" />
                      <span>Pipeline Calculation & Logic</span>
                    </span>
                    <p className="text-zinc-400 text-xs leading-relaxed font-normal">{term.meaning}</p>
                  </div>
                )}
              </div>

              {/* Related terms footer */}
              {related.length > 0 && (
                <div className="mt-6 pt-4 border-t border-zinc-850 flex items-center space-x-2">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider flex items-center space-x-1">
                    <GitCommit className="w-3 h-3 text-zinc-600" />
                    <span>Related:</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {related.map(r => (
                      <span key={r} className="text-[10px] bg-zinc-900 border border-zinc-800 text-zinc-400 px-2 py-0.5 rounded font-bold">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {terms.length === 0 && (
          <div className="col-span-full py-16 text-center text-zinc-500 text-sm border border-dashed border-zinc-800 rounded-2xl glass-card">
            No glossary definitions found for this filter query.
          </div>
        )}
      </div>
    </div>
  );
}
