'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, Loader2, BookOpen } from 'lucide-react';

export default function AddGlossaryTerm() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [definition, setDefinition] = useState('');
  const [meaning, setMeaning] = useState('');
  const [owner, setOwner] = useState('Data Governance Team');
  const [relatedStr, setRelatedStr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!term || !definition) {
      setError('Term and Definition are required fields.');
      return;
    }
    
    setLoading(true);
    setError('');

    try {
      const related_terms = relatedStr
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);

      const res = await fetch('/api/glossary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ term, definition, meaning, owner, related_terms })
      });

      if (res.ok) {
        setTerm('');
        setDefinition('');
        setMeaning('');
        setRelatedStr('');
        setIsOpen(false);
        router.refresh();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to submit glossary term.');
      }
    } catch (err) {
      setError('Network error: Failed to submit glossary term.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-4 py-2.5 rounded-lg transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        <span>Create Term</span>
      </button>

      {/* Modal Dialog */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-card w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl relative border border-zinc-800">
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="font-bold text-white flex items-center space-x-2">
                <BookOpen className="w-5 h-5 text-indigo-400" />
                <span>Define Glossary Term</span>
              </h3>
              <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-white transition-all cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="bg-rose-500/10 text-rose-500 border border-rose-500/20 px-4 py-2 rounded-lg text-xs font-semibold">
                  {error}
                </div>
              )}

              {/* Term Input */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Glossary Term Name</label>
                <input
                  type="text"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="e.g. Supplier, Customer Lifetime Value"
                  className="w-full bg-zinc-950 border border-zinc-850 px-3.5 py-2.5 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Steward Owner */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Steward Owner Team</label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="e.g. Finance Team, Marketing Team"
                  className="w-full bg-zinc-950 border border-zinc-850 px-3.5 py-2.5 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Business Definition */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Business Definition</label>
                <textarea
                  value={definition}
                  onChange={(e) => setDefinition(e.target.value)}
                  rows="2"
                  placeholder="Short plain description of the term..."
                  className="w-full bg-zinc-950 border border-zinc-850 px-3.5 py-2.5 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                ></textarea>
              </div>

              {/* In-depth Business Meaning */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Detailed Meaning & Pipeline Use Case</label>
                <textarea
                  value={meaning}
                  onChange={(e) => setMeaning(e.target.value)}
                  rows="3"
                  placeholder="Detailed context of what formulas apply or how tables calculate this..."
                  className="w-full bg-zinc-950 border border-zinc-850 px-3.5 py-2.5 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                ></textarea>
              </div>

              {/* Related terms CSV list */}
              <div className="space-y-1">
                <label className="text-xs text-zinc-400 font-semibold uppercase tracking-wider">Related Terms (comma separated)</label>
                <input
                  type="text"
                  value={relatedStr}
                  onChange={(e) => setRelatedStr(e.target.value)}
                  placeholder="e.g. Order, Payment"
                  className="w-full bg-zinc-950 border border-zinc-850 px-3.5 py-2.5 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-900 rounded-lg text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 rounded-lg text-xs font-bold text-white flex items-center space-x-1.5 cursor-pointer shadow shadow-indigo-600/10"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Term</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
