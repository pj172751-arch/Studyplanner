'use client';

import { useState, useMemo } from 'react';
import { useStore, Task } from '@/lib/store';
import { Plus, Trash2, Check, CheckSquare, X, Clock, Calendar, ChevronRight, Eye, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History', 'Computer Science', 'Other'];
const PRIORITIES: Task['priority'][] = ['high', 'medium', 'low'];

// Colorful card gradients from the reference image
const CARD_STYLES = [
  { bg: 'from-violet-600 to-purple-700', border: 'border-violet-500/30', text: 'text-white' },
  { bg: 'from-emerald-500 to-teal-600', border: 'border-emerald-500/30', text: 'text-white' },
  { bg: 'from-blue-500 to-cyan-600', border: 'border-blue-500/30', text: 'text-white' },
  { bg: 'from-fuchsia-500 to-pink-600', border: 'border-fuchsia-500/30', text: 'text-white' },
  { bg: 'from-amber-500 to-orange-600', border: 'border-amber-500/30', text: 'text-white' },
  { bg: 'from-rose-500 to-red-600', border: 'border-rose-500/30', text: 'text-white' },
];

const pCfg = {
   high: { label: 'High', dot: 'bg-rose-400' },
   medium: { label: 'Med', dot: 'bg-amber-400' },
   low: { label: 'Low', dot: 'bg-emerald-400' },
};

// Mini circular progress ring
function ProgressRing({ percent, size = 36, stroke = 3 }: { percent: number; size?: number; stroke?: number }) {
   const r = (size - stroke) / 2;
   const circ = 2 * Math.PI * r;
   const offset = circ * (1 - Math.min(percent, 100) / 100);
   return (
      <svg width={size} height={size} className="-rotate-90">
         <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={stroke} />
         <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} className="transition-all duration-700" />
      </svg>
   );
}

