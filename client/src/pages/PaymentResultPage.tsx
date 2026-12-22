import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  Smartphone,
  CreditCard,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import type { GroupOrder, User } from '../types';
import { api, formatINR } from '../api';

interface PaymentResultPageProps {
  groupId: string;
  currentUser: User;
  onBack: () => void;
  onTrack: (groupId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const CONFETTI_COLORS = ['#FC8019', '#1BA672', '#FBBF24', '#3B82F6', '#EC4899'];

export const PaymentResultPage: React.FC<PaymentResultPageProps> = ({
  groupId,
  currentUser,
  onBack,
  onTrack,
  onToast,
}) => {
  const [group, setGroup] = useState<GroupOrder | null>(null);
  const [method, setMethod] = useState<'Demo UPI' | 'Demo Card'>('Demo UPI');
  const [busy, setBusy] = useState(false);
  const [celebrate, setCelebrate] = useState(false);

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
    return <div className="max-w-4xl mx-auto px-4 py-12"><div className="h-64 bg-slate-200/70 rounded-3xl animate-pulse" /></div>;
  }

  const mySplit = group.split.participants.find((p) => p.user_id === currentUser.id);
  const allPaid = group.participants.length > 0 && group.participants.every((p) => p.payment_status === 'Paid');

  const simulatePay = async (outcome: 'Paid' | 'Pending' | 'Failed') => {
    setBusy(true);
    try {
      const res = await api.payShare(group.id, currentUser.id, outcome, method);
      setGroup(res.group);
      if (outcome === 'Paid') {
        setCelebrate(true);
        setTimeout(() => setCelebrate(false), 2000);
        onToast('success', `Simulated payment succeeded! Ref: ${res.reference}`);
      } else if (outcome === 'Pending') {
        onToast('info', `Simulated payment marked Pending (${res.reference}).`);
      } else {
        onToast('error', `Simulated payment Failed (${res.reference}). Retry anytime.`);
      }
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-16 space-y-6 relative overflow-hidden">
      {/* Confetti burst on simulated Paid! */}
      {celebrate && (
        <div className="pointer-events-none fixed inset-x-0 top-16 h-48 z-50 overflow-hidden">
          {Array.from({ length: 28 }).map((_, i) => (
            <span
              key={i}
              className="confetti-piece"
              style={{
                left: `${(i * 3.6) % 100}%`,
                backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                animationDelay: `${(i % 7) * 0.08}s`,
              }}
            />
          ))}
        </div>
      )}

      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#1C1C28] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Split Checkout
      </button>

      {/* Main Personal Payment Card */}
      <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" /> Simulated Payment Sandbox — No Real Money Charged
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1C28]">
            Pay Your Personal Share
          </h1>
          <p className="text-sm text-slate-500">
            {group.title} · {group.restaurant_name} · Acting as <strong>{currentUser.display_name}</strong>
          </p>
        </div>

        {mySplit && (
          <div className="rounded-3xl bg-[#FFF3E8] border border-[#FC8019]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#E26A08]">Your Amount Due (Demo Estimate)</p>
              <p className="text-3xl font-extrabold text-[#1C1C28] mt-1">{formatINR(mySplit.final_total)}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                Items {formatINR(mySplit.item_subtotal)} + Tax/Fee {formatINR(mySplit.tax + mySplit.platform_fee)} + Delivery {formatINR(mySplit.allocated_delivery_fee)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setMethod('Demo UPI')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                  method === 'Demo UPI'
                    ? 'bg-[#1C1C28] text-white border-[#1C1C28]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" /> Demo UPI
              </button>
              <button
                onClick={() => setMethod('Demo Card')}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold border transition cursor-pointer ${
                  method === 'Demo Card'
                    ? 'bg-[#1C1C28] text-white border-[#1C1C28]'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" /> Demo Card
              </button>
            </div>
          </div>
        )}

        {/* Current Personal Status Feedback */}
        {mySplit?.payment_status === 'Paid' && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-emerald-900">
            <CheckCircle2 className="w-7 h-7 text-[#1BA672] shrink-0" />
            <div>
              <p className="font-extrabold text-sm">Your Share is Paid (Simulated)!</p>
              <p className="text-xs">
                Ref: <strong>{mySplit.payment?.provider_reference || 'DEMO-OK'}</strong> · {mySplit.payment?.method}
              </p>
            </div>
          </div>
        )}
        {mySplit?.payment_status === 'Failed' && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center justify-between gap-3 text-red-900">
            <div className="flex items-center gap-3">
              <XCircle className="w-7 h-7 text-red-600 shrink-0" />
              <div>
                <p className="font-extrabold text-sm">Simulated Payment Failed</p>
                <p className="text-xs">No worries — other participants’ payments remain completely unaffected.</p>
              </div>
            </div>
            <button
              onClick={() => simulatePay('Paid')}
              className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-red-600 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Retry
            </button>
          </div>
        )}

        {/* 3 Demo Simulation Buttons */}
        <div className="grid sm:grid-cols-3 gap-3">
          <button
            onClick={() => simulatePay('Paid')}
            disabled={busy}
            className="rounded-2xl bg-[#1BA672] hover:bg-[#158e60] text-white py-3.5 px-4 text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" /> Simulate Paid
          </button>
          <button
            onClick={() => simulatePay('Pending')}
            disabled={busy}
            className="rounded-2xl bg-amber-500 hover:bg-amber-600 text-white py-3.5 px-4 text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            <Clock className="w-4 h-4" /> Simulate Pending
          </button>
          <button
            onClick={() => simulatePay('Failed')}
            disabled={busy}
            className="rounded-2xl bg-red-500 hover:bg-red-600 text-white py-3.5 px-4 text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" /> Simulate Failed
          </button>
        </div>
      </div>

      {/* Independent Status Per Participant */}
      <div className="bg-white rounded-[2rem] border border-slate-200/80 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-[#1C1C28]">
              Independent Participant Payment Status
            </h2>
            <p className="text-xs text-slate-500">
              Each student pays separately. Group auto-advances to <strong>Confirmed</strong> once everyone is Paid!
            </p>
          </div>
          {allPaid && (
            <span className="rounded-full bg-emerald-100 text-[#1BA672] px-3 py-1 text-xs font-extrabold">
              ALL PAID ✓
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100">
          {group.split.participants.map((p) => (
            <div key={p.participant_id} className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  style={{ backgroundColor: p.avatar_color }}
                  className="w-9 h-9 rounded-full text-white text-xs font-extrabold flex items-center justify-center shrink-0"
                >
                  {p.avatar_initials}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-[#1C1C28] truncate">
                    {p.display_name} {p.user_id === currentUser.id && <span className="text-[10px] text-[#FC8019]">(You)</span>}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {p.payment?.provider_reference ? `Ref: ${p.payment.provider_reference}` : 'Awaiting simulated payment'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-extrabold text-[#1C1C28]">{formatINR(p.final_total)}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                    p.payment_status === 'Paid'
                      ? 'bg-emerald-50 text-[#1BA672]'
                      : p.payment_status === 'Failed'
                      ? 'bg-red-50 text-red-600'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {p.payment_status}
                </span>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => onTrack(group.id)}
          className="w-full rounded-2xl bg-[#1C1C28] hover:bg-[#2a2a3d] text-white py-3.5 text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
        >
          Go to Live Group Tracking <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
