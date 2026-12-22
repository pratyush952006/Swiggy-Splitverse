import React, { useState } from 'react';
import { Users, RefreshCw, ChevronUp, ChevronDown } from 'lucide-react';
import type { User } from '../types';

interface DemoUserBarProps {
  users: User[];
  currentUser: User;
  onSwitchUser: (user: User) => void;
  onResetDemo: () => void;
}

export const DemoUserBar: React.FC<DemoUserBarProps> = ({
  users,
  currentUser,
  onSwitchUser,
  onResetDemo,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 left-4 z-40 hidden md:block">
      {open ? (
        <div className="animate-slide-up bg-[#1C1C28] text-white rounded-3xl p-4 shadow-2xl border border-white/10 w-72">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#FC8019] uppercase tracking-wider">
              <Users className="w-4 h-4" /> Demo Persona Switcher
            </div>
            <button
              onClick={() => setOpen(false)}
              className="text-white/60 hover:text-white cursor-pointer"
              aria-label="Collapse demo switcher"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-white/70 mb-3 leading-snug">
            Switch students instantly to test personal basket ownership &amp; independent simulated payments!
          </p>
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            {users.slice(0, 6).map((u) => {
              const active = u.id === currentUser.id;
              return (
                <button
                  key={u.id}
                  onClick={() => {
                    onSwitchUser(u);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition cursor-pointer ${
                    active ? 'bg-[#FC8019] text-white' : 'bg-white/5 hover:bg-white/15 text-white/90'
                  }`}
                >
                  <span
                    style={{ backgroundColor: u.avatar_color }}
                    className="w-6 h-6 rounded-full text-[10px] font-extrabold flex items-center justify-center ring-1 ring-white/40 shrink-0"
                  >
                    {u.avatar_initials}
                  </span>
                  <span className="flex-1 truncate">{u.display_name}</span>
                  {active && <span className="text-[10px] bg-black/20 px-1.5 py-0.5 rounded-full">YOU</span>}
                </button>
              );
            })}
          </div>
          <button
            onClick={() => {
              onResetDemo();
              setOpen(false);
            }}
            className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold py-2 transition cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Reset Demo Data
          </button>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#1C1C28] hover:bg-[#2a2a3b] text-white pl-2 pr-3.5 py-1.5 shadow-xl border border-white/10 text-xs font-bold transition cursor-pointer"
        >
          <span
            style={{ backgroundColor: currentUser.avatar_color }}
            className="w-6 h-6 rounded-full text-[10px] font-extrabold flex items-center justify-center"
          >
            {currentUser.avatar_initials}
          </span>
          <span>Acting as {currentUser.display_name}</span>
          <ChevronUp className="w-3.5 h-3.5 text-[#FC8019]" />
        </button>
      )}
    </div>
  );
};
