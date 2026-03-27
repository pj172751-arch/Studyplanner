'use client';

import { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { AlertTriangle, Plus, Trash2, X, Flame, Clock, Skull } from 'lucide-react';
import { cn } from '@/lib/utils';

const EXAM_COLORS = ['#ef4444', '#f59e0b', '#8b5cf6', '#3b82f6', '#10b981', '#d946ef'];

export function ExamCountdownReactor() {
  const { state, addExam, deleteExam, getClosestExam, getExamUrgency } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState('');
  const [color, setColor] = useState(EXAM_COLORS[0]);

  const urgency = getExamUrgency();
  const closestExam = getClosestExam();

  const daysLeft = useMemo(() => {
    if (!closestExam) return null;
    const today = new Date(new Date().toISOString().split('T')[0]);
    const examDate = new Date(closestExam.date);
    return Math.max(0, Math.ceil((examDate.getTime() - today.getTime()) / 86400000));
  }, [closestExam]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !date) return;
    addExam({ name: name.trim(), subject: subject.trim() || 'General', date, color });
    setName(''); setSubject(''); setDate(''); setShowAdd(false);
  };

  // Future exams sorted by date
  const futureExams = state.exams
    .filter(e => e.date >= new Date().toISOString().split('T')[0])
    .sort((a, b) => a.date.localeCompare(b.date));

  // Urgency-based styling
  const urgencyConfig = useMemo(() => {
    if (urgency >= 0.85) return { // CRITICAL — tomorrow or today
      borderColor: 'border-red-500/30',
      bgGlow: 'from-red-500/[0.06] to-transparent',
      textColor: 'text-red-400',
      label: '🚨 CRITICAL',
      labelBg: 'bg-red-500/10 border-red-500/20',
      pulse: true,
    };
    if (urgency >= 0.6) return { // WARNING — within a week
      borderColor: 'border-orange-500/20',
      bgGlow: 'from-orange-500/[0.04] to-transparent',
      textColor: 'text-orange-400',
      label: '⚠️ WARNING',
      labelBg: 'bg-orange-500/10 border-orange-500/20',
      pulse: false,
    };
    if (urgency >= 0.35) return { // ALERT — within 2 weeks
      borderColor: 'border-amber-500/15',
      bgGlow: 'from-amber-500/[0.03] to-transparent',
      textColor: 'text-amber-400',
      label: '⏰ ATTENTION',
      labelBg: 'bg-amber-500/10 border-amber-500/20',
      pulse: false,
    };
    return { // CALM
      borderColor: 'border-white/[0.04]',
      bgGlow: '',
      textColor: 'text-white/30',
      label: '',
      labelBg: '',
      pulse: false,
    };
  }, [urgency]);

  return (
    <div className={cn(
      "rounded-2xl bg-white/[0.02] border p-5 relative overflow-hidden transition-all duration-700",
      urgencyConfig.borderColor,
      urgencyConfig.pulse && "animate-[border-glow_1.5s_ease-in-out_infinite]"
    )} style={urgencyConfig.pulse ? { 
      borderColor: 'rgba(239,68,68,0.3)',
      animation: 'border-glow 1.5s ease-in-out infinite',
    } : {}}>
      {/* Urgency glow */}
      {urgencyConfig.bgGlow && (
        <div className={cn("absolute inset-0 pointer-events-none bg-gradient-to-b", urgencyConfig.bgGlow)} />
      )}

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className={cn(
              "w-8 h-8 rounded-lg border flex items-center justify-center transition-all",
              urgency >= 0.85 
                ? "bg-red-500/20 border-red-500/20 text-red-400" 
                : urgency >= 0.6 
                  ? "bg-orange-500/10 border-orange-500/15 text-orange-400/70" 
                  : "bg-white/[0.04] border-white/[0.04] text-white/20"
            )}>
              {urgency >= 0.85 ? <Skull className="w-3.5 h-3.5" /> : urgency >= 0.6 ? <Flame className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
            </div>
            <div>
              <span className="font-medium text-[13px] text-white/80">Exams</span>
              {urgencyConfig.label && (
                <div className={cn("inline-flex ml-2 px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wider border", urgencyConfig.labelBg, urgencyConfig.textColor)}>
                  {urgencyConfig.label}
                </div>
              )}
            </div>
          </div>
          <button onClick={() => setShowAdd(!showAdd)} className="text-white/15 hover:text-white/30 transition-all">
            {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </button>
        </div>

        {/* Closest Exam Countdown */}
        {closestExam && daysLeft !== null && (
          <div className={cn(
            "rounded-xl border p-4 mb-4 text-center transition-all",
            urgency >= 0.85 ? "bg-red-500/[0.06] border-red-500/15" :
            urgency >= 0.6 ? "bg-orange-500/[0.04] border-orange-500/10" :
            "bg-white/[0.02] border-white/[0.03]"
          )}>
            <div className={cn("text-3xl font-black tracking-tight transition-colors", urgencyConfig.textColor)}>
              {daysLeft === 0 ? 'TODAY' : daysLeft === 1 ? 'TOMORROW' : `${daysLeft} days`}
            </div>
            <p className="text-[11px] text-white/30 mt-1">{closestExam.name}</p>
            <p className="text-[9px] text-white/15 mt-0.5">{closestExam.subject} · {closestExam.date}</p>
            
            {/* Urgency meter */}
            <div className="mt-3 h-1.5 bg-white/[0.03] rounded-full overflow-hidden">
              <div className={cn(
                "h-full rounded-full transition-all duration-1000",
                urgency >= 0.85 ? "bg-red-500" : urgency >= 0.6 ? "bg-orange-500" : urgency >= 0.35 ? "bg-amber-500" : "bg-white/10"
              )} style={{ width: `${urgency * 100}%` }} />
            </div>
          </div>
        )}

        {/* Add form */}
        {showAdd && (
          <form onSubmit={handleAdd} className="space-y-2 mb-4">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Exam name..." required className="w-full bg-white/[0.02] border border-white/[0.04] rounded-lg px-3 py-2 text-[11px] text-white/70 outline-none placeholder:text-white/10" />
            <div className="flex gap-2">
              <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject" className="flex-1 bg-white/[0.02] border border-white/[0.04] rounded-lg px-3 py-2 text-[11px] text-white/50 outline-none placeholder:text-white/10" />
              <input type="date" value={date} onChange={e => setDate(e.target.value)} required className="flex-1 bg-white/[0.02] border border-white/[0.04] rounded-lg px-3 py-2 text-[11px] text-white/50 outline-none [color-scheme:dark]" />
            </div>
            <div className="flex gap-1 items-center">
              {EXAM_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setColor(c)} className={cn("w-4 h-4 rounded-full transition-all", color === c ? "scale-125 ring-1 ring-white/20" : "opacity-40")} style={{ backgroundColor: c }} />
              ))}
            </div>
            <button type="submit" className="w-full py-2 bg-violet-500/50 hover:bg-violet-500/70 rounded-lg text-[11px] font-medium text-white transition-all">Add Exam</button>
          </form>
        )}

        {/* Exam List */}
        {futureExams.length > 0 && !showAdd && (
          <div className="space-y-1.5">
            {futureExams.slice(0, 4).map(exam => {
              const exDays = Math.max(0, Math.ceil((new Date(exam.date).getTime() - new Date(new Date().toISOString().split('T')[0]).getTime()) / 86400000));
              return (
                <div key={exam.id} className="flex items-center gap-2 bg-white/[0.02] border border-white/[0.03] rounded-lg px-3 py-2 group">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: exam.color || '#ef4444' }} />
                  <span className="text-[11px] text-white/50 flex-1 truncate">{exam.name}</span>
                  <span className={cn(
                    "text-[9px] font-medium",
                    exDays <= 1 ? "text-red-400/60" : exDays <= 7 ? "text-orange-400/40" : "text-white/15"
                  )}>{exDays}d</span>
                  <button onClick={() => deleteExam(exam.id)} className="opacity-0 group-hover:opacity-100 text-white/10 hover:text-rose-400/60 transition-all">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {futureExams.length === 0 && !showAdd && (
          <p className="text-white/10 text-[11px] text-center py-3">No upcoming exams</p>
        )}
      </div>
    </div>
  );
}
