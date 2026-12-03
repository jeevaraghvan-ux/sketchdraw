import { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Home } from './components/Home';
import { Discover } from './components/Discover';
import { Pad } from './components/Pad';
import { Streak } from './components/Streak';
import { AuthModal } from './components/AuthModal';
import { LegalModal } from './components/LegalModals';
import { OpeningIntro } from './components/OpeningIntro';
import { AdminModal } from './components/AdminModal';
import type { UserProfile, DrawingSurface, DrawingTool } from './types';
import { getCurrentUser, signOutUser, getSupabaseClient } from './services/supabase';
import { PenTool, Lock } from 'lucide-react';

const THEME_STORAGE_KEY = 'sketchdraw_theme';

export function App() {
  const [showIntro, setShowIntro] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'discover' | 'pad' | 'streak'>('home');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  // Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);

  // Presets passed to The Pad
  const [padPresets, setPadPresets] = useState<{
    surface?: DrawingSurface;
    tool?: DrawingTool;
    color?: string;
    width?: number;
    promptTitle?: string;
  }>({});

  // Sync theme preference to <html> element and localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Check auth session on load (including Supabase auth state changes)
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    async function loadUser() {
      const profile = await getCurrentUser();
      setUser(profile);

      const client = getSupabaseClient();
      if (client) {
        const { data: { subscription } } = client.auth.onAuthStateChange(async (_event, session) => {
          if (session?.user) {
            const u = await getCurrentUser();
            setUser(u);
          } else {
            setUser(null);
          }
        });
        unsubscribe = () => subscription.unsubscribe();
      }
    }
    loadUser();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await signOutUser();
    setUser(null);
    if (activeTab === 'streak') {
      setActiveTab('home');
    }
  };

  const handleLaunchInPad = (config: {
    tool: DrawingTool;
    surface: DrawingSurface;
    color: string;
    width: number;
    techniqueTitle?: string;
  }) => {
    setPadPresets({
      tool: config.tool,
      surface: config.surface,
      color: config.color,
      width: config.width,
      promptTitle: config.techniqueTitle
    });
    setActiveTab('pad');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchPadWithPrompt = (promptTitle: string) => {
    setPadPresets({
      promptTitle: promptTitle
    });
    setActiveTab('pad');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStreakUpdated = (updatedProfile: UserProfile) => {
    setUser(updatedProfile);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-sky-500/20 selection:text-slate-900 dark:selection:text-white transition-colors duration-200">
      
      {/* Top Navigation Bar with Tabs, Theme Switcher & Sign In */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSignOut={handleSignOut}
        theme={theme}
        onChangeTheme={setTheme}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <Home
            onSelectTab={(tab) => {
              setActiveTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onLaunchInPad={handleLaunchInPad}
            user={user}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeTab === 'discover' && (
          <Discover onLaunchInPad={handleLaunchInPad} />
        )}

        {activeTab === 'pad' && (
          <Pad
            initialSurface={padPresets.surface}
            initialTool={padPresets.tool}
            initialColor={padPresets.color}
            initialWidth={padPresets.width}
            activeTechniquePrompt={padPresets.promptTitle}
            onClearTechniquePrompt={() => setPadPresets(prev => ({ ...prev, promptTitle: undefined }))}
            user={user}
            onStreakUpdated={handleStreakUpdated}
            onOpenAuth={() => setIsAuthModalOpen(true)}
          />
        )}

        {activeTab === 'streak' && (
          <Streak
            user={user}
            onOpenAuth={() => setIsAuthModalOpen(true)}
            onLaunchPadWithPrompt={handleLaunchPadWithPrompt}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1322] py-8 px-4 sm:px-6 lg:px-8 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-600 dark:text-slate-400">
          
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500 p-0.5 shadow-sm">
              <div className="w-full h-full bg-white dark:bg-[#0D1322] rounded-[6px] flex items-center justify-center">
                <PenTool className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              </div>
            </div>
            <div>
              <span className="font-bold text-slate-900 dark:text-white text-sm">SketchDraw</span>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Free Digital Drawing &amp; Realistic Paper Physics</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium">
            <button
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Home
            </button>
            <button
              onClick={() => {
                setActiveTab('discover');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-sky-600 dark:hover:text-sky-400 transition-colors"
            >
              Discover
            </button>
            <button
              onClick={() => {
                setActiveTab('pad');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
            >
              The Pad
            </button>
            <button
              onClick={() => {
                setActiveTab('streak');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
            >
              The Streak
            </button>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Terms of Service
            </a>
            <button
              onClick={() => {
                setShowIntro(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-950 dark:hover:text-white transition-colors"
            >
              Replay Opening Sequence
            </button>
          </div>

          {/* Made with Vercel Creators + Lock */}
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 text-[11px] font-medium">
            <span>Made with Vercel Creators</span>
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              title="Creator Moderation Lock"
              aria-label="Creator Moderation Lock"
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-700 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-all"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </footer>

      {showIntro && (
        <OpeningIntro onComplete={() => setShowIntro(false)} />
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(profile) => {
          setUser(profile);
          setIsAuthModalOpen(false);
        }}
      />

      <LegalModal
        type={legalModalType}
        onClose={() => setLegalModalType(null)}
      />

      <AdminModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        onDataChanged={async () => {
          const refreshed = await getCurrentUser();
          setUser(refreshed);
        }}
      />

    </div>
  );
}

export default App;
