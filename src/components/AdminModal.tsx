import React, { useState } from 'react';
import {
  X,
  Lock,
  Trash2,
  Users,
  LayoutGrid,
  RefreshCw,
  AlertCircle,
  KeyRound,
  ShieldAlert,
  Flame
} from 'lucide-react';
import type { AdminUserRecord, PadRecord } from '../types';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  onDataChanged
}) => {
  const [passcode, setPasscode] = useState('');
  const [unlockedPasscode, setUnlockedPasscode] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'pads' | 'users'>('pads');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [pads, setPads] = useState<PadRecord[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!isOpen) return null;

  const fetchOverview = async (code: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin?action=overview', {
        headers: {
          'x-admin-passcode': code,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Unable to unlock moderation panel.');
        setLoading(false);
        return false;
      }

      setUsers(Array.isArray(data.users) ? data.users : []);
      setPads(Array.isArray(data.pads) ? data.pads : []);
      setUnlockedPasscode(code);
      if (data.padsTableMissing) {
        setNotice(
          'The public.pads table has not been created yet. Run supabase/schema.sql in Supabase SQL Editor to store and browse all pads.'
        );
      } else {
        setNotice(null);
      }
      setLoading(false);
      return true;
    } catch {
      setError('Admin API could not be reached. Deploy to Vercel or configure /api/admin.');
      setLoading(false);
      return false;
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('Enter the admin password.');
      return;
    }
    await fetchOverview(passcode.trim());
  };

  const handleDeletePad = async (padId: string) => {
    if (!unlockedPasscode || busyId) return;
    setBusyId(padId);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin?action=pad&id=${encodeURIComponent(padId)}`,
        {
          method: 'DELETE',
          headers: { 'x-admin-passcode': unlockedPasscode },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not delete pad.');
      } else {
        setPads((prev) => prev.filter((p) => p.id !== padId));
        onDataChanged?.();
      }
    } catch {
      setError('Failed to delete pad.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    if (!unlockedPasscode || busyId) return;
    if (!window.confirm(`Remove user "${name}" and all of their pads permanently?`)) {
      return;
    }
    setBusyId(userId);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin?action=user&id=${encodeURIComponent(userId)}`,
        {
          method: 'DELETE',
          headers: { 'x-admin-passcode': unlockedPasscode },
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not remove user.');
      } else {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        setPads((prev) => prev.filter((p) => p.userId !== userId));
        onDataChanged?.();
      }
    } catch {
      setError('Failed to remove user.');
    } finally {
      setBusyId(null);
    }
  };

  const handleLockAndClose = () => {
    setUnlockedPasscode(null);
    setPasscode('');
    setError(null);
    setNotice(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[88vh] flex flex-col bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-200 dark:border-rose-800">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {unlockedPasscode ? 'Creator Moderation Vault' : 'Creator Access Lock'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {unlockedPasscode
                  ? `${pads.length} global pads • ${users.length} signed-up users`
                  : 'Enter your creator password to manage users and world pads'}
              </p>
            </div>
          </div>

          <button
            onClick={handleLockAndClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {!unlockedPasscode ? (
          <form onSubmit={handleUnlock} className="p-6 sm:p-8 max-w-md mx-auto w-full space-y-5">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center text-sky-600 dark:text-sky-400">
                <KeyRound className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 dark:text-white">Enter Password</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Protected panel for reviewing all pads worldwide and managing user accounts.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Creator Password
              </label>
              <input
                type="password"
                inputMode="numeric"
                placeholder="Enter password..."
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                autoFocus
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-300 dark:border-slate-700 text-center text-lg tracking-[0.25em] font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:brightness-110 text-white font-semibold text-sm shadow-md transition-all disabled:opacity-50"
            >
              {loading ? 'Unlocking...' : 'Unlock Moderation Panel'}
            </button>
          </form>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-wrap items-center justify-between gap-3">
              <div className="flex p-1 bg-slate-100 dark:bg-[#0B0F19] rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setActiveTab('pads')}
                  className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                    activeTab === 'pads'
                      ? 'bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>All Pads ({pads.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('users')}
                  className={`px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-all ${
                    activeTab === 'users'
                      ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm border border-slate-200 dark:border-slate-700'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Users ({users.length})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => fetchOverview(unlockedPasscode)}
                disabled={loading}
                className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {error && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {notice && (
              <div className="mx-6 mt-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>{notice}</span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'pads' ? (
                pads.length === 0 ? (
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    No pads have been saved worldwide yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pads.map((pad) => (
                      <div
                        key={pad.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F19] overflow-hidden flex flex-col justify-between shadow-sm"
                      >
                        <div className="aspect-[16/10] bg-white border-b border-slate-200 dark:border-slate-800 flex items-center justify-center overflow-hidden">
                          {pad.thumbnailData ? (
                            <img
                              src={pad.thumbnailData}
                              alt={pad.title}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <span className="text-xs font-mono text-slate-400">
                              No preview ({pad.surface})
                            </span>
                          )}
                        </div>

                        <div className="p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {pad.title}
                              </h4>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                By <strong className="text-slate-700 dark:text-slate-200">{pad.authorName}</strong>
                              </p>
                            </div>
                            <span className="text-[10px] px-2 py-0.5 rounded bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 font-mono uppercase shrink-0">
                              {pad.surface}
                            </span>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>{new Date(pad.createdAt).toLocaleDateString()}</span>
                            <button
                              type="button"
                              onClick={() => handleDeletePad(pad.id)}
                              disabled={busyId === pad.id}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200 dark:border-rose-800 font-semibold flex items-center gap-1 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{busyId === pad.id ? 'Deleting...' : 'Delete'}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : users.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  No users found.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                  <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                    <thead className="bg-slate-50 dark:bg-[#0B0F19] text-slate-500 dark:text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800 font-mono">
                      <tr>
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Email</th>
                        <th className="py-3 px-4">Streak</th>
                        <th className="py-3 px-4">Sketches</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#111827]">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 font-mono font-bold text-[11px] flex items-center justify-center">
                              {u.avatar}
                            </span>
                            <span>{u.name}</span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-mono">{u.email || '—'}</td>
                          <td className="py-3 px-4 font-mono">
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                              <Flame className="w-3.5 h-3.5" />
                              {u.bestStreak}d best ({u.streak}d now)
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400">
                            {u.totalDrawings}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.id, u.name)}
                              disabled={busyId === u.id}
                              className="px-3 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-200 dark:border-rose-800 font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{busyId === u.id ? 'Removing...' : 'Remove User'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
