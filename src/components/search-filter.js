'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTransition, useState, useEffect } from 'react';
import { Search, Loader2 } from 'lucide-react';

export default function SearchFilter({ placeholder = "Search...", searchParamKey = "search", filterOptions = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState(searchParams.get(searchParamKey) || '');

  // Debounce search input changes
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (searchTerm) {
        params.set(searchParamKey, searchTerm);
      } else {
        params.delete(searchParamKey);
      }
      // Reset page if searching
      params.delete("page");
      
      startTransition(() => {
        router.push(`${pathname}?${params.toString()}`);
      });
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [searchTerm, searchParamKey, pathname, searchParams, router]);

  const handleFilterChange = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full bg-zinc-900/40 p-4 rounded-xl border border-zinc-800">
      {/* Search Input Bar */}
      <div className="relative flex-1">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder-zinc-500"
        />
        {isPending && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 animate-spin" />
        )}
      </div>

      {/* Dynamic Dropdown Filters */}
      {filterOptions.map((filter) => {
        const currentValue = searchParams.get(filter.key) || '';
        return (
          <select
            key={filter.key}
            value={currentValue}
            onChange={(e) => handleFilterChange(filter.key, e.target.value)}
            className="px-4 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="">{filter.label}</option>
            {filter.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.name}
              </option>
            ))}
          </select>
        );
      })}
    </div>
  );
}
