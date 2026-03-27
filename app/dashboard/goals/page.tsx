'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Crosshair, Flame, Trophy, TrendingUp, Zap, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

const BADGES = [
  { name: 'First Step', desc: 'First session', xp: 10, icon: '🏁' },
  { name: 'Night Owl', desc: 'Study past 10pm', xp: 20, icon: '🦉' },
  { name: 'Marathon', desc: '5+ hours/day', xp: 50, icon: '🏃' },
  { name: 'Streak 3', desc: '3-day streak', xp: 30, icon: '🔥' },
  { name: 'Streak 7', desc: '7-day streak', xp: 70, icon: '⚡' },
  { name: 'Centurion', desc: '100 tasks done', xp: 100, icon: '🏆' },
  { name: 'Scholar', desc: '50 total hours', xp: 80, icon: '📚' },
  { name: 'Diamond', desc: 'Goal 5 days', xp: 60, icon: '💎' },
];

export default function GoalsPage() {
   const { state, setDailyGoalHours, getTodayStudyHours, getStreak, getSubjectHours } = useStore();
   const [editing, setEditing] = useState(false);
   const [goalInput, setGoalInput] = useState(state.dailyGoalHours.toString());

   const todayH = getTodayStudyHours();
   const streak = getStreak();
   const progress = Math.min((todayH / state.dailyGoalHours) * 100, 100);
   const totalStudy = state.sessions.reduce((a, s) => a + s.studyHours, 0);
   const level = Math.floor(state.totalXP / 100) + 1;
   const xpInLevel = state.totalXP % 100;
   const subs = getSubjectHours();

   const applyGoal = () => { const v = parseFloat(goalInput); if (!isNaN(v) && v > 0) { setDailyGoalHours(v); setEditing(false); } };

   const earned = new Set<string>();
   if (state.sessions.length > 0) earned.add('First Step');
   if (streak >= 3) earned.add('Streak 3');
   if (streak >= 7) earned.add('Streak 7');
   if (state.tasks.filter(t => t.completed).length >= 100) earned.add('Centurion');
   if (totalStudy >= 50) earned.add('Scholar');
   const dayH: Record<string, number> = {};
   state.sessions.forEach(s => { dayH[s.date] = (dayH[s.date] || 0) + s.studyHours; });
   if (Object.values(dayH).some(h => h >= 5)) earned.add('Marathon');

   return (
      <>
         <div className="mb-6">
            <p className="text-white/25 text-sm font-medium">Track</p>
            <h1 className="text-2xl xl:text-3xl text-white font-semibold tracking-tight mt-0.5">
               Goals & <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-cyan-400">Rewards</span>
            </h1>
         </div>

         <div className="grid grid-cols-12 gap-4">
            {/* Daily Goal */}
            <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-6">
               <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-2.5">
                     <div className="w-8 h-8 rounded-lg bg-violet-500/[0.08] border border-violet-500/10 flex items-center justify-center text-violet-400/60"><Crosshair className="w-3.5 h-3.5" /></div>
                     <div>
                        <span className="font-medium text-[13px] text-white/80">Daily Goal</span>
                        <div className="text-[10px] text-white/15">
                           {editing ? (
                              <span className="flex items-center gap-1.5">
                                 <input type="number" step="0.5" min="0.5" value={goalInput} onChange={e => setGoalInput(e.target.value)} className="w-14 bg-white/[0.04] border border-violet-500/20 rounded-md px-1.5 py-0.5 text-white text-xs outline-none" />
                                 <button onClick={applyGoal} className="text-violet-400/60 text-[10px] font-medium">Save</button>
                              </span>
                           ) : (
                              <button onClick={() => setEditing(true)} className="hover:text-white/25 transition-colors">{state.dailyGoalHours}h target · Edit</button>
                           )}
                        </div>
                     </div>
                  </div>
               </div>

               <div className="flex items-center justify-center mb-6">
                  <div className="relative w-[160px] h-[160px]">
                     <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
                        <circle cx="80" cy="80" r="68" fill="none" stroke="rgba(255,255,255,0.02)" strokeWidth="10" />
                        <circle cx="80" cy="80" r="68" fill="none" stroke="rgba(139,92,246,0.4)" strokeWidth="10" strokeLinecap="round" strokeDasharray={2*Math.PI*68} strokeDashoffset={2*Math.PI*68*(1-progress/100)} className="transition-all duration-1000" />
                     </svg>
                     <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-3xl font-bold text-white/80">{todayH.toFixed(1)}</span>
                        <span className="text-[10px] text-white/15">/ {state.dailyGoalHours}h</span>
                     </div>
                  </div>
               </div>

               {progress >= 100 && <div className="text-center text-emerald-400/70 font-medium text-xs flex items-center justify-center gap-1.5"><Star className="w-3 h-3" /> Goal achieved!</div>}
            </div>

            {/* Stats */}
            <div className="col-span-12 xl:col-span-6 grid grid-cols-2 gap-3">
               <div className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col items-center justify-center">
                  <Flame className="w-8 h-8 text-orange-400/60 mb-2" />
                  <div className="text-3xl font-bold text-white/80">{streak}</div>
                  <div className="text-[9px] text-white/15 font-medium tracking-wider uppercase mt-1">Streak</div>
               </div>
               <div className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col items-center justify-center">
                  <Trophy className="w-8 h-8 text-amber-400/60 mb-2" />
                  <div className="text-3xl font-bold text-white/80">Lv.{level}</div>
                  <div className="text-[9px] text-white/15 font-medium tracking-wider uppercase mt-1">{state.totalXP} XP</div>
                  <div className="w-full h-1.5 bg-white/[0.03] rounded-full mt-2 overflow-hidden"><div className="h-full bg-amber-400/40 rounded-full transition-all" style={{ width: `${xpInLevel}%` }} /></div>
               </div>
               <div className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col items-center justify-center">
                  <TrendingUp className="w-8 h-8 text-cyan-400/60 mb-2" />
                  <div className="text-3xl font-bold text-white/80">{totalStudy.toFixed(0)}</div>
                  <div className="text-[9px] text-white/15 font-medium tracking-wider uppercase mt-1">Hours</div>
               </div>
               <div className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col items-center justify-center">
                  <Zap className="w-8 h-8 text-fuchsia-400/60 mb-2" />
                  <div className="text-3xl font-bold text-white/80">{state.tasks.filter(t => t.completed).length}</div>
                  <div className="text-[9px] text-white/15 font-medium tracking-wider uppercase mt-1">Tasks</div>
               </div>
            </div>

            {/* Subject Breakdown */}
            <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
               <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase mb-4">Subject Breakdown</p>
               {Object.keys(subs).length === 0 ? (
                  <p className="text-white/10 text-xs text-center py-6">No data</p>
               ) : (
                  <div className="space-y-3">
                     {Object.entries(subs).sort((a, b) => b[1] - a[1]).map(([sub, hrs]) => (
                        <div key={sub}>
                           <div className="flex justify-between text-xs mb-1"><span className="text-white/40">{sub}</span><span className="text-white/15 font-mono text-[10px]">{hrs.toFixed(1)}h</span></div>
                           <div className="w-full h-1.5 bg-white/[0.03] rounded-full overflow-hidden"><div className="h-full bg-violet-500/40 rounded-full transition-all" style={{ width: `${Math.min((hrs / totalStudy) * 100, 100)}%` }} /></div>
                        </div>
                     ))}
                  </div>
               )}
            </div>

            {/* Badges */}
            <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
               <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase mb-4">Achievements</p>
               <div className="grid grid-cols-2 gap-2">
                  {BADGES.map(b => (
                     <div key={b.name} className={cn(
                        "rounded-xl border p-3 flex flex-col items-center text-center transition-all",
                        earned.has(b.name) ? "bg-violet-500/[0.04] border-violet-500/10" : "bg-white/[0.01] border-white/[0.02] opacity-25"
                     )}>
                        <span className="text-lg mb-1">{b.icon}</span>
                        <span className="text-[10px] font-medium text-white/50">{b.name}</span>
                        <span className="text-[8px] text-white/15 mt-0.5">{b.desc}</span>
                        <span className="text-[8px] text-violet-400/40 font-medium mt-0.5">+{b.xp} XP</span>
                     </div>
                  ))}
               </div>
            </div>
         </div>
      </>
   );
}
