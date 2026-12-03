import React from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';

interface LegalModalProps {
  type: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              {type === 'privacy' ? <ShieldCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-display">
              {type === 'privacy' ? 'SketchDraw Privacy Policy' : 'SketchDraw Terms of Service'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {type === 'privacy' ? (
            <>
              <p className="text-slate-500 dark:text-slate-400">Effective Date: December 2026</p>
              
              <h4 className="font-bold text-slate-900 dark:text-white text-sm pt-2">1. Information We Collect</h4>
              <p>
                When you create a SketchDraw account, we collect your chosen username and email address via Supabase Authentication to keep your pads and daily drawing streak synced.
              </p>

              <h4 className="font-bold text-slate-900 dark:text-white text-sm pt-2">2. Artwork &amp; Pad Data</h4>
              <p>
                When you draw on The Pad while signed in, pad previews and daily streak activity are saved to your account so your streak updates automatically each day.
              </p>

              <h4 className="font-bold text-slate-900 dark:text-white text-sm pt-2">3. Data Deletion</h4>
              <p>
                You may sign out or request full account and pad removal at any time.
              </p>
            </>
          ) : (
            <>
              <p className="text-slate-500 dark:text-slate-400">Effective Date: December 2026</p>

              <h4 className="font-bold text-slate-900 dark:text-white text-sm pt-2">1. Use of SketchDraw</h4>
              <p>
                SketchDraw is a free digital drawing studio. You are free to use our pad, paper physics tools, and technique library for personal and commercial creative work.
              </p>

              <h4 className="font-bold text-slate-900 dark:text-white text-sm pt-2">2. Intellectual Property</h4>
              <p>
                You retain 100% copyright and ownership of all original artwork created on SketchDraw.
              </p>

              <h4 className="font-bold text-slate-900 dark:text-white text-sm pt-2">3. Community Guidelines</h4>
              <p>
                Keep usernames and shared pads respectful and safe for the community. Administrators reserve the right to moderate abusive content.
              </p>
            </>
          )}
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-medium text-xs transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
