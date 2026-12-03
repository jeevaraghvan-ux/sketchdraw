import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  PenTool,
  Edit2,
  Highlighter,
  Brush,
  Eraser,
  Minus,
  Square,
  Circle,
  ArrowUpRight,
  PaintBucket,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Copy,
  Grid,
  Check,
  Sparkles,
  Flame,
  Plus
} from 'lucide-react';
import confetti from 'canvas-confetti';
import type { DrawingSurface, DrawingTool, UserProfile } from '../types';
import {
  drawPhysicsStroke,
  floodFill,
  createSurfaceTexture,
  getSurfaceDragFactor
} from '../services/drawingPhysics';
import type { Point } from '../services/drawingPhysics';
import { recordDailyDrawing, savePadToCloud, getLocalDateKey } from '../services/supabase';

interface PadProps {
  initialSurface?: DrawingSurface;
  initialTool?: DrawingTool;
  initialColor?: string;
  initialWidth?: number;
  activeTechniquePrompt?: string;
  onClearTechniquePrompt?: () => void;
  user: UserProfile | null;
  onStreakUpdated: (profile: UserProfile, message: string) => void;
  onOpenAuth: () => void;
}

const COLOR_PALETTE = [
  { name: 'Charcoal Ink', hex: '#0F172A' },
  { name: 'Cerulean Sky', hex: '#0EA5E9' },
  { name: 'Coral Red', hex: '#F43F5E' },
  { name: 'Violet Ink', hex: '#8B5CF6' },
  { name: 'Tangerine', hex: '#F97316' },
  { name: 'Marigold Gold', hex: '#F59E0B' },
  { name: 'Emerald Leaf', hex: '#10B981' },
  { name: 'Cobalt Blue', hex: '#2563EB' },
  { name: 'Lime Leaf', hex: '#65A30D' },
  { name: 'Teal Studio', hex: '#0D9488' },
  { name: 'Warm Slate', hex: '#64748B' },
  { name: 'Pure White', hex: '#FFFFFF' },
];

