import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Package,
  RefreshCw,
  ArrowRight,
  LogOut,
  ShieldCheck,
  Users,
  GraduationCap,
} from 'lucide-react';
import type { GroupOrder, User, Zone } from '../types';
import { api, formatINR } from '../api';
import { CountdownBadge } from '../components/CountdownBadge';

interface OrdersProfilePageProps {
  currentUser: User;
  users: User[];
  zones: Zone[];
  serverOffsetMs: number;
  localIdPhoto?: string | null;
  onZoneChange: (zoneId: string) => void;
  onSwitchUser: (user: User) => void;
  onOpenGroup: (groupId: string) => void;
  onTrackGroup: (groupId: string) => void;
  onResetDemo: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const OrdersProfilePage: React.FC<OrdersProfilePageProps> = ({
  currentUser,
  users,
  zones,
  serverOffsetMs,
  localIdPhoto,
  onZoneChange,
  onSwitchUser,
  onOpenGroup,
  onTrackGroup,
  onResetDemo,
  onToast,
}) => {
  const [myGroups, setMyGroups] = useState<GroupOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { groups } = await api.getGroups({ user_id: currentUser.id, include_past: true });
      setMyGroups(groups);
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [currentUser.id]);

  const activeOrders = myGroups.filter((g) => !['Delivered', 'Expired', 'Cancelled'].includes(g.status));
  const pastOrders = myGroups.filter((g) => ['Delivered', 'Expired', 'Cancelled'].includes(g.status));

  const handleLeave = async (groupId: string) => {
    try {
      await api.leaveGroup(groupId, currentUser.id);
      onToast('info', 'Left group and removed your basket lines.');
      load();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-16 space-y-8">
      {/* Profile Card */}
      <section className="frost-card rounded-[2rem] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div
            style={{ backgroundColor: currentUser.avatar_color }}
            className="w-16 h-16 rounded-2xl text-white text-2xl font-black flex items-center justify-center shadow-lg shrink-0"
          >
            {currentUser.avatar_initials}
          </div>
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[#FC8019] flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5" /> {currentUser.college_name || 'North Campus'}
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#0B192C]">{currentUser.display_name}</h1>
            <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              {currentUser.id_verified ? 'Demo ID preview attached · ' : ''}Masked name · No room number stored
            </p>
          </div>
        </div>

        {localIdPhoto && (
          <div className="flex items-center gap-2.5 bg-emerald-50/90 border border-emerald-200 rounded-2xl p-2 shrink-0">
            <img src={localIdPhoto} alt="Local demo ID preview" className="w-16 h-11 rounded-xl object-cover shadow-sm" />
            <div className="pr-2">
              <p className="text-[10px] font-black uppercase text-emerald-700">ID Preview</p>
              <p className="text-[10px] text-slate-500 font-semibold">Local only</p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2 sm:min-w-[230px]">
          <label className="text-[11px] font-extrabold uppercase text-slate-400">Saved Campus Zone</label>
          <div className="relative">
            <MapPin className="w-4 h-4 text-[#FC8019] absolute left-3 top-1/2 -translate-y-1/2" />
            <select
              value={currentUser.zone_id}
              onChange={(e) => onZoneChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-bold outline-none focus:border-[#FC8019]"
            >
              {zones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Active Orders */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-[#1C1C28] flex items-center gap-2">
          <Package className="w-5 h-5 text-[#FC8019]" /> Active Group Orders ({activeOrders.length})
        </h2>

        {loading ? (
          <div className="h-32 bg-slate-200/70 rounded-3xl animate-pulse" />
        ) : activeOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
            You have no active group orders right now.
          </div>
        ) : (
          <div className="space-y-3">
            {activeOrders.map((g) => {
              const mySplit = g.split.participants.find((p) => p.user_id === currentUser.id);
              return (
                <div
                  key={g.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CountdownBadge expiresAt={g.expires_at} status={g.status} serverOffsetMs={serverOffsetMs} />
                      <span className="text-xs font-semibold text-slate-500">{g.zone_name}</span>
                    </div>
                    <h3 className="font-extrabold text-base text-[#1C1C28]">{g.title}</h3>
                    <p className="text-xs text-slate-500">
                      {g.restaurant_emoji} {g.restaurant_name} · Your share: <strong className="text-[#1C1C28]">{mySplit ? formatINR(mySplit.final_total) : '₹0'}</strong> ({mySplit?.payment_status || 'Pending'})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {g.status === 'Matching' && (
                      <button
                        onClick={() => handleLeave(g.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 hover:border-red-300 hover:text-red-600 px-3 py-2 text-xs font-bold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Leave
                      </button>
                    )}
                    <button
                      onClick={() => (g.status === 'Matching' ? onOpenGroup(g.id) : onTrackGroup(g.id))}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#FC8019] hover:bg-[#E26A08] text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                    >
                      {g.status === 'Matching' ? 'Open Basket' : 'Track Order'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Past Orders */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[#1C1C28]">Past Demo Orders ({pastOrders.length})</h2>
          <button
            onClick={onResetDemo}
            className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[#1C1C28] px-3.5 py-1.5 text-xs font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>

        {pastOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center text-sm text-slate-500">
            No completed orders yet.
          </div>
        ) : (
          <div className="space-y-3">
            {pastOrders.map((g) => {
              const mySplit = g.split.participants.find((p) => p.user_id === currentUser.id);
              return (
                <div
                  key={g.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 flex items-center justify-between gap-4 opacity-90"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CountdownBadge expiresAt={g.expires_at} status={g.status} />
                      <span className="text-xs text-slate-500">{g.restaurant_name}</span>
                    </div>
                    <p className="font-extrabold text-sm text-[#1C1C28]">{g.title}</p>
                    <p className="text-xs text-slate-500">
                      {mySplit?.items.map((i) => `${i.quantity}× ${i.item_name}`).join(', ') || 'No items'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-sm text-[#1C1C28]">{mySplit ? formatINR(mySplit.final_total) : '—'}</p>
                    <button
                      onClick={() => onTrackGroup(g.id)}
                      className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                    >
                      Receipt →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
