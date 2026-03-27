'use client';

import { useMemo } from 'react';
import { useStore } from '@/lib/store';
import { HyperChart } from '@/components/ui/hyper-chart';
import { Brain, AlertTriangle, TrendingUp, BarChart2, Zap, Clock, Target, ArrowRight, Sun, Moon, Sunset, Coffee, Fingerprint, Play } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AnalyticsPage() {
   const { state } = useStore();

   // ═══ FOCUS DNA ═══
   const focusDNA = useMemo(() => {
      if (state.sessions.length === 0) return null;
      const slots: Record<string, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
      state.sessions.forEach(s => {
         if (s.startTime) {
            const h = parseInt(s.startTime.split(':')[0]);
            const slot = h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 21 ? 'evening' : 'night';
            slots[slot] += s.studyHours;
         } else { slots['afternoon'] += s.studyHours; }
      });
      const best = Object.entries(slots).sort((a, b) => b[1] - a[1])[0];
      const subH: Record<string, number> = {};
      state.sessions.forEach(s => { subH[s.subject || s.label] = (subH[s.subject || s.label] || 0) + s.studyHours; });
      const sorted = Object.entries(subH).sort((a, b) => b[1] - a[1]);
      return { bestSlot: best, maxSession: Math.max(...state.sessions.map(s => s.studyHours)), avgDuration: state.sessions.reduce((a, s) => a + s.studyHours, 0) / state.sessions.length, bestSubject: sorted[0]?.[0] || 'N/A', worstSubject: sorted[sorted.length - 1]?.[0] || 'N/A', slots };
   }, [state.sessions]);

   // ═══ FOCUS FINGERPRINT ═══
   const fingerprint = useMemo(() => {
      if (state.sessions.length < 2) return null;
      // Generate a unique radial pattern from study data
      // Each ring = a subject, ring thickness = hours, gaps = break patterns
      const subjects = Object.entries(
         state.sessions.reduce((acc, s) => {
            const k = s.subject || s.label;
            acc[k] = (acc[k] || 0) + s.studyHours;
            return acc;
         }, {} as Record<string, number>)
      ).sort((a, b) => b[1] - a[1]);

      const totalH = subjects.reduce((a, [, h]) => a + h, 0);
      const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#d946ef', '#3b82f6', '#f97316'];
      
      // Generate radial segments for each subject
      const rings = subjects.map(([name, hours], i) => {
         const radius = 30 + i * 18;
         const arc = (hours / totalH) * 360;
         const segments: { angle: number; length: number; opacity: number }[] = [];
         
         // Create segments based on session count and duration
         const subSessions = state.sessions.filter(s => (s.subject || s.label) === name);
         const segCount = Math.max(3, subSessions.length * 2);
         
         for (let j = 0; j < segCount; j++) {
            const sessionIdx = j % subSessions.length;
            const session = subSessions[sessionIdx];
            segments.push({
               angle: (j / segCount) * 360,
               length: 8 + (session.studyHours / Math.max(...subSessions.map(s => s.studyHours))) * 25,
               opacity: 0.3 + (session.studyHours / Math.max(...subSessions.map(s => s.studyHours))) * 0.7,
            });
         }
         
         return { name, hours, radius, arc, color: colors[i % colors.length], segments };
      });

      // Generate unique hash for display
      const hash = state.sessions.reduce((acc, s) => acc + s.studyHours * 17 + s.breakHours * 13, 0);
      const uniqueId = `FF-${Math.abs(hash).toString(36).toUpperCase().slice(0, 8)}`;

      return { rings, uniqueId, totalH, subjectCount: subjects.length };
   }, [state.sessions]);

   // ═══ STUDY REPLAY ═══  
   const studyReplay = useMemo(() => {
      const todayStr = new Date().toISOString().split('T')[0];
      const todaySessions = state.sessions.filter(s => s.date === todayStr);
      const todayTasks = state.tasks.filter(t => {
         const created = new Date(t.createdAt).toISOString().split('T')[0];
         return created === todayStr || (t.dueDate && t.dueDate === todayStr);
      });
      
      // Build timeline events
      const events: { time: string; type: 'session' | 'task_created' | 'task_completed'; label: string; detail: string; color: string }[] = [];
      
      todaySessions.forEach(s => {
         events.push({
            time: s.startTime || `${8 + events.length}:00`,
            type: 'session',
            label: `${s.studyHours}h ${s.subject || s.label}`,
            detail: s.breakHours > 0 ? `+ ${s.breakHours}h break` : 'No break',
            color: '#8b5cf6',
         });
      });
      
      todayTasks.forEach(t => {
         if (t.completed) {
            events.push({
               time: new Date(t.createdAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
               type: 'task_completed',
               label: `✓ ${t.title}`,
               detail: t.subject,
               color: '#10b981',
            });
         } else {
            events.push({
               time: new Date(t.createdAt).toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' }),
               type: 'task_created',
               label: `+ ${t.title}`,
               detail: t.subject,
               color: '#06b6d4',
            });
         }
      });

      return events.sort((a, b) => a.time.localeCompare(b.time));
   }, [state.sessions, state.tasks]);

   // ═══ TIME LEAKAGE ═══
   const timeLeakage = useMemo(() => {
      if (state.sessions.length === 0) return null;
      const actual = state.sessions.reduce((a, s) => a + s.studyHours, 0);
      const planned = state.sessions.reduce((a, s) => a + (s.plannedHours || s.studyHours), 0);
      const breaks = state.sessions.reduce((a, s) => a + s.breakHours, 0);
      const avg = actual / state.sessions.length;
      const insights: string[] = [];
      if (avg < 1) insights.push(`Avg ${(avg * 60).toFixed(0)}min/session — try longer blocks`);
      if (breaks > actual * 0.3) insights.push(`${((breaks / actual) * 100).toFixed(0)}% of time goes to breaks`);
      if (!insights.length) insights.push('Study pattern looks efficient');
      return { actual, planned, lost: Math.max(0, planned - actual), insights };
   }, [state.sessions]);

   // ═══ FUTURE SIM ═══
   const futureSim = useMemo(() => {
      if (state.sessions.length === 0) return null;
      const total = state.sessions.reduce((a, s) => a + s.studyHours, 0);
      const days = new Set(state.sessions.map(s => s.date)).size;
      const avg = days > 0 ? total / days : 0;
      const done = state.tasks.filter(t => t.completed).length;
      const rate = state.tasks.length > 0 ? (done / state.tasks.length) * 100 : 0;
      const to100h = avg > 0 ? Math.ceil((100 - total) / avg) : Infinity;
      return { avg, weekly: avg * 7, monthly: avg * 30, rate, to100h, total };
   }, [state.sessions, state.tasks]);

   const chartData = useMemo(() => {
      const m: Record<string, number> = {};
      state.sessions.forEach(s => { m[s.date] = (m[s.date] || 0) + s.studyHours; });
      return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0])).slice(-14).map(([d, h]) => ({
         label: new Date(d + 'T12:00:00').toLocaleDateString('en', { weekday: 'short', day: 'numeric' }),
         value: h, secondaryValue: 0,
      }));
   }, [state.sessions]);

   const slotIcons: Record<string, React.ReactNode> = { morning: <Sun className="w-4 h-4" />, afternoon: <Coffee className="w-4 h-4" />, evening: <Sunset className="w-4 h-4" />, night: <Moon className="w-4 h-4" /> };
   const slotLabels: Record<string, string> = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night' };

   return (
      <>
         <div className="mb-6">
            <p className="text-white/25 text-sm font-medium">Insights</p>
            <h1 className="text-2xl xl:text-3xl text-white font-semibold tracking-tight mt-0.5">
               <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-cyan-400">Analytics</span>
            </h1>
         </div>

         {state.sessions.length === 0 ? (
            <div className="text-center py-20">
               <BarChart2 className="w-12 h-12 mx-auto mb-4 text-white/5" />
               <p className="text-white/20 text-sm">No data yet</p>
               <p className="text-white/10 text-xs mt-1">Log sessions to see analytics</p>
            </div>
         ) : (
            <div className="grid grid-cols-12 gap-4">
               
               {/* Chart */}
               <div className="col-span-12 xl:col-span-8 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center gap-2.5 mb-4">
                     <div className="w-8 h-8 rounded-lg bg-violet-500/[0.08] border border-violet-500/10 flex items-center justify-center text-violet-400/60"><BarChart2 className="w-3.5 h-3.5" /></div>
                     <div><span className="font-medium text-[13px] text-white/80">Daily Study</span><p className="text-[10px] text-white/15">Last 14 days</p></div>
                  </div>
                  {chartData.length > 0 ? (
                     <HyperChart data={chartData} theme="blue-neon" showThemeSelector={false} title="" metric="" subMetric="" className="h-[260px]" />
                  ) : <p className="text-white/10 text-center py-10 text-xs">Add more sessions</p>}
               </div>

               {/* Focus DNA */}
               <div className="col-span-12 xl:col-span-4 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center gap-2.5 mb-5">
                     <div className="w-8 h-8 rounded-lg bg-cyan-500/[0.08] border border-cyan-500/10 flex items-center justify-center text-cyan-400/60"><Brain className="w-3.5 h-3.5" /></div>
                     <div><span className="font-medium text-[13px] text-white/80">Focus DNA</span><p className="text-[10px] text-white/15">Your pattern</p></div>
                  </div>
                  {focusDNA && (
                     <div className="space-y-4">
                        <div className="bg-white/[0.02] border border-white/[0.03] rounded-xl p-3.5">
                           <p className="text-[9px] text-white/10 font-medium tracking-wider uppercase mb-2">Best Time</p>
                           <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-lg bg-cyan-500/[0.06] border border-cyan-500/10 flex items-center justify-center text-cyan-400/50">{slotIcons[focusDNA.bestSlot[0]]}</div>
                              <span className="text-[13px] text-white/60 font-medium">{slotLabels[focusDNA.bestSlot[0]]}</span>
                           </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                           <div className="bg-white/[0.02] border border-white/[0.03] rounded-xl p-3 text-center">
                              <div className="text-lg font-bold text-white/70">{focusDNA.maxSession.toFixed(1)}h</div>
                              <p className="text-[8px] text-white/10 tracking-wider uppercase">Max</p>
                           </div>
                           <div className="bg-white/[0.02] border border-white/[0.03] rounded-xl p-3 text-center">
                              <div className="text-lg font-bold text-white/70">{focusDNA.avgDuration.toFixed(1)}h</div>
                              <p className="text-[8px] text-white/10 tracking-wider uppercase">Avg</p>
                           </div>
                        </div>
                        <div className="flex gap-2">
                           <div className="flex-1 bg-emerald-500/[0.04] border border-emerald-500/10 rounded-xl p-2.5">
                              <p className="text-[8px] text-emerald-400/40 tracking-wider uppercase">Best</p>
                              <p className="text-[12px] text-emerald-400/60 font-medium truncate">{focusDNA.bestSubject}</p>
                           </div>
                           <div className="flex-1 bg-rose-500/[0.04] border border-rose-500/10 rounded-xl p-2.5">
                              <p className="text-[8px] text-rose-400/40 tracking-wider uppercase">Weakest</p>
                              <p className="text-[12px] text-rose-400/60 font-medium truncate">{focusDNA.worstSubject}</p>
                           </div>
                        </div>
                     </div>
                  )}
               </div>

               {/* ═══ FOCUS FINGERPRINT — UNIQUE ═══ */}
               <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center justify-between mb-5">
                     <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-fuchsia-500/[0.08] border border-fuchsia-500/10 flex items-center justify-center text-fuchsia-400/60"><Fingerprint className="w-3.5 h-3.5" /></div>
                        <div><span className="font-medium text-[13px] text-white/80">Focus Fingerprint</span><p className="text-[10px] text-white/15">Your unique study identity</p></div>
                     </div>
                     {fingerprint && (
                        <span className="text-[9px] text-fuchsia-400/40 font-mono bg-fuchsia-500/[0.06] px-2 py-0.5 rounded-md border border-fuchsia-500/10">{fingerprint.uniqueId}</span>
                     )}
                  </div>
                  
                  {fingerprint ? (
                     <div className="flex items-center justify-center">
                        <svg width="240" height="240" viewBox="0 0 240 240" className="drop-shadow-lg">
                           {/* Background circles */}
                           {[40, 60, 80, 100, 120].map(r => (
                              <circle key={r} cx="120" cy="120" r={r} fill="none" stroke="rgba(255,255,255,0.015)" strokeWidth="1" />
                           ))}
                           
                           {/* Fingerprint rings */}
                           {fingerprint.rings.map((ring, ri) => (
                              <g key={ri}>
                                 {ring.segments.map((seg, si) => {
                                    const angle = (seg.angle * Math.PI) / 180;
                                    const x1 = 120 + Math.cos(angle) * (ring.radius - seg.length / 2);
                                    const y1 = 120 + Math.sin(angle) * (ring.radius - seg.length / 2);
                                    const x2 = 120 + Math.cos(angle) * (ring.radius + seg.length / 2);
                                    const y2 = 120 + Math.sin(angle) * (ring.radius + seg.length / 2);
                                    return (
                                       <line
                                          key={si}
                                          x1={x1} y1={y1} x2={x2} y2={y2}
                                          stroke={ring.color}
                                          strokeWidth={2}
                                          strokeLinecap="round"
                                          opacity={seg.opacity}
                                       />
                                    );
                                 })}
                              </g>
                           ))}
                           
                           {/* Center dot */}
                           <circle cx="120" cy="120" r="4" fill="#8b5cf6" opacity="0.6" />
                           <circle cx="120" cy="120" r="8" fill="none" stroke="#8b5cf6" strokeWidth="1" opacity="0.2" />
                        </svg>
                     </div>
                  ) : (
                     <div className="flex flex-col items-center justify-center py-8 text-white/10">
                        <Fingerprint className="w-10 h-10 mb-2 opacity-20" />
                        <p className="text-xs">Need more sessions to generate</p>
                     </div>
                  )}
                  
                  {fingerprint && (
                     <div className="mt-4 flex flex-wrap gap-1.5 justify-center">
                        {fingerprint.rings.map((r, i) => (
                           <div key={i} className="flex items-center gap-1.5 bg-white/[0.02] border border-white/[0.03] px-2 py-1 rounded-md">
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: r.color }} />
                              <span className="text-[9px] text-white/30">{r.name}</span>
                              <span className="text-[8px] text-white/10">{r.hours.toFixed(1)}h</span>
                           </div>
                        ))}
                     </div>
                  )}
               </div>

               {/* ═══ STUDY REPLAY — UNIQUE ═══ */}
               <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center gap-2.5 mb-5">
                     <div className="w-8 h-8 rounded-lg bg-green-500/[0.08] border border-green-500/10 flex items-center justify-center text-green-400/60"><Play className="w-3.5 h-3.5" /></div>
                     <div><span className="font-medium text-[13px] text-white/80">Study Replay</span><p className="text-[10px] text-white/15">Today&apos;s timeline</p></div>
                  </div>
                  
                  {studyReplay.length > 0 ? (
                     <div className="relative">
                        <div className="absolute left-[6px] top-2 bottom-2 w-[1px] bg-white/[0.04]" />
                        <div className="space-y-3">
                           {studyReplay.map((ev, i) => (
                              <div key={i} className="flex items-start gap-3 relative">
                                 <div className="w-3 h-3 rounded-full border-2 flex-shrink-0 mt-0.5 z-10" style={{ borderColor: ev.color, backgroundColor: `${ev.color}30` }} />
                                 <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                       <span className="text-[10px] text-white/15 font-mono">{ev.time}</span>
                                       <span className={cn(
                                          "text-[8px] px-1.5 py-0.5 rounded font-medium uppercase tracking-wider",
                                          ev.type === 'session' ? 'bg-violet-500/10 text-violet-400/50' :
                                          ev.type === 'task_completed' ? 'bg-emerald-500/10 text-emerald-400/50' :
                                          'bg-cyan-500/10 text-cyan-400/50'
                                       )}>{ev.type === 'session' ? 'Study' : ev.type === 'task_completed' ? 'Done' : 'Task'}</span>
                                    </div>
                                    <p className="text-[12px] text-white/50 font-medium mt-0.5 truncate">{ev.label}</p>
                                    <p className="text-[9px] text-white/15">{ev.detail}</p>
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>
                  ) : (
                     <div className="flex flex-col items-center justify-center py-8 text-white/10">
                        <Play className="w-8 h-8 mb-2 opacity-20" />
                        <p className="text-xs">No activity today yet</p>
                     </div>
                  )}
               </div>

               {/* Time Leakage */}
               <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center gap-2.5 mb-5">
                     <div className="w-8 h-8 rounded-lg bg-amber-500/[0.08] border border-amber-500/10 flex items-center justify-center text-amber-400/60"><AlertTriangle className="w-3.5 h-3.5" /></div>
                     <div><span className="font-medium text-[13px] text-white/80">Time Leakage</span><p className="text-[10px] text-white/15">Where time goes</p></div>
                  </div>
                  {timeLeakage && (
                     <div>
                        <div className="space-y-3 mb-4">
                           {[
                              { label: 'Studied', value: timeLeakage.actual, color: 'from-violet-500/40 to-fuchsia-500/40' },
                              { label: 'Planned', value: timeLeakage.planned, color: 'from-cyan-500/40 to-blue-500/40' },
                           ].map(b => (
                              <div key={b.label}>
                                 <div className="flex justify-between text-xs mb-1"><span className="text-white/30">{b.label}</span><span className="text-white/15 font-mono text-[10px]">{b.value.toFixed(1)}h</span></div>
                                 <div className="w-full h-2 bg-white/[0.02] rounded-full overflow-hidden"><div className={cn("h-full rounded-full bg-gradient-to-r transition-all", b.color)} style={{ width: `${b.value / Math.max(timeLeakage.actual, timeLeakage.planned) * 100}%` }} /></div>
                              </div>
                           ))}
                        </div>
                        <div className="space-y-1.5">
                           {timeLeakage.insights.map((ins, i) => (
                              <div key={i} className="flex items-start gap-2 bg-amber-500/[0.03] border border-amber-500/[0.06] rounded-lg px-3 py-2">
                                 <Zap className="w-3 h-3 text-amber-400/40 mt-0.5 flex-shrink-0" />
                                 <span className="text-[11px] text-white/30">{ins}</span>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}
               </div>

               {/* Future Simulator */}
               <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center gap-2.5 mb-5">
                     <div className="w-8 h-8 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/10 flex items-center justify-center text-emerald-400/60"><TrendingUp className="w-3.5 h-3.5" /></div>
                     <div><span className="font-medium text-[13px] text-white/80">Future Sim</span><p className="text-[10px] text-white/15">Projections</p></div>
                  </div>
                  {futureSim && (
                     <div className="space-y-4">
                        <div className="bg-white/[0.02] border border-white/[0.03] rounded-xl p-4">
                           <p className="text-[9px] text-white/10 font-medium tracking-wider uppercase mb-2">Current Pace</p>
                           <div className="grid grid-cols-2 gap-3">
                              <div><div className="text-xl font-bold text-white/70">{futureSim.avg.toFixed(1)}h</div><p className="text-[9px] text-white/10">per day</p></div>
                              <div><div className="text-xl font-bold text-white/70">{futureSim.weekly.toFixed(0)}h</div><p className="text-[9px] text-white/10">per week</p></div>
                           </div>
                        </div>
                        <div className="space-y-2">
                           <div className="flex items-center gap-2 bg-white/[0.02] border border-white/[0.03] rounded-lg px-3 py-2">
                              <Target className="w-3.5 h-3.5 text-violet-400/40" />
                              <span className="text-[11px] text-white/30">100h in <span className="text-white/50 font-medium">{futureSim.to100h === Infinity ? '∞' : futureSim.to100h}d</span></span>
                           </div>
                           <div className="flex items-center gap-2 bg-white/[0.02] border border-white/[0.03] rounded-lg px-3 py-2">
                              <Clock className="w-3.5 h-3.5 text-cyan-400/40" />
                              <span className="text-[11px] text-white/30">Task completion: <span className="text-white/50 font-medium">{futureSim.rate.toFixed(0)}%</span></span>
                           </div>
                        </div>
                        <div className="bg-emerald-500/[0.03] border border-emerald-500/[0.06] rounded-xl p-3.5">
                           <div className="flex items-center gap-1.5 mb-1"><ArrowRight className="w-3 h-3 text-emerald-400/40" /><span className="text-[11px] text-emerald-400/50 font-medium">+1h daily</span></div>
                           <p className="text-[11px] text-white/25">{futureSim.monthly.toFixed(0)}h → {(futureSim.monthly + 30).toFixed(0)}h / month</p>
                        </div>
                     </div>
                  )}
               </div>
            </div>
         )}
      </>
   );
}
