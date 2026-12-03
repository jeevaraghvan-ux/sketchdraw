import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Flame,
  Trophy,
  Calendar,
  Award,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Clock,
  PenTool,
  User,
  RefreshCw,
  Database
} from 'lucide-react';
import type { UserProfile, LeaderboardResponse } from '../types';
import {
  getLeaderboard,
  getDrawingHistory,
  getLocalDateKey
} from '../services/supabase';
import { DAILY_PROMPTS_POOL } from '../data/techniques';

interface StreakProps {
  user: UserProfile | null;
  onOpenAuth: () => void;
  onLaunchPadWithPrompt: (promptTitle: string) => void;
}

export const Streak: React.FC<StreakProps> = ({
  user,
  onOpenAuth,
  onLaunchPadWithPrompt
}) => {
  const [leaderboardTab, setLeaderboardTab] = useState<'allTime' | 'thisMonth'>('allTime');
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse>({
    allTime: [],
    thisMonth: [],
    source: 'supabase',
  });
  const [loadingLeaderboard, setLoadingLeaderboard] = useState<boolean>(true);

  const loadLeaderboard = useCallback(async () => {
    setLoadingLeaderboard(true);
    const result = await getLeaderboard(user);
    setLeaderboard(result);
    setLoadingLeaderboard(false);
  }, [user]);

  useEffect(() => {
    let active = true;
    getLeaderboard(user).then((result) => {
      if (!active) return;
      setLeaderboard(result);
      setLoadingLeaderboard(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const today = getLocalDateKey();
  const hasDrawnToday = user?.lastDrawnDate === today;
  const currentLeaderboard =
    leaderboardTab === 'allTime' ? leaderboard.allTime : leaderboard.thisMonth;
  const todayPrompt = DAILY_PROMPTS_POOL[0];

  const activeDateSet = useMemo(() => {
    const dates = new Set<string>();
    if (!user) return dates;
    const history = getDrawingHistory(user.id);
    for (const item of history) {
      if (item?.date) dates.add(item.date);
    }
    if (user.lastDrawnDate) {
      dates.add(user.lastDrawnDate);
    }
    return dates;
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 animate-fadeIn">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 text-center space-y-6 relative overflow-hidden shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
            <Lock className="w-8 h-8" />
          </div>

          <div className="space-y-2 max-w-lg mx-auto">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 font-mono text-xs text-amber-800 dark:text-amber-300 font-semibold">
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              <span>DAILY DRAWING STREAK</span>
            </div>
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white font-display">
              Sign In to Unlock Your Streak
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Your streak updates automatically whenever you create and draw a pad each day—no manual upload required. Sign in to track your flame and join the leaderboard!
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onOpenAuth}
              className="w-full sm:w-auto py-3 px-8 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-105 text-white font-semibold text-xs uppercase tracking-wider riso-stamp active:translate-x-0.5 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
            >
              <User className="w-4 h-4" />
              <span>Sign In or Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-8 border-t border-slate-200 dark:border-slate-800 text-left">
            <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60">
              <Flame className="w-5 h-5 text-rose-500 mb-2" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Automatic Daily Streak</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                Just draw a pad each day—no extra upload button required.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900/60">
              <Calendar className="w-5 h-5 text-sky-600 dark:text-sky-400 mb-2" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Activity Heatmap</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                Visual grid tracking every real day you put pen to digital paper.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60">
              <Trophy className="w-5 h-5 text-amber-600 dark:text-amber-400 mb-2" />
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">Member Leaderboard</h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1">
                Live rankings of real signed-up SketchDraw members ordered by win streak.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const heatmapDays = Array.from({ length: 70 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (69 - i));
    const dateStr = getLocalDateKey(d);
    const isToday = dateStr === today;
    const active = activeDateSet.has(dateStr);
    return {
      date: dateStr,
      active,
      isToday,
    };
  });

  const getDisplayedStreak = (entry: { streak: number; bestStreak: number; monthlyStreak: number }) =>
    leaderboardTab === 'allTime' ? entry.bestStreak : entry.monthlyStreak;

  const podiumGridClass =
    currentLeaderboard.length === 1
      ? 'grid-cols-1 max-w-sm mx-auto'
      : currentLeaderboard.length === 2
      ? 'grid-cols-1 sm:grid-cols-2 max-w-2xl mx-auto'
      : 'grid-cols-1 sm:grid-cols-3';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-white via-amber-50/60 to-rose-50/70 dark:from-[#111827] dark:via-[#161F33] dark:to-rose-950/30 border border-amber-200 dark:border-amber-800/60 shadow-lg relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-rose-500 to-amber-400 flex items-center justify-center shadow-lg shadow-rose-500/20">
                <Flame className="w-10 h-10 text-white" />
              </div>
              <span className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-lg bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-mono font-bold text-xs shadow">
                {user.streak}d
              </span>
            </div>

            <div className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white font-display">
                {user.streak} Day Drawing Streak
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {hasDrawnToday ? (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    You created a pad today. Your streak updated automatically.
                  </span>
                ) : (
                  <span className="text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    Start drawing a pad in The Pad today to extend your streak automatically.
                  </span>
                )}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Member: <strong className="text-slate-900 dark:text-white">{user.name}</strong> • Best Win Streak:{' '}
                <strong className="text-rose-600 dark:text-rose-400">{user.bestStreak} days</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onLaunchPadWithPrompt(todayPrompt.title)}
              className="py-3 px-6 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-105 text-white font-mono font-semibold text-xs uppercase tracking-wider riso-stamp active:translate-x-0.5 active:translate-y-0.5 transition-all flex items-center gap-2"
            >
              <PenTool className="w-4 h-4" />
              <span>{hasDrawnToday ? 'Create Another Pad' : 'Create Today’s Pad'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>Current Streak</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {user.streak} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">Days</span>
          </div>
          <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
            {user.streak > 0 ? 'Active streak' : 'Draw a pad today'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>Best Win Streak</span>
            <Trophy className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {user.bestStreak} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">Days</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Personal record</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>Pads Created</span>
            <PenTool className="w-4 h-4 text-sky-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {user.totalDrawings} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">Pads</span>
          </div>
          <div className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold">Auto-tracked daily</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
            <span>Artist Badges</span>
            <Award className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
            {user.badges.length} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">Unlocked</span>
          </div>
          <div className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold truncate">
            {user.badges[user.badges.length - 1] || 'Verified Artist'}
          </div>
        </div>
      </div>

      {/* Main Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h3 className="text-xs font-mono font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Drawing Activity Heatmap
              </h3>
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">Past 10 Weeks</span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div className="flex gap-1.5 min-w-[500px]">
              {heatmapDays.map((day, idx) => (
                <div
                  key={idx}
                  title={`${day.date}: ${day.active ? 'Pad created' : 'No pad created'}`}
                  className={`w-3.5 h-3.5 rounded-sm transition-all ${
                    day.isToday
                      ? day.active
                        ? 'bg-rose-500 ring-2 ring-rose-400 ring-offset-1 ring-offset-white dark:ring-offset-[#111827]'
                        : 'bg-slate-200 dark:bg-slate-700 ring-2 ring-amber-400'
                      : day.active
                      ? 'bg-sky-500 hover:bg-sky-600'
                      : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800 font-mono">
            <div className="flex items-center gap-2">
              <span>Inactive</span>
              <span className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 inline-block"></span>
              <span className="w-3 h-3 rounded-sm bg-sky-500 inline-block"></span>
              <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block"></span>
              <span>Active Pad</span>
            </div>
            <span>Synced automatically when you draw a pad</span>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-2xl bg-gradient-to-br from-sky-50 to-indigo-50/70 dark:from-[#111827] dark:to-sky-950/30 border border-sky-200 dark:border-sky-800/60 shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between font-mono">
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-sky-500 text-white font-bold uppercase tracking-wider">
                Daily Prompt
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Today
              </span>
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
              {todayPrompt.title}
            </h3>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {todayPrompt.description}
            </p>

            <div className="flex flex-wrap gap-1.5 pt-1 font-mono">
              {todayPrompt.suggestedTools.map((t: string) => (
                <span
                  key={t}
                  className="text-[10px] px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 capitalize"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => onLaunchPadWithPrompt(todayPrompt.title)}
            className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-mono font-semibold text-xs transition-all shadow-sm flex items-center justify-center gap-2"
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Draw Today's Prompt</span>
          </button>
        </div>
      </div>

      {/* LEADERBOARD */}
      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-lg space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              <Trophy className="w-3.5 h-3.5" />
              <span>Verified Members // {currentLeaderboard.length} Signed Up</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display">
              Top Streaks Leaderboard
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadLeaderboard}
              disabled={loadingLeaderboard}
              title="Refresh leaderboard"
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLeaderboard ? 'animate-spin' : ''}`} />
            </button>

            <div className="flex p-1 bg-slate-100 dark:bg-[#0B0F19] rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-mono">
              <button
                onClick={() => setLeaderboardTab('allTime')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  leaderboardTab === 'allTime'
                    ? 'bg-amber-500 text-white font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Time
              </button>
              <button
                onClick={() => setLeaderboardTab('thisMonth')}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  leaderboardTab === 'thisMonth'
                    ? 'bg-amber-500 text-white font-semibold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                This Month
              </button>
            </div>
          </div>
        </div>

        {leaderboard.needsTableSetup && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
            <Database className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                Shared leaderboard table needs one-time setup in Supabase
              </p>
              <p className="text-amber-800 dark:text-amber-300/90 leading-relaxed">
                Your own signed-in streak is saved. Run <code className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 font-mono border border-amber-200 dark:border-amber-800">supabase/schema.sql</code> in your Supabase SQL Editor so all verified members appear together here.
              </p>
            </div>
          </div>
        )}

        {leaderboard.error && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{leaderboard.error}</span>
          </div>
        )}

        {loadingLeaderboard ? (
          <div className="py-12 text-center text-xs font-mono text-slate-500 dark:text-slate-400">
            Loading verified members from Supabase...
          </div>
        ) : currentLeaderboard.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm text-slate-700 dark:text-slate-300 font-medium">No verified members found on the leaderboard yet.</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              Draw a pad today to claim the #1 spot.
            </p>
          </div>
        ) : (
          <>
            <div className={`grid ${podiumGridClass} gap-4 pt-2`}>
              {currentLeaderboard[1] && (
                <div className="order-2 sm:order-1 p-4 rounded-2xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 flex flex-col items-center text-center space-y-2">
                  <span className="w-7 h-7 rounded-full bg-slate-300 text-slate-900 font-mono font-bold text-xs flex items-center justify-center">
                    2
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-mono text-sm font-bold text-sky-600 dark:text-sky-400 shadow-sm">
                    {currentLeaderboard[1].avatar}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
                    {currentLeaderboard[1].name}
                    {currentLeaderboard[1].isCurrentUser ? ' (You)' : ''}
                  </h4>
                  <div className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" />
                    <span>{getDisplayedStreak(currentLeaderboard[1])} Day Streak</span>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono">
                    {currentLeaderboard[1].badge}
                  </span>
                </div>
              )}

              {currentLeaderboard[0] && (
                <div className="order-1 sm:order-2 p-5 rounded-2xl bg-gradient-to-b from-amber-50 to-white dark:from-amber-950/30 dark:to-[#0B0F19] border-2 border-amber-300 dark:border-amber-500/60 shadow-lg flex flex-col items-center text-center space-y-2 relative">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono font-bold text-[10px] uppercase tracking-wider">
                    Top Streak
                  </span>
                  <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-600 flex items-center justify-center font-mono text-base font-bold text-amber-800 dark:text-amber-300 mt-1">
                    {currentLeaderboard[0].avatar}
                  </div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white truncate max-w-[180px]">
                    {currentLeaderboard[0].name}
                    {currentLeaderboard[0].isCurrentUser ? ' (You)' : ''}
                  </h4>
                  <div className="text-sm font-mono font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                    <Flame className="w-4 h-4 text-rose-500" />
                    <span>{getDisplayedStreak(currentLeaderboard[0])} Day Win Streak</span>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300 font-mono font-semibold">
                    {currentLeaderboard[0].badge}
                  </span>
                </div>
              )}

              {currentLeaderboard[2] && (
                <div className="order-3 sm:order-3 p-4 rounded-2xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 flex flex-col items-center text-center space-y-2">
                  <span className="w-7 h-7 rounded-full bg-amber-700 text-white font-mono font-bold text-xs flex items-center justify-center">
                    3
                  </span>
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-mono text-sm font-bold text-rose-600 dark:text-rose-400 shadow-sm">
                    {currentLeaderboard[2].avatar}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate max-w-[160px]">
                    {currentLeaderboard[2].name}
                    {currentLeaderboard[2].isCurrentUser ? ' (You)' : ''}
                  </h4>
                  <div className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" />
                    <span>{getDisplayedStreak(currentLeaderboard[2])} Day Streak</span>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-mono">
                    {currentLeaderboard[2].badge}
                  </span>
                </div>
              )}
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-[#0B0F19] text-slate-500 dark:text-slate-400 font-mono uppercase text-[10px] tracking-wider border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">
                      {leaderboardTab === 'allTime' ? 'Best Win Streak' : 'Monthly Streak'}
                    </th>
                    <th className="py-3 px-4">Active Now</th>
                    <th className="py-3 px-4">Pads Created</th>
                    <th className="py-3 px-4">Honor Badge</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-[#111827]">
                  {currentLeaderboard.map((entry) => (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        entry.isCurrentUser
                          ? 'bg-sky-50/80 dark:bg-sky-950/30 hover:bg-sky-100/60 dark:hover:bg-sky-950/50 font-semibold text-slate-900 dark:text-white'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                        #{entry.rank}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 flex items-center justify-center font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
                            {entry.avatar}
                          </span>
                          <span>{entry.name}</span>
                          {entry.isCurrentUser && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-600 text-white font-mono font-bold">
                              YOU
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-rose-600 dark:text-rose-400 font-mono font-bold">
                        {getDisplayedStreak(entry)} days
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                        {entry.streak}d
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-slate-400">
                        {leaderboardTab === 'allTime' ? entry.totalDrawings : entry.monthlyDrawings}{' '}
                        pads
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-mono">
                          {entry.badge}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
