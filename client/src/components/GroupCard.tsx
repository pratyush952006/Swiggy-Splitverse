import React from 'react';
import { MapPin, Users, ArrowRight, Sparkles, CheckCircle2, Lock } from 'lucide-react';
import type { GroupOrder } from '../types';
import { CountdownBadge } from './CountdownBadge';
import { FoodImage } from './FoodImage';
import { formatINR } from '../api';

interface GroupCardProps {
  group: GroupOrder;
  currentUserId: string;
  currentZoneId: string;
  serverOffsetMs: number;
  onOpen: (groupId: string) => void;
  onJoin: (group: GroupOrder) => void;
  onExpireRefresh: () => void;
}

export const GroupCard: React.FC<GroupCardProps> = ({
  group,
  currentUserId,
  currentZoneId,
  serverOffsetMs,
  onOpen,
  onJoin,
  onExpireRefresh,
}) => {
  const isMember = group.participants.some((p) => p.user_id === currentUserId);
  const sameZone = group.zone_id === currentZoneId;
  const estShare = Math.round((group.restaurant_delivery_fee || 40) / Math.max(group.joined_count + (isMember ? 0 : 1), 1));
  const estSavings = Math.max(0, (group.restaurant_delivery_fee || 40) - estShare);

  return (
    <article className="swiggy-card frost-card group rounded-3xl overflow-hidden flex flex-col">
      {/* Top visual banner */}
      <div className="relative h-36 overflow-hidden cursor-pointer" onClick={() => onOpen(group.id)}>
        <FoodImage
          src={group.restaurant_image}
          alt={group.restaurant_name}
          emoji={group.restaurant_emoji}
          className="w-full h-full group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

        {/* Timer badge */}
        <div className="absolute top-3 left-3">
          <CountdownBadge
            expiresAt={group.expires_at}
            status={group.status}
            serverOffsetMs={serverOffsetMs}
            size="sm"
            onExpire={onExpireRefresh}
          />
        </div>

        {/* Zone match badge */}
        <div className="absolute top-3 right-3">
          {sameZone ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#1BA672] text-white px-2.5 py-1 text-[10px] font-bold shadow">
              <Sparkles className="w-3 h-3" /> Your Zone
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 backdrop-blur text-white px-2.5 py-1 text-[10px] font-semibold">
              <MapPin className="w-3 h-3" /> Other Zone
            </span>
          )}
        </div>

        {/* Restaurant title overlay */}
        <div className="absolute bottom-3 left-3 right-3 text-white flex items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-white/85 line-clamp-1">
              {group.restaurant_emoji} {group.restaurant_name} · {group.restaurant_distance_km} km
            </p>
            <h3 className="text-base font-extrabold leading-tight line-clamp-1">{group.title}</h3>
          </div>
          <span className="shrink-0 rounded-lg bg-white/95 text-[#1C1C28] px-2 py-0.5 text-[11px] font-extrabold shadow">
            {group.restaurant_eta_mins} min
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        {/* Drop zone & capacity */}
        <div className="flex items-center justify-between text-xs text-slate-600 gap-2">
          <span className="inline-flex items-center gap-1 font-semibold truncate">
            <MapPin className="w-3.5 h-3.5 text-[#FC8019] shrink-0" />
            {group.zone_name}
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-[#1C1C28] shrink-0">
            <Users className="w-3.5 h-3.5 text-slate-500" />
            {group.joined_count}/{group.capacity} joined
          </span>
        </div>

        {/* Participant avatar stack + items preview */}
        <div className="flex items-center gap-2.5">
          <div className="flex -space-x-2 shrink-0">
            {group.participants.slice(0, 4).map((p) => (
              <div
                key={p.id}
                title={p.display_name}
                style={{ backgroundColor: p.avatar_color }}
                className="w-7 h-7 rounded-full border-2 border-white text-white text-[10px] font-extrabold flex items-center justify-center shadow-sm"
              >
                {p.avatar_initials}
              </div>
            ))}
            {group.joined_count > 4 && (
              <div className="w-7 h-7 rounded-full border-2 border-white bg-slate-800 text-white text-[10px] font-bold flex items-center justify-center">
                +{group.joined_count - 4}
              </div>
            )}
          </div>
          <p className="text-xs text-slate-500 line-clamp-1 flex-1">
            {group.item_preview.length > 0
              ? group.item_preview.slice(0, 3).join(' · ')
              : 'Be the first to add an item!'}
          </p>
        </div>

        {/* Savings pill */}
        <div className="rounded-xl bg-emerald-50/90 border border-emerald-200/70 px-3 py-2 flex items-center justify-between text-xs">
          <span className="text-emerald-800 font-semibold">Est. delivery fee share</span>
          <span className="font-extrabold text-[#1BA672]">
            {formatINR(estShare)} <span className="text-[10px] font-semibold text-emerald-700">(Save ~{formatINR(estSavings)})</span>
          </span>
        </div>

        {/* CTA Row */}
        <div className="mt-auto pt-1 flex items-center gap-2">
          {isMember ? (
            <button
              onClick={() => onOpen(group.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#1C1C28] hover:bg-[#2d2d3f] text-white px-4 py-2.5 text-sm font-bold transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-[#1BA672]" />
              {group.status === 'Matching' ? 'Open My Basket' : `Track · ${group.status}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : group.status !== 'Matching' ? (
            <button
              onClick={() => onOpen(group.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 text-sm font-bold transition cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              View {group.status} Order
            </button>
          ) : group.is_full ? (
            <button
              onClick={() => onOpen(group.id)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-100 text-slate-500 px-4 py-2.5 text-sm font-bold cursor-pointer"
            >
              Group Full ({group.joined_count}/{group.capacity})
            </button>
          ) : (
            <button
              onClick={() => onJoin(group)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-2xl bg-[#FC8019] hover:bg-[#E26A08] text-white px-4 py-2.5 text-sm font-extrabold shadow-md shadow-[#FC8019]/25 transition active:scale-[0.98] cursor-pointer"
            >
              Join Group
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
