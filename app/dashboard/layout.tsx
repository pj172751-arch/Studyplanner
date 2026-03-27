'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState, useRef } from 'react';
import { StoreProvider, useStore } from '@/lib/store';
import {
  LayoutGrid, BarChart2, CheckSquare, Crosshair, Headphones,
  Search, Bell, Brain, Globe, Image, X, Settings
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ColorBends = dynamic(() => import('@/components/ColorBends'), { ssr: false });

const NAV_ITEMS = [
  { label: 'Main', items: [
    { href: '/dashboard', icon: LayoutGrid, label: 'Overview' },
    { href: '/dashboard/analytics', icon: BarChart2, label: 'Analytics' },
    { href: '/dashboard/tasks', icon: CheckSquare, label: 'Tasks' },
  ]},
  { label: 'Tools', items: [
    { href: '/dashboard/goals', icon: Crosshair, label: 'Goals' },
    { href: '/dashboard/music', icon: Headphones, label: 'Focus Mode' },
    { href: '/dashboard/universe', icon: Globe, label: 'Universe' },
  ]},
];

function AICommandHandler() {
  const router = useRouter();
  const { addTask, addSession, setDailyGoalHours } = useStore();

  useEffect(() => {
    const handleNavigate = (e: Event) => { const page = (e as CustomEvent).detail?.page; if (page) router.push(page); };
    const handleAddTask = (e: Event) => { const title = (e as CustomEvent).detail?.title; if (title) addTask({ title, subject: 'Other', priority: 'medium' }); };
    const handleLogSession = (e: Event) => { const { hours, subject } = (e as CustomEvent).detail || {}; if (hours) addSession({ label: subject || 'General', subject: subject || 'General', studyHours: hours, breakHours: 0, date: new Date().toISOString().split('T')[0] }); };
    const handleSetGoal = (e: Event) => { const hrs = (e as CustomEvent).detail?.hours; if (hrs) setDailyGoalHours(hrs); };

    window.addEventListener('ai-navigate', handleNavigate);
    window.addEventListener('ai-add-task', handleAddTask);
    window.addEventListener('ai-log-session', handleLogSession);
    window.addEventListener('ai-set-goal', handleSetGoal);
    return () => { window.removeEventListener('ai-navigate', handleNavigate); window.removeEventListener('ai-add-task', handleAddTask); window.removeEventListener('ai-log-session', handleLogSession); window.removeEventListener('ai-set-goal', handleSetGoal); };
  }, [router, addTask, addSession, setDailyGoalHours]);

  return null;
}

function DashboardInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { getExamUrgency } = useStore();
  const urgency = getExamUrgency();
  
  // Custom background image
  const [customBg, setCustomBg] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('focusflow-custom-bg');
    if (saved) setCustomBg(saved);
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setCustomBg(base64);
      localStorage.setItem('focusflow-custom-bg', base64);
      setShowSettings(false);
    };
    reader.readAsDataURL(file);
  };

  const removeCustomBg = () => {
    setCustomBg(null);
    localStorage.removeItem('focusflow-custom-bg');
  };

  const cbColors = useMemo(() => {
    if (urgency >= 0.85) return ['#ef4444', '#dc2626', '#b91c1c', '#991b1b', '#7f1d1d'];
    if (urgency >= 0.6) return ['#f97316', '#ea580c', '#c2410c', '#9a3412', '#7c2d12'];
    if (urgency >= 0.35) return ['#f59e0b', '#d97706', '#8b5cf6', '#a855f7', '#6366f1'];
    return ['#7c3aed', '#a855f7', '#06b6d4', '#ec4899', '#2563eb'];
  }, [urgency]);

  const cbSpeed = urgency >= 0.85 ? 0.4 : urgency >= 0.6 ? 0.25 : 0.12;
  const overlayOpacity = urgency >= 0.85 ? 0.6 : urgency >= 0.6 ? 0.65 : 0.75;

  return (
    <div className="flex h-screen bg-[#06050b] text-white overflow-hidden" style={{ fontFamily: "var(--font-inter, 'Inter'), sans-serif" }}>
      
      {/* Background — Custom image OR ColorBends */}
      {customBg ? (
        <>
          <div className="fixed inset-0 z-0" style={{ backgroundImage: `url(${customBg})`, backgroundSize: 'cover', backgroundPosition: 'center', opacity: 0.3 }} />
          <div className="fixed inset-0 z-[1] bg-[#06050b]/80 backdrop-blur-xl" />
        </>
      ) : (
        <>
          <div className="fixed inset-0 z-0" style={{ opacity: urgency >= 0.85 ? 0.4 : 0.25 }}>
            <ColorBends className="" speed={cbSpeed} colors={cbColors} transparent={false} scale={1.2} frequency={urgency >= 0.6 ? 1.2 : 0.8} warpStrength={urgency >= 0.85 ? 1.2 : 0.6} noise={urgency >= 0.6 ? 0.1 : 0.04} rotation={30} mouseInfluence={0.2} parallax={0.3} />
          </div>
          <div className="fixed inset-0 z-[1] backdrop-blur-2xl" style={{ backgroundColor: `rgba(6,5,11,${overlayOpacity})` }} />
        </>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center" onClick={() => setShowSettings(false)}>
          <div className="bg-[#0e0d15] border border-white/[0.06] rounded-2xl p-6 w-[380px] max-w-[90vw]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[15px] font-semibold text-white/80">Dashboard Settings</h3>
              <button onClick={() => setShowSettings(false)} className="text-white/20 hover:text-white/40"><X className="w-4 h-4" /></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase mb-3">Background</p>
                {customBg ? (
                  <div className="relative rounded-xl overflow-hidden h-32 mb-3">
                    <div style={{ backgroundImage: `url(${customBg})`, backgroundSize: 'cover', backgroundPosition: 'center' }} className="w-full h-full" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <button onClick={removeCustomBg} className="px-4 py-2 bg-rose-500/60 rounded-lg text-xs font-medium text-white hover:bg-rose-500/80 transition-all">Remove</button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-white/[0.06] h-32 flex flex-col items-center justify-center mb-3 cursor-pointer hover:border-violet-500/20 transition-all" onClick={() => fileInputRef.current?.click()}>
                    <Image className="w-8 h-8 text-white/10 mb-2" />
                    <p className="text-[11px] text-white/20">Click to upload background</p>
                    <p className="text-[9px] text-white/10 mt-0.5">JPG, PNG, WebP</p>
                  </div>
                )}
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                {!customBg && (
                  <button onClick={() => fileInputRef.current?.click()} className="w-full py-2.5 bg-violet-500/50 hover:bg-violet-500/70 rounded-xl text-[12px] font-medium text-white transition-all flex items-center justify-center gap-1.5">
                    <Image className="w-3.5 h-3.5" /> Upload Image
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside className={cn(
        "w-[64px] xl:w-[220px] flex-shrink-0 bg-white/[0.015] border-r flex flex-col py-5 z-30 relative transition-all duration-700",
        urgency >= 0.85 ? "border-red-500/10" : urgency >= 0.6 ? "border-orange-500/[0.06]" : "border-white/[0.03]"
      )}>
        <div className="flex items-center gap-2.5 px-4 xl:px-5 mb-8">
          <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-700", urgency >= 0.85 ? "bg-gradient-to-br from-red-500 to-orange-500" : "bg-gradient-to-br from-violet-500 to-fuchsia-500")}>
            <Brain className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="hidden xl:flex flex-col">
            <span className="font-semibold tracking-tight text-[13px] text-white/80">FocusFlow</span>
            <span className={cn("text-[8px] font-medium tracking-[0.15em] uppercase transition-colors duration-700", urgency >= 0.85 ? "text-red-400/40" : "text-white/20")}>
              {urgency >= 0.85 ? 'EMERGENCY' : urgency >= 0.6 ? 'EXAM MODE' : 'v2.0'}
            </span>
          </div>
        </div>

        {NAV_ITEMS.map(group => (
          <nav key={group.label} className="flex flex-col gap-0.5 px-2 xl:px-3 mb-5">
            <div className="hidden xl:block text-[8px] text-white/10 font-semibold tracking-[0.2em] uppercase mb-2 px-3">{group.label}</div>
            {group.items.map(item => {
              const isActive = item.href === '/dashboard' ? pathname === '/dashboard' : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href}>
                  <div className={cn("flex items-center gap-2.5 px-3 xl:px-3.5 py-2 rounded-lg cursor-pointer transition-all duration-150 relative", isActive ? "bg-white/[0.05] text-white/80" : "text-white/20 hover:text-white/40 hover:bg-white/[0.02]")}>
                    {isActive && <div className={cn("absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-3.5 rounded-r-full transition-colors duration-700", urgency >= 0.85 ? "bg-red-400/60" : "bg-violet-400/60")} />}
                    <item.icon className="w-4 h-4" strokeWidth={1.5} />
                    <span className="text-[12px] hidden xl:inline">{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </nav>
        ))}

        <div className="mt-auto px-2 xl:px-3 space-y-1">
          {/* Settings button */}
          <button onClick={() => setShowSettings(true)} className="flex items-center gap-2 px-3 xl:px-3.5 py-2 rounded-lg text-white/15 hover:text-white/30 hover:bg-white/[0.02] transition-all text-[12px] w-full">
            <Settings className="w-4 h-4" strokeWidth={1.5} />
            <span className="hidden xl:inline">Settings</span>
          </button>
          <Link href="/">
            <div className="flex items-center gap-2 px-3 xl:px-3.5 py-2 rounded-lg text-white/15 hover:text-white/30 hover:bg-white/[0.02] transition-all text-[12px]">
              <span className="text-xs">←</span>
              <span className="hidden xl:inline">Home</span>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-y-auto overflow-x-hidden relative z-10">
        <header className={cn("min-h-[48px] border-b flex items-center justify-between px-5 xl:px-8 bg-white/[0.01] backdrop-blur-2xl sticky top-0 z-50 transition-all duration-700", urgency >= 0.85 ? "border-red-500/[0.06]" : "border-white/[0.02]")}>
          <div className="flex items-center gap-2 bg-white/[0.02] rounded-lg px-3 py-1.5 w-64 border border-white/[0.03] group focus-within:border-violet-500/15 transition-all">
            <Search className="w-3 h-3 text-white/15" />
            <input type="text" placeholder="Search..." className="bg-transparent border-none outline-none text-[12px] text-white/60 w-full placeholder:text-white/10" />
          </div>
          <div className="flex items-center gap-2">
            {/* Custom bg indicator */}
            {customBg && (
              <div className="w-7 h-7 rounded-lg bg-white/[0.02] flex items-center justify-center border border-violet-500/10 text-violet-400/40 cursor-pointer" onClick={() => setShowSettings(true)}>
                <Image className="w-3 h-3" />
              </div>
            )}
            <button className={cn("w-7 h-7 rounded-lg bg-white/[0.02] flex items-center justify-center border transition-all relative", urgency >= 0.85 ? "text-red-400/40 border-red-500/10" : "text-white/15 border-white/[0.03]")}>
              <Bell className="w-3 h-3" />
              <span className={cn("absolute top-1 right-1 w-1 h-1 rounded-full transition-colors", urgency >= 0.85 ? "bg-red-400 animate-pulse" : "bg-violet-400/60")} />
            </button>
            <div className={cn("w-7 h-7 rounded-lg border cursor-pointer transition-all duration-700", urgency >= 0.85 ? "bg-gradient-to-br from-red-500/50 to-orange-400/50 border-red-500/10" : "bg-gradient-to-br from-violet-500/50 to-cyan-400/50 border-white/[0.04]")} onClick={() => setShowSettings(true)} />
          </div>
        </header>

        <div className="p-5 xl:p-7 flex-1 w-full max-w-[1600px] mx-auto relative">
          {children}
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <AICommandHandler />
      <DashboardInner>{children}</DashboardInner>
    </StoreProvider>
  );
}
