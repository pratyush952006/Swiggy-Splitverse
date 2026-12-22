import React, { useMemo, useState } from 'react';
import {
  Flame,
  MapPin,
  Clock,
  Sparkles,
  PlusCircle,
  TrendingDown,
  Users,
  CheckCircle2,
  ArrowRight,
  Search,
} from 'lucide-react';
import type { BootstrapMetrics, GroupOrder, Restaurant, User, Zone } from '../types';
import { GroupCard } from '../components/GroupCard';
import { RestaurantCard } from '../components/RestaurantCard';
import { formatINR } from '../api';

interface HomePageProps {
  currentUser: User;
  zones: Zone[];
  groups: GroupOrder[];
  restaurants: Restaurant[];
  metrics: BootstrapMetrics | null;
  searchQuery: string;
  serverOffsetMs: number;
  onSearchChange: (q: string) => void;
  onOpenGroup: (groupId: string) => void;
  onJoinGroup: (group: GroupOrder) => void;
  onCreateGroup: (restaurantId?: string) => void;
  onRefresh: () => void;
}

const CATEGORIES = [
  { id: 'All', label: 'All', emoji: '🍽️' },
  { id: 'Burgers', label: 'Burgers', emoji: '🍔' },
  { id: 'Pizzas', label: 'Pizza', emoji: '🍕' },
  { id: 'Rolls', label: 'Rolls', emoji: '🌯' },
  { id: 'North Indian', label: 'North Indian', emoji: '🍛' },
  { id: 'Chinese', label: 'Chinese', emoji: '🍜' },
  { id: 'South Indian', label: 'South Indian', emoji: '🥘' },
  { id: 'Beverages', label: 'Beverages', emoji: '🧋' },
  { id: 'Desserts', label: 'Desserts', emoji: '🧇' },
];

