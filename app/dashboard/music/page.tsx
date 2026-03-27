'use client';

import { useState, useRef, useEffect } from 'react';
import { StudyTimer } from '@/components/ui/study-timer';
import { useStore } from '@/lib/store';
import { 
   Volume2, VolumeX, Play, Pause, SkipForward, 
   Maximize2, Minimize2, Moon, CloudRain, Waves, Wind, 
   TreePine, Music, Radio
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Mood-based study suggestions
const MOODS = [
   { id: 'energetic', emoji: '😃', label: 'Energetic', desc: 'Ready for hard topics', suggest: 'Try complex subjects like Math or Physics' },
   { id: 'calm', emoji: '😌', label: 'Calm', desc: 'Good for deep work', suggest: 'Great for reading, essays, or coding' },
   { id: 'tired', emoji: '😴', label: 'Tired', desc: 'Stick to easy tasks', suggest: 'Do light reviews, flashcards, or notes' },
   { id: 'stressed', emoji: '😫', label: 'Stressed', desc: 'Need low pressure', suggest: 'Organize notes, plan tomorrow, or do creative work' },
];

// Ambient sound tracks (using free sound URLs)
const TRACKS = [
   { id: 'lofi', label: 'Lo-Fi', icon: Music, color: 'violet' },
   { id: 'rain', label: 'Rain', icon: CloudRain, color: 'cyan' },
   { id: 'ocean', label: 'Ocean', icon: Waves, color: 'blue' },
   { id: 'wind', label: 'Wind', icon: Wind, color: 'emerald' },
   { id: 'forest', label: 'Forest', icon: TreePine, color: 'green' },
   { id: 'white', label: 'White Noise', icon: Radio, color: 'gray' },
];

// Generate ambient audio using Web Audio API oscillators
function createAmbientSource(ctx: AudioContext, type: string): AudioNode {
   switch (type) {
      case 'rain': {
         const bufferSize = ctx.sampleRate * 2;
         const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
         for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            for (let i = 0; i < bufferSize; i++) {
               data[i] = (Math.random() * 2 - 1) * 0.3;
               if (i > 0) data[i] = data[i] * 0.3 + data[i-1] * 0.7;
            }
         }
         const src = ctx.createBufferSource();
         src.buffer = buffer;
         src.loop = true;
         const filter = ctx.createBiquadFilter();
         filter.type = 'lowpass';
         filter.frequency.value = 2000;
         src.connect(filter);
         src.start();
         return filter;
      }
      case 'ocean': {
         const osc = ctx.createOscillator();
         osc.type = 'sine';
         osc.frequency.value = 0.1;
         const gain = ctx.createGain();
         gain.gain.value = 0.15;
         // Create noise filtered to sound ocean-like
         const bufferSize = ctx.sampleRate * 4;
         const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
         for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            for (let i = 0; i < bufferSize; i++) {
               const t = i / ctx.sampleRate;
               data[i] = (Math.random() * 2 - 1) * 0.2 * (0.5 + 0.5 * Math.sin(t * 0.3));
               if (i > 0) data[i] = data[i] * 0.2 + data[i-1] * 0.8;
            }
         }
         const src = ctx.createBufferSource();
         src.buffer = buffer;
         src.loop = true;
         const filter = ctx.createBiquadFilter();
         filter.type = 'lowpass';
         filter.frequency.value = 800;
         src.connect(filter);
         filter.connect(gain);
         src.start();
         return gain;
      }
      default: { // white noise, wind, forest — brown noise variants
         const bufferSize = ctx.sampleRate * 2;
         const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
         const cutoff = type === 'wind' ? 600 : type === 'forest' ? 1200 : 4000;
         for (let ch = 0; ch < 2; ch++) {
            const data = buffer.getChannelData(ch);
            for (let i = 0; i < bufferSize; i++) {
               data[i] = (Math.random() * 2 - 1) * 0.25;
               if (i > 0) data[i] = data[i] * 0.3 + data[i-1] * 0.7;
            }
         }
         const src = ctx.createBufferSource();
         src.buffer = buffer;
         src.loop = true;
         const filter = ctx.createBiquadFilter();
         filter.type = 'lowpass';
         filter.frequency.value = cutoff;
         const gain = ctx.createGain();
         gain.gain.value = 0.2;
         src.connect(filter);
         filter.connect(gain);
         src.start();
         return gain;
      }
   }
}

