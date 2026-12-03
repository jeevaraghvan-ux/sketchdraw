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

export function App() {
  const [showIntro, setShowIntro] = useState(false);
  const [activeTab, setActiveTab] = useState<'home' | 'discover' | 'pad' | 'streak'>('home');
  const [user, setUser] = useState<UserProfile | null>(null);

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
    <div className="min-h-screen bg-[#FAF8F4] text-slate-900 flex flex-col font-sans selection:bg-sky-500/20 selection:text-slate-900">
      
      {/* Top Navigation Bar with Tabs & Sign In button */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSignOut={handleSignOut}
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
      <footer className="border-t border-slate-200 bg-white py-8 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-slate-600">
          
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-rose-500 via-amber-400 to-sky-500 p-0.5 shadow-sm">
              <div className="w-full h-full bg-white rounded-[6px] flex items-center justify-center">
                <PenTool className="w-3.5 h-3.5 text-sky-600" />
              </div>
            </div>
            <div>
              <span className="font-bold text-slate-900 text-sm">SketchDraw</span>
              <p className="text-[11px] text-slate-500">Free Digital Drawing &amp; Realistic Paper Physics</p>
            </div>
          </div>

          {/* Quick tab links */}
          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium">
            <button
              onClick={() => {
                setActiveTab('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-950 transition-colors"
            >
              Home
            </button>
            <button
              onClick={() => {
                setActiveTab('discover');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-sky-600 transition-colors"
            >
              Discover
            </button>
            <button
              onClick={() => {
                setActiveTab('pad');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-rose-600 transition-colors"
            >
              The Pad
            </button>
            <button
              onClick={() => {
                setActiveTab('streak');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-amber-600 transition-colors"
            >
              The Streak
            </button>
            <a
              href="/privacy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950 transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/terms.html"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-950 transition-colors"
            >
              Terms of Service
            </a>
            <button
              onClick={() => {
                setShowIntro(true);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-slate-950 transition-colors"
            >
              Replay Opening Sequence
            </button>
          </div>

          {/* Made with Vercel Creators + Lock */}
          <div className="flex items-center gap-2 text-slate-500 text-[11px] font-medium">
            <span>Made with Vercel Creators</span>
            <button
              type="button"
              onClick={() => setIsAdminModalOpen(true)}
              title="Creator Moderation Lock"
              aria-label="Creator Moderation Lock"
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-slate-500 hover:text-rose-600 transition-all"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </footer>

      {/* Opening Intro Animation */}
      {showIntro && (
        <OpeningIntro onComplete={() => setShowIntro(false)} />
      )}

      {/* Auth Modal (Sign in / Email verification) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(profile) => {
          setUser(profile);
          setIsAuthModalOpen(false);
        }}
      />

      {/* Legal Privacy / Terms Modal */}
      <LegalModal
        type={legalModalType}
        onClose={() => setLegalModalType(null)}
      />

      {/* Creator Admin Moderation Modal */}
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
