'use client';

import { useMemo, useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { Ghost, Trophy, Clock, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

// Ghost Mode: Race against yesterday's you
export function GhostMode() {
  const { state, getYesterdayHourlyLogs, getTodayHourlyLogs, getTodayStudyHours } = useStore();
  const [currentHour, setCurrentHour] = useState(new Date().getHours());

  useEffect(() => {
    const interval = setInterval(() => setCurrentHour(new Date().getHours()), 60000);
    return () => clearInterval(interval);
  }, []);

  const yesterdayLogs = getYesterdayHourlyLogs();
  const todayLogs = getTodayHourlyLogs();

  // Calculate cumulative minutes up to current hour
  const yesterdayTotal = useMemo(() => {
    return yesterdayLogs
      .filter(l => l.hour <= currentHour)
      .reduce((a, l) => a + l.minutes, 0);
  }, [yesterdayLogs, currentHour]);

  const todayTotal = useMemo(() => {
    return todayLogs
      .filter(l => l.hour <= currentHour)
      .reduce((a, l) => a + l.minutes, 0);
  }, [todayLogs, currentHour]);

  // Full day totals for yesterday
  const yesterdayFullDay = useMemo(() => {
    return yesterdayLogs.reduce((a, l) => a + l.minutes, 0);
  }, [yesterdayLogs]);

  const diff = todayTotal - yesterdayTotal;
  const isWinning = diff > 0;
  const isTied = diff === 0;
  const isLosing = diff < 0;
  
  // Progress bars (relative to max of both)
  const maxMins = Math.max(yesterdayTotal, todayTotal, 1);
  const todayPct = (todayTotal / maxMins) * 100;
  const yesterdayPct = (yesterdayTotal / maxMins) * 100;

  // Hours visualization (0-23)
  const hours = Array.from({ length: 24 }, (_, i) => {
    const yLog = yesterdayLogs.find(l => l.hour === i);
    const tLog = todayLogs.find(l => l.hour === i);
    return {
      hour: i,
      yesterday: yLog?.minutes || 0,
      today: tLog?.minutes || 0,
      isPast: i <= currentHour,
    };
  });

  const maxHourMins = Math.max(...hours.map(h => Math.max(h.yesterday, h.today)), 1);

  if (yesterdayFullDay === 0 && todayTotal === 0) {
    return (
      <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-8 h-8 rounded-lg bg-violet-500/[0.08] border border-violet-500/10 flex items-center justify-center text-violet-400/50">
            <Ghost className="w-3.5 h-3.5" />
          </div>
          <span className="font-medium text-[13px] text-white/80">Ghost Mode</span>
        </div>
        <p className="text-white/15 text-xs text-center py-4">Study today and yesterday to race your ghost</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5 relative overflow-hidden">
      {/* Ambient glow based on winning/losing */}
      <div className={cn(
        "absolute inset-0 pointer-events-none transition-all duration-1000",
        isWinning && "bg-gradient-to-b from-emerald-500/[0.03] to-transparent",
        isLosing && "bg-gradient-to-b from-rose-500/[0.03] to-transparent",
      )} />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className={cn(
              "w-8 h-8 rounded-lg border flex items-center justify-center transition-all",
              isWinning ? "bg-emerald-500/[0.08] border-emerald-500/10 text-emerald-400/60" :
              isLosing ? "bg-rose-500/[0.08] border-rose-500/10 text-rose-400/60" :
              "bg-violet-500/[0.08] border-violet-500/10 text-violet-400/50"
            )}>
              <Ghost className="w-3.5 h-3.5" />
            </div>
            <div>
              <span className="font-medium text-[13px] text-white/80">Ghost Mode</span>
              <p className="text-[10px] text-white/15">You vs Yesterday</p>
            </div>
          </div>
          <div className={cn(
            "flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-medium",
            isWinning ? "bg-emerald-500/[0.06] border-emerald-500/10 text-emerald-400/60" :
            isLosing ? "bg-rose-500/[0.06] border-rose-500/10 text-rose-400/60" :
            "bg-white/[0.03] border-white/[0.04] text-white/20"
          )}>
            {isWinning ? <TrendingUp className="w-3 h-3" /> : isLosing ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
            {isWinning ? `+${diff}min ahead` : isLosing ? `${Math.abs(diff)}min behind` : 'Tied'}
          </div>
        </div>

        {/* Progress Bars */}
        <div className="space-y-3 mb-5">
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-white/40 font-medium">Today (You)</span>
              <span className="text-white/20">{todayTotal}min</span>
            </div>
            <div className="w-full h-2.5 bg-white/[0.03] rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-violet-500/60 to-fuchsia-500/60 rounded-full transition-all duration-500" style={{ width: `${todayPct}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-[10px] mb-1">
              <span className="text-white/20 font-medium">Yesterday (Ghost 👻)</span>
              <span className="text-white/10">{yesterdayTotal}min</span>
            </div>
            <div className="w-full h-2.5 bg-white/[0.03] rounded-full overflow-hidden">
              <div className="h-full bg-white/[0.06] rounded-full transition-all duration-500" style={{ width: `${yesterdayPct}%` }} />
            </div>
          </div>
        </div>

        {/* Hourly Comparison Timeline */}
        <p className="text-[9px] text-white/10 font-medium tracking-wider uppercase mb-2">Hour-by-hour</p>
        <div className="flex gap-[2px] items-end h-12">
          {hours.filter((_, i) => i >= 6 && i <= 23).map(h => (
            <div key={h.hour} className="flex-1 flex flex-col gap-[1px] items-center relative group">
              {/* Today bar */}
              <div className={cn(
                "w-full rounded-t-sm transition-all",
                h.isPast ? "bg-violet-500/40" : "bg-white/[0.02]"
              )} style={{ height: `${h.today > 0 ? Math.max(4, (h.today / maxHourMins) * 40) : 2}px` }} />
              {/* Yesterday ghost bar (overlay) */}
              <div className="w-full rounded-t-sm bg-white/[0.06]" style={{ height: `${h.yesterday > 0 ? Math.max(4, (h.yesterday / maxHourMins) * 40) : 2}px` }} />
              {/* Hour label */}
              {h.hour % 3 === 0 && (
                <span className="text-[7px] text-white/10 mt-0.5">{h.hour}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
