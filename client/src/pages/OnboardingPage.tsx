import React, { useRef, useState } from 'react';
import {
  MapPin,
  ShieldCheck,
  ArrowRight,
  Snowflake,
  Upload,
  GraduationCap,
  CheckCircle2,
  X,
  Flame,
  Clock,
  Wallet,
  Camera,
  ScanLine,
  Sparkles,
} from 'lucide-react';
import type { Zone } from '../types';
import { Snowfall } from '../components/Snowfall';
import { CollegeSearchSelect } from '../components/CollegeSearchSelect';

interface OnboardingPageProps {
  zones: Zone[];
  onSignIn: (name: string, zoneId: string, collegeName: string, idPhotoPreview?: string) => Promise<void>;
}

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  zones,
  onSignIn,
}) => {
  const [name, setName] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [zoneId, setZoneId] = useState(zones[0]?.id || 'zone-north-hostel-a');
  const [customHostel, setCustomHostel] = useState(zones[0]?.name || 'Hostel Block A');
  const [idPhotoPreview, setIdPhotoPreview] = useState<string | null>(null);
  const [idPhotoName, setIdPhotoName] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    setIdPhotoName(file.name);
    setIsScanning(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdPhotoPreview(reader.result);
        setTimeout(() => setIsScanning(false), 1800);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleHostelChange = (val: string) => {
    setCustomHostel(val);
    const matched = zones.find(
      (z) => z.name.toLowerCase() === val.trim().toLowerCase()
    );
    if (matched) {
      setZoneId(matched.id);
    } else if (zones[0]) {
      setZoneId(zones[0].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !collegeName.trim()) return;
    setLoading(true);
    try {
      if (customHostel.trim()) {
        try {
          localStorage.setItem('splitverse_custom_hostel', customHostel.trim());
        } catch {}
      }
      await onSignIn(name.trim(), zoneId, collegeName.trim(), idPhotoPreview || undefined);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#071526] via-[#0E2A47] to-[#133B5C] flex flex-col">
      <Snowfall count={32} />

      {/* Aurora Winter Glow Orbs */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-sky-400/20 blur-[110px]" />
      <div className="pointer-events-none absolute top-1/3 right-0 w-[420px] h-[420px] rounded-full bg-[#FC8019]/25 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 w-[380px] h-[380px] rounded-full bg-indigo-400/15 blur-[100px]" />

      {/* Moving Winter Ticker */}
      <div className="relative z-30 bg-[#FC8019] text-white py-1.5 overflow-hidden border-b border-white/20">
        <div className="animate-marquee text-[11px] font-black uppercase tracking-widest flex items-center gap-8">
          <span>❄️ WINTER CAMPUS DROP 2026</span>
          <span>🔥 HOT PIZZA · COLD NIGHT · ZERO SOLO FEES</span>
          <span>🎓 VERIFY WITH DEMO COLLEGE ID</span>
          <span>⚡ 10-MINUTE LIVE MATCHING WINDOW</span>
          <span>💸 PAY ONLY YOUR OWN ITEMS — NEVER EQUAL FOOD SPLITS</span>
          <span>❄️ WINTER CAMPUS DROP 2026</span>
          <span>🔥 HOT PIZZA · COLD NIGHT · ZERO SOLO FEES</span>
          <span>🎓 VERIFY WITH DEMO COLLEGE ID</span>
          <span>⚡ 10-MINUTE LIVE MATCHING WINDOW</span>
          <span>💸 PAY ONLY YOUR OWN ITEMS — NEVER EQUAL FOOD SPLITS</span>
        </div>
      </div>

      <div className="relative z-30 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 grid lg:grid-cols-12 gap-10 items-center">
        {/* Left Hero — Crazy Swiggy Fire on Winter Ice */}
        <div className="lg:col-span-6 text-white space-y-6 animate-slide-up">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 backdrop-blur border border-sky-300/40 px-3.5 py-1 text-[11px] font-black uppercase tracking-wider text-sky-200">
              <Snowflake className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '9s' }} />
              Winter Edition · Live
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FC8019] px-3 py-1 text-[11px] font-black uppercase tracking-wider shadow-lg -rotate-2">
              <Flame className="w-3.5 h-3.5" /> Hostel Hot Drop
            </span>
          </div>

          <div>
            <p className="text-sm sm:text-base font-extrabold uppercase tracking-[0.2em] text-sky-300 mb-1">
              SWIGGY
            </p>
            <h1 className="font-display text-5xl sm:text-7xl font-extrabold leading-[0.94] tracking-tight">
              Split<span className="text-[#FC8019] drop-shadow-[0_4px_24px_rgba(252,128,25,0.45)]">Verse</span>
              <span className="inline-block ml-2 text-4xl sm:text-5xl align-top">❄️</span>
            </h1>
          </div>

          <p className="text-xl sm:text-2xl font-extrabold text-sky-100 leading-snug max-w-lg">
            Cold nights hit different with <span className="text-[#FF9D42] underline decoration-wavy decoration-[#FC8019] underline-offset-4">hot food</span> &amp; ₹10 delivery.
          </p>

          <p className="text-sm sm:text-base text-sky-200/85 max-w-md leading-relaxed font-medium">
            Join verified college mates in a 10-minute drop cluster. Everyone orders their own cravings, splits <strong>only</strong> the delivery fee, and pays separately.
          </p>

          {/* Polar frosted value chips */}
          <div className="grid grid-cols-3 gap-3 max-w-lg pt-1">
            {[
              { icon: GraduationCap, title: 'Campus Only', sub: 'Student ID preview' },
              { icon: Clock, title: '10-Min Lock', sub: 'Live countdown' },
              { icon: Wallet, title: 'Fair Split', sub: 'Pay your own' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-3 hover:bg-white/15 transition"
                >
                  <Icon className="w-5 h-5 text-[#FF9D42] mb-1.5" />
                  <p className="font-extrabold text-xs sm:text-sm text-white">{item.title}</p>
                  <p className="text-[10px] sm:text-[11px] text-sky-200/80">{item.sub}</p>
                </div>
              );
            })}
          </div>

          {/* Tilted Floating Food Polaroid */}
          <div className="hidden sm:flex items-center gap-4 bg-white/95 text-[#0B192C] rounded-[1.75rem] p-3.5 shadow-2xl border-2 border-sky-200 max-w-md animate-float-slow">
            <img
              src="https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=240&q=80"
              alt="Campus Crust Pizza"
              className="w-20 h-20 rounded-2xl object-cover shrink-0 shadow"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-[#FC8019] uppercase tracking-wide">❄ 08:30 LEFT</span>
                <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">
                  4 joined
                </span>
              </div>
              <p className="font-display font-extrabold text-base mt-0.5 truncate">Campus Crust · Block A</p>
              <p className="text-xs text-slate-600 font-semibold truncate">Save ~₹30 delivery / person</p>
            </div>
          </div>
        </div>

        {/* Right Sign-Up Card — Frosted Snow Glass with College Name + ID Photo Upload */}
        <div className="lg:col-span-6">
          <div className="frost-card rounded-[2.25rem] p-6 sm:p-8 shadow-2xl border-2 border-white/80 animate-slide-up">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B192C] leading-tight">
                  Campus Check-In 🎓
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                  Enter your college &amp; snap your ID to unlock live winter group drops.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-sky-100 text-sky-700 border border-sky-200 px-2.5 py-1 text-[10px] font-black uppercase">
                Student Only
              </span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Pratyush"
                    maxLength={28}
                    required
                    className="w-full rounded-2xl border-2 border-sky-100 bg-white focus:border-[#FC8019] focus:ring-4 focus:ring-[#FC8019]/15 px-3.5 py-2.5 text-sm font-bold text-[#0B192C] outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                    Hostel / Drop Zone
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#FC8019] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      list="hostel-zone-list"
                      value={customHostel}
                      onChange={(e) => handleHostelChange(e.target.value)}
                      placeholder="Type hostel / gate / block..."
                      maxLength={40}
                      required
                      className="w-full rounded-2xl border-2 border-sky-100 bg-white focus:border-[#FC8019] focus:ring-4 focus:ring-[#FC8019]/15 pl-9 pr-3 py-2.5 text-sm font-bold text-[#0B192C] outline-none transition"
                    />
                    <datalist id="hostel-zone-list">
                      {zones.map((z) => (
                        <option key={z.id} value={z.name} />
                      ))}
                    </datalist>
                  </div>
                </div>
              </div>

              {/* Quick Hostel Zone Chips */}
              <div className="flex flex-wrap gap-1.5 -mt-1.5">
                {zones.map((z) => {
                  const active = customHostel.trim().toLowerCase() === z.name.toLowerCase();
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => handleHostelChange(z.name)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold border transition cursor-pointer ${
                        active
                          ? 'bg-[#0B192C] text-white border-[#0B192C]'
                          : 'bg-sky-50/90 text-slate-600 border-sky-200 hover:border-[#FC8019]'
                      }`}
                    >
                      {z.name}
                    </button>
                  );
                })}
              </div>

              {/* Searchable College / University Selector (180+ colleges) */}
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                  College / University Name
                </label>
                <CollegeSearchSelect value={collegeName} onChange={setCollegeName} required />
              </div>

              {/* CRAZY Holographic College ID Scanner & Uploader */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-600">
                    <ScanLine className="w-3.5 h-3.5 text-[#FC8019]" /> College ID Scanner
                  </label>
                  <span className="text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Local only · instant pass
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleFile(e.target.files?.[0])}
                  className="hidden"
                />

                {idPhotoPreview ? (
                  /* Holographic Student Pass Preview Card */
                  <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#071526] via-[#0F2C4C] to-[#1E3A5F] p-4 text-white shadow-2xl border border-sky-300/40 group">
                    {/* Animated shimmer */}
                    <div className="pointer-events-none absolute inset-0 holo-sheen" />

                    {/* Sweeping Laser Scan Line */}
                    {isScanning && (
                      <div
                        className="pointer-events-none absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent shadow-[0_0_16px_4px_rgba(56,189,248,0.8)] animate-scan-laser z-20"
                      />
                    )}

                    <div className="relative z-10 flex items-center gap-4">
                      {/* Photo frame with viewfinder corners */}
                      <div className="relative w-24 h-20 rounded-2xl overflow-hidden shrink-0 border-2 border-white/80 shadow-lg bg-black/40">
                        <img
                          src={idPhotoPreview}
                          alt="College ID Preview"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-[#FC8019]" />
                        <span className="absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-[#FC8019]" />
                        <span className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-[#38BDF8]" />
                        <span className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-[#38BDF8]" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 px-2 py-0.5 text-[10px] font-black text-emerald-300 uppercase">
                            <CheckCircle2 className="w-3 h-3" />
                            {isScanning ? 'Scanning…' : 'Pass Ready'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setIdPhotoPreview(null);
                              setIdPhotoName('');
                              setIsScanning(false);
                              if (fileInputRef.current) fileInputRef.current.value = '';
                            }}
                            className="w-6 h-6 rounded-full bg-white/15 hover:bg-red-500 text-white flex items-center justify-center transition cursor-pointer"
                            aria-label="Remove ID photo"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="font-display font-extrabold text-sm truncate">
                          {name.trim() || 'Student Name'}
                        </p>
                        <p className="text-[11px] text-sky-200 truncate font-semibold">
                          {collegeName.trim() || 'College / University'}
                        </p>
                        <p className="text-[10px] text-[#FF9D42] truncate font-bold flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {customHostel.trim() || 'Drop Zone'} · <span className="text-sky-300/80">{idPhotoName}</span>
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Glowing Camera Viewfinder Dropzone */
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      handleFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`relative w-full rounded-3xl overflow-hidden p-5 flex items-center justify-center gap-4 text-left transition cursor-pointer group ${
                      dragActive
                        ? 'bg-gradient-to-br from-[#FC8019]/20 to-sky-100 ring-4 ring-[#FC8019]/30'
                        : 'bg-gradient-to-br from-[#071526] via-[#0F2C4C] to-[#133B5C] hover:shadow-xl hover:shadow-sky-900/20'
                    }`}
                  >
                    {/* Subtle holographic shimmer */}
                    {!dragActive && <div className="pointer-events-none absolute inset-0 holo-sheen opacity-60" />}

                    {/* Corner viewfinder brackets */}
                    <span className="absolute top-2.5 left-2.5 w-4 h-4 border-t-2 border-l-2 border-[#FC8019] rounded-tl-md" />
                    <span className="absolute top-2.5 right-2.5 w-4 h-4 border-t-2 border-r-2 border-sky-300 rounded-tr-md" />
                    <span className="absolute bottom-2.5 left-2.5 w-4 h-4 border-b-2 border-l-2 border-sky-300 rounded-bl-md" />
                    <span className="absolute bottom-2.5 right-2.5 w-4 h-4 border-b-2 border-r-2 border-[#FC8019] rounded-br-md" />

                    <div className={`relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-lg transition group-hover:scale-110 ${
                      dragActive ? 'bg-[#FC8019] text-white' : 'bg-[#FC8019] text-white'
                    }`}>
                      <Camera className="w-6 h-6" />
                    </div>
                    <div className="relative z-10 flex-1 min-w-0">
                      <p className={`font-display text-sm sm:text-base font-extrabold leading-tight ${dragActive ? 'text-[#0B192C]' : 'text-white'}`}>
                        Scan or Drop Your College ID
                      </p>
                      <p className={`text-[11px] font-medium mt-0.5 flex items-center gap-1.5 ${dragActive ? 'text-slate-700' : 'text-sky-200/90'}`}>
                        <Upload className="w-3 h-3 text-[#FF9D42]" /> Generates instant holographic Student Pass · JPG/PNG/WebP
                      </p>
                    </div>
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-fire w-full inline-flex items-center justify-center gap-2 rounded-2xl text-white py-3.5 px-5 text-sm font-black uppercase tracking-wide transition cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Entering Winter Drop…' : 'Enter SplitVerse Winter Drop'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 flex items-start gap-2 rounded-xl bg-sky-50/90 border border-sky-200/70 p-3 text-[11px] text-slate-600 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                <strong>Privacy First:</strong> Your College ID photo stays strictly inside your browser for local preview — never uploaded to any external server. Display names are masked automatically.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
