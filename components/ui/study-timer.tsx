'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Pause, RotateCcw, Settings2, X, ChevronRight, Navigation, Calendar, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import * as THREE from 'three';

export type TimerTheme = 'neon-wave' | 'classic-chrono' | 'digital-sport' | 'minimal-rings' | 'solar-flare' | 'deep-ocean' | 'cyberpunk' | 'orange-dashboard' | 'rotating-cd' | 'particle-mesh' | 'first-light' | 'compass' | 'under-repair' | 'sunset' | 'recording';

interface StudyTimerProps {
  className?: string;
  defaultTheme?: TimerTheme;
  initialMinutes?: number;
}

export function StudyTimer({ className, defaultTheme = 'neon-wave', initialMinutes = 25 }: StudyTimerProps) {
  const [theme, setTheme] = useState<TimerTheme>(defaultTheme);
  const [duration, setDuration] = useState(initialMinutes * 60);
  const [timeLeft, setTimeLeft] = useState(duration);
  const [isRunning, setIsRunning] = useState(false);
  
  // Continuous fine-grained progress purely for animations (0 to 1)
  const [progress, setProgress] = useState(0);

  const endTimeRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  // User input for custom duration
  const [showSettings, setShowSettings] = useState(false);
  const [inputMins, setInputMins] = useState(initialMinutes.toString());

  const startTimer = () => {
    if (!isRunning && timeLeft > 0) {
      endTimeRef.current = Date.now() + timeLeft * 1000;
      setIsRunning(true);
    }
  };

  const pauseTimer = () => {
    setIsRunning(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
  };

  const resetTimer = () => {
    setIsRunning(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setTimeLeft(duration);
    setProgress(0);
  };

  const applySettings = (e: React.FormEvent) => {
    e.preventDefault();
    const m = parseInt(inputMins);
    if (!isNaN(m) && m > 0) {
      setDuration(m * 60);
      setTimeLeft(m * 60);
      setProgress(0);
      setIsRunning(false);
      setShowSettings(false);
    }
  };

  // AI Voice Assistant Listeners
  useEffect(() => {
    const handleStart = (e: any) => {
      const mins = e.detail?.minutes;
      if (typeof mins === 'number' && mins > 0) {
        const newDur = mins * 60;
        setDuration(newDur);
        setTimeLeft(newDur);
        setProgress(0);
        endTimeRef.current = Date.now() + newDur * 1000;
        setIsRunning(true);
      }
    };
    const handlePause = () => setIsRunning(false);
    const handleResume = () => { 
       if (timeLeft > 0) {
          endTimeRef.current = Date.now() + timeLeft * 1000;
          setIsRunning(true); 
       }
    };

    window.addEventListener('ai-timer-start', handleStart);
    window.addEventListener('ai-timer-pause', handlePause);
    window.addEventListener('ai-timer-resume', handleResume);
    return () => {
      window.removeEventListener('ai-timer-start', handleStart);
      window.removeEventListener('ai-timer-pause', handlePause);
      window.removeEventListener('ai-timer-resume', handleResume);
    };
  }, [timeLeft]);

  useEffect(() => {
    if (!isRunning) return;

    const tick = () => {
      const remainingMs = Math.max(0, endTimeRef.current - Date.now());
      const remainingSecs = Math.ceil(remainingMs / 1000);
      
      if (remainingSecs !== timeLeft) {
        setTimeLeft(remainingSecs);
      }
      
      const elapMs = (duration * 1000) - remainingMs;
      setProgress(elapMs / (duration * 1000));
      
      if (remainingMs > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setIsRunning(false);
        setProgress(1);
        setTimeLeft(0);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isRunning, duration, timeLeft]);

  // Format Helper
  const formatTime = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  /* -------------------------------------------------------------------------
   * THEME 1: NEON WAVE (Default - Ultra Premium Glowing Edges)
   * -------------------------------------------------------------------------*/
  const renderNeonWave = () => {
    const radius = 135;
    const cir = 2 * Math.PI * radius;
    
    // Wave will be a constant length 'trail' that sweeps around rapidly
    // E.g., completes 1 revolution per minute smoothly
    const elapsedSecs = (duration - timeLeft) + progress; // accurate smooth elapsed time
    const sweepProgress = (elapsedSecs % 60) / 60; // 0 to 1 every 60 seconds
    const angleRotation = sweepProgress * 360;
    // Stroke dash is approx 30% of the circle to act as the glowing tail
    const offset = cir * 0.70; 

    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center rounded-full bg-[#03060d] shadow-[inset_0_0_80px_#000000] overflow-hidden">
        
        {/* Glow Ring behind the SVG using conic gradient rotated to match the SVG hand! */}
        <div 
          className="absolute w-[120%] h-[120%] rounded-full opacity-75 mix-blend-screen"
          style={{
             background: `conic-gradient(from 0deg at 50% 50%, transparent 10%, #a600ff90 60%, #e100ff 100%)`,
             filter: 'blur(20px)',
             transform: `rotate(${angleRotation - 90}deg)` // Keeps the bright spot locked with the hand
          }}
        />

        {/* Dynamic SVG Arc for the sharp neon edge, rotated dynamically */}
        <svg 
           className="absolute inset-0 w-full h-full pointer-events-none drop-shadow-[0_0_15px_#e100ff]" 
           style={{ transform: `rotate(${angleRotation - 90}deg)` }}
           viewBox="0 0 320 320"
        >
           <defs>
              <linearGradient id="neonGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                 <stop offset="0%" stopColor="#2b00ff"/>
                 <stop offset="100%" stopColor="#e100ff"/>
              </linearGradient>
           </defs>
           <circle cx="160" cy="160" r={radius} fill="none" stroke="#222" strokeWidth="2" />
           <circle
             cx="160" cy="160" r={radius}
             fill="none"
             stroke="url(#neonGradient)"
             strokeWidth="6"
             strokeLinecap="round"
             strokeDasharray={cir}
             strokeDashoffset={offset}
           />
        </svg>

        {/* The 'Hand' - a cutting beam of light */}
        <div 
          className="absolute top-1/2 left-1/2 w-[140px] h-[2px] origin-left shadow-[0_0_15px_#fff] z-10 mix-blend-plus-lighter pointer-events-none"
          style={{ 
             background: 'linear-gradient(90deg, transparent 40%, #ffffff)',
             transform: `translate(0, -50%) rotate(${angleRotation - 90}deg)` 
          }}
        />

        {/* Inner Dome */}
        <div className="absolute inset-[15px] rounded-full bg-gradient-to-br from-[#0c1222] to-[#010308] border border-white/5 shadow-inner flex items-center justify-center flex-col z-20 overflow-hidden">
           {/* Tick marks */}
           {Array.from({length: 12}).map((_, i) => (
             <div 
               key={i} 
               className="absolute w-[2px] h-[6px] bg-white/10 origin-bottom"
               style={{
                  top: '10px',
                  left: 'calc(50% - 1px)',
                  transformOrigin: '50% 135px',
                  transform: `rotate(${i * 30}deg)`
               }}
             />
           ))}

           {/* Central Digits */}
           <motion.span 
              key={timeLeft}
              initial={{ opacity: 0.8, y: 2 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="text-white text-7xl font-[300] font-sans tracking-[-0.05em]"
           >
              {formatTime(timeLeft)}
           </motion.span>
           <span className="text-[#a600ff] text-[10px] font-bold tracking-[0.3em] mt-3 uppercase drop-shadow-[0_0_5px_#a600ff]">
              Focus Time
           </span>
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 2: CLASSIC CHRONO (Analog Watchface)
   * -------------------------------------------------------------------------*/
  const renderClassicChrono = () => {
    // Treat the countdown as time remaining
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    
    // Smooth second hand including ms progress over that second
    const secProgress = 1 - (timeLeft - Math.floor(timeLeft)); 
    const secRot = (s + progress * 60) * 6; // smooth rotation
    const minRot = (m + s/60) * 6;

    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center rounded-full bg-[#111] border-[12px] border-[#2a2a2a] shadow-[inset_0_4px_20px_rgba(0,0,0,0.8),_0_20px_40px_rgba(0,0,0,0.5)]">
        {/* Face Texture & Subdials */}
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,#222,#111)] shadow-inner">
           {Array.from({length: 60}).map((_, i) => (
             <div 
               key={i} 
               className={cn("absolute w-[2px] origin-bottom", i % 5 === 0 ? "h-[10px] bg-white" : "h-[5px] bg-gray-600")}
               style={{
                  top: '4px', left: 'calc(50% - 1px)', transformOrigin: '50% 144px', transform: `rotate(${i * 6}deg)`
               }}
             />
           ))}

           {/* Brand / Title */}
           <div className="absolute top-[60px] w-full text-center">
             <div className="text-white/80 text-[10px] tracking-[0.2em] font-serif uppercase">Chronograph</div>
             <div className="text-[#d4af37] text-[8px] tracking-[0.1em] font-sans uppercase mt-1">Study Edition</div>
           </div>

           {/* Small Digital Display at bottom */}
           <div className="absolute bottom-[50px] left-1/2 -translate-x-1/2 bg-[#000] border border-white/10 px-3 py-1 rounded-[2px] text-white/90 text-[12px] font-mono shadow-inner tracking-widest">
             {formatTime(timeLeft)}
           </div>

           {/* Hands */}
           {/* Minute Hand */}
           <div 
             className="absolute top-1/2 left-1/2 w-[4px] h-[100px] bg-white origin-bottom shadow-[0_5px_10px_rgba(0,0,0,0.5)] transition-transform duration-75 ease-linear"
             style={{ transform: `translate(-50%, -100%) rotate(${minRot}deg)` }}
           >
             <div className="w-full h-[60%] bg-[#d4af37] mt-[20%]" />
           </div>
           
           {/* Second Hand */}
           <div 
             className="absolute top-1/2 left-1/2 w-[2px] h-[115px] bg-[#ff3333] origin-bottom shadow-[0_5px_10px_rgba(0,0,0,0.5)] transition-transform duration-[50ms]"
             style={{ transform: `translate(-50%, -100%) rotate(${secRot}deg)` }}
           >
              {/* Counterbalance */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 w-[4px] h-[25px] bg-[#ff3333] rounded-sm" />
           </div>

           {/* Center Pin */}
           <div className="absolute top-1/2 left-1/2 w-[12px] h-[12px] bg-[#111] border-[2px] border-[#d4af37] rounded-full -translate-x-1/2 -translate-y-1/2 shadow-lg" />
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 3: DIGITAL SPORT (Health Activity Ring Style)
   * -------------------------------------------------------------------------*/
  const renderDigitalSport = () => {
    const radius = 120;
    const offset = 2 * Math.PI * radius * (1 - progress);

    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center rounded-full bg-[#181a1f] border border-[#2a2d36] shadow-[10px_10px_30px_#0e0f12,-10px_-10px_30px_#22252c]">
        {/* Dashboard Grid Lines (Subtle) */}
        <div className="absolute inset-0 rounded-full" style={{ backgroundImage: 'radial-gradient(#ffffff08 1px, transparent 1px)', backgroundSize: '15px 15px' }} />

        {/* Outer segmented activity ring */}
        <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 320 320">
           <circle cx="160" cy="160" r={radius} fill="none" stroke="#252830" strokeWidth="18" strokeDasharray="4 6" />
           <circle
             cx="160" cy="160" r={radius}
             fill="none"
             stroke="#00ffcc"
             strokeWidth="18"
             strokeDasharray="4 6"
             strokeDashoffset={160 * 2 * Math.PI - offset}
             className="transition-all duration-75 ease-linear"
           />
        </svg>

        {/* Small Data Modules */}
        <div className="absolute top-[40px] flex gap-2 items-center text-[#ff3366] bg-[#ff336615] px-2 py-0.5 rounded-full text-[10px] font-bold">
            <Settings2 className="w-3 h-3" /> ACTIVE
        </div>

        <div className="flex flex-col items-center justify-center z-10">
           <span className="text-gray-400 text-[11px] font-bold tracking-widest mb-1 uppercase">Remaining</span>
           <span className="text-white text-6xl font-[800] tracking-tighter" style={{ textShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
              {formatTime(timeLeft)}
           </span>
           <div className="w-[40px] h-[4px] bg-[#00ffcc] rounded-full mt-3 shadow-[0_0_10px_#00ffcc]" />
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 4: MINIMAL RINGS
   * -------------------------------------------------------------------------*/
  const renderMinimalRings = () => {
    const minProgress = ((timeLeft % 3600)) / 3600; 
    const secProgress = (timeLeft % 60) / 60;

    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center rounded-full bg-black shadow-2xl">
        <svg className="absolute inset-0 w-full h-full transform -rotate-90 pointer-events-none" viewBox="0 0 320 320">
           {/* Minute Ring */}
           <circle cx="160" cy="160" r="130" fill="none" stroke="#111" strokeWidth="6" />
           <circle cx="160" cy="160" r="130" fill="none" stroke="#ff0066" strokeWidth="6" strokeLinecap="round" strokeDasharray={2*Math.PI*130} strokeDashoffset={2*Math.PI*130 * (1-minProgress)} style={{ filter: 'drop-shadow(0 0 8px #ff006680)' }} className="transition-all duration-[1s]" />
           
           {/* Second Ring */}
           <circle cx="160" cy="160" r="105" fill="none" stroke="#111" strokeWidth="6" />
           <circle cx="160" cy="160" r="105" fill="none" stroke="#00d0ff" strokeWidth="6" strokeLinecap="round" strokeDasharray={2*Math.PI*105} strokeDashoffset={2*Math.PI*105 * (1-secProgress)} style={{ filter: 'drop-shadow(0 0 8px #00d0ff80)' }} className="transition-all duration-75" />
        </svg>

        <div className="flex flex-col items-center justify-center z-10 bg-black/60 rounded-full w-[170px] h-[170px] backdrop-blur-sm border border-white/5 shadow-2xl">
           <span className="text-white text-4xl font-light tracking-wider font-mono">
              {formatTime(timeLeft)}
           </span>
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 5: SOLAR FLARE (Orange/Yellow Plasma Element)
   * -------------------------------------------------------------------------*/
  const renderSolarFlare = () => {
    const minProgress = ((timeLeft % 3600)) / 3600; 
    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center rounded-full bg-[#110500] shadow-[0_0_40px_#ff2a0050] overflow-hidden">
        <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(from ${minProgress*360}deg, #ff9900 0%, #ff0000 50%, #220000 100%)`, filter: 'blur(30px)', opacity: 0.8 }} />
        <div className="z-10 bg-[#0a0200]/90 backdrop-blur-md rounded-full w-[280px] h-[280px] border border-[#ff660040] shadow-inner flex flex-col justify-center items-center">
            <span className="text-white text-6xl font-black italic tracking-tighter" style={{ textShadow: '0 0 15px #ff6600' }}>{formatTime(timeLeft)}</span>
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 6: DEEP OCEAN (Teal Liquid Movement)
   * -------------------------------------------------------------------------*/
  const renderDeepOcean = () => {
    const elapsedSecs = (duration - timeLeft) + progress;
    const p1 = Math.sin(elapsedSecs * 0.5) * 10;
    const p2 = Math.cos(elapsedSecs * 0.3) * 10;
    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center rounded-full bg-[#001122] shadow-[inset_0_0_30px_#000000] border-4 border-[#003366]">
         <div className="absolute inset-8 rounded-full bg-[#0055ff30] mix-blend-screen transition-transform duration-75" style={{ filter: 'blur(15px)', transform: `translate(${p1}px, ${p2}px)` }} />
         <span className="z-10 text-white text-5xl font-light tracking-widest">{formatTime(timeLeft)}</span>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 7: CYBERPUNK (Glitchy Pink/Cyan Blocks)
   * -------------------------------------------------------------------------*/
  const renderCyberpunk = () => {
    const secProgress = (timeLeft % 60) / 60;
    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center bg-[#0d0d14] rounded-sm border-2 border-[#ff0055] shadow-[0_0_20px_#ff005540,inset_0_0_20px_#00f0ff40] clip-path-polygon">
         <div className="absolute top-2 left-2 text-[#00f0ff] font-mono text-xs font-bold">[SYS.TIMER]</div>
         <div className="absolute bottom-2 right-2 text-[#ff0055] font-mono text-xs font-bold">V 1.0</div>
         <div className="absolute top-0 right-10 w-4 h-1 bg-[#ff0055]" />
         <div className="absolute bottom-0 left-10 w-8 h-1 bg-[#00f0ff]" />
         
         <div className="w-[80%] h-[10px] absolute bottom-[25%] bg-[#111]">
            <div className="h-full bg-[#00f0ff] transition-all" style={{ width: `${secProgress * 100}%` }} />
         </div>
         <span className="text-white text-6xl font-black font-mono tracking-tighter" style={{ textShadow: '4px 0px 0px #ff0055, -4px 0px 0px #00f0ff' }}>
             {formatTime(timeLeft)}
         </span>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 8: ORANGE DASHBOARD (Warm Clockface)
   * -------------------------------------------------------------------------*/
  const renderOrangeDashboard = () => {
    return (
      <div className="relative w-[320px] h-[320px] rounded-[60px] bg-gradient-to-b from-[#1a1410] to-[#e66c00] border border-white/5 shadow-[0_20px_50px_rgba(230,108,0,0.3)] flex flex-col items-center justify-center overflow-hidden">
         {/* Ticks */}
         {Array.from({length: 60}).map((_, i) => (
             <div 
               key={i} 
               className={cn("absolute w-[2px] origin-bottom", i % 5 === 0 ? "h-[8px] bg-white/80" : "h-[4px] bg-white/30")}
               style={{
                  top: '25px', left: 'calc(50% - 1px)', transformOrigin: '50% 135px', transform: `rotate(${i * 6}deg)`
               }}
             />
         ))}

         {/* Current seconds indicator */}
         <div 
            className="absolute top-[21px] left-[50%] w-[10px] h-[10px] bg-white rounded-full -translate-x-1/2 shadow-[0_0_10px_#fff]"
            style={{ transformOrigin: '50% 139px', transform: `translateX(-50%) rotate(${(timeLeft % 60) * 6}deg)` }}
         />

         {/* Aesthetic Icons around the edges */}
         <div className="absolute top-6 left-6 w-10 h-10 bg-black/20 rounded-full flex items-center justify-center text-white/80"><ChevronRight className="w-5 h-5 rotate-180" /></div>
         <div className="absolute top-6 right-6 w-10 h-10 bg-black/20 rounded-full flex items-center justify-center text-white/80"><div className="w-4 h-[2px] bg-white relative"><div className="w-[2px] h-4 bg-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" /></div></div>
         <div className="absolute bottom-6 left-6 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white"><X className="w-5 h-5" /></div>
         <div className="absolute bottom-6 right-6 w-12 h-12 bg-white rounded-full flex items-center justify-center text-[#e66c00]"><Pause className="w-6 h-6 ml-[1px]" fill="currentColor" /></div>

         <span className="z-10 text-white text-[64px] font-semibold tracking-[-0.03em] leading-none drop-shadow-md">{formatTime(timeLeft)}</span>
         <span className="z-10 text-white/90 text-sm font-medium mt-3 flex items-center gap-1 drop-shadow-md">
            Study Session
         </span>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 9: TRUE 3D ROTATING CD (Literal Disc)
   * -------------------------------------------------------------------------*/
  const renderRotatingCD = () => {
    const elapsedSecs = (duration - timeLeft) + progress;
    const cdRotation = elapsedSecs * 60; // 1 revolution per minute roughly

    return (
      <div className="relative w-[320px] h-[320px] flex items-center justify-center bg-[#050505] rounded-[60px] shadow-[inset_0_20px_50px_rgba(0,0,0,1)] border border-white/5 overflow-hidden" style={{ perspective: '800px' }}>
        
        {/* The 3D Physical CD */}
        <div 
           className="relative rounded-full border-[1.5px] border-white/40 shadow-[0_30px_50px_rgba(0,0,0,0.8)] flex items-center justify-center overflow-hidden transition-transform ease-linear"
           style={{ 
             width: '280px', height: '280px',
             transform: `rotateX(60deg) rotateZ(${cdRotation}deg)`,
             transformStyle: 'preserve-3d',
             backgroundColor: '#bbb',
             backgroundImage: 'radial-gradient(circle at center, #999 0%, #ccd 40%, #777 90%, #555 100%)'
           }}
        >
           {/* Rainbow Iridescence layer */}
           <div 
             className="absolute inset-[0] mix-blend-color-dodge opacity-60"
             style={{
                background: 'conic-gradient(from 0deg, #ff00ff, #00ffff, #00ff00, #ffff00, #ff0000, #ff00ff)',
                transform: `rotateZ(${-cdRotation * 0.5}deg)` // Counter rotate slightly for cool dynamic lighting
             }}
           />
           {/* Highlight reflection */}
           <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/50 to-transparent mix-blend-overlay" />
           {/* CD Grooves / Rings */}
           <div className="absolute inset-[10%] rounded-full border-[0.5px] border-black/30" />
           <div className="absolute inset-[20%] rounded-full border-[0.5px] border-black/20" />
           <div className="absolute inset-[30%] rounded-full border-[0.5px] border-black/10" />

           {/* Inner transparent hole & hub */}
           <div className="absolute w-[50px] h-[50px] bg-[#0a0a0a] rounded-full border-[6px] border-[#e0e0e0] shadow-inner flex items-center justify-center">
              <div className="w-[15px] h-[15px] rounded-full bg-transparent border-2 border-white/40" />
           </div>
        </div>
        
        {/* The Time floating above the CD using 3D translation & backdrop blur glass block */}
        <div className="absolute flex flex-col items-center z-10 bg-black/40 px-6 py-3 rounded-2xl backdrop-blur-md border border-white/10 shadow-[0_15px_30px_rgba(0,0,0,0.5)]" style={{ transform: 'translateZ(90px) translateY(-10px)' }}>
           <span className="text-white text-5xl font-black font-mono tracking-tighter drop-shadow-[0_2px_10px_rgba(255,255,255,0.3)]">
             {formatTime(timeLeft)}
           </span>
           <span className="text-[#00ffff] text-[10px] font-bold tracking-[0.4em] uppercase drop-shadow-[0_0_5px_#00ffff]">
             Now Playing
           </span>
        </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 10: PARTICLE MESH
   * -------------------------------------------------------------------------*/
  const renderParticleMesh = () => {
    return (
      <div className="relative w-[320px] h-[320px] rounded-[60px] bg-[#030303] flex items-center justify-center overflow-hidden border border-white/5 shadow-2xl">
         <ThreeParticleSim />
         <div className="z-10 flex flex-col items-center pointer-events-none drop-shadow-[0_4px_10px_#000]">
            <span className="text-white text-5xl font-black tracking-[0.1em] ml-2 font-mono">
               {formatTime(timeLeft)}
            </span>
            <span className="text-white/60 text-xs tracking-[0.5em] uppercase font-bold mt-1 text-center w-full block">Study</span>
         </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 11: FIRST LIGHT
   * -------------------------------------------------------------------------*/
  const renderFirstLight = () => (
    <div className="relative w-[320px] h-[320px] rounded-[60px] bg-gradient-to-b from-[#11172f] to-[#3a4b7c] flex flex-col items-center justify-center overflow-hidden border border-white/10 shadow-[0_20px_50px_rgba(17,23,47,0.5)]">
       <div className="absolute inset-4 rounded-full border-[1.5px] border-white/20" />
       
       {/* 24 hour markings */}
       {Array.from({length: 24}).map((_, i) => (
           <div 
             key={i} 
             className={cn("absolute w-[1.5px] origin-bottom", i % 2 === 0 ? "h-[6px] bg-white/60" : "h-[3px] bg-white/30")}
             style={{ top: '24px', left: 'calc(50% - 0.75px)', transformOrigin: '50% 136px', transform: `rotate(${i * 15}deg)` }}
           />
       ))}
       {['02','04','06','08','10','12','14','16','18','20','22','24'].map((num, i) => (
           <div 
             key={num} 
             className="absolute text-white/80 text-[10px] font-medium"
             style={{ 
                top: '34px', left: '50%',
                transformOrigin: '0px 126px',
                transform: `rotate(${i * 30 + 15}deg) translate(-50%, 0) rotate(${-i * 30 - 15}deg)` // keep upright
             }}
           >{num}</div>
       ))}

       <div className="absolute inset-14 bg-gradient-to-b from-white to-[#cbd5e1] rounded-full shadow-[0_10px_20px_rgba(0,0,0,0.3)] flex flex-col items-center justify-center z-10 border-[6px] border-white backdrop-blur-md">
          <span className="text-[#1e293b] text-4xl font-bold tracking-tight mt-1">{formatTime(timeLeft)}</span>
          <span className="text-[#475569] text-xs font-semibold mt-1 uppercase tracking-widest">First Light</span>
       </div>

       {/* Time tracker indicator */}
       <div className="absolute inset-[56px] rounded-full border-[8px] border-transparent border-t-[#3b82f6] border-r-[#3b82f6] rotate-[-45deg] z-20 pointer-events-none drop-shadow-md" />

       <div className="absolute top-[28px] left-[50%] -translate-x-1/2 text-white/90 text-lg font-semibold tracking-wider bg-[#11172f]/50 px-2 py-0.5 rounded-full backdrop-blur-md">{formatTime(timeLeft)}</div>

       <div className="absolute top-6 left-6 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur-md shadow-inner"><Navigation className="w-5 h-5 -rotate-45" fill="currentColor" /></div>
       <div className="absolute top-6 right-6 w-10 h-10 bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur-md shadow-inner"><Calendar className="w-5 h-5" /></div>
    </div>
  );

  /* -------------------------------------------------------------------------
   * THEME 12: COMPASS
   * -------------------------------------------------------------------------*/
  const renderCompass = () => {
    const secRotation = (timeLeft % 60) * 6;
    return (
      <div className="relative w-[320px] h-[320px] rounded-[60px] bg-gradient-to-br from-[#1b3b3a] to-[#122829] flex items-center justify-center overflow-hidden border border-white/5 shadow-[0_20px_50px_rgba(18,40,41,0.5)]">
         <div className="absolute top-6 left-6 w-[42px] h-[42px] bg-[#254b4d] rounded-full flex items-center justify-center text-white shadow-[inset_0_2px_5px_rgba(0,0,0,0.3)]"><div className="w-[18px] h-[2px] bg-white relative"><div className="absolute top-[-5px] w-[18px] h-[2px] bg-white"/><div className="absolute top-[5px] w-[18px] h-[2px] bg-white"/></div></div>
         <div className="absolute top-6 right-6 w-[42px] h-[42px] bg-[#254b4d] rounded-full flex items-center justify-center text-white shadow-[inset_0_2px_5px_rgba(0,0,0,0.3)]"><Activity className="w-5 h-5" /></div>
         
         <div className="absolute top-[28px] left-[50%] -translate-x-1/2 text-white/90 text-lg font-semibold tracking-wider font-mono bg-[#1b3b3a]/50 px-2 rounded-md">{formatTime(timeLeft)}</div>

         <div className="absolute w-[240px] h-[240px] rounded-full bg-[#1b3f40] border-[14px] border-[#20494b] flex flex-col items-center justify-center shadow-[0_10px_30px_rgba(0,0,0,0.5)] mt-4 z-10 box-border">
            <span className="text-white text-[64px] font-bold tracking-tighter mt-4 leading-none">{Math.floor(timeLeft/60)}</span>
            <span className="text-white/90 text-[10px] tracking-widest font-bold mt-2">KM/H <span className="text-white ml-1">W</span></span>
            <span className="text-[#a5d6d8] text-[9px] uppercase font-bold mt-4 tracking-[0.2em]">Guests: 32</span>
         </div>
         <div className="absolute top-[80px] bg-white text-[#1b3f40] rounded-full w-6 h-6 flex items-center justify-center font-bold text-xs z-20 shadow-md">N</div>

         {/* Compass Needles */}
         <div className="absolute top-1/2 left-[20px] w-full border-t-[2px] border-white z-20 pointer-events-none drop-shadow-[0_2px_5px_rgba(0,0,0,0.5)]" style={{ transform: `translateY(-50%) rotate(${secRotation}deg)`, transformOrigin: 'calc(50% - 20px) 50%' }}>
            <div className="absolute right-[2px] top-[-5px] border-l-[8px] border-l-white border-y-[4px] border-y-transparent" />
         </div>

         {/* Degree markings on rim */}
         {Array.from({length: 12}).map((_, i) => (
           <div 
             key={i} 
             className="absolute text-white/40 text-[9px] font-mono tracking-tighter"
             style={{ 
                top: '60px', left: '50%',
                transformOrigin: '0px 100px',
                transform: `rotate(${i * 30 + 15}deg) translate(-50%, 0) rotate(${-i * 30 - 15}deg)` // keep upright
             }}
           >{(i * 30).toString().padStart(3, '0')}</div>
         ))}
         
         <div className="absolute bottom-6 text-white/70 font-bold text-sm z-10 w-full text-center">S</div>
         <div className="absolute left-6 top-[180px] text-white/70 font-bold text-sm z-10">W</div>
         <div className="absolute right-6 top-[180px] text-white/70 font-bold text-sm z-10">E</div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 13: UNDER REPAIR
   * -------------------------------------------------------------------------*/
  const renderUnderRepair = () => {
    const sweep = (1 - progress) * 100;
    return (
      <div className="relative w-[320px] h-[320px] rounded-[60px] bg-gradient-to-b from-[#144722] to-[#081a0b] flex flex-col items-center justify-start overflow-hidden border border-white/5 shadow-[0_20px_50px_rgba(10,33,13,0.5)] pt-6">
         <div className="absolute top-6 left-6 w-10 h-10 bg-[#1f6b31] rounded-full flex items-center justify-center text-white shadow-inner"><ChevronRight className="w-6 h-6 rotate-180" /></div>
         <div className="absolute top-6 right-6 w-10 h-10 bg-[#1f6b31] rounded-full flex items-center justify-center text-white font-serif italic text-xl shadow-inner">i</div>
         <div className="text-white/90 text-lg font-semibold tracking-wider absolute top-[28px]">{formatTime(timeLeft)}</div>

         {/* Arc Progress */}
         <div className="absolute top-[80px] w-[240px] h-[240px]">
            <div className="absolute inset-0 rounded-full border-[26px] border-[#0e3012] shadow-inner" />
            <svg className="absolute inset-0 w-full h-full -rotate-[120deg]" viewBox="0 0 240 240">
               <circle cx="120" cy="120" r="107" fill="none" stroke="#22c55e" strokeWidth="26" strokeDasharray="672" strokeDashoffset={672 - (472 * (1 - sweep/100))} strokeLinecap="round" className="transition-all duration-[1s]" />
               <circle cx="120" cy="120" r="107" fill="none" stroke="#22c55e" strokeWidth="26" strokeDasharray="672" strokeDashoffset={672 - 0.1} strokeLinecap="round" transform="rotate(240 120 120)" />
            </svg>
            <div className="absolute right-[-4px] top-[45px] w-[32px] h-[32px] bg-white rounded-full flex items-center justify-center shadow-[0_2px_15px_rgba(0,0,0,0.8)]"><ChevronRight className="w-5 h-5 text-[#0a210d]" strokeWidth={3} /></div>
         </div>

         <div className="z-10 flex flex-col items-center mt-[70px]">
            <div className="w-[52px] h-[52px] border-2 border-[#1f6b31] bg-[#0c2411]/50 backdrop-blur-md rounded-[16px] flex items-center justify-center mb-4 shadow-lg">
                <div className="border-[2.5px] border-white w-6 h-8 rounded-md flex items-center justify-center relative"><div className="w-[2px] h-3 bg-white" /><div className="w-1.5 h-1.5 bg-white rounded-full absolute bottom-1" /></div>
            </div>
            <span className="text-white text-[26px] font-bold tracking-tight">Under Repair</span>
            <span className="text-[#86efac] text-sm font-medium mt-1">Yuhang's Watch</span>
         </div>
         
         <div className="absolute bottom-[28px] flex flex-col items-center w-full">
            <span className="text-[#4ade80] text-[11px] font-bold tracking-[0.2em] mb-1">PICK UP</span>
            <span className="text-[#22c55e] text-lg font-bold tracking-widest uppercase">OCT 27, FRI</span>
         </div>
      </div>
    );
  };

  /* -------------------------------------------------------------------------
   * THEME 14: SUNSET
   * -------------------------------------------------------------------------*/
  const renderSunset = () => (
    <div className="relative w-[320px] h-[320px] rounded-[60px] bg-[#111827] flex flex-col items-center justify-center overflow-hidden border border-white/5 shadow-[0_20px_50px_rgba(17,24,39,0.8)]">
       {/* Background gradient block spanning center horizon */}
       <div className="absolute top-[80px] w-[400px] h-[200px] bg-[radial-gradient(ellipse_at_center,rgba(96,165,250,0.8)_0%,rgba(30,58,138,0.5)_40%,transparent_70%)] transform -rotate-[15deg] blur-md" />
       
       <div className="absolute top-6 left-6 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white backdrop-blur-md shadow-inner"><Navigation className="w-5 h-5 -rotate-45" fill="currentColor"/></div>
       <div className="absolute top-6 right-6 w-10 h-10 bg-[#3b82f6]/40 rounded-full flex items-center justify-center text-white backdrop-blur-md shadow-inner">
          <div className="w-5 h-5 border-[2.5px] border-white rounded-full relative">
            {Array.from({length: 8}).map((_, i) => (
                <div key={i} className="absolute w-[2.5px] h-[3.5px] bg-white origin-bottom" style={{ top: '-4.5px', left: 'calc(50% - 1px)', transformOrigin: '50% 12px', transform: `rotate(${i*45}deg)` }} />
            ))}
          </div>
       </div>

       <div className="absolute top-[28px] text-white text-lg font-semibold tracking-wider z-10">{formatTime(timeLeft)}</div>

       {/* Time Arc Markings */}
       {['12','14','16','18','20','22','24','2','4','6','8','10'].map((num, i) => (
           <div 
             key={num} 
             className="absolute text-white/80 text-xs font-medium z-10"
             style={{ 
                top: '40px', left: '50%',
                transformOrigin: '0px 120px',
                transform: `rotate(${i * 30 + 15}deg) translate(-50%, 0) rotate(${-i * 30 - 15}deg)` // keep upright
             }}
           >{num}</div>
       ))}

       {/* Sunset graphic */}
       <div className="z-10 flex flex-col items-center mt-4">
          <div className="w-[30px] h-[15px] relative overflow-hidden border-b-[3px] border-white mb-2">
             <div className="w-[20px] h-[20px] bg-white border-2 border-[#111827] rounded-full absolute bottom-[-10px] left-[5px]" />
          </div>
          <div className="flex gap-1 mb-3"><div className="w-[22px] h-[3px] bg-white rounded-full"/><div className="w-[6px] h-[3px] bg-white rounded-full"/></div>
          <span className="text-white text-lg font-bold tracking-widest shadow-black drop-shadow-md">SUNSET</span>
          <span className="text-[#e2e8f0] text-sm mt-1 drop-shadow-md">In {Math.floor(timeLeft/60)}h {timeLeft%60}m</span>
       </div>

       <div className="absolute bottom-[30px] w-[50px] h-[50px] bg-white rounded-full shadow-[0_0_60px_rgba(255,255,255,1)] z-10" />
    </div>
  );

  /* -------------------------------------------------------------------------
   * THEME 15: RECORDING
   * -------------------------------------------------------------------------*/
  const renderRecording = () => (
    <div className="relative w-[320px] h-[320px] rounded-[60px] bg-gradient-to-b from-[#1a0505] to-[#050000] flex flex-col overflow-hidden border border-[#ff000020] shadow-[0_20px_50px_rgba(26,5,5,0.8)]">
       <div className="absolute top-6 left-6 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white"><X className="w-5 h-5" strokeWidth={2.5} /></div>
       <div className="absolute top-6 right-6 w-10 h-10 bg-white/10 rounded-full flex items-center justify-center text-white"><div className="w-[22px] h-[16px] border-[2.5px] border-white rounded-[4px] flex items-center justify-center relative"><div className="w-3 h-[2px] bg-white"/><div className="absolute -bottom-1 -left-2 border-l-[6px] border-l-transparent border-t-[6px] border-t-white -rotate-90"/></div></div>
       
       <div className="absolute top-[32px] left-[50%] -translate-x-1/2 text-white text-sm font-semibold tracking-wider flex items-center gap-1.5"><div className="w-[8px] h-[12px] border-[1.5px] border-[#ff4444] rounded-sm relative"><div className="w-1.5 h-1.5 bg-[#ff4444] absolute -bottom-[6px] left-[1px] rounded-full"/></div> 10:09</div>

       <div className="mt-[85px] w-full flex text-[#777] text-[10px] uppercase font-mono justify-around items-center px-4 font-bold">
          <span>{formatTime(timeLeft - 15)}</span>
          <span className="text-[#a0a0a0]">| {formatTime(timeLeft)} |</span>
          <span>{formatTime(timeLeft + 15)}</span>
       </div>

       {/* Waveform */}
       <div className="flex items-center gap-[3px] w-full justify-center mt-6 h-[70px] relative px-4 overflow-hidden">
          <div className="absolute left-[70%] top-[-10px] bottom-[-10px] w-[2px] bg-[#ff4444] shadow-[0_0_10px_#ff4444] pointer-events-none z-10 transition-all">
             <div className="w-[6px] h-[6px] bg-[#ff4444] rounded-full absolute -top-1.5 -translate-x-[2px]" />
             <div className="w-[6px] h-[6px] bg-[#ff4444] rounded-full absolute -bottom-1.5 -translate-x-[2px]" />
          </div>
          {Array.from({length: 44}).map((_,i) => (
             <div key={i} className="w-[3px] rounded-full opacity-90 transition-all duration-300" style={{ height: `${5 + Math.random()*(i === 28 ? 60 : 40)}px`, backgroundColor: i > 28 ? '#444' : '#ff3333' }} />
          ))}
       </div>

       <div className="absolute bottom-[30px] left-8 flex flex-col items-start gap-1">
          <span className="text-[#ff4444] text-[15px] font-bold tracking-tight">Recording</span>
          <span className="text-white text-[42px] font-medium tracking-tighter leading-none mt-1">{formatTime(timeLeft)}</span>
       </div>
       <div className="absolute bottom-[30px] right-8 w-[64px] h-[64px] rounded-full border-[4px] border-[#ff4444] flex items-center justify-center bg-transparent shadow-[0_0_30px_rgba(255,0,0,0.2)]">
          <div className="w-[20px] h-[20px] bg-[#ff4444] rounded-[4px]" />
       </div>
    </div>
  );

  // Switcher
  const renderTheme = () => {
    switch (theme) {
      case 'neon-wave': return renderNeonWave();
      case 'classic-chrono': return renderClassicChrono();
      case 'digital-sport': return renderDigitalSport();
      case 'minimal-rings': return renderMinimalRings();
      case 'solar-flare': return renderSolarFlare();
      case 'deep-ocean': return renderDeepOcean();
      case 'cyberpunk': return renderCyberpunk();
      case 'orange-dashboard': return renderOrangeDashboard();
      case 'rotating-cd': return renderRotatingCD();
      case 'particle-mesh': return renderParticleMesh();
      case 'first-light': return renderFirstLight();
      case 'compass': return renderCompass();
      case 'under-repair': return renderUnderRepair();
      case 'sunset': return renderSunset();
      case 'recording': return renderRecording();
      default: return renderNeonWave();
    }
  };

  return (
    <div className={cn("relative flex flex-col items-center justify-center gap-8 py-8", className)}>
      
      {/* Central Timer Display Overlay */}
      <div className="relative group">
         {renderTheme()}

         {/* Hover Overlay for inline Settings Access (optional, but nice) */}
         <div className="absolute inset-0 rounded-[inherit] bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px] cursor-pointer" onClick={() => setShowSettings(!showSettings)}>
            <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center border border-white/20 hover:scale-110 transition-transform">
               <Settings2 className="w-6 h-6 text-white" />
            </div>
         </div>
      </div>

      {/* Controls Container */}
      <div className="flex flex-col items-center gap-6 w-full max-w-sm">
        
        {/* Playback Controls */}
        <div className="flex items-center gap-4 bg-[#111] p-3 rounded-full border border-white/10 shadow-xl">
           <button 
             onClick={resetTimer}
             className="w-10 h-10 flex items-center justify-center rounded-full bg-transparent hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
           >
              <RotateCcw className="w-4 h-4" />
           </button>
           
           <button 
             onClick={isRunning ? pauseTimer : startTimer}
             className="w-16 h-16 flex items-center justify-center rounded-full bg-[#00e5ff] text-black hover:scale-105 hover:shadow-[0_0_20px_#00e5ff60] transition-all shadow-[0_0_10px_#00e5ff40]"
           >
              {isRunning ? <Pause className="w-6 h-6 ml-[1px]" fill="currentColor" /> : <Play className="w-7 h-7 ml-1" fill="currentColor" />}
           </button>
           
           <button 
             onClick={() => setShowSettings(!showSettings)}
             className="w-10 h-10 flex items-center justify-center rounded-full bg-transparent hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
           >
              <Settings2 className="w-4 h-4" />
           </button>
        </div>

        {/* Theme Selector */}
        <div className="flex flex-col items-center gap-2 w-full mt-2">
           <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Watchface Theme</span>
           <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
             <select 
                value={theme}
                onChange={(e) => setTheme(e.target.value as TimerTheme)}
                className="bg-[#111] border border-white/10 rounded-md px-4 py-3 text-xs md:text-sm font-['Syne'] text-gray-300 outline-none focus:border-[#00e5ff] transition-colors appearance-none cursor-pointer w-full text-center"
             >
                <option value="neon-wave">Default: Neon Wave</option>
                <option value="classic-chrono">Classic: Chronograph</option>
                <option value="digital-sport">Active: Digital Sport</option>
                <option value="minimal-rings">Modern: Minimal Rings</option>
                <option value="solar-flare">Plasma: Solar Flare</option>
                <option value="deep-ocean">Fluid: Deep Ocean</option>
                <option value="cyberpunk">Edgy: Cyberpunk</option>
                <option value="orange-dashboard">Warm: Orange Dashboard</option>
                <option value="rotating-cd">Audio: 3D Rotating CD</option>
                <option value="particle-mesh">Abstract: Particle Mesh</option>
             </select>
           </div>
           {/* Secondary Grid for new image 1 themes */}
           <div className="grid grid-cols-2 gap-2 mt-1 w-full">
             <select 
                value={theme}
                onChange={(e) => setTheme(e.target.value as TimerTheme)}
                className="col-span-2 bg-[#111] border border-white/10 rounded-md px-4 py-3 text-xs md:text-sm font-['Syne'] text-gray-300 outline-none focus:border-[#00e5ff] transition-colors appearance-none cursor-pointer w-full text-center"
             >
                <option value="first-light">Classic: First Light</option>
                <option value="compass">Utility: Compass</option>
                <option value="under-repair">Utility: Under Repair</option>
                <option value="sunset">Classic: Sunset</option>
                <option value="recording">Utility: Recording</option>
             </select>
           </div>
        </div>

      </div>

      {/* Settings Modal/Flyout */}
      <AnimatePresence>
         {showSettings && (
           <motion.div 
             initial={{ opacity: 0, y: 10, scale: 0.95 }}
             animate={{ opacity: 1, y: 0, scale: 1 }}
             exit={{ opacity: 0, scale: 0.95 }}
             className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-[#0a0a0a] border border-white/15 p-6 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.8)] w-[260px]"
           >
              <div className="flex justify-between items-center mb-4">
                 <h3 className="text-white font-bold tracking-widest uppercase text-sm">Timer Settings</h3>
                 <button onClick={() => setShowSettings(false)} className="text-gray-500 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
              
              <form onSubmit={applySettings} className="flex flex-col gap-4">
                 <div className="flex flex-col gap-2">
                    <label className="text-xs text-gray-400 font-bold uppercase">Duration (Minutes)</label>
                    <input 
                      type="number" 
                      min="1"
                      required
                      value={inputMins} 
                      onChange={(e) => setInputMins(e.target.value)} 
                      className="bg-black border border-white/10 rounded-md px-3 py-2 text-white outline-none focus:border-[#00e5ff] font-mono text-center text-lg" 
                    />
                 </div>
                 <button type="submit" className="w-full bg-[#00e5ff] text-black font-bold uppercase text-xs tracking-widest py-3 rounded-md hover:bg-[#40eeff] transition-colors mt-2 shadow-[0_0_15px_#00e5ff40]">
                    Apply & Reset
                 </button>
              </form>
           </motion.div>
         )}
      </AnimatePresence>
      
      {/* Background Dimmer when settings open */}
      <AnimatePresence>
         {showSettings && (
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              className="absolute inset-0 bg-black/60 backdrop-blur-sm z-40 rounded-3xl" 
              onClick={() => setShowSettings(false)}
            />
         )}
      </AnimatePresence>

    </div>
  );
}

// Sub-component for Three.js Particle Mesh to keep standard file clean
function ThreeParticleSim() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    
    // Setup
    const W = 320, H = 320;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.05);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 18;
    camera.position.y = -8;
    camera.lookAt(0, 0, 0);
    
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
    renderer.setSize(W, H);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mountRef.current.appendChild(renderer.domElement);

    // Geometry: dense Plane
    const geometry = new THREE.PlaneGeometry(35, 35, 60, 60);

    // Shader Material for animated particles and halftone size
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vDepth;
        void main() {
          vUv = uv;
          vec3 pos = position;
          
          float dCenter = distance(uv, vec2(0.5));
          // Central vortex
          pos.z += sin(dCenter * 15.0 - uTime * 2.0) * 1.5;
          // Background slow ripple
          pos.z += sin(pos.x * 0.5 + uTime) * 1.0;
          
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          
          // Halftone sizing illusion
          vDepth = pos.z;
          gl_PointSize = (18.0 / -mvPosition.z) * (1.5 + pos.z * 1.5); 
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying float vDepth;
        void main() {
          // Circular point
          float dist = distance(gl_PointCoord, vec2(0.5));
          if(dist > 0.5) discard;
          
          // Cut hole for text
          float dCenter = distance(vUv, vec2(0.5));
          if(dCenter < 0.28) discard; 
          
          // Fade inner edge of hole gently
          float edgeAlpha = smoothstep(0.28, 0.35, dCenter);
          
          // Add coloring based on depth (white to soft grey)
          vec3 color = mix(vec3(0.5), vec3(1.0), (vDepth + 1.5) / 3.0);
          
          gl_FragColor = vec4(color, edgeAlpha * 0.9);
        }
      `,
      transparent: true,
      depthWrite: false
    });

    const mesh = new THREE.Points(geometry, material);
    mesh.rotation.x = -Math.PI / 3;
    scene.add(mesh);

    let t = 0;
    let animId: number;
    const animate = () => {
       animId = requestAnimationFrame(animate);
       t += 0.05;
       material.uniforms.uTime.value = t;
       mesh.rotation.z += 0.002;
       renderer.render(scene, camera);
    };
    animate();

    return () => {
       cancelAnimationFrame(animId);
       renderer.dispose();
       material.dispose();
       geometry.dispose();
       if (mountRef.current) mountRef.current.innerHTML = '';
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 z-0 opacity-80" />;
}
