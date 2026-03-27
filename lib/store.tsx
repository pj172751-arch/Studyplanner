'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface Task {
  id: string;
  title: string;
  subject: string;
  priority: 'high' | 'medium' | 'low';
  completed: boolean;
  createdAt: string;
  dueDate?: string;
  estimatedHours?: number;
}

export interface StudySession {
  id: string;
  label: string;
  subject: string;
  studyHours: number;
  breakHours: number;
  plannedHours?: number;
  date: string;
  startTime?: string;
  endTime?: string;
  mood?: 'tired' | 'energetic' | 'stressed' | 'calm';
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  color?: string;
}

export interface DailyGoal {
  date: string;
  targetHours: number;
  achieved: boolean;
}

export interface Exam {
  id: string;
  name: string;
  subject: string;
  date: string; // YYYY-MM-DD
  color?: string;
}

export interface HourlyLog {
  date: string;  // YYYY-MM-DD
  hour: number;  // 0-23
  minutes: number; // minutes studied in that hour
}

export interface AppState {
  tasks: Task[];
  sessions: StudySession[];
  events: CalendarEvent[];
  goals: DailyGoal[];
  exams: Exam[];
  hourlyLogs: HourlyLog[];
  streak: number;
  totalXP: number;
  dailyGoalHours: number;
}

const DEFAULT_STATE: AppState = {
  tasks: [],
  sessions: [],
  events: [],
  goals: [],
  exams: [],
  hourlyLogs: [],
  streak: 0,
  totalXP: 0,
  dailyGoalHours: 3,
};

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

const genId = () => Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
const today = () => new Date().toISOString().split('T')[0];

function loadState(): AppState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = localStorage.getItem('focusflow-data');
    if (raw) return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {}
  return DEFAULT_STATE;
}

function saveState(state: AppState) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('focusflow-data', JSON.stringify(state));
  } catch {}
}

// ═══════════════════════════════════════════════════════════════
// CONTEXT
// ═══════════════════════════════════════════════════════════════

interface StoreContextType {
  state: AppState;
  // Tasks
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  // Sessions
  addSession: (session: Omit<StudySession, 'id'>) => void;
  deleteSession: (id: string) => void;
  // Events
  addEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  deleteEvent: (id: string) => void;
  // Exams
  addExam: (exam: Omit<Exam, 'id'>) => void;
  deleteExam: (id: string) => void;
  // Hourly Logs
  logHour: (hour: number, minutes: number) => void;
  // Goals
  setDailyGoalHours: (hours: number) => void;
  // Computed
  getTodaySessions: () => StudySession[];
  getTodayStudyHours: () => number;
  getSubjectHours: () => Record<string, number>;
  getWeekSessions: () => StudySession[];
  getStreak: () => number;
  getYesterdayHourlyLogs: () => HourlyLog[];
  getTodayHourlyLogs: () => HourlyLog[];
  getClosestExam: () => Exam | null;
  getExamUrgency: () => number; // 0 = calm, 1 = max urgency
}

