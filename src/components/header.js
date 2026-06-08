'use client';

import { useState, useEffect } from 'react';
import { Bell, Cloud, CloudOff, Info, User, HelpCircle } from 'lucide-react';
import Link from 'next/link';

export default function Header() {
  const [cloudStatus, setCloudStatus] = useState({
    isConfigured: false,
    projectId: 'commerceflow',
    bigQueryStatus: 'Checking...',
  });
  const [notifications, setNotifications] = useState([
    { id: 1, text: "Data quality checks completed. 1 warning detected.", time: "10m ago" },
    { id: 2, text: "customers.csv successfully loaded into raw storage.", time: "1h ago" }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const res = await fetch('/api/setup');
        if (res.ok) {
          const data = await res.json();
          setCloudStatus(data);
        }
      } catch (err) {
        console.error("Failed to query GCP connection status:", err);
      }
    };
    checkConnection();
  }, []);

  return (
    <header className="h-16 border-b border-zinc-800 bg-zinc-950/70 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-40">
      {/* Page Context and Cloud Status */}
      <div className="flex items-center space-x-6">
        <h2 className="text-zinc-400 font-medium text-sm hidden md:block">CommerceFlow Admin Portal</h2>
        
        {/* Connection Status Badge */}
        <Link href="/settings">
          <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold border ${
            cloudStatus.isConfigured 
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
          } cursor-pointer transition-all hover:bg-zinc-900`}>
            {cloudStatus.isConfigured ? (
              <>
                <Cloud className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
                <span>GCP Connected ({cloudStatus.projectId})</span>
              </>
            ) : (
              <>
                <CloudOff className="w-3.5 h-3.5 text-amber-400" />
                <span>Local Mode (SQLite Fallback)</span>
              </>
            )}
          </div>
        </Link>
      </div>

      {/* User settings & notifications */}
      <div className="flex items-center space-x-4">
        {/* Learning quick link */}
        <Link href="/learning" className="text-zinc-500 hover:text-zinc-200 transition-colors">
          <HelpCircle className="w-5 h-5" />
        </Link>

        {/* Notifications Hub */}
        <div className="relative">
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-1.5 rounded-full hover:bg-zinc-900 text-zinc-400 hover:text-white transition-all relative"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-indigo-500"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 glass-card rounded-xl shadow-2xl p-4 z-50 text-sm">
              <h3 className="font-bold text-white mb-2 flex items-center justify-between">
                <span>Alert Center</span>
                <span className="text-[10px] bg-indigo-600 px-1.5 py-0.5 rounded text-white uppercase font-bold">2 New</span>
              </h3>
              <div className="space-y-3 pt-2">
                {notifications.map(n => (
                  <div key={n.id} className="border-b border-zinc-800 pb-2 last:border-0 last:pb-0">
                    <p className="text-zinc-300 text-xs">{n.text}</p>
                    <span className="text-[10px] text-zinc-500 mt-1 block font-medium">{n.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Vertical Separator */}
        <div className="h-6 w-px bg-zinc-800"></div>

        {/* User Identity Panel */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400 font-bold text-xs">
            DS
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-xs font-semibold text-white leading-tight">Data Steward</p>
            <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Governance</span>
          </div>
        </div>
      </div>
    </header>
  );
}
