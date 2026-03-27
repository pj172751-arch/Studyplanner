'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { LucideIcon, Sparkles, MoreVertical, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '@/lib/utils'; // Assuming standard Shadcn class merging

export type ChartTheme = 
  | 'blue-neon'
  | 'horizontal-neon'
  | 'green-dashed'
  | 'green-solid'
  | 'multicolor-segmented'
  | 'teal-floating'
  | 'red-glow'
  | 'green-matrix';

export interface ChartDataPoint {
  label: string;
  value: number; // Primary value (e.g., study time)
  maxValue?: number; // Used for calculating percentages
  secondaryValue?: number; // E.g., break time
  colorHint?: string; // Optional specific color override
}

export interface HyperChartProps {
  title?: string;
  metric?: string | number;
  subMetric?: string;
  subMetricTrend?: 'up' | 'down' | 'neutral';
  data: ChartDataPoint[];
  theme?: ChartTheme;
  className?: string;
  onThemeChange?: (theme: ChartTheme) => void;
  showThemeSelector?: boolean; // For demonstration purposes
}

export function HyperChart({
  title = "Study Time",
  metric = "42h 15m",
  subMetric = "Compared to 38h last week",
  subMetricTrend = 'up',
  data = [],
  theme = 'blue-neon',
  className,
  onThemeChange,
  showThemeSelector = false,
}: HyperChartProps) {
  const [currentTheme, setCurrentTheme] = useState<ChartTheme>(theme);

  const activeTheme = onThemeChange ? theme : currentTheme;

  const handleThemeChange = (newTheme: ChartTheme) => {
    if (onThemeChange) {
      onThemeChange(newTheme);
    } else {
      setCurrentTheme(newTheme);
    }
  };

  const maxDataValue = useMemo(() => {
    return Math.max(...data.map(d => (d.maxValue || d.value) + (d.secondaryValue || 0)), 1);
  }, [data]);

  // Color mappings for different themes
  const themeColors = {
    'blue-neon': ['#00f0ff', '#0055ff', '#9d00ff'],
    'horizontal-neon': ['#ff0055', '#ffaa00', '#9d00ff'],
    'green-dashed': ['#00ff00', '#00aa00'],
    'green-solid': ['#00ff66', '#00cc55'],
    'multicolor-segmented': ['#ff0055', '#00f0ff', '#00ff00', '#ffaa00', '#9d00ff'],
    'teal-floating': ['#00f0ff', '#00ffaa'],
    'red-glow': ['#ff0000', '#ff5555'],
    'green-matrix': ['#00ff00', '#00aa00'],
  };

  const renderBlueNeon = () => (
    <div className="flex items-end justify-between h-full w-full gap-2 px-2 pb-2 mt-4 pt-10">
      {data.map((point, i) => {
        const heightPercent = `${(point.value / maxDataValue) * 100}%`;
        const secondaryHeightPercent = point.secondaryValue ? `${(point.secondaryValue / maxDataValue) * 100}%` : '0%';
        const color = themeColors['blue-neon'][i % themeColors['blue-neon'].length];
        
        return (
          <div key={i} className="flex flex-col items-center justify-end w-full group">
            <div className="relative w-full max-w-[12px] h-full flex items-end justify-center rounded-t-sm">
                {/* Secondary Bar (e.g. Breaks) */}
                {point.secondaryValue && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: secondaryHeightPercent }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                    className="absolute bottom-0 w-full opacity-50 rounded-t-sm"
                    style={{
                      backgroundColor: '#e0b0ff',
                      boxShadow: `0 0 10px #e0b0ff, 0 0 20px #9d00ff, 0 0 40px #9d00ff, 0 0 80px #9d00ff60`,
                      border: `1px solid #9d00ff80`
                    }}
                  />
                )}
                {/* Primary Bar */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: heightPercent }}
                  transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }}
                  className="w-full relative z-10 rounded-t-sm"
                  style={{
                    backgroundColor: '#fff',
                    boxShadow: `0 0 10px #fff, 0 0 20px ${color}, 0 0 40px ${color}, 0 0 80px ${color}80`,
                    border: `1px solid ${color}`
                  }}
                />
            </div>
            <span className="text-[10px] text-gray-500 mt-2 font-medium uppercase">{point.label}</span>
          </div>
        );
      })}
    </div>
  );

  const renderHorizontalNeon = () => (
    <div className="flex flex-col justify-between h-full w-full gap-3 mt-4 pt-4">
      {data.map((point, i) => {
        const widthPercent = `${(point.value / maxDataValue) * 100}%`;
        const color = themeColors['horizontal-neon'][i % themeColors['horizontal-neon'].length];
        
        return (
          <div key={i} className="flex items-center w-full gap-4">
             <span className="text-[10px] w-8 text-gray-500 font-medium uppercase text-right">{point.label}</span>
             <div className="relative flex-1 h-3 bg-gray-900/50 rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: widthPercent }}
                    transition={{ duration: 0.8, delay: i * 0.05, ease: 'easeOut' }}
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: '#fff',
                      boxShadow: `0 0 10px #fff, 0 0 20px ${color}, 0 0 40px ${color}, 0 0 60px ${color}60`,
                    }}
                />
             </div>
          </div>
        );
      })}
    </div>
  );

  const renderGreenDashed = () => (
    <div className="flex flex-col justify-between h-full w-full gap-3 mt-4 pt-4">
      {data.map((point, i) => {
        const valuePcnt = (point.value / maxDataValue);
        const segmentsCount = 10;
        const activeSegments = Math.round(valuePcnt * segmentsCount);
        
        return (
          <div key={i} className="flex items-center w-full gap-3">
             <span className="text-[10px] w-8 text-gray-500 font-medium uppercase text-right">{point.label}</span>
             <div className="flex-1 flex gap-1 h-2">
                {Array.from({ length: segmentsCount }).map((_, segIdx) => {
                    const isActive = segIdx < activeSegments;
                    return (
                        <motion.div
                            key={segIdx}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: isActive ? 1 : 0.2 }}
                            transition={{ duration: 0.3, delay: (i * 0.05) + (segIdx * 0.02) }}
                            className="flex-1 rounded-sm"
                            style={{
                                backgroundColor: isActive ? '#fff' : '#222',
                                boxShadow: isActive ? `0 0 5px #fff, 0 0 15px #00ff00, 0 0 30px #00ff00, 0 0 50px #00ff0060` : 'none',
                            }}
                        />
                    )
                })}
             </div>
          </div>
        );
      })}
    </div>
  );

  const renderMulticolorSegmented = () => (
     <div className="flex items-end justify-between h-full w-full gap-3 px-2 pb-2 mt-4 pt-4">
        {data.map((point, i) => {
          const valuePcnt = (point.value / maxDataValue);
          const segmentsCount = 8;
          const activeSegments = Math.round(valuePcnt * segmentsCount);
          const color = themeColors['multicolor-segmented'][i % themeColors['multicolor-segmented'].length];
          
          return (
            <div key={i} className="flex flex-col items-center justify-end w-full group h-full gap-2">
              <div className="w-full max-w-[10px] h-full flex flex-col-reverse justify-start gap-1">
                  {Array.from({ length: segmentsCount }).map((_, segIdx) => {
                      const isActive = segIdx < activeSegments;
                      return (
                          <motion.div
                              key={segIdx}
                              initial={{ opacity: 0, scaleY: 0 }}
                              animate={{ opacity: isActive ? 1 : 0.1, scaleY: 1 }}
                              transition={{ duration: 0.4, delay: (i * 0.05) + (segIdx * 0.03) }}
                              className="w-full flex-1 rounded-sm"
                              style={{
                                  backgroundColor: isActive ? '#fff' : '#333',
                                  boxShadow: isActive ? `0 0 5px #fff, 0 0 15px ${color}, 0 0 30px ${color}, 0 0 60px ${color}80` : 'none',
                              }}
                          />
                      )
                  })}
              </div>
              <span className="text-[10px] text-gray-500 font-medium uppercase">{point.label}</span>
            </div>
          );
        })}
      </div>
  );

  const renderRedGlow = () => (
    <div className="flex items-end justify-between h-full w-full gap-1 px-1 pb-2 mt-4 pt-10">
      {data.map((point, i) => {
        const heightPercent = `${(point.value / maxDataValue) * 100}%`;
        
        return (
          <div key={i} className="flex flex-col items-center justify-end w-full group">
            <div className="relative w-full max-w-[8px] h-full flex items-end justify-center">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: heightPercent }}
                  transition={{ duration: 1, delay: i * 0.02, type: 'spring' }}
                  className="w-full rounded-t-sm"
                  style={{
                    background: 'linear-gradient(to top, #ff000040, #ffaaaa, #ffffff)',
                    boxShadow: `0 0 10px #fff, 0 0 20px #ff0000, 0 0 40px #ff0000, 0 0 80px #ff000080`,
                    border: '1px solid #ff0000'
                  }}
                />
            </div>
            {i % 2 === 0 && <span className="text-[8px] text-gray-600 mt-2 font-medium">{point.label}</span>}
          </div>
        );
      })}
    </div>
  );

  const renderChartBody = () => {
    switch (activeTheme) {
      case 'blue-neon': return renderBlueNeon();
      case 'horizontal-neon': return renderHorizontalNeon();
      case 'green-dashed': return renderGreenDashed();
      case 'multicolor-segmented': return renderMulticolorSegmented();
      case 'red-glow': return renderRedGlow();
      default: return renderBlueNeon(); // fallback
    }
  };

  return (
    <div className={cn(
      "relative bg-[#0a0a0a] rounded-2xl p-6 flex flex-col border border-white/5 overflow-hidden",
      "shadow-[0_4px_30px_rgba(0,0,0,0.5)]",
      className
    )}>
      {/* Header */}
      <div className="flex justify-between items-start z-10 w-full relative">
        <div className="flex flex-col">
          <span className="text-gray-400 text-xs font-medium">{title}</span>
          <div className="flex items-center gap-2 mt-1">
            <h3 className="text-white text-3xl font-bold font-sans tracking-tight">{metric}</h3>
            {subMetric && (
              <span className={cn(
                "text-xs flex items-center font-medium",
                subMetricTrend === 'up' ? "text-green-500" : 
                subMetricTrend === 'down' ? "text-red-500" : "text-gray-500"
              )}>
                {subMetricTrend === 'up' && <ArrowUpRight className="w-3 h-3 mr-0.5" />}
                {subMetricTrend === 'down' && <ArrowDownRight className="w-3 h-3 mr-0.5" />}
                {subMetric}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
            {showThemeSelector && (
            <select 
                className="bg-black/50 border border-white/10 text-xs text-white rounded px-2 py-1 outline-none"
                value={activeTheme}
                onChange={(e) => handleThemeChange(e.target.value as ChartTheme)}
            >
                <option value="blue-neon">Blue Neon Bars</option>
                <option value="horizontal-neon">Horizontal Neon</option>
                <option value="green-dashed">Green Dashed</option>
                <option value="multicolor-segmented">Segmented Glow</option>
                <option value="red-glow">Red Fade</option>
            </select>
            )}
            <button className="text-green-400 bg-green-400/10 p-1.5 rounded-sm hover:bg-green-400/20 transition-colors">
                <Sparkles className="w-4 h-4" />
            </button>
        </div>
      </div>

      {/* Subtle Background Elements */}
      <div className="absolute top-0 left-0 w-full h-[100px] bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none" />

      {/* Chart Viewport */}
      <div className="flex-1 mt-4 relative z-10 min-h-[160px]">
        {renderChartBody()}
      </div>
    </div>
  );
}
