'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// Voice-only AI assistant — no chat interface, just voice commands
export function AIAssistant() {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastResponse, setLastResponse] = useState('Say a command to get started');
  const [isProcessing, setIsProcessing] = useState(false);
  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      const recognition = new SpeechRec();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      
      recognition.onresult = (event: any) => {
        let current = "";
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          current += event.results[i][0].transcript;
        }
        setTranscript(current);
        if (event.results[event.results.length - 1].isFinal) {
           const finalStr = current.toLowerCase().trim();
           setTranscript('');
           setIsListening(false);
           processCommand(finalStr);
        }
      };
      recognition.onerror = () => { setIsListening(false); };
      recognition.onend = () => { setIsListening(false); };
      recognitionRef.current = recognition;
    }
  }, []);

  const speak = useCallback((text: string) => {
    setLastResponse(text);
    if (synthRef.current) {
      synthRef.current.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      utter.pitch = 1.0;
      utter.volume = 0.8;
      synthRef.current.speak(utter);
    }
  }, []);

  const processCommand = useCallback((command: string) => {
    setIsProcessing(true);
    
    // ═══ TIMER COMMANDS ═══
    const timerRegex = /(start|set|begin)\s*(a|the)?\s*(timer|focus|pomodoro)\s*(of|for)?\s*(\d+)\s*(min|minute|minutes|hour|hours|h|m)/i;
    const timerMatch = command.match(timerRegex);
    if (timerMatch) {
      let mins = parseInt(timerMatch[5]);
      const unit = timerMatch[6]?.toLowerCase();
      if (unit?.startsWith('h')) mins *= 60;
      speak(`Starting timer for ${mins} minutes. Stay focused.`);
      window.dispatchEvent(new CustomEvent('ai-timer-start', { detail: { minutes: mins } }));
      setIsProcessing(false);
      return;
    }

    // Simple timer: "start timer 15 minutes" or "timer 25 min"
    const simpleTimer = command.match(/(?:timer|focus)\s*(\d+)\s*(min|minute|minutes|m|h|hour)/i);
    if (simpleTimer) {
      let mins = parseInt(simpleTimer[1]);
      if (simpleTimer[2]?.startsWith('h')) mins *= 60;
      speak(`Timer set to ${mins} minutes.`);
      window.dispatchEvent(new CustomEvent('ai-timer-start', { detail: { minutes: mins } }));
      setIsProcessing(false);
      return;
    }

    if (/^(start|begin|resume|go|play)$/i.test(command) || /start\s*(the)?\s*timer$/i.test(command)) {
      speak('Resuming timer.');
      window.dispatchEvent(new CustomEvent('ai-timer-resume'));
      setIsProcessing(false);
      return;
    }

    if (/(stop|pause|hold|wait|freeze)/i.test(command) && !/(task|log)/i.test(command)) {
      speak('Timer paused.');
      window.dispatchEvent(new CustomEvent('ai-timer-pause'));
      setIsProcessing(false);
      return;
    }

    if (/(reset|restart|clear)\s*(timer|clock)?/i.test(command)) {
      speak('Timer reset.');
      window.dispatchEvent(new CustomEvent('ai-timer-reset'));
      setIsProcessing(false);
      return;
    }

    // ═══ TASK COMMANDS ═══
    const addTaskMatch = command.match(/(?:add|create|new)\s*(?:a)?\s*task\s*(?:called|named|for|:)?\s*(.+)/i);
    if (addTaskMatch) {
      const taskTitle = addTaskMatch[1].trim();
      speak(`Added task: ${taskTitle}`);
      window.dispatchEvent(new CustomEvent('ai-add-task', { detail: { title: taskTitle } }));
      setIsProcessing(false);
      return;
    }

    // ═══ LOG SESSION ═══
    const logMatch = command.match(/(?:log|record|add)\s*(?:a)?\s*(?:session|study)\s*(?:of|for)?\s*(\d+\.?\d*)\s*(min|minute|minutes|hour|hours|h|m)\s*(?:of|for|in)?\s*(.*)?/i);
    if (logMatch) {
      let hours = parseFloat(logMatch[1]);
      const unit = logMatch[2]?.toLowerCase();
      if (unit?.startsWith('m')) hours /= 60;
      const subject = logMatch[3]?.trim() || 'General';
      speak(`Logged ${hours.toFixed(1)} hours for ${subject}.`);
      window.dispatchEvent(new CustomEvent('ai-log-session', { detail: { hours, subject } }));
      setIsProcessing(false);
      return;
    }

    // ═══ GOAL COMMANDS ═══
    const goalMatch = command.match(/(?:set|change)\s*(?:daily)?\s*goal\s*(?:to)?\s*(\d+\.?\d*)\s*(hour|hours|h)/i);
    if (goalMatch) {
      const hrs = parseFloat(goalMatch[1]);
      speak(`Daily goal set to ${hrs} hours.`);
      window.dispatchEvent(new CustomEvent('ai-set-goal', { detail: { hours: hrs } }));
      setIsProcessing(false);
      return;
    }

    // ═══ NAVIGATION ═══
    if (/(go|navigate|show|open)\s*(to)?\s*(analytics|stats|statistics|insights)/i.test(command)) {
      speak('Opening analytics.');
      window.dispatchEvent(new CustomEvent('ai-navigate', { detail: { page: '/dashboard/analytics' } }));
      setIsProcessing(false);
      return;
    }
    if (/(go|navigate|show|open)\s*(to)?\s*(tasks?|todo|to-do)/i.test(command)) {
      speak('Opening tasks.');
      window.dispatchEvent(new CustomEvent('ai-navigate', { detail: { page: '/dashboard/tasks' } }));
      setIsProcessing(false);
      return;
    }
    if (/(go|navigate|show|open)\s*(to)?\s*(goals?|streaks?|rewards?)/i.test(command)) {
      speak('Opening goals.');
      window.dispatchEvent(new CustomEvent('ai-navigate', { detail: { page: '/dashboard/goals' } }));
      setIsProcessing(false);
      return;
    }
    if (/(go|navigate|show|open)\s*(to)?\s*(dashboard|home|overview)/i.test(command)) {
      speak('Going to dashboard.');
      window.dispatchEvent(new CustomEvent('ai-navigate', { detail: { page: '/dashboard' } }));
      setIsProcessing(false);
      return;
    }

    // ═══ INFO QUERIES ═══
    if (/(how am i|my progress|how.?s it going|status|summary)/i.test(command)) {
      speak('Checking your progress.');
      window.dispatchEvent(new CustomEvent('ai-query-progress'));
      setIsProcessing(false);
      return;
    }

    if (/(what should i|suggest|recommend|what.*study)/i.test(command)) {
      speak('Analyzing your weakest subjects.');
      window.dispatchEvent(new CustomEvent('ai-suggest-study'));
      setIsProcessing(false);
      return;
    }

    // ═══ THEME COMMANDS ═══
    const themeMatch = command.match(/(?:change|switch|set)\s*(?:timer)?\s*(?:theme|skin|style)\s*(?:to)?\s*(.+)/i);
    if (themeMatch) {
      const themeName = themeMatch[1].trim().toLowerCase().replace(/\s+/g, '-');
      speak(`Switching to ${themeMatch[1]} theme.`);
      window.dispatchEvent(new CustomEvent('ai-change-theme', { detail: { theme: themeName } }));
      setIsProcessing(false);
      return;
    }

    // ═══ HELP ═══
    if (/(help|what can you|commands|what do you)/i.test(command)) {
      speak('I can start timers, add tasks, log study sessions, set daily goals, navigate between pages, check your progress, and suggest what to study next.');
      setIsProcessing(false);
      return;
    }

    // Fallback
    speak(`I didn't understand that. Try "start timer 25 minutes" or "add task study physics" or say "help" for all commands.`);
    setIsProcessing(false);
  }, [speak]);

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
        setLastResponse('Listening...');
      } catch {}
    }
  };

  // Animated ring pulses
  const pulseRings = isListening ? [1, 2, 3] : [];

  return (
     <div className="rounded-2xl bg-white/[0.02] border border-white/[0.04] p-5 flex flex-col items-center justify-center w-full min-h-[280px] relative overflow-hidden">
        
        {/* Ambient glow */}
        <div className={cn(
           "absolute inset-0 transition-all duration-700 pointer-events-none",
           isListening ? "bg-gradient-to-b from-violet-500/[0.04] to-transparent" : ""
        )} />

        {/* Status text */}
        <div className="mb-6 text-center z-10">
           <p className="text-[10px] text-white/15 font-medium tracking-[0.2em] uppercase mb-2">Voice Assistant</p>
           <p className={cn(
              "text-[13px] font-medium max-w-[280px] leading-relaxed transition-colors",
              isListening ? "text-violet-300/80" : "text-white/30"
           )}>
              {isListening && transcript ? `"${transcript}..."` : lastResponse}
           </p>
        </div>

        {/* Mic button with pulse rings */}
        <div className="relative z-10">
           {/* Pulse rings */}
           {pulseRings.map(i => (
              <div 
                key={i}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-400/20"
                style={{
                   width: `${56 + i * 24}px`,
                   height: `${56 + i * 24}px`,
                   animation: `pulse-ring 2s ease-out ${i * 0.3}s infinite`,
                   opacity: 0,
                }}
              />
           ))}
           
           <button 
             onClick={toggleListen}
             className={cn(
                "w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 relative",
                isListening 
                   ? "bg-violet-500/90 text-white shadow-[0_0_30px_rgba(139,92,246,0.4)]" 
                   : "bg-white/[0.04] border border-white/[0.06] text-white/30 hover:text-white/50 hover:bg-white/[0.06]"
             )}
           >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
           </button>
        </div>

        {/* Quick commands hint */}
        <div className="mt-5 flex flex-wrap gap-1.5 justify-center z-10">
           {['Timer 25m', 'Add task', 'My progress', 'Help'].map(cmd => (
              <span key={cmd} className="text-[9px] text-white/10 bg-white/[0.02] border border-white/[0.03] px-2 py-1 rounded-md font-medium">
                 {cmd}
              </span>
           ))}
        </div>
     </div>
  );
}
