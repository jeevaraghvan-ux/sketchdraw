import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { UserProfile, DrawingSurface, DrawingTool } from '../types';
import {
  drawPhysicsStroke,
  createSurfaceTexture,
  getSurfaceDragFactor
} from '../services/drawingPhysics';
import type { Point } from '../services/drawingPhysics';

interface HomeProps {
  onSelectTab: (tab: 'home' | 'discover' | 'pad' | 'streak') => void;
  onLaunchInPad?: (config: {
    tool: DrawingTool;
    surface: DrawingSurface;
    color: string;
    width: number;
    techniqueTitle?: string;
  }) => void;
  user: UserProfile | null;
  onOpenAuth: () => void;
}

const SWATCH_COLORS = [
  { name: 'Vermilion Coral', hex: '#F43F5E' },
  { name: 'Cerulean Sky', hex: '#0EA5E9' },
  { name: 'Marigold Ink', hex: '#F59E0B' },
  { name: 'Emerald Leaf', hex: '#10B981' },
  { name: 'Graphite Charcoal', hex: '#1E293B' },
];

export const Home: React.FC<HomeProps> = ({
  onSelectTab,
  onLaunchInPad,
  user,
  onOpenAuth
}) => {
  const [swatchSurface, setSwatchSurface] = useState<DrawingSurface>('paper');
  const [swatchTool, setSwatchTool] = useState<DrawingTool>('pencil');
  const [swatchColor, setSwatchColor] = useState<string>('#F43F5E');
  const [hasDrawn, setHasDrawn] = useState<boolean>(false);
  const [strokeTelemetry, setStrokeTelemetry] = useState<{ speed: string; friction: string }>({
    speed: '0 px/s',
    friction: '82% (Cellulose tooth)'
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<Point | null>(null);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.floor(rect.width);
    const height = 280;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    if (!hasDrawn) {
      ctx.save();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);

      ctx.beginPath();
      ctx.moveTo(30, height / 2);
      ctx.lineTo(width - 30, height / 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 54, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }, [hasDrawn]);

  useEffect(() => {
    initCanvas();
    const handleResize = () => initCanvas();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [initCanvas, swatchSurface]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const point: Point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure || 0.5,
      time: Date.now()
    };

    isDrawingRef.current = true;
    lastPointRef.current = point;

    if (!hasDrawn) {
      setHasDrawn(true);
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    const ctx = canvas.getContext('2d');
    if (ctx) {
      drawPhysicsStroke(
        ctx,
        point,
        { x: point.x + 0.2, y: point.y + 0.2 },
        {
          tool: swatchTool,
          surface: swatchSurface,
          color: swatchColor,
          size: swatchTool === 'marker' ? 12 : swatchTool === 'pencil' ? 4 : 3,
          opacity: swatchTool === 'marker' ? 0.8 : 1
        },
        1
      );
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const rawX = e.clientX - rect.left;
    const rawY = e.clientY - rect.top;
    const drag = getSurfaceDragFactor(swatchSurface);

    const currentPoint: Point = {
      x: lastPointRef.current.x + (rawX - lastPointRef.current.x) * drag,
      y: lastPointRef.current.y + (rawY - lastPointRef.current.y) * drag,
      pressure: e.pressure || 0.5,
      time: Date.now()
    };

    const ctx = canvas.getContext('2d');
    if (ctx) {
      const dt = Math.max(1, (currentPoint.time || 0) - (lastPointRef.current.time || 0));
      const dist = Math.hypot(
        currentPoint.x - lastPointRef.current.x,
        currentPoint.y - lastPointRef.current.y
      );
      const normalizedSpeed = (dist / dt) * 2.2;
      const pxPerSec = Math.round((dist / dt) * 1000);

      const frictionDesc =
        swatchSurface === 'whiteboard'
          ? '0.00 (Zero drag glass)'
          : swatchSurface === 'paper'
          ? '82% (Cellulose capillary sink)'
          : '92% (Coarse sketchbook tooth)';

      setStrokeTelemetry({
        speed: `${pxPerSec} px/s`,
        friction: frictionDesc
      });

      drawPhysicsStroke(
        ctx,
        lastPointRef.current,
        currentPoint,
        {
          tool: swatchTool,
          surface: swatchSurface,
          color: swatchColor,
          size: swatchTool === 'marker' ? 12 : swatchTool === 'pencil' ? 4 : 3,
          opacity: swatchTool === 'marker' ? 0.8 : 1
        },
        normalizedSpeed
      );
    }

    lastPointRef.current = currentPoint;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleResetSwatch = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
    setStrokeTelemetry({
      speed: '0 px/s',
      friction:
        swatchSurface === 'whiteboard'
          ? '0.00 (Zero drag glass)'
          : swatchSurface === 'paper'
          ? '82% (Cellulose capillary sink)'
          : '92% (Coarse sketchbook tooth)'
    });
    setTimeout(initCanvas, 20);
  };

  const handleLaunchThisSurface = () => {
    if (onLaunchInPad) {
      onLaunchInPad({
        tool: swatchTool,
        surface: swatchSurface,
        color: swatchColor,
        width: swatchTool === 'marker' ? 12 : swatchTool === 'pencil' ? 4 : 3
      });
    } else {
      onSelectTab('pad');
    }
  };

  const surfaceTexture = createSurfaceTexture(swatchSurface);

  return (
    <div className="space-y-16 pb-24 text-slate-900 dark:text-slate-100 font-sans">
      
      {/* HERO SECTION */}
      <section className="relative pt-10 md:pt-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="absolute inset-0 drafting-subgrid opacity-70 pointer-events-none rounded-3xl" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative">
          
          {/* Left Column: Campaign Slogan (Non-Italic) */}
          <div className="lg:col-span-7 space-y-6 text-left">
            
            <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm font-mono text-[11px] text-slate-700 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-rose-500 to-amber-400"></span>
              <span className="text-slate-900 dark:text-white font-semibold tracking-wider">SKETCHDRAW STUDIO</span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-sky-600 dark:text-sky-400 font-semibold">PAPER PHYSICS v3.0</span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">DAILY PADS</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 dark:text-white font-display leading-[1.08] not-italic">
              Think in graphite.{' '}
              <span className="gradient-text-fire">Ink it into reality.</span>
              <span className="block text-slate-600 dark:text-slate-300 font-sans not-italic text-lg sm:text-xl lg:text-2xl mt-4 font-normal tracking-normal leading-relaxed">
                Digital drawing with real cold-press capillary bleed, rough sketchbook tooth, and effortless daily pads.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              Open a fresh pad in seconds, feel authentic friction across whiteboard, watercolor paper, and coarse sketchbook grain, and keep your drawing streak alive just by creating a pad each day.
            </p>

            {/* Colorful Action Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2 font-mono">
              <button
                onClick={() => onSelectTab('pad')}
                className="py-3 px-5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-105 text-white font-semibold text-xs uppercase tracking-wider riso-stamp active:translate-x-0.5 active:translate-y-0.5 transition-all flex items-center gap-2"
              >
                <span>Open The Pad [Free]</span>
                <span>→</span>
              </button>

              <button
                onClick={() => onSelectTab('discover')}
                className="py-3 px-4 rounded-xl bg-white dark:bg-slate-900 hover:bg-sky-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-sky-300 dark:hover:border-sky-500/60 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-all shadow-sm flex items-center gap-2"
              >
                <span>Explore 8 Masterclasses</span>
                <span className="text-sky-600 dark:text-sky-400">→</span>
              </button>

              <button
                onClick={() => {
                  if (user) onSelectTab('streak');
                  else onOpenAuth();
                }}
                className="py-3 px-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-700/60 text-amber-800 dark:text-amber-300 text-xs font-semibold transition-all flex items-center gap-2"
              >
                <span>{user ? `Daily Streak: ${user.streak}d` : 'Daily Streak'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                <span>Whiteboard / Cold-Press / Sketchbook</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>1 Pad a Day = Auto Streak</span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span>Crisp Retina PNG Export</span>
              </div>
            </div>

          </div>

          {/* Right Column: Physics Cross-Section Card */}
          <div className="lg:col-span-5 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              
              <div className="absolute -top-3 left-8 z-10 px-3.5 py-1 bg-amber-200 dark:bg-amber-400/90 border border-amber-300 text-[10px] font-mono font-semibold text-amber-950 uppercase tracking-widest rotate-[-2deg] shadow-sm pointer-events-none rounded">
                SURFACE PHYSICS SPECIMEN
              </div>

              <div className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl relative space-y-4">
                
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 font-mono text-xs">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                    <span className="w-2.5 h-2.5 bg-sky-500 rounded-sm"></span>
                    <span className="font-semibold">SURFACE TOOTH RESPONSE</span>
                  </div>
                  <span className="text-[10px] text-slate-400 uppercase">3 SUBSTRATES</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0B0F19] border border-slate-200/80 dark:border-slate-800 space-y-3 font-mono">
                  
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">01. Glossy Whiteboard</span>
                      <span className="text-sky-600 dark:text-sky-400 font-semibold">μ = 0.00 (Zero drag)</span>
                    </div>
                    <svg className="w-full h-7" viewBox="0 0 320 28" fill="none">
                      <line x1="0" y1="20" x2="320" y2="20" stroke="#94A3B8" strokeWidth="2" opacity="0.45" />
                      <line x1="0" y1="12" x2="320" y2="12" stroke="#0EA5E9" strokeWidth="2.5" />
                      <circle cx="160" cy="12" r="3.5" fill="#0EA5E9" />
                    </svg>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">02. Cold-Press Paper</span>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">μ = 0.48 (Capillary bleed)</span>
                    </div>
                    <svg className="w-full h-8" viewBox="0 0 320 32" fill="none">
                      <path d="M0 24 Q20 18, 40 22 T80 18 T120 25 T160 19 T200 24 T240 18 T280 23 T320 20" stroke="#94A3B8" strokeWidth="1.5" fill="none" opacity="0.5" />
                      <path d="M0 14 Q20 10, 40 13 T80 9 T120 16 T160 10 T200 15 T240 10 T280 14 T320 12" stroke="#F43F5E" strokeWidth="2.5" strokeLinecap="round" />
                      <circle cx="80" cy="14" r="2.5" fill="#F43F5E" opacity="0.65" />
                      <circle cx="160" cy="15" r="2.5" fill="#F43F5E" opacity="0.65" />
                      <circle cx="240" cy="16" r="2.5" fill="#F43F5E" opacity="0.55" />
                    </svg>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
                      <span className="font-semibold">03. Coarse Sketchbook</span>
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">μ = 0.92 (Tooth fracture)</span>
                    </div>
                    <svg className="w-full h-8" viewBox="0 0 320 32" fill="none">
                      <path d="M0 26 L15 18 L30 25 L45 16 L60 24 L75 17 L90 26 L105 18 L120 25 L135 15 L150 24 L165 17 L180 26 L195 16 L210 24 L225 17 L240 25 L255 16 L270 24 L285 18 L300 25 L320 19" stroke="#94A3B8" strokeWidth="1.5" opacity="0.5" />
                      <path d="M0 16 L15 13 L30 15 L45 12 L60 16 L75 12 L90 15 L105 13 L120 16 L135 11 L150 15 L165 12 L180 15 L195 11 L210 15 L225 12 L240 15 L255 11 L270 15 L285 13 L300 16 L320 13" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="5 3 9 2" />
                    </svg>
                  </div>

                </div>

                <div className="flex items-center justify-between pt-1 font-mono text-[11px]">
                  <div className="text-slate-500 dark:text-slate-400">
                    <span className="text-slate-400 dark:text-slate-500">ENGINE:</span> Canvas2D Tooth Physics
                  </div>
                  <div className="px-2.5 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 text-[10px] font-semibold">
                    TEST LIVE BELOW ↓
                  </div>
                </div>

              </div>

            </div>
          </div>

        </div>
      </section>

      {/* THE SWATCH WORKBENCH */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
            <div>
              <div className="font-mono text-xs text-rose-600 dark:text-rose-400 font-semibold uppercase tracking-wider mb-1.5">
                [INTERACTIVE SUBSTRATE TEST BENCH]
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-display">
                Feel the paper and sketchbook tooth live.
              </h2>
            </div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 max-w-md">
              Switch substrates below, choose pencil, pen, or chisel marker, and draw right on the pad to compare resistance and ink bleed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono">
            
            <button
              type="button"
              onClick={() => {
                setSwatchSurface('whiteboard');
                setStrokeTelemetry(prev => ({ ...prev, friction: '0.00 (Zero drag glass)' }));
              }}
              className={`p-4 rounded-xl text-left border transition-all ${
                swatchSurface === 'whiteboard'
                  ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-400 dark:border-sky-500 shadow-md shadow-sky-500/10'
                  : 'bg-slate-50 dark:bg-[#0B0F19] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${swatchSurface === 'whiteboard' ? 'text-sky-700 dark:text-sky-300' : 'text-slate-800 dark:text-slate-200'}`}>
                  01 // WHITEBOARD
                </span>
                {swatchSurface === 'whiteboard' && (
                  <span className="w-2 h-2 rounded-full bg-sky-500"></span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-2 font-sans">
                Smooth dry-erase board with zero drag for crisp lines, wireframes, and fast strokes.
              </p>
              <div className="mt-3 text-[10px] text-slate-500 flex items-center gap-2">
                <span>DRAG: 0.00</span>
                <span>•</span>
                <span>EDGES: CRISP</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSwatchSurface('paper');
                setStrokeTelemetry(prev => ({ ...prev, friction: '82% (Cellulose capillary sink)' }));
              }}
              className={`p-4 rounded-xl text-left border transition-all ${
                swatchSurface === 'paper'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-500 shadow-md shadow-rose-500/10'
                  : 'bg-slate-50 dark:bg-[#0B0F19] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${swatchSurface === 'paper' ? 'text-rose-700 dark:text-rose-300' : 'text-slate-800 dark:text-slate-200'}`}>
                  02 // COLD-PRESS PAPER
                </span>
                {swatchSurface === 'paper' && (
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-2 font-sans">
                Slow strokes soak and bleed into cotton fibers; fast strokes skim over the textured tooth.
              </p>
              <div className="mt-3 text-[10px] text-slate-500 flex items-center gap-2">
                <span>TOOTH: 82%</span>
                <span>•</span>
                <span>CAPILLARY BLEED</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setSwatchSurface('sketch');
                setStrokeTelemetry(prev => ({ ...prev, friction: '92% (Coarse sketchbook tooth)' }));
              }}
              className={`p-4 rounded-xl text-left border transition-all ${
                swatchSurface === 'sketch'
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-500 shadow-md shadow-amber-500/10'
                  : 'bg-slate-50 dark:bg-[#0B0F19] border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${swatchSurface === 'sketch' ? 'text-amber-800 dark:text-amber-300' : 'text-slate-800 dark:text-slate-200'}`}>
                  03 // SKETCHBOOK PAPER
                </span>
                {swatchSurface === 'sketch' && (
                  <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-2 font-sans">
                Laid heavy-grain sketchbook sheet that breaks strokes along ridges with realistic graphite scatter.
              </p>
              <div className="mt-3 text-[10px] text-slate-500 flex items-center gap-2">
                <span>DRAG: 0.92</span>
                <span>•</span>
                <span>LAID TOOTH GRAIN</span>
              </div>
            </button>

          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-3 bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 rounded-xl font-mono text-xs">
            
            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-semibold">Instrument:</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSwatchTool('pencil')}
                  className={`px-3 py-1.5 rounded-lg border text-xs transition-all ${
                    swatchTool === 'pencil'
                      ? 'bg-slate-900 dark:bg-sky-500 text-white border-slate-900 dark:border-sky-500 font-semibold shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  2B Graphite
                </button>

                <button
                  type="button"
                  onClick={() => setSwatchTool('pen')}
                  className={`px-3 py-1.5 rounded-lg border text-xs transition-all ${
                    swatchTool === 'pen'
                      ? 'bg-slate-900 dark:bg-sky-500 text-white border-slate-900 dark:border-sky-500 font-semibold shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  0.5mm Technical Pen
                </button>

                <button
                  type="button"
                  onClick={() => setSwatchTool('marker')}
                  className={`px-3 py-1.5 rounded-lg border text-xs transition-all ${
                    swatchTool === 'marker'
                      ? 'bg-slate-900 dark:bg-sky-500 text-white border-slate-900 dark:border-sky-500 font-semibold shadow-sm'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Chisel Marker
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-semibold">Pigment:</span>
              <div className="flex items-center gap-2">
                {SWATCH_COLORS.map(c => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSwatchColor(c.hex)}
                    title={c.name}
                    className={`w-5 h-5 rounded-full border transition-all ${
                      swatchColor === c.hex
                        ? 'border-slate-900 dark:border-white ring-2 ring-offset-2 dark:ring-offset-slate-900 ring-slate-900 dark:ring-white scale-110'
                        : 'border-slate-300 dark:border-slate-600 hover:scale-110'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleResetSwatch}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-medium transition-colors"
            >
              Reset Swatch
            </button>

          </div>

          <div 
            ref={containerRef}
            className="relative w-full rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-inner min-h-[280px] cursor-crosshair touch-none select-none transition-all"
            style={{
              backgroundColor: surfaceTexture.backgroundColor,
              backgroundImage: surfaceTexture.texturePattern,
              backgroundSize: surfaceTexture.backgroundSize
            }}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="absolute inset-0 w-full h-full block z-10"
            />

            {!hasDrawn && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                <div className="px-4 py-2 rounded-xl bg-white/95 border border-slate-200 font-mono text-xs text-slate-700 flex items-center gap-2.5 shadow-lg">
                  <span>Drag slowly to bleed ink or flick fast to feel the tooth</span>
                  <span className="text-sky-600 font-semibold text-[10px]">[LIVE BENCH]</span>
                </div>
              </div>
            )}

            <div className="absolute bottom-2.5 left-3 font-mono text-[10px] text-slate-600 bg-white/90 px-2.5 py-1 rounded-lg border border-slate-200 pointer-events-none z-20 flex items-center gap-3 shadow-sm">
              <span>SPEED: <strong className="text-slate-900 font-semibold">{strokeTelemetry.speed}</strong></span>
              <span>•</span>
              <span>SURFACE: <strong className="text-sky-700 font-semibold">{strokeTelemetry.friction}</strong></span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800 font-mono">
            <div className="text-xs text-slate-600 dark:text-slate-400 text-center sm:text-left">
              Active configuration: <span className="text-slate-900 dark:text-white font-semibold uppercase">{swatchSurface}</span> substrate with <span className="text-slate-900 dark:text-white font-semibold uppercase">{swatchTool}</span>.
            </div>

            <button
              type="button"
              onClick={handleLaunchThisSurface}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-slate-900 dark:bg-sky-500 hover:bg-slate-800 dark:hover:bg-sky-400 text-white font-semibold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md group"
            >
              <span>Open this surface in The Pad</span>
              <span className="group-hover:translate-x-1 transition-transform">→</span>
            </button>
          </div>

        </div>
      </section>

      {/* EXPLORE SECTION */}
      <section id="explore-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="font-mono text-xs text-sky-600 dark:text-sky-400 font-semibold tracking-wider mb-1">
                [STUDIO DIRECTORY]
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
                Explore SketchDraw
              </h2>
            </div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 max-w-md">
              Jump straight into a blank pad, master classic art drills, or check today's streak leaderboard.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            <div 
              onClick={() => onSelectTab('discover')}
              className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-400 dark:hover:border-sky-500 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300">
                  01 // DISCOVER
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                  Technique Archive
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Eight interactive masterclasses in gesture drawing, cross-hatching, stippling, perspective, and chiaroscuro lighting.
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                <span>Examine Archive</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </div>

            <div 
              onClick={() => onSelectTab('pad')}
              className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-rose-400 dark:hover:border-rose-500 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                  02 // THE PAD
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">
                  Full Drawing Studio
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Switch surfaces on the fly, draw shapes, flood fill color, and automatically count today's pad toward your streak.
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                <span>Open The Pad</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </div>

            <div 
              onClick={() => {
                if (user) onSelectTab('streak');
                else onOpenAuth();
              }}
              className="p-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <span className="inline-block text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  03 // THE STREAK
                </span>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  Daily Streak Leaderboard
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Create one pad every day to build your win streak automatically and climb the real member rankings.
                </p>
              </div>
              <div className="text-xs font-mono font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <span>{user ? 'View Streak Ledger' : 'Sign In for Streak'}</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </div>

          </div>

        </div>
      </section>

    </div>
  );
};
