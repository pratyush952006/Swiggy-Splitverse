import React from 'react';
import { MapPin, Search, PlusCircle, Package, Users, ChevronDown, Snowflake, GraduationCap } from 'lucide-react';
import type { PageRoute, User, Zone } from '../types';

interface NavbarProps {
  currentUser: User;
  zones: Zone[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onZoneChange: (zoneId: string) => void;
  onNavigate: (route: PageRoute) => void;
  activeRoute: PageRoute;
  activeOrderCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  zones,
  searchQuery,
  onSearchChange,
  onZoneChange,
  onNavigate,
  activeRoute,
  activeOrderCount,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-sky-200/70 shadow-[0_8px_30px_-14px_rgba(11,25,44,0.16)]">
      {/* Winter Polar Ticker Bar */}
      <div className="bg-[#0B192C] text-sky-100 text-[10px] sm:text-[11px] font-bold py-1 overflow-hidden">
        <div className="animate-marquee flex items-center gap-8 tracking-wider uppercase">
          <span className="inline-flex items-center gap-1.5">
            <Snowflake className="w-3 h-3 text-sky-300" />
            WINTER EDITION · HOT FOOD, FROSTY SAVINGS
          </span>
          <span>
            <strong className="text-[#FF9D42]">DEMO PROTOTYPE:</strong> Fictional restaurants &amp; simulated payments · Not official Swiggy
          </span>
          <span>
            <GraduationCap className="w-3.5 h-3.5 inline text-emerald-400 mr-1" />
            {currentUser.college_name || 'North Campus'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Snowflake className="w-3 h-3 text-sky-300" />
            WINTER EDITION · HOT FOOD, FROSTY SAVINGS
          </span>
          <span>
            <strong className="text-[#FF9D42]">DEMO PROTOTYPE:</strong> Fictional restaurants &amp; simulated payments · Not official Swiggy
          </span>
          <span>
            <GraduationCap className="w-3.5 h-3.5 inline text-emerald-400 mr-1" />
            {currentUser.college_name || 'North Campus'}
          </span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-5">
        {/* Brand */}
        <button
          onClick={() => onNavigate({ name: 'home' })}
          className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl btn-fire text-white flex items-center justify-center group-hover:rotate-6 transition">
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current">
              <path d="M12 2C7.58 2 4 5.58 4 10c0 5.25 6.8 11.45 7.1 11.72a1.34 1.34 0 0 0 1.8 0C13.2 21.45 20 15.25 20 10c0-4.42-3.58-8-8-8zm0 11.2a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4z" />
            </svg>
          </div>
          <div className="text-left leading-none hidden sm:block">
            <span className="font-display text-lg font-extrabold tracking-tight text-[#FC8019]">swiggy</span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#0B192C] ml-1">SplitVerse</span>
            <span className="block text-[9px] font-black uppercase tracking-[0.18em] text-sky-600 mt-0.5">
              Winter Drop ❄️
            </span>
          </div>
        </button>

        {/* Zone Selector */}
        <div className="relative flex items-center gap-1.5 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-full px-3 py-1.5 text-xs font-extrabold text-[#0B192C] transition shrink-0">
          <MapPin className="w-3.5 h-3.5 text-[#FC8019] shrink-0" />
          <select
            value={currentUser.zone_id}
            onChange={(e) => onZoneChange(e.target.value)}
            aria-label="Select campus delivery zone"
            className="bg-transparent outline-none cursor-pointer pr-4 appearance-none font-extrabold max-w-[120px] sm:max-w-[165px] truncate"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-sky-600 absolute right-2.5 pointer-events-none" />
        </div>

        {/* Search Bar */}
        <div className="hidden md:flex flex-1 max-w-md items-center gap-2 bg-white/90 focus-within:bg-white focus-within:ring-4 focus-within:ring-sky-200/70 border border-sky-200/80 rounded-full px-4 py-2 transition shadow-inner">
          <Search className="w-4 h-4 text-sky-500 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              onSearchChange(e.target.value);
              if (activeRoute.name !== 'home') onNavigate({ name: 'home' });
            }}
            placeholder="Craving hot pizza, momos, coffee?"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 font-semibold"
          />
        </div>

        {/* Nav Actions */}
        <nav className="ml-auto flex items-center gap-2 sm:gap-2.5">
          <button
            onClick={() => onNavigate({ name: 'home' })}
            className={`hidden lg:inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeRoute.name === 'home'
                ? 'bg-sky-100 text-[#0B192C] border border-sky-200'
                : 'text-slate-600 hover:bg-sky-50'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-[#FC8019]" /> Live Groups
          </button>

          <button
            onClick={() => onNavigate({ name: 'create' })}
            className="btn-fire inline-flex items-center gap-1.5 rounded-full text-white px-3.5 sm:px-4 py-2 text-xs font-black uppercase tracking-wide transition cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Create Group</span>
            <span className="sm:hidden">New</span>
          </button>

          <button
            onClick={() => onNavigate({ name: 'orders' })}
            className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
              activeRoute.name === 'orders'
                ? 'bg-[#0B192C] text-white'
                : 'bg-sky-100/80 hover:bg-sky-200/80 text-[#0B192C]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span className="hidden sm:inline">Orders</span>
            {activeOrderCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#10B981] text-white text-[10px] font-black flex items-center justify-center shadow">
                {activeOrderCount}
              </span>
            )}
          </button>

          <button
            onClick={() => onNavigate({ name: 'orders' })}
            title={`${currentUser.display_name} · ${currentUser.college_name || 'Campus'}`}
            style={{ backgroundColor: currentUser.avatar_color }}
            className="w-9 h-9 rounded-full text-white text-xs font-black flex items-center justify-center shadow-md ring-2 ring-white cursor-pointer shrink-0"
          >
            {currentUser.avatar_initials}
          </button>
        </nav>
      </div>
    </header>
  );
};
