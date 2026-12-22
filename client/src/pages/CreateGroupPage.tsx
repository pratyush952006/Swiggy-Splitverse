import React, { useEffect, useState } from 'react';
import { ArrowLeft, MapPin, Clock, Users, Sparkles, CheckCircle2 } from 'lucide-react';
import type { GroupOrder, MenuItem, Restaurant, User, Zone } from '../types';
import { api, formatINR } from '../api';
import { FoodImage } from '../components/FoodImage';

interface CreateGroupPageProps {
  currentUser: User;
  restaurants: Restaurant[];
  zones: Zone[];
  initialRestaurantId?: string;
  onBack: () => void;
  onCreated: (group: GroupOrder) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const CreateGroupPage: React.FC<CreateGroupPageProps> = ({
  currentUser,
  restaurants,
  zones,
  initialRestaurantId,
  onBack,
  onCreated,
  onToast,
}) => {
  const [restaurantId, setRestaurantId] = useState(
    initialRestaurantId || restaurants[0]?.id || ''
  );
  const [zoneId, setZoneId] = useState(currentUser.zone_id);
  const [title, setTitle] = useState('');
  const [durationMins, setDurationMins] = useState(10);
  const [capacity, setCapacity] = useState(5);
  const [note, setNote] = useState('');
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const selectedRestaurant = restaurants.find((r) => r.id === restaurantId);
  const selectedZone = zones.find((z) => z.id === zoneId);
  const selectedItem = menuItems.find((i) => i.id === selectedItemId);

  useEffect(() => {
    if (!restaurantId) return;
    api.getMenu(restaurantId).then((res) => {
      setMenuItems(res.menu_items);
      setSelectedItemId(res.menu_items[0]?.id || '');
    }).catch(() => {});
  }, [restaurantId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRestaurant || !selectedZone) return;
    setSubmitting(true);
    try {
      const { group } = await api.createGroup({
        title: title.trim() || `${selectedRestaurant.name} Split Run`,
        restaurant_id: restaurantId,
        host_id: currentUser.id,
        zone_id: zoneId,
        duration_mins: durationMins,
        capacity,
        note: note.trim(),
        initial_item_id: selectedItemId || undefined,
      });
      onToast('success', `Group created! Window open for ${durationMins} minutes.`);
      onCreated(group);
    } catch (err: any) {
      onToast('error', err.message || 'Could not create group.');
    } finally {
      setSubmitting(false);
    }
  };

  const isZoneSupported = selectedRestaurant?.supported_zones.includes(zoneId) ?? true;
  const estPerPersonFee = Math.round((selectedRestaurant?.delivery_fee || 40) / capacity);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-16">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-[#1C1C28] mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Live Groups
      </button>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <form onSubmit={handleCreate} className="lg:col-span-7 bg-white rounded-[2rem] border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              <Sparkles className="w-3.5 h-3.5" /> Start a compatible group
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#1C1C28] mt-1">Create a Group</h1>
            <p className="text-sm text-slate-500 mt-1">
              You host the matching window — you <strong>never</strong> have to collect anyone else’s money.
            </p>
          </div>

          {/* Restaurant Picker */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              1. Select Restaurant
            </label>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {restaurants.map((r) => {
                const active = r.id === restaurantId;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRestaurantId(r.id)}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                      active
                        ? 'border-[#FC8019] bg-[#FFF3E8] ring-2 ring-[#FC8019]/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <FoodImage src={r.image_url} alt={r.name} emoji={r.logo_emoji} className="w-12 h-12 rounded-xl shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-xs text-[#1C1C28] truncate">{r.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{r.eta_mins}m · {r.distance_km} km</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Delivery Zone */}
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              2. Delivery Zone (Campus Drop Cluster)
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-[#FC8019] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <select
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm font-semibold outline-none focus:bg-white focus:border-[#FC8019]"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} · {z.landmark}
                  </option>
                ))}
              </select>
            </div>
            {!isZoneSupported && (
              <p className="text-xs font-bold text-red-600 mt-1.5">
                {selectedRestaurant?.name} does not deliver to {selectedZone?.name}. Please choose another zone or restaurant.
              </p>
            )}
          </div>

          {/* Group Title & Optional First Item */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                Group Name (Optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Hostel A Pizza Run"
                maxLength={50}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold outline-none focus:bg-white focus:border-[#FC8019]"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                Add Your First Item
              </label>
              <select
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold outline-none focus:bg-white focus:border-[#FC8019]"
              >
                <option value="">Choose later in group</option>
                {menuItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} ({formatINR(item.price)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Duration & Capacity sliders */}
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/70">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1C1C28]">
                  <Clock className="w-4 h-4 text-[#FC8019]" /> Join Window
                </span>
                <span className="text-sm font-extrabold text-[#FC8019]">{durationMins} min</span>
              </div>
              <input
                type="range"
                min={2}
                max={20}
                value={durationMins}
                onChange={(e) => setDurationMins(Number(e.target.value))}
                className="w-full accent-[#FC8019] cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">Default 10 mins. Auto-locks when timer hits 00:00.</p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200/70">
              <div className="flex items-center justify-between mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1C1C28]">
                  <Users className="w-4 h-4 text-[#FC8019]" /> Max Participants
                </span>
                <span className="text-sm font-extrabold text-[#FC8019]">{capacity} people</span>
              </div>
              <input
                type="range"
                min={2}
                max={8}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="w-full accent-[#FC8019] cursor-pointer"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Delivery fee drops to ~<strong>{formatINR(estPerPersonFee)}/person</strong> when full!
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              Drop Point Note (No exact room numbers)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Same hostel · meet near main gate table"
              maxLength={120}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium outline-none focus:bg-white focus:border-[#FC8019]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !isZoneSupported}
            className="w-full rounded-2xl bg-[#FC8019] hover:bg-[#E26A08] disabled:opacity-50 text-white py-3.5 text-sm font-extrabold shadow-lg shadow-[#FC8019]/30 transition active:scale-[0.98] cursor-pointer"
          >
            {submitting ? 'Launching group...' : 'Start Group & Open Matching Window'}
          </button>
        </form>

        {/* Live Preview Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Live Preview</p>
          {selectedRestaurant && (
            <div className="bg-white rounded-[2rem] border border-slate-200 overflow-hidden shadow-lg">
              <div className="relative h-44">
                <FoodImage
                  src={selectedRestaurant.image_url}
                  alt={selectedRestaurant.name}
                  emoji={selectedRestaurant.logo_emoji}
                  className="w-full h-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                <span className="absolute top-3 left-3 rounded-full bg-[#FFF3E8] text-[#E26A08] px-3 py-1 text-xs font-extrabold">
                  ⏱ {String(durationMins).padStart(2, '0')}:00
                </span>
                <div className="absolute bottom-3 left-4 right-4 text-white">
                  <p className="text-xs font-semibold opacity-90">
                    {selectedRestaurant.logo_emoji} {selectedRestaurant.name} · {selectedRestaurant.distance_km} km
                  </p>
                  <h3 className="text-lg font-extrabold truncate">
                    {title.trim() || `${selectedRestaurant.name} Split Run`}
                  </h3>
                </div>
              </div>
              <div className="p-5 space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#FC8019]" /> {selectedZone?.name}
                  </span>
                  <span className="font-bold text-[#1C1C28]">1/{capacity} joined</span>
                </div>

                {selectedItem && (
                  <div className="rounded-2xl bg-[#FFF3E8] border border-[#FC8019]/25 p-3 flex items-center gap-3">
                    <FoodImage src={selectedItem.image_url} alt={selectedItem.name} className="w-11 h-11 rounded-xl shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-extrabold uppercase text-[#FC8019]">Your Opening Item</p>
                      <p className="text-xs font-extrabold text-[#1C1C28] truncate">{selectedItem.name}</p>
                    </div>
                    <span className="text-xs font-extrabold text-[#1C1C28]">{formatINR(selectedItem.price)}</span>
                  </div>
                )}

                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#1BA672] shrink-0 mt-0.5" />
                  <span className="text-emerald-900">
                    Only students ordering from <strong>{selectedRestaurant.name}</strong> in <strong>{selectedZone?.name}</strong> can join.
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
