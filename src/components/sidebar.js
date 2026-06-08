'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, Users, ShoppingBag, ShoppingCart, Database, BookOpen, 
  HardDrive, Server, ShieldCheck, GitBranch, ShieldAlert, BarChart3, 
  Activity, GraduationCap, Compass, Settings, Loader2
} from 'lucide-react';

const menuItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Customers', href: '/customers', icon: Users },
  { name: 'Products', href: '/products', icon: ShoppingBag },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Data Catalog', href: '/catalog', icon: Database },
  { name: 'Business Glossary', href: '/glossary', icon: BookOpen },
  { name: 'Data Lake', href: '/lake', icon: HardDrive },
  { name: 'Data Warehouse', href: '/warehouse', icon: Server },
  { name: 'Data Quality', href: '/quality', icon: ShieldCheck },
  { name: 'Data Lineage', href: '/lineage', icon: GitBranch },
  { name: 'Governance Center', href: '/governance', icon: ShieldAlert },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Monitoring', href: '/monitoring', icon: Activity },
  { name: 'Learning Center', href: '/learning', icon: GraduationCap },
  { name: 'Architecture', href: '/architecture', icon: Compass },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-zinc-950 border-r border-zinc-800 text-zinc-300 h-screen flex flex-col sticky top-0">
      {/* Platform Branding */}
      <div className="p-6 border-b border-zinc-800 flex items-center space-x-3">
        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center font-bold text-white tracking-wider text-sm shadow-md shadow-indigo-500/20">
          CF
        </div>
        <div>
          <h1 className="font-bold text-white text-md tracking-tight leading-none">CommerceFlow</h1>
          <span className="text-[10px] text-zinc-500 font-semibold tracking-wider uppercase">Enterprise Platform</span>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
        {menuItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive 
                  ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20' 
                  : 'hover:bg-zinc-900/60 hover:text-white border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-zinc-500 group-hover:text-zinc-300'}`} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Database/Environment Footer */}
      <div className="p-4 border-t border-zinc-800 text-center text-xs text-zinc-500">
        <div className="flex items-center justify-center space-x-1.5 font-medium">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span>Active Session</span>
        </div>
      </div>
    </aside>
  );
}
