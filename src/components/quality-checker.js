'use client';

import { useState } from 'react';
import { ShieldCheck, Play, Loader2, CheckCircle2, AlertOctagon, HelpCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function QualityChecker({ initialRules }) {
  const router = useRouter();
  const [rules, setRules] = useState(initialRules);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const runScan = async () => {
    setLoading(true);
    setMessage('');
    try {
      const res = await fetch('/api/quality', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setRules(data.rules);
        setMessage('Quality scan completed successfully. Meta-catalog scores updated.');
        router.refresh();
      } else {
        setMessage(data.error || 'Failed to complete quality checks.');
      }
    } catch (err) {
      setMessage('Failed to connect to the quality scan engine.');
    } finally {
      setLoading(false);
    }
  };

  // Calculations
  const totalPass = rules.reduce((sum, r) => sum + r.pass_count, 0);
  const totalFail = rules.reduce((sum, r) => sum + r.fail_count, 0);
  const totalChecks = totalPass + totalFail;
  const avgScore = totalChecks > 0 ? (totalPass / totalChecks) * 100 : 0;
  
  const rulesPassed = rules.filter(r => r.status === 'Passed').length;
  const coverage = (rules.length / 8) * 100; // Assuming 8 rules defined across transactional tables

  // Gauge calculations (SVG Arc)
  const radius = 50;
  const strokeWidth = 8;
  const circumference = 2 * Math.PI * radius; // 314.15
  const halfCircumference = circumference / 2; // 157.07
  const strokeDashoffset = halfCircumference - (avgScore / 100) * halfCircumference;

  return (
    <div className="space-y-8">
      {/* KPI Overviews & Gauge block */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Visual Gauge card */}
        <div className="glass-card rounded-2xl p-6 flex flex-col items-center justify-between border border-zinc-800 text-center col-span-1">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Overall Score</h3>
          
          {/* Custom SVG Semi-circle gauge */}
          <div className="relative w-36 h-20 flex items-center justify-center overflow-hidden mt-4">
            <svg className="absolute top-0 left-0 w-full h-full transform -rotate-180" viewBox="0 0 120 70">
              {/* Grey track */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke="#27272a"
                strokeWidth={strokeWidth}
                strokeDasharray={`${halfCircumference} ${circumference}`}
                strokeLinecap="round"
              />
              {/* Green score bar */}
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="transparent"
                stroke="#10b981"
                strokeWidth={strokeWidth}
                strokeDasharray={`${halfCircumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute bottom-0 text-center">
              <span className="text-2xl font-black text-white">{avgScore.toFixed(1)}%</span>
              <span className="text-[9px] text-zinc-500 font-bold uppercase block tracking-widest mt-0.5">COMPLIANCE</span>
            </div>
          </div>

          <div className="mt-4 text-[10px] text-zinc-500 font-medium">
            Weighted aggregates of passed items vs fail flags
          </div>
        </div>

        {/* Numeric stats cards */}
        <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Pass Rate</span>
            <div className="mt-4">
              <h3 className="text-3xl font-black text-emerald-400">{avgScore.toFixed(1)}%</h3>
              <span className="text-[10px] text-zinc-500 font-medium mt-1 block">
                {totalPass.toLocaleString()} checks succeeded
              </span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Fail Rate</span>
            <div className="mt-4">
              <h3 className="text-3xl font-black text-rose-500">{((totalFail / totalChecks) * 100).toFixed(1)}%</h3>
              <span className="text-[10px] text-zinc-500 font-medium mt-1 block">
                {totalFail.toLocaleString()} alerts triggered
              </span>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 flex flex-col justify-between">
            <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Rule Coverage</span>
            <div className="mt-4">
              <h3 className="text-3xl font-black text-indigo-400">{coverage.toFixed(0)}%</h3>
              <span className="text-[10px] text-zinc-500 font-medium mt-1 block">
                {rulesPassed}/{rules.length} Active assertions pass
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Trigger button & logs block */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-zinc-900/40 p-4 rounded-xl border border-zinc-800">
        <div className="text-xs font-semibold text-zinc-400">
          {message ? (
            <span className="text-indigo-400 font-bold">{message}</span>
          ) : (
            <span>Constraint scans verify datatypes, unique IDs, and null fields.</span>
          )}
        </div>
        <button
          onClick={runScan}
          disabled={loading}
          className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-600/50 text-white font-bold text-sm px-5 py-2.5 rounded-lg transition-all shadow shadow-indigo-600/10 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          <span>Execute Quality Scan</span>
        </button>
      </div>

      {/* Rules list grid */}
      <div className="glass-card rounded-2xl border border-zinc-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800">
          <h2 className="text-sm font-bold text-white uppercase tracking-wider">Active Quality Assertions</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950/80 text-zinc-400 text-xs font-semibold uppercase border-b border-zinc-850">
              <tr>
                <th className="px-6 py-4">Rule Name</th>
                <th className="px-6 py-4">Dataset ID</th>
                <th className="px-6 py-4">Target Column</th>
                <th className="px-6 py-4">Constraint Value</th>
                <th className="px-6 py-4 text-center">Assertions</th>
                <th className="px-6 py-4 text-center">Alerts</th>
                <th className="px-6 py-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-850">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-zinc-900/40 transition-colors">
                  <td className="px-6 py-4 font-bold text-white">{rule.rule_name}</td>
                  <td className="px-6 py-4 text-xs font-semibold text-indigo-400">{rule.dataset_id}</td>
                  <td className="px-6 py-4 font-mono text-xs text-zinc-400">{rule.column_name}</td>
                  <td className="px-6 py-4 font-mono text-xs text-zinc-500">{rule.rule_value}</td>
                  <td className="px-6 py-4 text-center text-zinc-300 font-semibold">{rule.pass_count.toLocaleString()}</td>
                  <td className={`px-6 py-4 text-center font-bold ${
                    rule.fail_count > 0 ? 'text-rose-500 font-bold' : 'text-zinc-500'
                  }`}>
                    {rule.fail_count.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${
                      rule.status === 'Passed'
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-rose-500/10 text-rose-500 animate-pulse'
                    }`}>
                      {rule.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