const StoreContext = createContext<StoreContextType | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(DEFAULT_STATE);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setState(loadState());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) saveState(state);
  }, [state, loaded]);

  // Auto-reschedule overdue tasks
  useEffect(() => {
    if (!loaded) return;
    const todayStr = today();
    setState(prev => {
      const updated = prev.tasks.map(t => {
        if (!t.completed && t.dueDate && t.dueDate < todayStr) return { ...t, dueDate: todayStr };
        return t;
      });
      if (JSON.stringify(updated) === JSON.stringify(prev.tasks)) return prev;
      return { ...prev, tasks: updated };
    });
  }, [loaded]);

  // Auto-log hourly progress (every minute, check if we should log)
  useEffect(() => {
    if (!loaded) return;
    const interval = setInterval(() => {
      const now = new Date();
      const hour = now.getHours();
      const todayStr = today();
      // Check if there's active study (sessions logged today)
      const todaySessions = state.sessions.filter(s => s.date === todayStr);
      if (todaySessions.length > 0) {
        const totalMins = Math.round(todaySessions.reduce((a, s) => a + s.studyHours, 0) * 60);
        // Distribute across hours
        const existing = state.hourlyLogs.filter(l => l.date === todayStr);
        const loggedMins = existing.reduce((a, l) => a + l.minutes, 0);
        const newMins = totalMins - loggedMins;
        if (newMins > 0) {
          setState(prev => ({
            ...prev,
            hourlyLogs: [
              ...prev.hourlyLogs.filter(l => !(l.date === todayStr && l.hour === hour)),
              { date: todayStr, hour, minutes: (existing.find(l => l.hour === hour)?.minutes || 0) + newMins }
            ]
          }));
        }
      }
    }, 60000);
    return () => clearInterval(interval);
  }, [loaded, state.sessions]);

  const update = useCallback((fn: (prev: AppState) => AppState) => { setState(prev => fn(prev)); }, []);

  // --- TASKS ---
  const addTask = useCallback((task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => {
    update(s => ({ ...s, tasks: [...s.tasks, { ...task, id: genId(), createdAt: new Date().toISOString(), completed: false }] }));
  }, [update]);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    update(s => ({ ...s, tasks: s.tasks.map(t => t.id === id ? { ...t, ...updates } : t) }));
  }, [update]);

  const deleteTask = useCallback((id: string) => {
    update(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id) }));
  }, [update]);

  const toggleTask = useCallback((id: string) => {
    update(s => {
      const task = s.tasks.find(t => t.id === id);
      const wasComplete = task?.completed;
      return {
        ...s,
        tasks: s.tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t),
        totalXP: wasComplete ? s.totalXP - 10 : s.totalXP + 10,
      };
    });
  }, [update]);

  // --- SESSIONS ---
  const addSession = useCallback((session: Omit<StudySession, 'id'>) => {
    const hour = new Date().getHours();
    const todayStr = today();
    const studyMins = Math.round(session.studyHours * 60);
    update(s => ({
      ...s,
      sessions: [...s.sessions, { ...session, id: genId() }],
      totalXP: s.totalXP + Math.round(session.studyHours * 20),
      hourlyLogs: [
        ...s.hourlyLogs.filter(l => !(l.date === todayStr && l.hour === hour)),
        { date: todayStr, hour, minutes: (s.hourlyLogs.find(l => l.date === todayStr && l.hour === hour)?.minutes || 0) + studyMins }
      ],
    }));
  }, [update]);

  const deleteSession = useCallback((id: string) => {
    update(s => ({ ...s, sessions: s.sessions.filter(x => x.id !== id) }));
  }, [update]);

  // --- EVENTS ---
  const addEvent = useCallback((event: Omit<CalendarEvent, 'id'>) => {
    update(s => ({ ...s, events: [...s.events, { ...event, id: genId() }] }));
  }, [update]);

  const deleteEvent = useCallback((id: string) => {
    update(s => ({ ...s, events: s.events.filter(x => x.id !== id) }));
  }, [update]);

  // --- EXAMS ---
  const addExam = useCallback((exam: Omit<Exam, 'id'>) => {
    update(s => ({ ...s, exams: [...s.exams, { ...exam, id: genId() }] }));
  }, [update]);

  const deleteExam = useCallback((id: string) => {
    update(s => ({ ...s, exams: s.exams.filter(x => x.id !== id) }));
  }, [update]);

  // --- HOURLY LOG ---
  const logHour = useCallback((hour: number, minutes: number) => {
    const todayStr = today();
    update(s => ({
      ...s,
      hourlyLogs: [
        ...s.hourlyLogs.filter(l => !(l.date === todayStr && l.hour === hour)),
        { date: todayStr, hour, minutes }
      ]
    }));
  }, [update]);

  // --- GOALS ---
  const setDailyGoalHours = useCallback((hours: number) => {
    update(s => ({ ...s, dailyGoalHours: hours }));
  }, [update]);

  // --- COMPUTED ---
  const getTodaySessions = useCallback(() => state.sessions.filter(s => s.date === today()), [state.sessions]);
  const getTodayStudyHours = useCallback(() => getTodaySessions().reduce((a, s) => a + s.studyHours, 0), [getTodaySessions]);
  
  const getSubjectHours = useCallback(() => {
    const map: Record<string, number> = {};
    state.sessions.forEach(s => { map[s.subject || s.label || 'Other'] = (map[s.subject || s.label || 'Other'] || 0) + s.studyHours; });
    return map;
  }, [state.sessions]);

  const getWeekSessions = useCallback(() => {
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0];
    return state.sessions.filter(s => s.date >= weekAgo);
  }, [state.sessions]);

  const getStreak = useCallback(() => {
    const todayStr = today();
    let streak = 0;
    let checkDate = todayStr;
    for (let i = 0; i < 365; i++) {
      const dayHours = state.sessions.filter(s => s.date === checkDate).reduce((a, s) => a + s.studyHours, 0);
      if (dayHours >= state.dailyGoalHours) streak++;
      else if (checkDate !== todayStr) break;
      else if (i > 0) break;
      const d = new Date(checkDate);
      d.setDate(d.getDate() - 1);
      checkDate = d.toISOString().split('T')[0];
    }
    return streak;
  }, [state.sessions, state.dailyGoalHours]);

  const getYesterdayHourlyLogs = useCallback(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const yest = d.toISOString().split('T')[0];
    return state.hourlyLogs.filter(l => l.date === yest);
  }, [state.hourlyLogs]);

  const getTodayHourlyLogs = useCallback(() => {
    return state.hourlyLogs.filter(l => l.date === today());
  }, [state.hourlyLogs]);

  const getClosestExam = useCallback(() => {
    const todayStr = today();
    const future = state.exams.filter(e => e.date >= todayStr).sort((a, b) => a.date.localeCompare(b.date));
    return future[0] || null;
  }, [state.exams]);

  const getExamUrgency = useCallback(() => {
    const exam = getClosestExam();
    if (!exam) return 0;
    const todayDate = new Date(today());
    const examDate = new Date(exam.date);
    const daysLeft = Math.max(0, Math.ceil((examDate.getTime() - todayDate.getTime()) / 86400000));
    if (daysLeft <= 1) return 1;
    if (daysLeft <= 3) return 0.85;
    if (daysLeft <= 7) return 0.6;
    if (daysLeft <= 14) return 0.35;
    if (daysLeft <= 30) return 0.15;
    return 0;
  }, [getClosestExam]);

  const value: StoreContextType = {
    state,
    addTask, updateTask, deleteTask, toggleTask,
    addSession, deleteSession,
    addEvent, deleteEvent,
    addExam, deleteExam,
    logHour,
    setDailyGoalHours,
    getTodaySessions, getTodayStudyHours, getSubjectHours, getWeekSessions, getStreak,
    getYesterdayHourlyLogs, getTodayHourlyLogs, getClosestExam, getExamUrgency,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