export const HomePage: React.FC<HomePageProps> = ({
  currentUser,
  zones,
  groups,
  restaurants,
  metrics,
  searchQuery,
  serverOffsetMs,
  onSearchChange,
  onOpenGroup,
  onJoinGroup,
  onCreateGroup,
  onRefresh,
}) => {
  const [groupFilter, setGroupFilter] = useState<'all' | 'nearby' | 'ending_soon'>('all');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const currentZone = zones.find((z) => z.id === currentUser.zone_id);
  const matchingGroups = useMemo(() => groups.filter((g) => g.status === 'Matching'), [groups]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now() + serverOffsetMs;

    return groups.filter((g) => {
      if (selectedRestaurantId !== 'all' && g.restaurant_id !== selectedRestaurantId) return false;
      if (groupFilter === 'nearby' && g.zone_id !== currentUser.zone_id) return false;
      if (groupFilter === 'ending_soon') {
        if (g.status !== 'Matching') return false;
        if (g.expires_at - now > 5 * 60 * 1000) return false;
      }
      if (q) {
        const hay = `${g.title} ${g.restaurant_name} ${g.restaurant_cuisine} ${g.zone_name} ${g.item_preview.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [groups, groupFilter, selectedRestaurantId, searchQuery, currentUser.zone_id, serverOffsetMs]);

  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.filter((r) => {
      if (selectedCategory !== 'All' && !r.cuisine.toLowerCase().includes(selectedCategory.toLowerCase()) && !r.name.toLowerCase().includes(selectedCategory.toLowerCase())) {
        // lenient match for Pizza / Pizzas
        const catToken = selectedCategory.toLowerCase().replace(/s$/, '');
        if (!r.cuisine.toLowerCase().includes(catToken)) return false;
      }
      if (q) {
        const hay = `${r.name} ${r.cuisine} ${r.offer_text}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [restaurants, selectedCategory, searchQuery]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-28 md:pb-16 pt-5 space-y-8">
      {/* Mobile Search */}
      <div className="md:hidden flex items-center gap-2 bg-white border border-slate-200 rounded-2xl px-3.5 py-2.5 shadow-sm">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search restaurants, cuisines..."
          className="w-full bg-transparent text-sm outline-none font-medium"
        />
      </div>

      {/* Swiggy SplitVerse Winter Hero Banner */}
      <section className="relative overflow-hidden rounded-[2.25rem] bg-gradient-to-br from-[#071526] via-[#0F2C4C] to-[#17466E] border border-sky-300/30 p-6 sm:p-10 shadow-2xl text-white">
        {/* Decorative aurora + fire glow */}
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-[#FC8019]/30 blur-[90px] pointer-events-none" />
        <div className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-sky-400/25 blur-[90px] pointer-events-none" />

        <div className="relative grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 border border-sky-300/40 text-sky-200 px-3.5 py-1 text-[11px] font-black uppercase tracking-wider">
                ❄️ Live near {currentZone?.name || 'your campus'}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#FC8019] text-white px-3 py-1 text-[10px] font-black uppercase tracking-wider -rotate-1 shadow">
                {currentUser.college_name || 'Verified Campus Drop'}
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold text-white tracking-tight leading-[0.98]">
              Hot Food. <span className="text-[#FF9130]">Cold Night.</span>
              <span className="block text-2xl sm:text-3xl font-extrabold text-sky-200 mt-2">
                Split the fee — never the food bill.
              </span>
            </h1>
            <p className="text-sm sm:text-base text-sky-100/85 max-w-xl leading-relaxed font-medium">
              Join a 10-minute winter drop from the same restaurant &amp; hostel zone. Everyone orders their own cravings and pays separately — <strong className="text-emerald-300">only the delivery fee is shared!</strong>
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={() => document.getElementById('live-groups-section')?.scrollIntoView({ behavior: 'smooth' })}
                className="btn-fire inline-flex items-center gap-2 rounded-2xl text-white px-6 py-3.5 text-sm font-black uppercase tracking-wide transition cursor-pointer"
              >
                Explore Groups <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onCreateGroup()}
                className="inline-flex items-center gap-2 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur text-white border border-white/25 px-5 py-3.5 text-sm font-extrabold transition active:scale-[0.98] cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[#FF9D42]" /> Start a Group
              </button>
            </div>
          </div>

          {/* Right visual collage */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div className="relative w-full max-w-sm">
              <img
                src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=85"
                alt="Hot Pizza"
                className="w-full h-56 sm:h-64 object-cover rounded-[1.75rem] shadow-2xl border-4 border-white/90"
              />
              {/* Floating savings chip */}
              <div className="animate-float-slow absolute -bottom-4 -left-3 sm:-left-6 bg-white text-[#0B192C] rounded-2xl px-4 py-2.5 shadow-2xl border border-sky-100 flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <TrendingDown className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-400">Est. savings / student</p>
                  <p className="text-sm font-black text-emerald-600">Up to ₹30 saved*</p>
                </div>
              </div>
              {/* Floating live badge */}
              <div className="absolute -top-3 -right-2 sm:-right-4 bg-[#FC8019] text-white rounded-2xl px-3.5 py-2 shadow-xl flex items-center gap-2 text-xs font-black rotate-2">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                <span>{matchingGroups.length} drops live</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Category Carousel (Swiggy style) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-extrabold text-[#1C1C28]">What are you craving?</h2>
          {selectedCategory !== 'All' && (
            <button
              onClick={() => setSelectedCategory('All')}
              className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 flex flex-col items-center gap-1.5 rounded-2xl px-4 py-3 border transition cursor-pointer min-w-[82px] ${
                  active
                    ? 'bg-[#FC8019] text-white border-[#FC8019] shadow-md shadow-[#FC8019]/25'
                    : 'bg-white text-[#1C1C28] border-slate-200/80 hover:border-[#FC8019]/50'
                }`}
              >
                <span className="text-2xl">{cat.emoji}</span>
                <span className="text-[11px] font-bold whitespace-nowrap">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Food Groups Nearby */}
      <section id="live-groups-section" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              <Flame className="w-3.5 h-3.5" /> Live · 10-min matching window
            </div>
            <h2 className="text-2xl font-extrabold text-[#1C1C28] mt-0.5">
              Food Groups Nearby
            </h2>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all', label: 'All Live', icon: Users },
              { id: 'nearby', label: 'Nearby Zone', icon: MapPin },
              { id: 'ending_soon', label: 'Ending Soon', icon: Clock },
            ].map((f) => {
              const Icon = f.icon;
              const active = groupFilter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setGroupFilter(f.id as 'all' | 'nearby' | 'ending_soon')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-[#1C1C28] text-white border-[#1C1C28]'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-[#FC8019]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {f.label}
                </button>
              );
            })}

            <select
              value={selectedRestaurantId}
              onChange={(e) => setSelectedRestaurantId(e.target.value)}
              aria-label="Filter by restaurant"
              className="rounded-full bg-white border border-slate-200 px-3.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-[#FC8019] cursor-pointer"
            >
              <option value="all">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {filteredGroups.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-10 text-center space-y-3">
            <div className="text-4xl">🍕</div>
            <h3 className="font-extrabold text-lg text-[#1C1C28]">No matching groups right now</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Start a fresh 10-minute group order for {currentZone?.name || 'your zone'} and let nearby students split the delivery fee with you!
            </p>
            <button
              onClick={() => onCreateGroup()}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#FC8019] hover:bg-[#E26A08] text-white px-5 py-2.5 text-sm font-extrabold cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" /> Start a Group
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredGroups.map((g) => (
              <GroupCard
                key={g.id}
                group={g}
                currentUserId={currentUser.id}
                currentZoneId={currentUser.zone_id}
                serverOffsetMs={serverOffsetMs}
                onOpen={onOpenGroup}
                onJoin={onJoinGroup}
                onExpireRefresh={onRefresh}
              />
            ))}
          </div>
        )}
      </section>

      {/* Popular Campus Restaurants */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
              Fictional Demo Partners
            </p>
            <h2 className="text-2xl font-extrabold text-[#1C1C28]">Popular Restaurants</h2>
          </div>
          <span className="text-xs font-bold text-slate-500">Tap any restaurant to start a group</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRestaurants.map((r) => (
            <RestaurantCard
              key={r.id}
              restaurant={r}
              onStartGroup={(id) => onCreateGroup(id)}
            />
          ))}
        </div>
      </section>

      {/* Prototype Metrics Strip (from Blueprint Page 7) */}
      {metrics && (
        <section className="rounded-3xl bg-[#1C1C28] text-white p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
                Live Prototype Telemetry
              </p>
              <h3 className="text-xl font-extrabold">SplitVerse Demo Metrics</h3>
            </div>
            <span className="text-[11px] text-white/60">
              *Illustrative demo assumptions only — real pilot required for live claims.
            </span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Groups', value: String(metrics.active_groups), icon: Flame, accent: 'text-[#FC8019]' },
              { label: 'Avg. Participants', value: `${metrics.avg_participants} users`, icon: Users, accent: 'text-sky-400' },
              { label: 'Group Conversion', value: `${metrics.conversion_rate}%`, icon: CheckCircle2, accent: 'text-[#1BA672]' },
              { label: 'Est. Fee Benefit*', value: `${formatINR(metrics.est_fee_saved_per_user)}/user`, icon: TrendingDown, accent: 'text-amber-300' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <div key={m.label} className="rounded-2xl bg-white/5 border border-white/10 p-4">
                  <Icon className={`w-5 h-5 mb-2 ${m.accent}`} />
                  <p className="text-2xl font-extrabold tracking-tight">{m.value}</p>
                  <p className="text-xs text-white/65 font-semibold mt-0.5">{m.label}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
