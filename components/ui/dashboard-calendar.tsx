'use client';
import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalIcon, X, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Su','Mo','Tu','We','Th','Fr','Sa'];
const EVENT_COLORS = ['#7c3aed', '#d946ef', '#06b6d4', '#f43f5e', '#f59e0b', '#10b981'];

function getDaysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function getFirstDay(y: number, m: number) { return new Date(y, m, 1).getDay(); }
function fmtDate(y: number, m: number, d: number) { return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }

export function DashboardCalendar() {
   const { state, addEvent, deleteEvent } = useStore();
   const now = new Date();
   const [year, setYear] = useState(now.getFullYear());
   const [month, setMonth] = useState(now.getMonth());
   const [selectedDay, setSelectedDay] = useState(now.getDate());
   const [showAdd, setShowAdd] = useState(false);
   const [title, setTitle] = useState('');
   const [time, setTime] = useState('');
   const [color, setColor] = useState(EVENT_COLORS[0]);

   const daysInMonth = getDaysInMonth(year, month);
   const firstDay = getFirstDay(year, month);
   const today = now.getDate();
   const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();
   const dateKey = fmtDate(year, month, selectedDay);
   const dayEvents = state.events.filter(e => e.date === dateKey);
   const eventDates = new Set(state.events.filter(e => { const d = new Date(e.date); return d.getFullYear() === year && d.getMonth() === month; }).map(e => parseInt(e.date.split('-')[2])));

   const prev = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
   const next = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

   const handleAdd = (e: React.FormEvent) => { e.preventDefault(); if (!title.trim()) return; addEvent({ title: title.trim(), date: dateKey, time: time || undefined, color }); setTitle(''); setTime(''); setShowAdd(false); };

   return (
     <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col w-full h-full">
        <div className="flex items-center gap-2.5 mb-4">
           <div className="w-8 h-8 rounded-lg bg-fuchsia-500/[0.08] border border-fuchsia-500/10 flex items-center justify-center text-fuchsia-400/80">
              <CalIcon className="w-3.5 h-3.5" />
           </div>
           <span className="font-medium text-[13px] text-white/80">Calendar</span>
        </div>

        <div className="flex justify-between items-center mb-4">
           <button onClick={prev} className="w-7 h-7 rounded-lg bg-white/[0.03] flex items-center justify-center text-white/30 hover:text-white/50 border border-white/[0.04] transition-all"><ChevronLeft className="w-3.5 h-3.5"/></button>
           <span className="text-white/70 font-medium text-[13px]">{MONTHS[month]} {year}</span>
           <button onClick={next} className="w-7 h-7 rounded-lg bg-white/[0.03] flex items-center justify-center text-white/30 hover:text-white/50 border border-white/[0.04] transition-all"><ChevronRight className="w-3.5 h-3.5"/></button>
        </div>
        
        <div className="grid grid-cols-7 gap-1 text-center text-[9px] text-white/15 mb-2 font-medium tracking-wider uppercase">
           {DAYS.map(d => <div key={d}>{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[12px]">
           {Array.from({ length: firstDay }).map((_, i) => <div key={`e${i}`} />)}
           {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const isToday = isCurrentMonth && day === today;
              const isSel = day === selectedDay;
              const hasEv = eventDates.has(day);
              return (
                <button key={day} onClick={() => setSelectedDay(day)} className={cn(
                   "flex flex-col items-center justify-center w-7 h-7 rounded-lg mx-auto transition-all text-[12px] font-medium relative",
                   isToday ? "bg-violet-500/80 text-white" : isSel ? "bg-white/[0.06] text-white/80" : "text-white/30 hover:text-white/50 hover:bg-white/[0.03]"
                )}>
                   {day}
                   {hasEv && <div className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-cyan-400/60" />}
                </button>
              )
           })}
        </div>

        {dayEvents.length > 0 && (
           <div className="mt-3 space-y-1.5 max-h-[80px] overflow-y-auto">
              {dayEvents.map(ev => (
                 <div key={ev.id} className="flex items-center gap-2 bg-white/[0.02] border border-white/[0.03] rounded-lg px-2.5 py-1.5 group">
                    <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: ev.color || '#7c3aed' }} />
                    <span className="text-[11px] text-white/50 flex-1 truncate">{ev.title}</span>
                    {ev.time && <span className="text-[9px] text-white/15">{ev.time}</span>}
                    <button onClick={() => deleteEvent(ev.id)} className="opacity-0 group-hover:opacity-100 text-white/15 hover:text-rose-400 transition-all"><Trash2 className="w-3 h-3" /></button>
                 </div>
              ))}
           </div>
        )}

        <div className="mt-auto pt-3">
           {showAdd ? (
              <form onSubmit={handleAdd} className="space-y-2">
                 <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Event..." required className="w-full bg-white/[0.02] border border-white/[0.04] rounded-lg px-3 py-2 text-[11px] text-white/70 outline-none focus:border-violet-500/20 placeholder:text-white/10" />
                 <div className="flex gap-1.5">
                    <input type="time" value={time} onChange={e => setTime(e.target.value)} className="flex-1 bg-white/[0.02] border border-white/[0.04] rounded-lg px-2 py-1.5 text-[10px] text-white/50 outline-none [color-scheme:dark]" />
                    <div className="flex gap-0.5 items-center">{EVENT_COLORS.map(c => (<button key={c} type="button" onClick={() => setColor(c)} className={cn("w-3 h-3 rounded-full transition-all", color === c ? "scale-125 ring-1 ring-white/20" : "opacity-40")} style={{ backgroundColor: c }} />))}</div>
                 </div>
                 <div className="flex gap-1.5">
                    <button type="submit" className="flex-1 py-2 bg-violet-500/60 rounded-lg text-[11px] font-medium text-white hover:bg-violet-500/80 transition-all">Add</button>
                    <button type="button" onClick={() => setShowAdd(false)} className="px-3 py-2 bg-white/[0.03] border border-white/[0.04] rounded-lg text-white/20"><X className="w-3 h-3" /></button>
                 </div>
              </form>
           ) : (
              <button onClick={() => setShowAdd(true)} className="w-full py-2.5 bg-white/[0.02] border border-white/[0.04] rounded-xl text-white/20 text-[12px] font-medium hover:bg-white/[0.04] hover:text-white/30 transition-all flex justify-center items-center gap-1.5">
                 <Plus className="w-3 h-3" /> Event
              </button>
           )}
        </div>
     </div>
   )
}
