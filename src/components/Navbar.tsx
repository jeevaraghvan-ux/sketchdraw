import React, { useState } from 'react';
import { LogOut, ChevronDown, CheckCircle2, Sun, Moon } from 'lucide-react';
import type { UserProfile } from '../types';

interface NavbarProps {
  activeTab: 'home' | 'discover' | 'pad' | 'streak';
  onSelectTab: (tab: 'home' | 'discover' | 'pad' | 'streak') => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  theme: 'light' | 'dark';
  onChangeTheme: (theme: 'light' | 'dark') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  user,
  onOpenAuth,
  onSignOut,
  theme,
  onChangeTheme
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D1322]/95 backdrop-blur-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3 font-mono">
        
        {/* Left: Brand Identity */}
        <div 
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-3 cursor-pointer select-none group shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500 p-0.5 shadow-sm group-hover:scale-105 transition-transform">
            <div className="w-full h-full rounded-[10px] bg-white dark:bg-[#0D1322] flex items-center justify-center font-mono font-bold text-xs text-slate-900 dark:text-white">
              SD
            </div>
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-sans">
              SketchDraw
            </span>
            <span className="text-[9px] tracking-widest uppercase text-sky-600 dark:text-sky-400 font-mono -mt-0.5 font-semibold hidden sm:block">
              STUDIO EDITION v3.0
            </span>
          </div>
        </div>

        {/* Center: Main Navigation Tabs */}
        <nav className="flex items-center p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
          <button
            onClick={() => onSelectTab('home')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition-all ${
              activeTab === 'home'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-sm border border-slate-200 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Home
          </button>

          <button
            onClick={() => onSelectTab('discover')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition-all ${
              activeTab === 'discover'
                ? 'bg-sky-500 text-white font-semibold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Discover
          </button>

          <button
            onClick={() => onSelectTab('pad')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition-all ${
              activeTab === 'pad'
                ? 'bg-rose-500 text-white font-semibold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            The Pad
          </button>

          <button
            onClick={() => onSelectTab('streak')}
            className={`px-3 sm:px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              activeTab === 'streak'
                ? 'bg-amber-500 text-white font-semibold shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>Streak</span>
            {user && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                activeTab === 'streak'
                  ? 'bg-white/25 text-white'
                  : 'bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300'
              }`}>
                {user.streak}d
              </span>
            )}
          </button>
        </nav>

        {/* Right: Light / Dark Switcher + User / Sign In */}
        <div className="flex items-center gap-2.5 shrink-0">
          
          {/* Theme Mode Area */}
          <div
            role="group"
            aria-label="Theme mode switcher"
            className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-[11px]"
          >
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              title="Switch to Light Mode"
              className={`px-2 sm:px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all ${
                theme === 'light'
                  ? 'bg-white text-amber-600 font-semibold shadow-sm border border-slate-200'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Light</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              title="Switch to Dark Mode"
              className={`px-2 sm:px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-all ${
                theme === 'dark'
                  ? 'bg-slate-800 text-sky-400 font-semibold shadow-sm border border-slate-700'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Dark</span>
            </button>
          </div>

          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 py-1.5 px-3 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs transition-colors"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-sky-500 to-indigo-500 text-white flex items-center justify-center text-xs font-bold">
                  {user.name ? user.name[0].toUpperCase() : 'U'}
                </div>
                <div className="text-left hidden md:block">
                  <span className="text-slate-900 dark:text-white font-semibold">{user.name}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-0.5" />
              </button>

              {dropdownOpen && (
                <div 
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-50 animate-fadeIn"
                  onMouseLeave={() => setDropdownOpen(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user.email || 'Verified Member'}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{user.streak}d streak • {user.totalDrawings} pads</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectTab('streak');
                      setDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors"
                  >
                    <span>My Streak &amp; Leaderboard</span>
                  </button>

                  <div className="border-t border-slate-100 dark:border-slate-800 my-1"></div>

                  <button
                    onClick={() => {
                      onSignOut();
                      setDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 transition-colors"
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
