import React, { useState } from 'react';
import { LogOut, ChevronDown, CheckCircle2 } from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  activeTab: 'home' | 'discover' | 'pad' | 'streak';
  onSelectTab: (tab: 'home' | 'discover' | 'pad' | 'streak') => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  user,
  onOpenAuth,
  onSignOut
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 font-mono">
        
        {/* Left: Brand Identity */}
        <div 
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 cursor-pointer select-none group"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500 p-0.5 shadow-sm group-hover:scale-105 transition-transform">
            <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center font-mono font-bold text-xs text-slate-900">
              SD
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-slate-900 font-sans">
              SketchDraw
            </span>
            <span className="text-[9px] tracking-widest uppercase text-sky-600 font-mono -mt-0.5 font-semibold">
              STUDIO EDITION v3.0
            </span>
          </div>
        </div>

        {/* Center: Main Navigation Tabs */}
        <nav className="flex items-center p-1 bg-slate-100 border border-slate-200 rounded-xl text-xs">
          <button
            onClick={() => onSelectTab('home')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              activeTab === 'home'
                ? 'bg-white text-slate-900 font-semibold shadow-sm border border-slate-200'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Home
          </button>

          <button
            onClick={() => onSelectTab('discover')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              activeTab === 'discover'
                ? 'bg-sky-500 text-white font-semibold shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Discover
          </button>

          <button
            onClick={() => onSelectTab('pad')}
            className={`px-3.5 py-1.5 rounded-lg transition-all ${
              activeTab === 'pad'
                ? 'bg-rose-500 text-white font-semibold shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            The Pad
          </button>

          <button
            onClick={() => onSelectTab('streak')}
            className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'streak'
                ? 'bg-amber-500 text-white font-semibold shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span>Streak</span>
            {user && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                activeTab === 'streak'
                  ? 'bg-white/25 text-white'
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {user.streak}d
              </span>
            )}
          </button>
        </nav>

        {/* Right: User / Sign In Button */}
        <div className="flex items-center gap-2.5">
          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 py-1.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs transition-colors"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-500 text-white flex items-center justify-center text-xs font-bold">
                  {user.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <div className="text-left hidden md:block">
                  <span className="text-slate-900 font-semibold">{user.name}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 ml-0.5" />
              </button>

              {dropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-slate-200 shadow-xl p-1.5 z-50 animate-fadeIn"
                  onMouseLeave={() => setDropdownOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100 mb-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email || 'Verified Member'}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-emerald-600 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{user.streak}d streak • {user.totalDrawings} pads</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectTab('streak');
                      setDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 hover:text-slate-950 hover:bg-slate-50 flex items-center gap-2 transition-colors"
                  >
                    <span>My Streak &amp; Leaderboard</span>
                  </button>

                  <div className="border-t border-slate-100 my-1"></div>

                  <button
                    onClick={() => {
                      onSignOut();
                      setDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="py-2 px-4 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-105 text-white text-xs font-semibold shadow-sm active:scale-95 transition-all"
            >
              Sign In
            </button>
          )}

        </div>

      </div>
    </header>
  );
};
