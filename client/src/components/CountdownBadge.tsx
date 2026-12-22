import React, { useEffect, useState } from 'react';
import { Clock, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import type { GroupStatus } from '../types';

interface CountdownBadgeProps {
  expiresAt: number;
  status: GroupStatus;
  serverOffsetMs?: number;
  size?: 'sm' | 'md' | 'lg';
  onExpire?: () => void;
}

export const CountdownBadge: React.FC<CountdownBadgeProps> = ({
  expiresAt,
  status,
  serverOffsetMs = 0,
  size = 'sm',
  onExpire,
}) => {
  const [now, setNow] = useState(() => Date.now() + serverOffsetMs);

  useEffect(() => {
    if (status !== 'Matching') return;
    const id = setInterval(() => {
      const current = Date.now() + serverOffsetMs;
      setNow(current);
      if (current >= expiresAt) {
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt, status, serverOffsetMs, onExpire]);

  const sizeClass =
    size === 'lg'
      ? 'px-4 py-2 text-sm font-extrabold gap-2'
      : size === 'md'
      ? 'px-3 py-1.5 text-xs font-bold gap-1.5'
      : 'px-2.5 py-1 text-[11px] font-bold gap-1';

  if (status === 'Delivered') {
    return (
      <span className={`inline-flex items-center rounded-full bg-emerald-50 text-[#1BA672] border border-emerald-200 ${sizeClass}`}>
        <CheckCircle2 className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
        Delivered
      </span>
    );
  }
  if (status === 'Expired' || status === 'Cancelled') {
    return (
      <span className={`inline-flex items-center rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${sizeClass}`}>
        <AlertCircle className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
        {status}
      </span>
    );
  }
  if (status !== 'Matching') {
    return (
      <span className={`inline-flex items-center rounded-full bg-amber-50 text-amber-700 border border-amber-200 ${sizeClass}`}>
        <Lock className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
        {status}
      </span>
    );
  }

  const remainingMs = Math.max(0, expiresAt - now);
  const totalSec = Math.floor(remainingMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isUrgent = totalSec <= 180;

  return (
    <span
      className={`inline-flex items-center rounded-full tabular-nums tracking-tight ${sizeClass} ${
        isUrgent
          ? 'bg-red-50 text-red-600 border border-red-200 animate-pulse'
          : 'bg-[#FFF3E8] text-[#E26A08] border border-[#FC8019]/30'
      }`}
    >
      <Clock className={size === 'lg' ? 'w-4 h-4' : 'w-3.5 h-3.5'} />
      {remainingMs <= 0 ? 'Locking…' : size === 'lg' ? `Group closes in ${formatted}` : formatted}
    </span>
  );
};