export default function TasksPage() {
   const { state, addTask, toggleTask, deleteTask, updateTask } = useStore();
   const [showForm, setShowForm] = useState(false);
   const [title, setTitle] = useState('');
   const [subject, setSubject] = useState('Other');
   const [priority, setPriority] = useState<Task['priority']>('medium');
   const [dueDate, setDueDate] = useState('');
   const [estimatedHours, setEstimatedHours] = useState('');
   const [startTime, setStartTime] = useState('');
   const [endTime, setEndTime] = useState('');
   const [view, setView] = useState<'cards' | 'schedule'>('cards');

   const handleAdd = (e: React.FormEvent) => {
      e.preventDefault();
      if (!title.trim()) return;
      addTask({ 
         title: title.trim(), subject, priority, 
         dueDate: dueDate || new Date().toISOString().split('T')[0], 
         estimatedHours: estimatedHours ? parseFloat(estimatedHours) : undefined,
      });
      setTitle(''); setSubject('Other'); setPriority('medium'); setDueDate(''); setEstimatedHours('');
      setStartTime(''); setEndTime('');
      setShowForm(false);
   };

   const active = state.tasks.filter(t => !t.completed);
   const completed = state.tasks.filter(t => t.completed);
   const totalTasks = state.tasks.length;
   const doneCount = completed.length;
   const overallProgress = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

   // Today's tasks for schedule view
   const todayStr = new Date().toISOString().split('T')[0];
   const todayTasks = state.tasks.filter(t => !t.completed && (!t.dueDate || t.dueDate <= todayStr));

   // Generate time slots for schedule
   const timeSlots = useMemo(() => {
      const slots = [];
      for (let h = 6; h <= 22; h++) {
         const time = `${h.toString().padStart(2, '0')}:00`;
         const label = h < 12 ? `${h}:00 AM` : h === 12 ? '12:00 PM' : `${h - 12}:00 PM`;
         const tasksInSlot = todayTasks.filter((_, i) => {
            // Distribute tasks across time slots
            const assignedHour = 8 + (i * 2) % 14;
            return assignedHour === h;
         });
         slots.push({ time, label, tasks: tasksInSlot });
      }
      return slots;
   }, [todayTasks]);

   return (
      <>
         {/* Header */}
         <div className="mb-6 flex flex-col md:flex-row items-start md:items-end justify-between gap-3">
            <div>
               <p className="text-white/25 text-sm font-medium">Let&apos;s improve</p>
               <h1 className="text-2xl xl:text-3xl text-white font-semibold tracking-tight mt-0.5">
                  Your <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-cyan-400">Performance</span>
               </h1>
            </div>
            <div className="flex items-center gap-2">
               {/* View Toggle */}
               <div className="flex bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
                  <button onClick={() => setView('cards')} className={cn("px-3 py-1.5 text-[10px] font-medium transition-all", view === 'cards' ? 'bg-violet-500/20 text-violet-300' : 'text-white/20')}>Cards</button>
                  <button onClick={() => setView('schedule')} className={cn("px-3 py-1.5 text-[10px] font-medium transition-all", view === 'schedule' ? 'bg-violet-500/20 text-violet-300' : 'text-white/20')}>Schedule</button>
               </div>
               <button onClick={() => setShowForm(!showForm)} className={cn("px-4 py-2 rounded-xl text-[12px] font-medium flex items-center gap-1.5 transition-all", showForm ? "bg-white/[0.03] border border-white/[0.04] text-white/30" : "bg-violet-500/70 text-white hover:bg-violet-500/90")}>
                  {showForm ? <><X className="w-3.5 h-3.5" /> Cancel</> : <><Plus className="w-3.5 h-3.5" /> New Task</>}
               </button>
            </div>
         </div>

         {/* Performance Summary Card */}
         <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5 mb-5 flex items-center justify-between">
            <div className="flex-1">
               <p className="text-white/30 text-xs mb-1">
                  {overallProgress >= 80 ? "Great, we're nearly done with today's tasks." : overallProgress >= 50 ? "Good progress, keep going!" : overallProgress > 0 ? "Let's pick up the pace!" : "Ready to start your tasks."}
               </p>
               <button onClick={() => {}} className="mt-2 px-4 py-1.5 bg-violet-500/60 hover:bg-violet-500/80 rounded-lg text-[11px] font-medium text-white transition-all">
                  View Tasks
               </button>
            </div>
            <div className="relative text-violet-400">
               <ProgressRing percent={overallProgress} size={56} stroke={4} />
               <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[13px] font-bold text-white/80">{overallProgress}%</span>
               </div>
            </div>
         </div>

         {/* Add Form */}
         {showForm && (
            <form onSubmit={handleAdd} className="rounded-2xl bg-white/[0.02] border border-violet-500/10 p-5 mb-5 space-y-3">
               <input required value={title} onChange={e => setTitle(e.target.value)} className="w-full bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-3 text-[13px] text-white/80 outline-none focus:border-violet-500/20 placeholder:text-white/10" placeholder="What needs to be done?" />
               <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <select value={subject} onChange={e => setSubject(e.target.value)} className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-2.5 text-[12px] text-white/60 outline-none appearance-none cursor-pointer">
                     {SUBJECTS.map(s => <option key={s} value={s} className="bg-[#0a0a0a]">{s}</option>)}
                  </select>
                  <div className="flex gap-1.5">
                     {PRIORITIES.map(p => (
                        <button key={p} type="button" onClick={() => setPriority(p)} className={cn(
                           "flex-1 py-2.5 rounded-xl text-[9px] font-medium uppercase tracking-wider border transition-all",
                           priority === p ? 'bg-violet-500/10 border-violet-500/15 text-violet-300' : 'bg-white/[0.01] border-white/[0.03] text-white/15'
                        )}>{pCfg[p].label}</button>
                     ))}
                  </div>
                  <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-2.5 text-[12px] text-white/50 outline-none [color-scheme:dark]" />
                  <input type="number" step="0.5" min="0" value={estimatedHours} onChange={e => setEstimatedHours(e.target.value)} placeholder="Est. hours" className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-2.5 text-[12px] text-white/50 outline-none placeholder:text-white/10" />
               </div>
               <button type="submit" className="w-full py-3 bg-violet-500/60 hover:bg-violet-500/80 rounded-xl font-medium text-[13px] text-white transition-all">Create Task</button>
            </form>
         )}

         {view === 'cards' ? (
            <>
               {/* Today's Schedule — Card Grid */}
               {todayTasks.length > 0 && (
                  <>
                     <h2 className="text-[14px] font-semibold text-white/70 mb-3 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-violet-400/60" />
                        Today&apos;s Schedule
                     </h2>
                     <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mb-6">
                        {todayTasks.map((task, i) => {
                           const style = CARD_STYLES[i % CARD_STYLES.length];
                           const estHrs = task.estimatedHours || 1;
                           // Simulated progress based on time of day
                           const now = new Date();
                           const dayProgress = Math.min(100, Math.round(((now.getHours() - 8) / 12) * 100));
                           
                           return (
                              <div key={task.id} className={cn(
                                 "rounded-2xl bg-gradient-to-br p-4 border relative overflow-hidden group cursor-pointer transition-all hover:scale-[1.02] hover:shadow-lg",
                                 style.bg, style.border
                              )}>
                                 {/* Decorative circle */}
                                 <div className="absolute -top-6 -right-6 w-20 h-20 bg-white/[0.06] rounded-full" />
                                 <div className="absolute -bottom-4 -left-4 w-12 h-12 bg-white/[0.04] rounded-full" />
                                 
                                 <div className="relative z-10">
                                    {/* Icon */}
                                    <div className="w-8 h-8 rounded-xl bg-white/10 backdrop-blur-sm flex items-center justify-center mb-3">
                                       <CheckSquare className="w-3.5 h-3.5 text-white/80" />
                                    </div>
                                    
                                    {/* Title */}
                                    <h3 className="text-[14px] font-bold text-white leading-tight mb-1 line-clamp-2">{task.title}</h3>
                                    <p className="text-[10px] text-white/50 mb-2">{task.subject}</p>
                                    
                                    {/* Time */}
                                    {task.dueDate && (
                                       <p className="text-[10px] text-white/40 flex items-center gap-1 mb-3">
                                          <Clock className="w-3 h-3" /> {task.dueDate}
                                       </p>
                                    )}
                                    
                                    {/* Bottom: Priority + Progress */}
                                    <div className="flex items-center justify-between">
                                       <div className="flex items-center gap-1">
                                          <div className={cn("w-1.5 h-1.5 rounded-full", pCfg[task.priority].dot)} />
                                          <span className="text-[9px] text-white/40 font-medium">{pCfg[task.priority].label}</span>
                                       </div>
                                       
                                       {/* Mini progress bar */}
                                       <div className="w-16 h-1. bg-white/10 rounded-full overflow-hidden">
                                          <div className="h-full bg-white/40 rounded-full" style={{ width: `${task.completed ? 100 : Math.min(dayProgress, 90)}%` }} />
                                       </div>
                                    </div>
                                 </div>
                                 
                                 {/* Complete/Delete actions */}
                                 <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-all z-20">
                                    <button onClick={() => toggleTask(task.id)} className="w-6 h-6 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition-all">
                                       <Check className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => deleteTask(task.id)} className="w-6 h-6 rounded-lg bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-rose-500/50 transition-all">
                                       <Trash2 className="w-3 h-3" />
                                    </button>
                                 </div>
                              </div>
                           );
                        })}
                     </div>
                  </>
               )}

               {/* All Tasks List */}
               <h2 className="text-[14px] font-semibold text-white/70 mb-3">All Tasks</h2>
               <div className="space-y-2">
                  {state.tasks.length === 0 && (
                     <div className="text-center py-14 text-white/10 rounded-2xl bg-white/[0.02] border border-white/[0.04]">
                        <CheckSquare className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">No tasks yet</p>
                        <p className="text-xs text-white/5 mt-1">Click &quot;New Task&quot; to get started</p>
                     </div>
                  )}
                  {state.tasks.sort((a, b) => {
                     if (a.completed !== b.completed) return a.completed ? 1 : -1;
                     const p = { high: 0, medium: 1, low: 2 };
                     return p[a.priority] - p[b.priority];
                  }).map((task, i) => (
                     <div key={task.id} className={cn(
                        "rounded-xl bg-white/[0.015] border border-white/[0.03] p-4 flex items-center gap-3 group hover:bg-white/[0.025] transition-all",
                        task.completed && 'opacity-35'
                     )}>
                        <button onClick={() => toggleTask(task.id)} className={cn(
                           "w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all",
                           task.completed ? 'bg-emerald-500/60 border-emerald-500/60 text-white' : 'border-white/10 hover:border-white/20'
                        )}>
                           {task.completed && <Check className="w-3 h-3" strokeWidth={3} />}
                        </button>
                        
                        {/* Color accent */}
                        <div className={cn("w-1 h-8 rounded-full flex-shrink-0", 
                           i % 6 === 0 ? 'bg-violet-500/60' : i % 6 === 1 ? 'bg-emerald-500/60' : i % 6 === 2 ? 'bg-blue-500/60' : 
                           i % 6 === 3 ? 'bg-fuchsia-500/60' : i % 6 === 4 ? 'bg-amber-500/60' : 'bg-rose-500/60'
                        )} />
                        
                        <div className="flex-1 min-w-0">
                           <div className={cn("text-[13px] font-medium truncate", task.completed ? 'line-through text-white/25' : 'text-white/70')}>{task.title}</div>
                           <div className="flex items-center gap-2 mt-1">
                              <span className="text-[9px] text-white/15 bg-white/[0.02] px-2 py-0.5 rounded-md">{task.subject}</span>
                              <span className="text-[9px] text-white/10 flex items-center gap-1">
                                 <div className={cn("w-1 h-1 rounded-full", pCfg[task.priority].dot)} /> {pCfg[task.priority].label}
                              </span>
                              {task.dueDate && <span className="text-[9px] text-white/10">{task.dueDate}</span>}
                           </div>
                        </div>
                        
                        {/* Progress ring */}
                        <div className="text-violet-400/60 relative">
                           <ProgressRing percent={task.completed ? 100 : 0} size={28} stroke={2.5} />
                           <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-[8px] font-bold text-white/30">{task.completed ? '✓' : '0%'}</span>
                           </div>
                        </div>
                        
                        <button onClick={() => deleteTask(task.id)} className="opacity-0 group-hover:opacity-100 w-6 h-6 rounded-md flex items-center justify-center text-white/10 hover:text-rose-400/60 transition-all">
                           <Trash2 className="w-3 h-3" />
                        </button>
                     </div>
                  ))}
               </div>
            </>
         ) : (
            /* ═══ SCHEDULE VIEW ═══ */
            <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
               <div className="flex items-center justify-between mb-5">
                  <h2 className="text-[14px] font-semibold text-white/70 flex items-center gap-2">
                     <Clock className="w-4 h-4 text-violet-400/60" />
                     {new Date().toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </h2>
               </div>
               
               {/* Timeline */}
               <div className="relative">
                  {/* Vertical line */}
                  <div className="absolute left-[70px] top-0 bottom-0 w-[1px] bg-white/[0.04]" />
                  
                  {timeSlots.filter(s => {
                     const h = parseInt(s.time.split(':')[0]);
                     return h >= 8 && h <= 20;
                  }).map((slot, si) => {
                     const tasksHere = todayTasks.filter((_, i) => {
                        const assignedHour = 8 + (i * 2) % 14;
                        return assignedHour === parseInt(slot.time.split(':')[0]);
                     });
                     
                     return (
                        <div key={slot.time} className="flex items-start gap-4 mb-4 min-h-[48px]">
                           {/* Time label */}
                           <div className="w-[56px] text-right flex-shrink-0">
                              <span className="text-[11px] text-white/20 font-medium">{slot.label}</span>
                           </div>
                           
                           {/* Dot on timeline */}
                           <div className="relative flex-shrink-0">
                              <div className={cn(
                                 "w-2.5 h-2.5 rounded-full border-2 mt-1 z-10 relative",
                                 tasksHere.length > 0 ? "bg-violet-500 border-violet-400" : "bg-transparent border-white/10"
                              )} />
                           </div>
                           
                           {/* Tasks in this slot */}
                           <div className="flex-1 flex gap-2 flex-wrap">
                              {tasksHere.map((task, ti) => {
                                 const style = CARD_STYLES[ti % CARD_STYLES.length];
                                 return (
                                    <div key={task.id} className={cn(
                                       "flex-1 min-w-[200px] flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r border transition-all hover:scale-[1.01]",
                                       style.bg, style.border
                                    )}>
                                       <div>
                                          <p className="text-[12px] font-semibold text-white">{task.title}</p>
                                          <p className="text-[9px] text-white/40">{task.subject} · {task.dueDate || 'No date'}</p>
                                       </div>
                                       <div className="text-white/60 relative">
                                          <ProgressRing percent={task.completed ? 100 : 50} size={30} stroke={2.5} />
                                          <div className="absolute inset-0 flex items-center justify-center">
                                             <span className="text-[8px] font-bold text-white/50">{task.completed ? '100' : '50'}%</span>
                                          </div>
                                       </div>
                                    </div>
                                 );
                              })}
                              {tasksHere.length === 0 && (
                                 <div className="flex-1 h-[1px] mt-3 bg-white/[0.02] rounded-full" />
                              )}
                           </div>
                        </div>
                     );
                  })}
               </div>
            </div>
         )}

         {/* Completed Section */}
         {completed.length > 0 && (
            <div className="mt-6">
               <h2 className="text-[14px] font-semibold text-white/30 mb-3 flex items-center gap-2">
                  <Check className="w-4 h-4" /> Completed ({completed.length})
               </h2>
               <div className="space-y-1.5">
                  {completed.slice(0, 5).map(task => (
                     <div key={task.id} className="rounded-lg bg-white/[0.01] border border-white/[0.02] px-4 py-2.5 flex items-center gap-3 opacity-30">
                        <div className="w-4 h-4 rounded-md bg-emerald-500/40 flex items-center justify-center"><Check className="w-2.5 h-2.5 text-white" strokeWidth={3} /></div>
                        <span className="text-[12px] text-white/25 line-through flex-1">{task.title}</span>
                        <button onClick={() => deleteTask(task.id)} className="text-white/5 hover:text-rose-400/30 transition-all"><Trash2 className="w-3 h-3" /></button>
                     </div>
                  ))}
               </div>
            </div>
         )}
      </>
   );
}