function createPadId(): string {
  return `pad-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function generatePadThumbnail(
  canvas: HTMLCanvasElement,
  surface: DrawingSurface
): string | null {
  try {
    const thumb = document.createElement('canvas');
    thumb.width = 360;
    thumb.height = 220;
    const tCtx = thumb.getContext('2d');
    if (!tCtx) return null;

    const tex = createSurfaceTexture(surface);
    tCtx.fillStyle = tex.backgroundColor;
    tCtx.fillRect(0, 0, thumb.width, thumb.height);
    tCtx.drawImage(canvas, 0, 0, thumb.width, thumb.height);
    return thumb.toDataURL('image/jpeg', 0.68);
  } catch {
    return null;
  }
}

export const Pad: React.FC<PadProps> = ({
  initialSurface = 'paper',
  initialTool = 'pencil',
  initialColor = '#0EA5E9',
  initialWidth = 4,
  activeTechniquePrompt,
  onClearTechniquePrompt,
  user,
  onStreakUpdated,
  onOpenAuth
}) => {
  const [surface, setSurface] = useState<DrawingSurface>(initialSurface);
  const [tool, setTool] = useState<DrawingTool>(initialTool);
  const [color, setColor] = useState<string>(initialColor);
  const [size, setSize] = useState<number>(initialWidth);
  const [opacity, setOpacity] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [customColor, setCustomColor] = useState<string>(initialColor);

  const [padId, setPadId] = useState<string>(() => createPadId());
  const strokeCountRef = useRef<number>(0);
  const hasLoggedPadStreakRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);
  const [syncLabel, setSyncLabel] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const isDrawingRef = useRef<boolean>(false);
  const lastPointRef = useRef<Point | null>(null);
  const startShapePointRef = useRef<Point | null>(null);

  const historyRef = useRef<ImageData[]>([]);
  const historyIndexRef = useRef<number>(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const updateHistoryButtons = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, []);

  const saveHistoryState = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    historyRef.current = historyRef.current.slice(0, historyIndexRef.current + 1);
    historyRef.current.push(imgData);

    if (historyRef.current.length > 25) {
      historyRef.current.shift();
    }
    historyIndexRef.current = historyRef.current.length - 1;
    updateHistoryButtons();
  }, [updateHistoryButtons]);

  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const previewCanvas = previewCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !previewCanvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.floor(rect.width);
    const height = Math.max(550, Math.floor(window.innerHeight - 210));
    const dpr = window.devicePixelRatio || 1;

    let prevData: ImageData | null = null;
    if (canvas.width > 0 && canvas.height > 0) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        try {
          prevData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        } catch {
          // ignore
        }
      }
    }

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    previewCanvas.width = width * dpr;
    previewCanvas.height = height * dpr;
    previewCanvas.style.width = `${width}px`;
    previewCanvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    const pCtx = previewCanvas.getContext('2d');
    if (ctx && pCtx) {
      ctx.scale(dpr, dpr);
      pCtx.scale(dpr, dpr);

      if (prevData) {
        ctx.putImageData(prevData, 0, 0);
      } else {
        saveHistoryState();
      }
    }
  }, [saveHistoryState]);

  useEffect(() => {
    initCanvas();
    const handleResize = () => initCanvas();
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [initCanvas]);

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      historyIndexRef.current -= 1;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const previousState = historyRef.current[historyIndexRef.current];
      ctx.putImageData(previousState, 0, 0);
      updateHistoryButtons();
    }
  }, [updateHistoryButtons]);

  const handleRedo = useCallback(() => {
    if (historyIndexRef.current < historyRef.current.length - 1) {
      historyIndexRef.current += 1;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const nextState = historyRef.current[historyIndexRef.current];
      ctx.putImageData(nextState, 0, 0);
      updateHistoryButtons();
    }
  }, [updateHistoryButtons]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        e.preventDefault();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        handleRedo();
        e.preventDefault();
      } else if (e.key === 'p' || e.key === 'b') {
        setTool('pen');
      } else if (e.key === 'e') {
        setTool('eraser');
      } else if (e.key === 'm') {
        setTool('marker');
      } else if (e.key === 's') {
        setTool('sketch');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleUndo, handleRedo]);

  const schedulePadSyncAndAutoStreak = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    strokeCountRef.current += 1;
    const currentPadId = padId;
    const currentStrokes = strokeCountRef.current;
    const artistName = user?.name ? `${user.name}'s ` : '';
    const padTitle =
      activeTechniquePrompt || `${artistName}${surface.toUpperCase()} Pad`;

    if (user && !hasLoggedPadStreakRef.current) {
      hasLoggedPadStreakRef.current = true;
      void recordDailyDrawing(padTitle, surface).then((result) => {
        if (result.updatedProfile) {
          onStreakUpdated(result.updatedProfile, result.message);
          if (result.streakIncremented) {
            confetti({
              particleCount: 70,
              spread: 65,
              origin: { y: 0.72 },
              colors: ['#0EA5E9', '#F43F5E', '#F59E0B', '#10B981']
            });
            showToast(result.message);
          }
        }
      });
    }

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    setSyncLabel('Saving pad...');
    saveTimerRef.current = window.setTimeout(async () => {
      const thumb = generatePadThumbnail(canvas, surface);
      const { savedToCloud } = await savePadToCloud({
        id: currentPadId,
        user,
        title: padTitle,
        surface,
        thumbnailData: thumb,
        strokeCount: currentStrokes,
      });
      setSyncLabel(savedToCloud ? 'Pad synced' : 'Saved locally');
    }, 650);
  }, [activeTechniquePrompt, onStreakUpdated, padId, showToast, surface, user]);

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    saveHistoryState();
    showToast('Canvas cleared!');
  };

  const handleNewPad = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    historyRef.current = [];
    historyIndexRef.current = -1;
    saveHistoryState();
    setPadId(createPadId());
    strokeCountRef.current = 0;
    hasLoggedPadStreakRef.current = false;
    setSyncLabel(null);
    showToast('Started a fresh Pad! Drawing automatically counts for your daily streak.');
  };

  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      pressure: e.pressure || 0.5,
      time: Date.now()
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const point = getCoordinates(e);

    if (tool === 'fill') {
      const dpr = window.devicePixelRatio || 1;
      floodFill(ctx, point.x * dpr, point.y * dpr, color);
      saveHistoryState();
      schedulePadSyncAndAutoStreak();
      return;
    }

    isDrawingRef.current = true;
    lastPointRef.current = point;
    startShapePointRef.current = point;

    if (['pen', 'pencil', 'marker', 'sketch', 'eraser'].includes(tool)) {
      drawPhysicsStroke(
        ctx,
        point,
        { x: point.x + 0.2, y: point.y + 0.2 },
        { tool, surface, color, size, opacity },
        1
      );
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPointRef.current) return;

    const rawPoint = getCoordinates(e);
    const canvas = canvasRef.current;
    const previewCanvas = previewCanvasRef.current;
    if (!canvas || !previewCanvas) return;

    const ctx = canvas.getContext('2d');
    const pCtx = previewCanvas.getContext('2d');
    if (!ctx || !pCtx) return;

    if (['line', 'rectangle', 'circle', 'arrow'].includes(tool)) {
      pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

      const start = startShapePointRef.current || lastPointRef.current;
      pCtx.save();
      pCtx.strokeStyle = color;
      pCtx.fillStyle = color;
      pCtx.lineWidth = size;
      pCtx.globalAlpha = opacity;
      pCtx.lineCap = 'round';
      pCtx.lineJoin = 'round';

      if (tool === 'line') {
        pCtx.beginPath();
        pCtx.moveTo(start.x, start.y);
        pCtx.lineTo(rawPoint.x, rawPoint.y);
        pCtx.stroke();
      } else if (tool === 'rectangle') {
        const x = Math.min(start.x, rawPoint.x);
        const y = Math.min(start.y, rawPoint.y);
        const w = Math.abs(rawPoint.x - start.x);
        const h = Math.abs(rawPoint.y - start.y);
        pCtx.strokeRect(x, y, w, h);
      } else if (tool === 'circle') {
        const radius = Math.hypot(rawPoint.x - start.x, rawPoint.y - start.y);
        pCtx.beginPath();
        pCtx.arc(start.x, start.y, radius, 0, Math.PI * 2);
        pCtx.stroke();
      } else if (tool === 'arrow') {
        pCtx.beginPath();
        pCtx.moveTo(start.x, start.y);
        pCtx.lineTo(rawPoint.x, rawPoint.y);
        pCtx.stroke();

        const angle = Math.atan2(rawPoint.y - start.y, rawPoint.x - start.x);
        const headLength = Math.max(12, size * 3);
        pCtx.beginPath();
        pCtx.moveTo(rawPoint.x, rawPoint.y);
        pCtx.lineTo(
          rawPoint.x - headLength * Math.cos(angle - Math.PI / 6),
          rawPoint.y - headLength * Math.sin(angle - Math.PI / 6)
        );
        pCtx.lineTo(
          rawPoint.x - headLength * Math.cos(angle + Math.PI / 6),
          rawPoint.y - headLength * Math.sin(angle + Math.PI / 6)
        );
        pCtx.closePath();
        pCtx.fill();
      }

      pCtx.restore();
      return;
    }

    const drag = getSurfaceDragFactor(surface);
    const currentPoint: Point = {
      x: lastPointRef.current.x + (rawPoint.x - lastPointRef.current.x) * drag,
      y: lastPointRef.current.y + (rawPoint.y - lastPointRef.current.y) * drag,
      pressure: rawPoint.pressure,
      time: rawPoint.time,
    };

    const dist = Math.hypot(
      currentPoint.x - lastPointRef.current.x,
      currentPoint.y - lastPointRef.current.y
    );
    const dt = Math.max(1, (currentPoint.time || Date.now()) - (lastPointRef.current.time || Date.now()));
    const speed = (dist / dt) * 2.2;

    drawPhysicsStroke(
      ctx,
      lastPointRef.current,
      currentPoint,
      { tool, surface, color, size, opacity },
      speed
    );

    lastPointRef.current = currentPoint;
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    const canvas = canvasRef.current;
    const previewCanvas = previewCanvasRef.current;
    if (!canvas || !previewCanvas) return;

    const ctx = canvas.getContext('2d');
    const pCtx = previewCanvas.getContext('2d');
    if (!ctx || !pCtx) return;

    if (['line', 'rectangle', 'circle', 'arrow'].includes(tool)) {
      ctx.drawImage(
        previewCanvas,
        0,
        0,
        canvas.width / (window.devicePixelRatio || 1),
        canvas.height / (window.devicePixelRatio || 1)
      );
      pCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
    }

    lastPointRef.current = null;
    startShapePointRef.current = null;
    saveHistoryState();
    schedulePadSyncAndAutoStreak();
  };

  const handleExportPNG = (includeBackground: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!includeBackground) {
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `SketchDraw-${Date.now()}.png`;
      a.click();
      showToast('Exported transparent PNG!');
    } else {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tCtx = tempCanvas.getContext('2d');
      if (!tCtx) return;

      const surfaceStyle = createSurfaceTexture(surface);
      tCtx.fillStyle = surfaceStyle.backgroundColor;
      tCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

      if (showGrid && surface === 'whiteboard') {
        tCtx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
        tCtx.lineWidth = 1;
        for (let x = 0; x < tempCanvas.width; x += 30) {
          tCtx.beginPath();
          tCtx.moveTo(x, 0);
          tCtx.lineTo(x, tempCanvas.height);
          tCtx.stroke();
        }
        for (let y = 0; y < tempCanvas.height; y += 30) {
          tCtx.beginPath();
          tCtx.moveTo(0, y);
          tCtx.lineTo(tempCanvas.width, y);
          tCtx.stroke();
        }
      }

      tCtx.drawImage(canvas, 0, 0);

      const url = tempCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `SketchDraw-${surface}-${Date.now()}.png`;
      a.click();
      showToast(`Exported PNG with ${surface} surface!`);
    }
    setShowExportMenu(false);
  };

  const handleCopyToClipboard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob })
        ]);
        showToast('Artwork copied to clipboard!');
      });
    } catch {
      showToast('Clipboard copy failed. Try Exporting PNG instead.');
    }
    setShowExportMenu(false);
  };

  const surfaceStyle = createSurfaceTexture(surface);
  const todayKey = getLocalDateKey();
  const streakSecuredToday = Boolean(user && user.lastDrawnDate === todayKey);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4 animate-fadeIn">
      
      {activeTechniquePrompt && (
        <div className="p-3 bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 rounded-xl flex items-center justify-between text-xs animate-fadeIn">
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>Practicing Technique: <strong className="text-slate-900 dark:text-white">{activeTechniquePrompt}</strong></span>
          </div>
          <button
            onClick={onClearTechniquePrompt}
            className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
        
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 hidden sm:inline">
            Surface:
          </span>
          <div className="flex p-1 bg-slate-100 dark:bg-[#0B0F19] rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold">
            
            <button
              onClick={() => {
                setSurface('whiteboard');
                showToast('Whiteboard active: smooth dry-erase finish');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                surface === 'whiteboard'
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Whiteboard</span>
            </button>

            <button
              onClick={() => {
                setSurface('paper');
                showToast('Paper Physics active: slow strokes absorb & bleed, fast strokes skim tooth');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                surface === 'paper'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Paper</span>
            </button>

            <button
              onClick={() => {
                setSurface('sketch');
                showToast('Sketchbook active: laid heavy grain & tactile resistance');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                surface === 'sketch'
                  ? 'bg-amber-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Sketchbook</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            className="p-2 rounded-xl bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            className="p-2 rounded-xl bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="w-[1px] h-6 bg-slate-200 dark:bg-slate-800 mx-1"></div>

          <button
            onClick={() => setShowGrid(!showGrid)}
            title="Toggle Alignment Grid"
            className={`p-2 rounded-xl border transition-colors ${
              showGrid
                ? 'bg-sky-50 dark:bg-sky-950/60 border-sky-400 dark:border-sky-500 text-sky-600 dark:text-sky-400'
                : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>

          <button
            onClick={handleClear}
            title="Clear Canvas"
            className="p-2 rounded-xl bg-slate-50 dark:bg-[#0B0F19] hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            onClick={handleNewPad}
            title="Create New Daily Pad"
            className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-500 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-200 dark:border-emerald-800 text-xs font-semibold transition-all flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Pad</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          
          {user ? (
            <div
              className={`py-1.5 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 ${
                streakSecuredToday
                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-50 dark:bg-[#0B0F19] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Flame className={`w-3.5 h-3.5 ${streakSecuredToday ? 'text-rose-500' : 'text-slate-400'}`} />
              <span>
                {streakSecuredToday
                  ? `Streak ${user.streak}d • Auto-counted`
                  : `Draw to count ${user.streak > 0 ? `${user.streak}d` : 'daily'} streak`}
              </span>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="py-1.5 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Flame className="w-3.5 h-3.5 text-rose-500" />
              <span>Sign in for Auto-Streak</span>
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="py-1.5 px-3 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 border border-transparent dark:border-slate-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-4 h-4 text-sky-400" />
              <span>Export</span>
            </button>

            {showExportMenu && (
              <div 
                className="absolute right-0 mt-2 w-52 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 z-50 animate-fadeIn"
                onMouseLeave={() => setShowExportMenu(false)}
              >
                <button
                  onClick={() => handleExportPNG(false)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>PNG (Transparent)</span>
                  <span className="text-[10px] text-slate-400">.png</span>
                </button>
                <button
                  onClick={() => handleExportPNG(true)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>PNG (with {surface})</span>
                  <span className="text-[10px] text-sky-600 dark:text-sky-400 font-semibold">Recommended</span>
                </button>
                <button
                  onClick={handleCopyToClipboard}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <Copy className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  <span>Copy to Clipboard</span>
                </button>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left Tools & Colors Panel */}
        <div className="lg:col-span-3 space-y-4">
          
          <div className="p-4 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-4">
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Drawing Tools
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold capitalize">
                {tool} active
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              <button
                onClick={() => setTool('pen')}
                title="Pen (Ink)"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'pen'
                    ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <PenTool className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Pen</span>
              </button>

              <button
                onClick={() => setTool('pencil')}
                title="Pencil (Graphite)"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'pencil'
                    ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Edit2 className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Pencil</span>
              </button>

              <button
                onClick={() => setTool('marker')}
                title="Marker (Chisel/Wash)"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'marker'
                    ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Highlighter className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Marker</span>
              </button>

              <button
                onClick={() => setTool('sketch')}
                title="Sketch (Charcoal)"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'sketch'
                    ? 'bg-sky-500 text-white border-sky-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Brush className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Sketch</span>
              </button>

              <button
                onClick={() => setTool('eraser')}
                title="Eraser (E)"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'eraser'
                    ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Eraser className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Eraser</span>
              </button>

              <button
                onClick={() => setTool('line')}
                title="Line"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'line'
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Minus className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Line</span>
              </button>

              <button
                onClick={() => setTool('rectangle')}
                title="Rectangle"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'rectangle'
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Square className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Rect</span>
              </button>

              <button
                onClick={() => setTool('circle')}
                title="Circle"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'circle'
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <Circle className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Circle</span>
              </button>

              <button
                onClick={() => setTool('arrow')}
                title="Arrow"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'arrow'
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <ArrowUpRight className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Arrow</span>
              </button>

              <button
                onClick={() => setTool('fill')}
                title="Flood Fill"
                className={`p-2.5 rounded-xl border flex flex-col items-center gap-1 transition-all ${
                  tool === 'fill'
                    ? 'bg-indigo-500 text-white border-indigo-500 shadow-sm'
                    : 'bg-slate-50 dark:bg-[#0B0F19] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                }`}
              >
                <PaintBucket className="w-4 h-4" />
                <span className="text-[9px] font-semibold">Fill</span>
              </button>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Stroke Size</span>
                <span className="text-sky-600 dark:text-sky-400 font-mono font-semibold">{size}px</span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1"
                  max="48"
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="w-full accent-sky-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                />
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                  <div
                    className="rounded-full transition-all border border-slate-300/60 dark:border-slate-700"
                    style={{
                      width: Math.min(22, Math.max(3, size)),
                      height: Math.min(22, Math.max(3, size)),
                      backgroundColor: color,
                      opacity: opacity
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Opacity</span>
                <span className="text-indigo-600 dark:text-indigo-400 font-mono font-semibold">{Math.round(opacity * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-full accent-indigo-500 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
              />
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Color Palette</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-slate-600" style={{ backgroundColor: color }} />
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">{color.toUpperCase()}</span>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c.hex}
                    onClick={() => {
                      setColor(c.hex);
                      setCustomColor(c.hex);
                    }}
                    title={c.name}
                    className={`w-full aspect-square rounded-lg border transition-transform relative flex items-center justify-center ${
                      color.toLowerCase() === c.hex.toLowerCase()
                        ? 'scale-110 ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 border-slate-900 dark:border-white shadow-sm'
                        : 'border-slate-200 dark:border-slate-700 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {color.toLowerCase() === c.hex.toLowerCase() && (
                      <Check className={`w-3 h-3 ${c.hex === '#FFFFFF' ? 'text-slate-900' : 'text-white'}`} />
                    )}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <label className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 cursor-pointer">
                  <span>Custom:</span>
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => {
                      setCustomColor(e.target.value);
                      setColor(e.target.value);
                    }}
                    className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer p-0"
                  />
                </label>
                <input
                  type="text"
                  value={customColor}
                  onChange={(e) => {
                    setCustomColor(e.target.value);
                    if (/^#[0-9A-F]{6}$/i.test(e.target.value)) {
                      setColor(e.target.value);
                    }
                  }}
                  className="flex-1 px-2 py-1 bg-slate-50 dark:bg-[#0B0F19] border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                />
              </div>

            </div>

          </div>

          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 shadow-sm text-xs space-y-2">
            <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  surface === 'whiteboard' ? 'bg-sky-500' : surface === 'paper' ? 'bg-rose-500' : 'bg-amber-500'
                }`}></span>
                <span className="capitalize">{surface === 'sketch' ? 'Sketchbook' : surface} Surface</span>
              </div>
              {syncLabel && (
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">{syncLabel}</span>
              )}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              {surface === 'paper' && 'Cold-press cotton physics: slow strokes bleed outward into paper fibers while quick flicks skim across textured ridges.'}
              {surface === 'sketch' && 'Laid heavy sketchbook tooth: authentic drag resistance fractures graphite and charcoal marks along coarse paper lines.'}
              {surface === 'whiteboard' && 'Smooth dry-erase finish: frictionless zero-drag response for ultra-clean ink lines and diagrams.'}
            </p>
          </div>

        </div>

        {/* Right Canvas Drawing Area (physical paper substrates remain crisp light surfaces) */}
        <div className="lg:col-span-9 flex flex-col">
          
          <div 
            ref={containerRef}
            className="relative w-full rounded-2xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-lg flex-1 min-h-[550px] transition-all"
            style={{
              backgroundColor: surfaceStyle.backgroundColor,
              backgroundImage: surfaceStyle.texturePattern,
              backgroundSize: surfaceStyle.backgroundSize
            }}
          >
            {showGrid && (
              <div 
                className="absolute inset-0 pointer-events-none z-0"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(15, 23, 42, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 23, 42, 0.06) 1px, transparent 1px)',
                  backgroundSize: '32px 32px'
                }}
              />
            )}

            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="absolute inset-0 z-10 canvas-cursor touch-none"
            />

            <canvas
              ref={previewCanvasRef}
              className="absolute inset-0 z-20 pointer-events-none"
            />

            <div className="absolute bottom-3 right-4 z-30 pointer-events-none opacity-60 select-none text-[11px] font-mono uppercase tracking-widest text-slate-500">
              SketchDraw • {surface === 'sketch' ? 'sketchbook' : surface}
            </div>

            {toastMessage && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white shadow-xl animate-fadeIn flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-sky-500" />
                <span>{toastMessage}</span>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
};