export default function FocusModePage() {
   const { state } = useStore();
   const [currentMood, setCurrentMood] = useState<string | null>(null);
   const [isFullscreen, setIsFullscreen] = useState(false);
   const [activeTrack, setActiveTrack] = useState<string | null>(null);
   const [volume, setVolume] = useState(0.5);
   const [isMuted, setIsMuted] = useState(false);
   
   const audioCtxRef = useRef<AudioContext | null>(null);
   const sourceRef = useRef<AudioNode | null>(null);
   const gainNodeRef = useRef<GainNode | null>(null);

   const playTrack = (trackId: string) => {
      // Stop current
      if (audioCtxRef.current) {
         audioCtxRef.current.close();
         audioCtxRef.current = null;
      }
      
      if (activeTrack === trackId) {
         setActiveTrack(null);
         return;
      }

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const masterGain = ctx.createGain();
      masterGain.gain.value = isMuted ? 0 : volume;
      masterGain.connect(ctx.destination);
      gainNodeRef.current = masterGain;

      const source = createAmbientSource(ctx, trackId);
      source.connect(masterGain);
      sourceRef.current = source;
      setActiveTrack(trackId);
   };

   useEffect(() => {
      if (gainNodeRef.current) {
         gainNodeRef.current.gain.value = isMuted ? 0 : volume;
      }
   }, [volume, isMuted]);

   useEffect(() => {
      return () => {
         if (audioCtxRef.current) audioCtxRef.current.close();
      };
   }, []);

   const toggleFullscreen = () => {
      if (!document.fullscreenElement) {
         document.documentElement.requestFullscreen();
         setIsFullscreen(true);
      } else {
         document.exitFullscreen();
         setIsFullscreen(false);
      }
   };

   const selectedMood = MOODS.find(m => m.id === currentMood);

   return (
      <>
         <div className="mb-6 flex items-end justify-between">
            <div>
               <p className="text-white/25 text-sm font-medium">Deep Work</p>
               <h1 className="text-2xl xl:text-3xl text-white font-semibold tracking-tight mt-0.5">
                  Focus <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-cyan-400">Mode</span>
               </h1>
            </div>
            <button onClick={toggleFullscreen} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.04] text-white/20 hover:text-white/40 transition-all">
               {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
         </div>

         <div className="grid grid-cols-12 gap-4">
            
            {/* Timer — Large Center */}
            <div className="col-span-12 xl:col-span-7 rounded-2xl bg-white/[0.02] border border-white/[0.04] p-6 xl:p-8 flex flex-col items-center justify-center min-h-[480px] relative overflow-hidden">
               <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50%] h-[50%] bg-violet-600/[0.04] blur-[80px] pointer-events-none rounded-full" />
               <div className="scale-[0.9] xl:scale-100 origin-center">
                  <StudyTimer />
               </div>
            </div>

            {/* Right Column: Mood + Music */}
            <div className="col-span-12 xl:col-span-5 flex flex-col gap-4">
               
               {/* Mood Selector */}
               <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase mb-4">How are you feeling?</p>
                  <div className="grid grid-cols-2 gap-2">
                     {MOODS.map(mood => (
                        <button 
                           key={mood.id}
                           onClick={() => setCurrentMood(currentMood === mood.id ? null : mood.id)}
                           className={cn(
                              "rounded-xl border p-3 text-left transition-all",
                              currentMood === mood.id 
                                 ? "bg-violet-500/[0.08] border-violet-500/15 text-white/80" 
                                 : "bg-white/[0.01] border-white/[0.03] text-white/25 hover:text-white/40 hover:bg-white/[0.02]"
                           )}
                        >
                           <span className="text-xl">{mood.emoji}</span>
                           <p className="text-[12px] font-medium mt-1">{mood.label}</p>
                           <p className="text-[9px] opacity-50 mt-0.5">{mood.desc}</p>
                        </button>
                     ))}
                  </div>
                  {selectedMood && (
                     <div className="mt-3 bg-violet-500/[0.04] border border-violet-500/10 rounded-xl px-4 py-3">
                        <p className="text-[11px] text-violet-300/70">💡 {selectedMood.suggest}</p>
                     </div>
                  )}
               </div>

               {/* Ambient Music */}
               <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <div className="flex items-center justify-between mb-4">
                     <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase">Ambient Sounds</p>
                     <div className="flex items-center gap-2">
                        <button onClick={() => setIsMuted(!isMuted)} className="text-white/15 hover:text-white/30 transition-colors">
                           {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        </button>
                        <input 
                           type="range" min="0" max="1" step="0.01" value={volume} 
                           onChange={e => setVolume(parseFloat(e.target.value))}
                           className="w-16 h-1 appearance-none bg-white/[0.06] rounded-full [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-2.5 [&::-webkit-slider-thumb]:h-2.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-violet-400/80" 
                        />
                     </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                     {TRACKS.map(track => (
                        <button
                           key={track.id}
                           onClick={() => playTrack(track.id)}
                           className={cn(
                              "rounded-xl border p-3 flex flex-col items-center gap-1.5 transition-all",
                              activeTrack === track.id
                                 ? "bg-violet-500/[0.08] border-violet-500/15 text-white/70"
                                 : "bg-white/[0.01] border-white/[0.03] text-white/20 hover:text-white/35 hover:bg-white/[0.02]"
                           )}
                        >
                           <track.icon className="w-4 h-4" />
                           <span className="text-[10px] font-medium">{track.label}</span>
                           {activeTrack === track.id && (
                              <div className="flex gap-[2px] h-2 items-end">
                                 {[1,2,3].map(i => (
                                    <div key={i} className="w-[2px] bg-violet-400/60 rounded-full" style={{ height: '100%', animation: `waveform-bar ${0.3 + i * 0.15}s ease-in-out infinite alternate` }} />
                                 ))}
                              </div>
                           )}
                        </button>
                     ))}
                  </div>
               </div>

               {/* Focus Score */}
               <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5">
                  <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase mb-3">Today&apos;s Focus Score</p>
                  {(() => {
                     const todaySessions = state.sessions.filter(s => s.date === new Date().toISOString().split('T')[0]);
                     const todayHours = todaySessions.reduce((a, s) => a + s.studyHours, 0);
                     const completedToday = state.tasks.filter(t => t.completed).length;
                     const score = Math.min(100, Math.round(todayHours * 15 + completedToday * 5));
                     
                     return (
                        <div className="flex items-center gap-4">
                           <div className="relative w-16 h-16">
                              <svg className="w-full h-full -rotate-90" viewBox="0 0 64 64">
                                 <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="4" />
                                 <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(139,92,246,0.5)" strokeWidth="4" strokeLinecap="round" strokeDasharray={2*Math.PI*28} strokeDashoffset={2*Math.PI*28*(1-score/100)} className="transition-all duration-1000" />
                              </svg>
                              <div className="absolute inset-0 flex items-center justify-center">
                                 <span className="text-lg font-bold text-white/80">{score}</span>
                              </div>
                           </div>
                           <div>
                              <p className="text-[13px] text-white/50 font-medium">{score >= 80 ? 'Excellent!' : score >= 50 ? 'Good progress' : 'Keep going'}</p>
                              <p className="text-[10px] text-white/15 mt-1">{todayHours.toFixed(1)}h studied · {completedToday} tasks done</p>
                           </div>
                        </div>
                     );
                  })()}
               </div>
            </div>
         </div>
      </>
   );
}
