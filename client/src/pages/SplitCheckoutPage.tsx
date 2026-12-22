import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Info,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import type { GroupOrder, User } from '../types';
import { api, formatINR } from '../api';
import { CountdownBadge } from '../components/CountdownBadge';

interface SplitCheckoutPageProps {
  groupId: string;
  currentUser: User;
  serverOffsetMs: number;
  onBack: () => void;
  onProceedToPay: (groupId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const SplitCheckoutPage: React.FC<SplitCheckoutPageProps> = ({
  groupId,
  currentUser,
  serverOffsetMs,
  onBack,
  onProceedToPay,
  onToast,
}) => {
  const [group, setGroup] = useState<GroupOrder | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const { group: g } = await api.getGroup(groupId);
      setGroup(g);
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const es = new EventSource('/api/events');
    es.addEventListener('group_updated', () => load());
    return () => es.close();
  }, [groupId]);

  if (loading || !group) {
    return <div className="max-w-5xl mx-auto px-4 py-12"><div className="h-64 bg-slate-200/70 rounded-3xl animate-pulse" /></div>;
  }

  const mySplit = group.split.participants.find((p) => p.user_id === currentUser.id);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-16 space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#1C1C28] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Group Basket
      </button>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
            Transparent Individual Billing
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1C28] mt-0.5">
            Split Checkout
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {group.restaurant_emoji} {group.restaurant_name} · {group.zone_name}
          </p>
        </div>
        <CountdownBadge
          expiresAt={group.expires_at}
          status={group.status}
          serverOffsetMs={serverOffsetMs}
          size="md"
          onExpire={load}
        />
      </div>

      {/* Allocation Rule Callout (Mandatory per blueprint!) */}
      <div className="rounded-2xl bg-[#FFF3E8] border border-[#FC8019]/30 p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-[#FC8019] shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-[#1C1C28] leading-relaxed">
          <p className="font-extrabold">Visible Allocation Rule (Demo Estimate)</p>
          <p className="text-slate-700 mt-0.5">{group.split.allocation_rule}</p>
        </div>
      </div>

      {/* Participant Breakdown Cards */}
      <div className="grid md:grid-cols-2 gap-4">
        {group.split.participants.map((p) => {
          const isMe = p.user_id === currentUser.id;
          return (
            <div
              key={p.participant_id}
              className={`rounded-3xl p-5 bg-white transition ${
                isMe
                  ? 'border-2 border-[#FC8019] shadow-lg shadow-[#FC8019]/10'
                  : 'border border-slate-200 shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    style={{ backgroundColor: p.avatar_color }}
                    className="w-9 h-9 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                  >
                    {p.avatar_initials}
                  </span>
                  <div className="min-w-0">
                    <p className="font-extrabold text-sm text-[#1C1C28] truncate">
                      {p.display_name} {isMe && <span className="ml-1 text-[10px] bg-[#FC8019] text-white px-1.5 py-0.5 rounded-full">YOU</span>}
                    </p>
                    <p className="text-[11px] text-slate-500 font-semibold capitalize">{p.role}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                    p.payment_status === 'Paid'
                      ? 'bg-emerald-50 text-[#1BA672]'
                      : p.payment_status === 'Failed'
                      ? 'bg-red-50 text-red-600'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {p.payment_status === 'Paid' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {p.payment_status === 'Pending' && <Clock className="w-3.5 h-3.5" />}
                  {p.payment_status === 'Failed' && <XCircle className="w-3.5 h-3.5" />}
                  {p.payment_status}
                </span>
              </div>

              {/* Items owned */}
              <div className="py-3 space-y-1.5">
                {p.items.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No items added yet.</p>
                ) : (
                  p.items.map((l) => (
                    <div key={l.id} className="flex justify-between text-xs text-slate-700">
                      <span className="truncate pr-2">
                        {l.quantity}× {l.item_name}
                      </span>
                      <span className="font-bold shrink-0">{formatINR(l.unit_price * l.quantity)}</span>
                    </div>
                  ))
                )}
              </div>

              {/* Transparent fee lines */}
              <div className="border-t border-dashed border-slate-200 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Personal item subtotal</span>
                  <span className="font-bold text-[#1C1C28]">{formatINR(p.item_subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Est. GST (5%)</span>
                  <span>{formatINR(p.tax)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Demo platform fee</span>
                  <span>{formatINR(p.platform_fee)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Delivery share (est. equal split)</span>
                  <span>
                    <span className="line-through text-slate-400 mr-1">{formatINR(p.solo_delivery_fee)}</span>
                    {formatINR(p.allocated_delivery_fee)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-extrabold text-[#1C1C28] pt-2 border-t border-slate-100">
                  <span>{isMe ? 'Your Final Share' : 'Member Share'}</span>
                  <span className={isMe ? 'text-[#FC8019]' : ''}>{formatINR(p.final_total)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Combined Group Summary Bar */}
      <div className="rounded-[2rem] bg-[#1C1C28] text-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-xl">
        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Combined Group Summary
          </p>
          <p className="text-sm text-white/80">
            Food {formatINR(group.split.group_food_subtotal)} + Taxes/Fees {formatINR(group.split.group_tax_total + group.split.group_platform_fee_total)} + Shared Delivery {formatINR(group.split.group_delivery_allocated)}
          </p>
          <p className="text-xs text-[#1BA672] font-bold">
            Group saves ~{formatINR(group.split.total_estimated_savings)} vs {group.split.active_participant_count} solo deliveries (est.)
          </p>
        </div>

        <div className="flex flex-col sm:items-end gap-2 shrink-0">
          <div className="text-left sm:text-right">
            <span className="text-[11px] text-white/65 block">Total (Your Share)</span>
            <span className="text-2xl font-extrabold text-white">
              {mySplit ? formatINR(mySplit.final_total) : formatINR(group.split.group_grand_total)}
            </span>
          </div>
          <button
            onClick={() => onProceedToPay(group.id)}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#FC8019] hover:bg-[#E26A08] text-white px-6 py-3 text-sm font-extrabold shadow-lg shadow-[#FC8019]/35 transition cursor-pointer"
          >
            Proceed to Simulated Pay <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 text-center">
        <ShieldCheck className="w-4 h-4 text-[#1BA672]" />
        You never see another member’s payment credentials. All totals above are demo estimates.
      </p>
    </div>
  );
};
