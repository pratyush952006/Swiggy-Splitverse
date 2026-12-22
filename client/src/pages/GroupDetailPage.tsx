import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  MapPin,
  Users,
  Plus,
  Minus,
  Trash2,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  Star,
  AlertTriangle,
} from 'lucide-react';
import type { GroupOrder, MenuItem, User } from '../types';
import { api, formatINR } from '../api';
import { CountdownBadge } from '../components/CountdownBadge';
import { FoodImage } from '../components/FoodImage';

interface GroupDetailPageProps {
  groupId: string;
  currentUser: User;
  serverOffsetMs: number;
  onBack: () => void;
  onCheckout: (groupId: string) => void;
  onTrack: (groupId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
  onGroupChange?: (group: GroupOrder) => void;
}

export const GroupDetailPage: React.FC<GroupDetailPageProps> = ({
  groupId,
  currentUser,
  serverOffsetMs,
  onBack,
  onCheckout,
  onTrack,
  onToast,
  onGroupChange,
}) => {
  const [group, setGroup] = useState<GroupOrder | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadGroupAndMenu = async () => {
    try {
      const { group: g } = await api.getGroup(groupId);
      setGroup(g);
      onGroupChange?.(g);
      if (menuItems.length === 0) {
        const { menu_items } = await api.getMenu(g.restaurant_id);
        setMenuItems(menu_items);
      }
    } catch (err: any) {
      onToast('error', err.message || 'Failed to load group.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    setMenuItems([]);
    loadGroupAndMenu();
  }, [groupId]);

  // Listen to SSE live updates for this group
  useEffect(() => {
    const es = new EventSource('/api/events');
    const handle = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (!data.groupId || data.groupId === groupId) {
          loadGroupAndMenu();
        }
      } catch {}
    };
    es.addEventListener('group_updated', handle);
    es.addEventListener('demo_reset', () => loadGroupAndMenu());
    return () => es.close();
  }, [groupId]);

  const categories = useMemo(() => {
    const cats = new Set(menuItems.map((i) => i.category));
    return ['All', ...Array.from(cats)];
  }, [menuItems]);

  const filteredMenu = useMemo(
    () => (selectedCategory === 'All' ? menuItems : menuItems.filter((i) => i.category === selectedCategory)),
    [menuItems, selectedCategory]
  );

