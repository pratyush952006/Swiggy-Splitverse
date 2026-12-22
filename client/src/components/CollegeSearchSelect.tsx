import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GraduationCap, Search, MapPin, ChevronDown, Check, Plus } from 'lucide-react';
import { COLLEGE_CATEGORIES, INDIAN_COLLEGES, type CollegeEntry } from '../data/colleges';

interface CollegeSearchSelectProps {
  value: string;
  onChange: (collegeName: string) => void;
  required?: boolean;
}

export const CollegeSearchSelect: React.FC<CollegeSearchSelectProps> = ({
  value,
  onChange,
  required = true,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value);
  const [category, setCategory] = useState<(typeof COLLEGE_CATEGORIES)[number]>('All');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDIAN_COLLEGES.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const handleSelect = (entry: CollegeEntry) => {
    onChange(entry.name);
    setQuery(entry.name);
    setOpen(false);
  };

  const exactMatch = INDIAN_COLLEGES.some(
    (c) => c.name.toLowerCase() === query.trim().toLowerCase()
  );

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <GraduationCap className="w-4 h-4 text-sky-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
        <input
          type="text"
          value={query}
          required={required}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={`Search ${INDIAN_COLLEGES.length}+ colleges (IIT, DU, VIT, city...)`}
          maxLength={80}
          className="w-full rounded-2xl border-2 border-sky-100 bg-white focus:border-[#FC8019] focus:ring-4 focus:ring-[#FC8019]/15 pl-10 pr-10 py-2.5 text-sm font-bold text-[#0B192C] outline-none transition"
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#FC8019] cursor-pointer"
          aria-label="Toggle college list"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="animate-slide-up absolute z-50 left-0 right-0 mt-2 rounded-2xl bg-white border-2 border-sky-200 shadow-2xl overflow-hidden">
          {/* Category Filter Chips */}
          <div className="bg-sky-50/80 border-b border-sky-100 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {COLLEGE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition cursor-pointer ${
                  category === cat
                    ? 'bg-[#FC8019] text-white shadow-sm'
                    : 'bg-white text-slate-600 border border-sky-200 hover:border-[#FC8019]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Count header */}
          <div className="px-3.5 py-1.5 text-[10px] font-bold text-slate-400 bg-white border-b border-slate-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-1">
              <Search className="w-3 h-3" /> Showing {filtered.length} college{filtered.length === 1 ? '' : 's'}
            </span>
            <span>Scroll to browse all</span>
          </div>

          {/* List */}
          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
            {query.trim().length > 1 && !exactMatch && (
              <button
                type="button"
                onClick={() => {
                  onChange(query.trim());
                  setOpen(false);
                }}
                className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left hover:bg-[#FFF3E8] transition cursor-pointer bg-amber-50/50"
              >
                <span className="w-6 h-6 rounded-lg bg-[#FC8019] text-white flex items-center justify-center shrink-0">
                  <Plus className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#0B192C] truncate">
                    Use &ldquo;{query.trim()}&rdquo;
                  </p>
                  <p className="text-[10px] text-slate-500">Add custom college name</p>
                </div>
              </button>
            )}

            {filtered.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500 font-medium">
                No match in preset list — click <strong>Use custom name</strong> above to continue!
              </div>
            ) : (
              filtered.map((c) => {
                const selected = value === c.name;
                return (
                  <button
                    key={`${c.name}-${c.city}`}
                    type="button"
                    onClick={() => handleSelect(c)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                      selected ? 'bg-[#FFF3E8]' : 'hover:bg-sky-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0B192C] truncate">{c.name}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-[#FC8019] shrink-0" />
                        {c.city}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="rounded-full bg-sky-100 text-sky-700 px-2 py-0.5 text-[9px] font-black uppercase">
                        {c.category}
                      </span>
                      {selected && <Check className="w-4 h-4 text-[#FC8019]" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
