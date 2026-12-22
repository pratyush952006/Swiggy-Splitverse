import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  FastForward,
  Clock,
  ShieldCheck,
  ChefHat,
  Bike,
  PackageCheck,
  Lock,
  ShoppingBag,
  Users,
} from 'lucide-react';
import type { GroupOrder, GroupStatus, User } from '../types';
import { api, formatINR } from '../api';

interface TrackingPageProps {
  groupId: string;
  currentUser: User;
  onBack: () => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const STAGES: { status: GroupStatus; label: string; desc: string; icon: React.ComponentType<any> }[] = [
  { status: 'Matching', label: 'Matching', desc: '10-min window open', icon: Users },
  { status: 'Locked', label: 'Locked', desc: 'Window closed', icon: Lock },
  { status: 'Checkout', label: 'Checkout', desc: 'Individual payments', icon: ShoppingBag },
  { status: 'Confirmed', label: 'Confirmed', desc: 'Group order placed', icon: CheckCircle2 },
  { status: 'Preparing', label: 'Preparing', desc: 'Restaurant packing', icon: ChefHat },
  { status: 'Out for delivery', label: 'Out for delivery', desc: 'Rider en route', icon: Bike },
  { status: 'Delivered', label: 'Delivered', desc: 'Dropped at zone!', icon: PackageCheck },
];

export const TrackingPage: React.FC<TrackingPageProps> = ({
  groupId,
  currentUser,
  onBack,
  onToast,
}) => {
  const [group, setGroup] = useState<GroupOrder | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { group: g } = await api.getGroup(groupId);
      setGroup(g);
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('group_updated', () => load());
    return () => es.close();
  }, [groupId]);

  if (!group) {
    return <div className="max-w-5xl mx-auto px-4 py-12"><div className="h-64 bg-slate-200/70 rounded-3xl animate-pulse" /></div>;
  }

  const currentIdx = Math.max(0, STAGES.findIndex((s) => s.status === group.status));
  const progressPct = Math.round((currentIdx / (STAGES.length - 1)) * 100);
  const etaMins = Math.max(0, group.restaurant_eta_mins - currentIdx * 4);

  const handleAdvance = async () => {
    setBusy(true);
    try {
      const { group: updated } = await api.advanceStatus(group.id);
      setGroup(updated);
      onToast('success', `Demo status updated → ${updated.status}`);
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-16 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#1C1C28] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Orders
        </button>

        {group.status !== 'Delivered' && (
          <button
            onClick={handleAdvance}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1C28] hover:bg-[#FC8019] text-white px-4 py-2 text-xs font-extrabold transition cursor-pointer shadow"
          >
            <FastForward className="w-3.5 h-3.5" />
            Demo: Advance to Next Stage
          </button>
        )}
      </div>

      {/* Hero Status Card with Animated Scooter */}
      <div className="rounded-[2rem] bg-gradient-to-br from-[#071526] via-[#0F2C4C] to-[#17466E] border border-sky-300/30 text-white p-6 sm:p-8 shadow-2xl space-y-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 border border-sky-300/30 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-sky-200">
              ❄️ Winter Live Tracking (Demo)
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              {group.status === 'Delivered' ? 'Group Order Delivered! 🎉' : group.status}
            </h1>
            <p className="text-sm text-white/90 font-medium">
              {group.restaurant_emoji} {group.restaurant_name} → <MapPin className="w-3.5 h-3.5 inline" /> {group.zone_name} ({group.zone_landmark})
            </p>
          </div>

          <div className="bg-white/15 backdrop-blur rounded-2xl px-5 py-3 text-center shrink-0">
            <Clock className="w-5 h-5 mx-auto mb-1" />
            <p className="text-2xl font-extrabold leading-none">
              {group.status === 'Delivered' ? '0 min' : `${etaMins} min`}
            </p>
            <p className="text-[10px] font-bold uppercase text-white/80 mt-1">
              {group.status === 'Delivered' ? 'Completed' : 'Est. arrival'}
            </p>
          </div>
        </div>

        {/* Animated Scooter Track */}
        <div className="relative pt-8 pb-2">
          <div className="h-3 rounded-full bg-white/25 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-700 ease-out"
              style={{ width: `${Math.max(8, progressPct)}%` }}
            />
          </div>
          <div
            className="absolute top-0 -translate-x-1/2 transition-all duration-700 ease-out"
            style={{ left: `${Math.min(96, Math.max(6, progressPct))}%` }}
          >
            <div className="animate-scooter w-10 h-10 rounded-2xl bg-white text-[#FC8019] shadow-xl flex items-center justify-center">
              <Bike className="w-6 h-6" />
            </div>
          </div>
        </div>

        {/* 7-stage horizontal stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
          {STAGES.map((stage, i) => {
            const Icon = stage.icon;
            const done = i <= currentIdx;
            const active = i === currentIdx;
            return (
              <div
                key={stage.status}
                className={`rounded-2xl p-2.5 text-center transition ${
                  active
                    ? 'bg-white text-[#1C1C28] shadow-lg scale-[1.03]'
                    : done
                    ? 'bg-white/25 text-white'
                    : 'bg-black/15 text-white/55'
                }`}
              >
                <Icon className={`w-4 h-4 mx-auto mb-1 ${active ? 'text-[#FC8019]' : ''}`} />
                <p className="text-[10px] font-extrabold leading-tight">{stage.label}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Per-Participant Order Summary */}
      <div className="bg-white rounded-[2rem] border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#1C1C28]">Group Order Summary (Individually Labeled)</h2>
          <span className="text-xs font-bold text-slate-500">{group.joined_count} participants</span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {group.split.participants.map((p) => {
            const isMe = p.user_id === currentUser.id;
            return (
              <div
                key={p.participant_id}
                className={`rounded-2xl p-4 border ${
                  isMe ? 'border-[#FC8019] bg-[#FFF8F2]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span
                      style={{ backgroundColor: p.avatar_color }}
                      className="w-7 h-7 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center"
                    >
                      {p.avatar_initials}
                    </span>
                    <span className="text-sm font-extrabold text-[#1C1C28]">
                      {p.display_name} {isMe && <span className="text-[10px] text-[#FC8019]">(You)</span>}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      p.payment_status === 'Paid'
                        ? 'bg-emerald-100 text-[#1BA672]'
                        : p.payment_status === 'Failed'
                        ? 'bg-red-100 text-red-600'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {p.payment_status}
                  </span>
                </div>
                <ul className="text-xs text-slate-600 space-y-1 mb-2">
                  {p.items.map((l) => (
                    <li key={l.id} className="flex justify-between">
                      <span>{l.quantity}× {l.item_name}</span>
                      <span className="font-semibold">{formatINR(l.unit_price * l.quantity)}</span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-slate-200/80 pt-2 flex justify-between text-xs font-extrabold text-[#1C1C28]">
                  <span>Total paid share (est.)</span>
                  <span>{formatINR(p.final_total)}</span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 pt-2">
          <ShieldCheck className="w-4 h-4 text-[#1BA672]" />
          Simulated delivery tracking for prototype demonstration only. No live rider dispatch.
        </p>
      </div>
    </div>
  );
};