  if (loading || !group) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-64 rounded-[2rem] bg-slate-200/70 animate-pulse" />
      </div>
    );
  }

  const myParticipant = group.participants.find((p) => p.user_id === currentUser.id);
  const isMember = Boolean(myParticipant);
  const isHost = group.host_id === currentUser.id;
  const isLocked = group.status !== 'Matching';
  const mySplit = group.split.participants.find((p) => p.user_id === currentUser.id);
  const otherParticipants = group.split.participants.filter((p) => p.user_id !== currentUser.id);

  const handleJoin = async () => {
    setBusyId('join');
    try {
      const { group: updated } = await api.joinGroup(group.id, {
        user_id: currentUser.id,
        restaurant_id: group.restaurant_id,
        zone_id: currentUser.zone_id,
      });
      setGroup(updated);
      onToast('success', `You joined ${group.title}! Add your items now.`);
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleLeave = async () => {
    setBusyId('leave');
    try {
      await api.leaveGroup(group.id, currentUser.id);
      onToast('info', 'You left the group and your items were removed.');
      onBack();
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddItem = async (itemId: string) => {
    setBusyId(itemId);
    try {
      const { group: updated } = await api.addItem(group.id, currentUser.id, itemId, 1);
      setGroup(updated);
      onToast('success', 'Added to YOUR basket!');
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleQty = async (lineId: string, nextQty: number) => {
    setBusyId(lineId);
    try {
      const { group: updated } =
        nextQty <= 0
          ? await api.removeItem(group.id, lineId, currentUser.id)
          : await api.updateItem(group.id, lineId, currentUser.id, nextQty);
      setGroup(updated);
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleHostLock = async () => {
    setBusyId('lock');
    try {
      const { group: updated } = await api.lockGroup(group.id, currentUser.id);
      setGroup(updated);
      onToast('success', 'Group locked! Moving to Split Checkout.');
      onCheckout(group.id);
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 pb-32 md:pb-16 space-y-6">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#1C1C28] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Live Groups
      </button>

      {/* Group Hero Banner */}
      <section className="relative rounded-[2rem] overflow-hidden shadow-lg border border-slate-200 bg-[#1C1C28] text-white">
        <FoodImage
          src={group.restaurant_image}
          alt={group.restaurant_name}
          emoji={group.restaurant_emoji}
          className="absolute inset-0 w-full h-full opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1C1C28]/95 via-[#1C1C28]/80 to-[#1C1C28]/45" />

        <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <CountdownBadge
                expiresAt={group.expires_at}
                status={group.status}
                serverOffsetMs={serverOffsetMs}
                size="lg"
                onExpire={loadGroupAndMenu}
              />
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur px-3 py-1.5 text-xs font-bold">
                <MapPin className="w-3.5 h-3.5 text-[#FC8019]" /> {group.zone_name} · {group.zone_landmark}
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">{group.title}</h1>
            <p className="text-sm text-white/80 font-medium flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{group.restaurant_emoji} {group.restaurant_name}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#1BA672] text-[#1BA672]" /> {group.restaurant_rating}
              </span>
              <span>•</span>
              <span>{group.restaurant_eta_mins} min ETA</span>
              <span>•</span>
              <span>Host: {group.host_name}</span>
            </p>
            {group.note && (
              <p className="text-xs text-amber-200 font-medium bg-white/10 inline-block px-3 py-1.5 rounded-xl">
                Note: {group.note}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isMember && !isLocked && (
              <button
                onClick={handleJoin}
                disabled={busyId === 'join' || group.is_full}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FC8019] hover:bg-[#E26A08] px-6 py-3 text-sm font-extrabold shadow-lg shadow-[#FC8019]/35 cursor-pointer disabled:opacity-50"
              >
                {group.is_full ? 'Group Full' : busyId === 'join' ? 'Joining…' : 'Join This Group'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {isMember && !isLocked && isHost && (
              <button
                onClick={handleHostLock}
                disabled={busyId === 'lock'}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-[#1C1C28] px-5 py-3 text-sm font-extrabold shadow cursor-pointer"
              >
                <Lock className="w-4 h-4" /> Lock &amp; Checkout Now
              </button>
            )}
            {isMember && (
              <button
                onClick={() => (isLocked && ['Confirmed', 'Preparing', 'Out for delivery', 'Delivered'].includes(group.status) ? onTrack(group.id) : onCheckout(group.id))}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#1BA672] hover:bg-[#158e60] text-white px-5 py-3 text-sm font-extrabold shadow cursor-pointer"
              >
                {['Confirmed', 'Preparing', 'Out for delivery', 'Delivered'].includes(group.status)
                  ? 'Track Order'
                  : 'Review Split Checkout'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {isMember && !isLocked && (
              <button
                onClick={handleLeave}
                disabled={busyId === 'leave'}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-white/10 hover:bg-red-500/80 text-white px-4 py-3 text-xs font-bold transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Leave Group
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Compatibility & Lock Warning Banner */}
      {!isMember && currentUser.zone_id !== group.zone_id && !isLocked && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3 text-sm text-amber-900">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-extrabold">Delivery Zone Mismatch</p>
            <p className="text-xs mt-0.5">
              Your profile zone differs from <strong>{group.zone_name}</strong>. The backend strictly prevents joining incompatible zones — switch your campus zone in the top bar if you want to meet at {group.zone_name}.
            </p>
          </div>
        </div>
      )}

      {isLocked && (
        <div className="rounded-2xl bg-slate-100 border border-slate-300 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-slate-600" />
            <div>
              <p className="font-extrabold text-sm text-[#1C1C28]">This group is {group.status}</p>
              <p className="text-xs text-slate-600">
                Joining and basket edits are disabled after lock-in. Policy notice: cancellations/refunds are not guaranteed post-lock.
              </p>
            </div>
          </div>
          <button
            onClick={() => onTrack(group.id)}
            className="shrink-0 rounded-xl bg-[#1C1C28] text-white px-4 py-2 text-xs font-bold cursor-pointer"
          >
            View Tracking →
          </button>
        </div>
      )}

      {/* Main Split Layout: Menu (Left 7) + Personal Basket & Group Summary (Right 5) */}
      <div className="grid lg:grid-cols-12 gap-7 items-start">
        {/* LEFT: Menu */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-extrabold text-[#1C1C28]">
              {group.restaurant_name} Menu
            </h2>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold border transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#FC8019] text-white border-[#FC8019]'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#FC8019]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {filteredMenu.map((item) => {
              const myLine = mySplit?.items.find((l) => l.menu_item_id === item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-3.5 shadow-sm flex gap-3.5 items-center hover:border-[#FC8019]/50 transition"
                >
                  <div className="relative shrink-0">
                    <FoodImage src={item.image_url} alt={item.name} className="w-24 h-24 rounded-2xl" />
                    {item.is_bestseller === 1 && (
                      <span className="absolute -top-1.5 -left-1.5 rounded-full bg-[#FC8019] text-white text-[9px] font-extrabold px-2 py-0.5 shadow">
                        BEST
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-3 h-3 rounded-sm border flex items-center justify-center shrink-0 ${
                            item.is_veg ? 'border-emerald-600' : 'border-red-600'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              item.is_veg ? 'bg-emerald-600' : 'bg-red-600'
                            }`}
                          />
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase truncate">{item.category}</span>
                      </div>
                      <h3 className="font-extrabold text-sm text-[#1C1C28] line-clamp-1 mt-0.5">{item.name}</h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-snug">{item.description}</p>
                    </div>

                    <div className="flex items-center justify-between mt-2.5">
                      <span className="text-sm font-extrabold text-[#1C1C28]">{formatINR(item.price)}</span>
                      {myLine && !isLocked ? (
                        <div className="inline-flex items-center gap-2 rounded-xl bg-[#FFF3E8] border border-[#FC8019] px-2 py-1">
                          <button
                            onClick={() => handleQty(myLine.id, myLine.quantity - 1)}
                            className="text-[#E26A08] hover:scale-110 cursor-pointer"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-extrabold text-[#E26A08] w-4 text-center">
                            {myLine.quantity}
                          </span>
                          <button
                            onClick={() => handleQty(myLine.id, myLine.quantity + 1)}
                            className="text-[#E26A08] hover:scale-110 cursor-pointer"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => (isMember ? handleAddItem(item.id) : handleJoin())}
                          disabled={isLocked || busyId === item.id}
                          className="rounded-xl bg-white hover:bg-[#FC8019] hover:text-white text-[#1BA672] border border-slate-200 hover:border-[#FC8019] px-3.5 py-1.5 text-xs font-extrabold shadow-sm transition disabled:opacity-40 cursor-pointer"
                        >
                          {isLocked ? 'Locked' : !isMember ? 'Join & Add' : '+ ADD'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT: Persistent Personal Basket + Other Participants */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-5">
          {/* YOUR BASKET (Visually unmistakable!) */}
          <div className="rounded-[2rem] bg-white border-2 border-[#FC8019] shadow-xl shadow-[#FC8019]/10 overflow-hidden">
            <div className="bg-gradient-to-r from-[#FC8019] to-[#E26A08] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5" />
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/85">
                    Personal Ownership
                  </p>
                  <h3 className="font-extrabold text-base leading-tight">
                    Your Basket ({currentUser.display_name})
                  </h3>
                </div>
              </div>
              {mySplit && (
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-extrabold">
                  {mySplit.item_count} item{mySplit.item_count === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div className="p-5 space-y-3">
              {!isMember ? (
                <div className="text-center py-4 space-y-3">
                  <p className="text-sm font-semibold text-slate-600">
                    Join this group to add your own items and split the ₹{group.restaurant_delivery_fee} delivery fee.
                  </p>
                  {!isLocked && (
                    <button
                      onClick={handleJoin}
                      disabled={group.is_full}
                      className="w-full rounded-2xl bg-[#FC8019] hover:bg-[#E26A08] text-white py-3 text-sm font-extrabold cursor-pointer"
                    >
                      Join Group Now
                    </button>
                  )}
                </div>
              ) : !mySplit || mySplit.items.length === 0 ? (
                <p className="text-sm text-slate-500 py-4 text-center">
                  Your personal basket is empty. Tap <strong>+ ADD</strong> on the menu!
                </p>
              ) : (
                <>
                  {mySplit.items.map((line) => (
                    <div
                      key={line.id}
                      className="flex items-center gap-3 rounded-2xl bg-[#FFF8F2] border border-[#FC8019]/20 p-2.5"
                    >
                      <FoodImage src={line.item_image} alt={line.item_name} className="w-11 h-11 rounded-xl shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-extrabold text-[#1C1C28] truncate">{line.item_name}</p>
                        <p className="text-[11px] font-semibold text-slate-500">
                          {formatINR(line.unit_price)} × {line.quantity} = <strong className="text-[#1C1C28]">{formatINR(line.unit_price * line.quantity)}</strong>
                        </p>
                      </div>
                      {!isLocked && (
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleQty(line.id, line.quantity - 1)}
                            className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:border-[#FC8019] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-extrabold w-4 text-center">{line.quantity}</span>
                          <button
                            onClick={() => handleQty(line.id, line.quantity + 1)}
                            className="w-6 h-6 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:border-[#FC8019] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleQty(line.id, 0)}
                            className="w-6 h-6 rounded-lg text-red-500 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Mini personal breakdown */}
                  <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Your items subtotal</span>
                      <span className="font-bold text-[#1C1C28]">{formatINR(mySplit.item_subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Est. GST (5%) + Platform fee</span>
                      <span className="font-bold text-[#1C1C28]">{formatINR(mySplit.tax + mySplit.platform_fee)}</span>
                    </div>
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Your delivery fee share (est.)</span>
                      <span>
                        <span className="line-through text-slate-400 mr-1">{formatINR(mySplit.solo_delivery_fee)}</span>
                        <strong className="text-[#1BA672]">{formatINR(mySplit.allocated_delivery_fee)}</strong>
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-[#1C1C28] pt-2 border-t border-dashed border-slate-200">
                      <span>Your Share (Est.)</span>
                      <span className="text-[#FC8019]">{formatINR(mySplit.final_total)}</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center justify-between text-xs font-bold text-[#1BA672]">
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> SplitVerse Savings
                    </span>
                    <span>You save ~{formatINR(mySplit.estimated_savings)}</span>
                  </div>

                  <button
                    onClick={() => onCheckout(group.id)}
                    className="w-full rounded-2xl bg-[#1C1C28] hover:bg-[#2a2a3d] text-white py-3 text-sm font-extrabold flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    Proceed to Split Checkout <ArrowRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* OTHER PARTICIPANTS (Read-only — Ownership strictly enforced!) */}
          <div className="rounded-3xl bg-white border border-slate-200/80 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-[#1C1C28] flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-500" />
                Other Group Members ({otherParticipants.length})
              </h3>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                Read-only
              </span>
            </div>

            {otherParticipants.length === 0 ? (
              <p className="text-xs text-slate-500">
                No other students yet. Use the Demo Persona Switcher (bottom-left) to join as another student and test live ownership!
              </p>
            ) : (
              <div className="space-y-2.5">
                {otherParticipants.map((p) => (
                  <div key={p.participant_id} className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          style={{ backgroundColor: p.avatar_color }}
                          className="w-6 h-6 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center shrink-0"
                        >
                          {p.avatar_initials}
                        </span>
                        <span className="text-xs font-extrabold text-[#1C1C28] truncate">
                          {p.display_name} {p.role === 'host' && <span className="text-[10px] text-[#FC8019]">(Host)</span>}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-slate-700">
                        {formatINR(p.item_subtotal)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {p.items.length > 0
                        ? p.items.map((l) => `${l.quantity}× ${l.item_name}`).join(' · ')
                        : 'Choosing items…'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-slate-50 border border-slate-200/70 p-2.5 flex items-start gap-2 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#1BA672] shrink-0 mt-0.5" />
              <span>
                <strong>Ownership rule:</strong> Even the host cannot edit or remove another participant’s items. Enforced on the backend API.
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
