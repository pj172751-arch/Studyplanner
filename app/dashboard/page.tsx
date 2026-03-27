'use client';

import { useState } from 'react';
import { StudyTimer } from '@/components/ui/study-timer';
import { HyperChart } from '@/components/ui/hyper-chart';
import { DashboardCalendar } from '@/components/ui/dashboard-calendar';
import { AIAssistant } from '@/components/ui/ai-assistant';
import { GhostMode } from '@/components/ui/ghost-mode';
import { ExamCountdownReactor } from '@/components/ui/exam-reactor';
import { useStore } from '@/lib/store';
import { 
  BarChart2, Clock, Coffee, Plus, TrendingUp, Zap, Timer, Flame
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
   const { state, addSession, getTodayStudyHours, getStreak } = useStore();
   const [label, setLabel] = useState('');
   const [studyHrs, setStudyHrs] = useState('');
   const [breakHrs, setBreakHrs] = useState('');

   const addData = (e: React.FormEvent) => {
       e.preventDefault();
       if(!label || !studyHrs) return;
       addSession({
           label,
           subject: label,
           studyHours: parseFloat(studyHrs) || 0,
           breakHours: parseFloat(breakHrs) || 0,
           date: new Date().toISOString().split('T')[0],
       });
       setLabel(''); setStudyHrs(''); setBreakHrs('');
   };

   const totalStudy = state.sessions.reduce((a, c) => a + c.studyHours, 0);
   const totalBreak = state.sessions.reduce((a, c) => a + c.breakHours, 0);
   const sessionCount = state.sessions.length;
   const avgSession = sessionCount > 0 ? (totalStudy / sessionCount).toFixed(1) : '0';
   const streak = getStreak();

   const chartData = state.sessions.map(s => ({
      label: s.label,
      value: s.studyHours,
      secondaryValue: s.breakHours,
   }));

   return (
      <>
         {/* Welcome */}
         <div className="mb-6 flex items-end justify-between">
            <div>
               <p className="text-white/25 text-sm font-medium">Welcome back</p>
               <h1 className="text-2xl xl:text-3xl text-white font-semibold tracking-tight mt-0.5">
                  Ready to <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-cyan-400">focus</span>
               </h1>
            </div>
            <div className="hidden lg:flex items-center gap-3">
               {streak > 0 && (
                  <div className="flex items-center gap-1.5 text-orange-400/80 text-xs font-medium bg-orange-400/[0.06] border border-orange-400/10 px-3 py-1.5 rounded-lg">
                     <Flame className="w-3 h-3" /> {streak}d streak
                  </div>
               )}
               <div className="flex items-center gap-2 text-white/15 text-xs">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" />
                  Online
               </div>
            </div>
         </div>

         {/* Stat Cards */}
         <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <StatCard icon={<Clock className="w-4 h-4"/>} label="Study" value={`${totalStudy.toFixed(1)}h`} color="violet" />
            <StatCard icon={<Coffee className="w-4 h-4"/>} label="Break" value={`${totalBreak.toFixed(1)}h`} color="cyan" />
            <StatCard icon={<Zap className="w-4 h-4"/>} label="Sessions" value={sessionCount.toString()} color="fuchsia" />
            <StatCard icon={<TrendingUp className="w-4 h-4"/>} label="Avg" value={`${avgSession}h`} color="emerald" />
         </div>

         {/* Main Grid */}
         <div className="grid grid-cols-12 gap-4">
             
             {/* Focus Timer */}
             <div className="col-span-12 lg:col-span-7 xl:col-span-5 rounded-2xl bg-white/[0.02] border border-violet-500/[0.06] p-5 xl:p-6 flex flex-col min-h-[420px] relative overflow-hidden">
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60%] h-[60%] bg-violet-600/[0.06] blur-[80px] pointer-events-none rounded-full" />
                 <div className="z-10 flex flex-col items-center flex-1 w-full">
                    <div className="flex items-center gap-2.5 self-start mb-4">
                       <div className="w-8 h-8 rounded-lg bg-violet-500/[0.08] border border-violet-500/10 flex items-center justify-center text-violet-400/80">
                          <Timer className="w-3.5 h-3.5" />
                       </div>
                       <span className="font-medium text-[13px] text-white/80">Focus Timer</span>
                    </div>
                    <div className="flex-1 flex items-center justify-center w-full">
                       <div className="scale-[0.78] xl:scale-[0.85] origin-center"><StudyTimer /></div>
                    </div>
                 </div>
             </div>

             {/* Right Column: Calendar + Exam Reactor */}
             <div className="col-span-12 lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
                {/* Calendar */}
                <DashboardCalendar />
                {/* Exam Countdown Reactor */}
                <ExamCountdownReactor />
             </div>
             
             {/* Ghost Mode */}
             <div className="col-span-12 xl:col-span-3">
                <GhostMode />
             </div>

             {/* Study Analytics */}
             <div className="col-span-12 xl:col-span-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col min-h-[320px]">
                 <div className="flex items-center justify-between mb-4">
                     <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-violet-500/[0.08] border border-violet-500/10 flex items-center justify-center text-violet-400/80">
                           <BarChart2 className="w-3.5 h-3.5" />
                        </div>
                        <div>
                           <span className="font-medium text-[13px] text-white/80">Analytics</span>
                           <p className="text-[10px] text-white/20">Sessions</p>
                        </div>
                     </div>
                     <div className="flex items-center gap-1 bg-emerald-500/[0.06] px-2 py-0.5 rounded-md border border-emerald-500/10">
                        <div className="w-1 h-1 rounded-full bg-emerald-400/70" />
                        <span className="text-[9px] uppercase font-medium tracking-wider text-emerald-400/70">Live</span>
                     </div>
                 </div>

                 {chartData.length > 0 ? (
                    <>
                       <h3 className="text-3xl font-bold tracking-tight text-white/90 mb-1">
                          {totalStudy.toFixed(1)} <span className="text-sm text-white/20 font-normal">hours</span>
                       </h3>
                       <div className="flex-1 w-full mt-3">
                          <HyperChart data={chartData} theme="blue-neon" showThemeSelector={false} title="" metric="" subMetric="" className="h-[200px]" />
                       </div>
                    </>
                 ) : (
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 opacity-40">
                       <Plus className="w-6 h-6 text-white/20" />
                       <p className="text-white/30 text-xs">No sessions yet</p>
                    </div>
                 )}
             </div>

             {/* AI Assistant + Log Form */}
             <div className="col-span-12 xl:col-span-6 flex flex-col gap-4">
                {/* Log Form */}
                <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                    <div className="flex items-center gap-2.5 mb-4">
                       <div className="w-8 h-8 rounded-lg bg-cyan-500/[0.08] border border-cyan-500/10 flex items-center justify-center text-cyan-400/80">
                          <Plus className="w-3.5 h-3.5"/>
                       </div>
                       <div>
                          <span className="font-medium text-[13px] text-white/80">Log Session</span>
                          <p className="text-[10px] text-white/20">Record study activity</p>
                       </div>
                    </div>
                    <form onSubmit={addData} className="flex flex-col md:flex-row gap-3 items-end">
                        <div className="flex flex-col gap-1.5 w-full">
                            <label className="text-[9px] text-white/20 font-medium tracking-[0.15em] uppercase">Subject</label>
                            <input required value={label} onChange={e=>setLabel(e.target.value)} className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-2.5 text-[13px] text-white/80 outline-none focus:border-violet-500/20 transition-all placeholder:text-white/10" placeholder="e.g. Mathematics" />
                        </div>
                        <div className="flex flex-col gap-1.5 w-full">
                            <label className="text-[9px] text-white/20 font-medium tracking-[0.15em] uppercase">Study Hours</label>
                            <input required type="number" step="0.1" min="0" value={studyHrs} onChange={e=>setStudyHrs(e.target.value)} className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-2.5 text-[13px] text-white/80 outline-none focus:border-violet-500/20 transition-all placeholder:text-white/10" placeholder="Hours" />
                        </div>
                        <div className="flex flex-col gap-1.5 w-full">
                            <label className="text-[9px] text-white/20 font-medium tracking-[0.15em] uppercase">Break</label>
                            <input type="number" step="0.1" min="0" value={breakHrs} onChange={e=>setBreakHrs(e.target.value)} className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-2.5 text-[13px] text-white/80 outline-none focus:border-violet-500/20 transition-all placeholder:text-white/10" placeholder="Break" />
                        </div>
                        <button type="submit" className="w-full md:w-auto px-5 whitespace-nowrap bg-violet-500/80 hover:bg-violet-500 text-white py-2.5 rounded-xl font-medium text-[13px] transition-all flex items-center justify-center gap-1.5">
                            <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                    </form>
                </div>
                {/* AI Voice Assistant */}
                <AIAssistant />
             </div>
         </div>
      </>
   );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: string, color: string }) {
    const colorMap: Record<string, string> = {
       violet: 'bg-violet-500/[0.06] border-violet-500/[0.06] text-violet-400/80',
       cyan: 'bg-cyan-500/[0.06] border-cyan-500/[0.06] text-cyan-400/80',
       fuchsia: 'bg-fuchsia-500/[0.06] border-fuchsia-500/[0.06] text-fuchsia-400/80',
       emerald: 'bg-emerald-500/[0.06] border-emerald-500/[0.06] text-emerald-400/80',
    };
    
    return (
       <div className="rounded-xl bg-white/[0.02] border border-white/[0.04] p-4 flex items-center gap-3 hover:bg-white/[0.03] transition-all">
          <div className={cn("w-9 h-9 rounded-lg border flex items-center justify-center", colorMap[color])}>
             {icon}
          </div>
          <div>
             <div className="text-xl font-semibold text-white/90 tracking-tight leading-none">{value}</div>
             <div className="text-[10px] text-white/20 font-medium mt-1 tracking-wider uppercase">{label}</div>
          </div>
       </div>
    )
}
