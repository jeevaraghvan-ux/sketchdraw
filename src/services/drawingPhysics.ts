import type { DrawingSurface, DrawingTool } from '../types';

export interface Point {
  x: number;
  y: number;
  pressure?: number;
  time?: number;
}

export interface StrokeConfig {
  tool: DrawingTool;
  surface: DrawingSurface;
  color: string;
  size: number;
  opacity: number;
}

export function getSurfaceDragFactor(surface: DrawingSurface): number {
  switch (surface) {
    case 'whiteboard':
      return 1.0; // Frictionless dry-erase glass
    case 'paper':
      return 0.8; // Moderate cellulose pull
    case 'sketch':
      return 0.62; // Heavy coarse sketchbook resistance
  }
}

/**
 * Generates CSS background styling representing each bright studio surface
 */
export function createSurfaceTexture(surface: DrawingSurface): {
  backgroundColor: string;
  backgroundSize: string;
  hasGrid: boolean;
  texturePattern: string;
} {
  switch (surface) {
    case 'whiteboard':
      return {
        backgroundColor: '#FFFFFF',
        backgroundSize: '100% 100%',
        hasGrid: true,
        texturePattern:
          'radial-gradient(circle at 30% 25%, rgba(248, 250, 252, 0.9) 0%, rgba(241, 245, 249, 0.45) 100%)',
      };
    case 'paper':
      return {
        backgroundColor: '#FCF8F0',
        backgroundSize: '14px 14px, 7px 7px, 100% 100%',
        hasGrid: false,
        texturePattern: `
          radial-gradient(rgba(148, 125, 92, 0.11) 1px, transparent 1px),
          radial-gradient(rgba(180, 155, 118, 0.08) 0.75px, transparent 0.75px),
          linear-gradient(135deg, rgba(255, 252, 246, 0.9) 0%, rgba(247, 240, 226, 0.95) 100%)
        `,
      };
    case 'sketch':
      return {
        backgroundColor: '#F3E9D6',
        backgroundSize: '100% 16px, 8px 8px, 8px 8px, 100% 100%',
        hasGrid: false,
        texturePattern: `
          repeating-linear-gradient(0deg, rgba(139, 112, 74, 0.08) 0px, rgba(139, 112, 74, 0.08) 1px, transparent 1px, transparent 16px),
          repeating-linear-gradient(45deg, rgba(120, 95, 62, 0.055) 0px, rgba(120, 95, 62, 0.055) 1px, transparent 1px, transparent 8px),
          repeating-linear-gradient(-45deg, rgba(120, 95, 62, 0.04) 0px, rgba(120, 95, 62, 0.04) 1px, transparent 1px, transparent 8px),
          linear-gradient(180deg, #F6EEDD 0%, #EDE0C8 100%)
        `,
      };
  }
}

/**
 * Deterministic spatial grain sample in [0, 1] bound to canvas coordinates
 * so shading over the same spot catches consistent paper/sketchbook tooth.
 */
function sampleToothGrain(x: number, y: number, cellSize: number): number {
  const gx = Math.floor(x / cellSize);
  const gy = Math.floor(y / cellSize);
  const n = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Draws a stroke segment connecting p1 -> p2 with surface-specific physics
 */
export function drawPhysicsStroke(
  ctx: CanvasRenderingContext2D,
  p1: Point,
  p2: Point,
  config: StrokeConfig,
  speed: number = 1
) {
  const { tool, surface, color, size, opacity } = config;
  const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const clampedSpeed = Math.max(0.15, Math.min(speed, 6));
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const perpAngle = Math.atan2(dy, dx) + Math.PI / 2;

  ctx.save();

  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = opacity;
    ctx.lineWidth = size * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Smooth frictionless whiteboard physics
  if (surface === 'whiteboard') {
    ctx.lineCap = tool === 'marker' ? 'square' : 'round';
    ctx.lineJoin = tool === 'marker' ? 'bevel' : 'round';
    ctx.strokeStyle = color;

    if (tool === 'marker') {
      ctx.globalAlpha = opacity * 0.45;
      ctx.lineWidth = size * 1.65;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      ctx.globalAlpha = opacity * 0.25;
      ctx.lineWidth = size * 0.9;
      ctx.stroke();
    } else if (tool === 'pencil') {
      ctx.globalAlpha = opacity * 0.85;
      ctx.lineWidth = Math.max(1, size * 0.9);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (tool === 'sketch') {
      ctx.globalAlpha = opacity * 0.72;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else {
      ctx.globalAlpha = opacity;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // ============================================================================
  // COLD-PRESS PAPER PHYSICS
  // Slow movement absorbs & swells into cellulose fibers; fast strokes skim over
  // paper grain leaving dry-tooth highlights along textured ridges.
  // ============================================================================
  if (surface === 'paper') {
    const slowFactor = Math.max(0, 1 - clampedSpeed / 2.6); // 1 when very slow, 0 when fast
    const fastFactor = Math.min(1, Math.max(0, (clampedSpeed - 1.2) / 3.2));
    const stepLen = Math.max(1.2, Math.min(3, size * 0.35));
    const steps = Math.max(1, Math.ceil(dist / stepLen));

    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    if (tool === 'pen' || tool === 'marker') {
      const baseWidth = tool === 'marker' ? size * 1.55 : size;
      const swellWidth = baseWidth * (1 + slowFactor * 0.42 - fastFactor * 0.18);

      // Soft capillary edge halo when ink sits or slows on cold-press cotton
      if (slowFactor > 0.15 || tool === 'marker') {
        ctx.globalAlpha = opacity * (tool === 'marker' ? 0.16 : 0.18 * slowFactor);
        ctx.lineCap = tool === 'marker' ? 'square' : 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = swellWidth * 1.48;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Main ink path modulated by cellulose tooth
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = p1.x + dx * t;
        const py = p1.y + dy * t;
        const grain = sampleToothGrain(px, py, 2.2);

        // Fast strokes skip low cellulose valleys; slow strokes saturate fibers
        const skipThreshold = fastFactor * 0.38 - slowFactor * 0.18;
        if (grain < skipThreshold) continue;

        const r = Math.max(0.7, (swellWidth * 0.5) * (0.82 + grain * 0.28));
        const baseAlpha = tool === 'marker' ? opacity * 0.36 : opacity * (0.68 + slowFactor * 0.28);

        ctx.globalAlpha = Math.min(1, baseAlpha * (0.75 + grain * 0.25));
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        // Micro capillary feathering fibers along stroke borders when slow
        if (slowFactor > 0.25 && grain > 0.72) {
          const bleedAngle = grain * Math.PI * 2;
          const bleedDist = r * (0.8 + slowFactor * 0.75);
          ctx.globalAlpha = opacity * 0.18 * slowFactor;
          ctx.beginPath();
          ctx.arc(
            px + Math.cos(bleedAngle) * bleedDist,
            py + Math.sin(bleedAngle) * bleedDist,
            Math.max(0.6, r * 0.42),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
      }
    } else {
      // Pencil or Charcoal Sketch on Cold-Press Paper: deposits across woven tooth peaks
      const dabRadiusBase = Math.max(0.8, size * (tool === 'sketch' ? 0.58 : 0.46));
      const grainSkip = 0.22 + fastFactor * 0.32 - slowFactor * 0.12;

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = p1.x + dx * t;
        const cy = p1.y + dy * t;

        const subDabs = tool === 'sketch' ? 4 : 3;
        for (let k = 0; k < subDabs; k++) {
          const offset = (k - (subDabs - 1) / 2) * (size * 0.28) + (Math.random() - 0.5) * (size * 0.25);
          const px = cx + Math.cos(perpAngle) * offset;
          const py = cy + Math.sin(perpAngle) * offset;
          const grain = sampleToothGrain(px, py, 2.5);

          if (grain < grainSkip) continue;

          ctx.globalAlpha = Math.min(1, opacity * (0.28 + grain * 0.55) * (tool === 'sketch' ? 0.85 : 0.95));
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.45, dabRadiusBase * (0.45 + grain * 0.55)), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
    return;
  }

  // ============================================================================
  // COARSE SKETCHBOOK PHYSICS
  // Deep diagonal + laid paper grain breaks every stroke across raised ridges
  // and leaves unmistakable organic tooth voids + graphite/charcoal scatter.
  // ============================================================================
  const stepLen = Math.max(1.2, Math.min(2.6, size * 0.3));
  const steps = Math.max(1, Math.ceil(dist / stepLen));
  const fastSkim = Math.min(1, Math.max(0, (clampedSpeed - 1.0) / 3.0));
  const laidWeight = tool === 'pen' || tool === 'marker' ? 0.22 : 0.44;
  ctx.fillStyle = color;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = p1.x + dx * t;
    const cy = p1.y + dy * t;

    // Horizontal laid-paper ridge modulation (matches the visual 16px sketchbook texture)
    const laidWave = 0.5 + 0.5 * Math.sin((cy / 16) * Math.PI * 2);
    const strands = tool === 'pen' ? 2 : tool === 'marker' ? 4 : 5;

    for (let s = 0; s < strands; s++) {
      const spread = size * (tool === 'sketch' ? 0.72 : tool === 'marker' ? 0.85 : 0.45);
      const offset = (s / Math.max(1, strands - 1) - 0.5) * spread + (Math.random() - 0.5) * (size * 0.22);
      const px = cx + Math.cos(perpAngle) * offset;
      const py = cy + Math.sin(perpAngle) * offset;

      const tooth = sampleToothGrain(px, py, 3.2);
      const compositeTooth = tooth * (1 - laidWeight) + laidWave * laidWeight;

      // Coarse sketchbook valleys reject light/fast pigment dramatically
      const threshold =
        (tool === 'pen' ? 0.16 : tool === 'marker' ? 0.22 : 0.34) + fastSkim * 0.24;
      if (compositeTooth < threshold) continue;

      const dotRadius = Math.max(
        0.5,
        size * (tool === 'marker' ? 0.42 : 0.26) * (0.55 + compositeTooth * 0.7)
      );
      const alphaScale =
        tool === 'marker'
          ? 0.26
          : tool === 'pen'
          ? 0.78
          : tool === 'sketch'
          ? 0.56
          : 0.65;

      ctx.globalAlpha = Math.min(1, opacity * alphaScale * compositeTooth);
      ctx.beginPath();
      ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Coarse graphite/charcoal dust flecks knocked loose onto neighboring tooth peaks
    if (tool === 'pencil' || tool === 'sketch') {
      const dustChance = tool === 'sketch' ? 0.75 : 0.45;
      if (Math.random() < dustChance) {
        const dustOffset = (Math.random() - 0.5) * size * 1.45;
        const dpx = cx + Math.cos(perpAngle) * dustOffset;
        const dpy = cy + Math.sin(perpAngle) * dustOffset;
        const dustTooth = sampleToothGrain(dpx, dpy, 2.5);
        if (dustTooth > 0.45) {
          ctx.globalAlpha = opacity * (tool === 'sketch' ? 0.45 : 0.28) * dustTooth;
          ctx.beginPath();
          ctx.arc(dpx, dpy, Math.max(0.45, size * 0.14), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  ctx.restore();
}

/**
 * Flood fill algorithm for canvas
 */
export function floodFill(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  fillColorHex: string,
  tolerance: number = 32
) {
  const canvas = ctx.canvas;
  const width = canvas.width;
  const height = canvas.height;

  const x = Math.round(startX);
  const y = Math.round(startY);

  if (x < 0 || x >= width || y < 0 || y >= height) return;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const cleanHex = fillColorHex.startsWith('#') ? fillColorHex : '#1E293B';
  const fillR = parseInt(cleanHex.slice(1, 3), 16) || 0;
  const fillG = parseInt(cleanHex.slice(3, 5), 16) || 0;
  const fillB = parseInt(cleanHex.slice(5, 7), 16) || 0;
  const fillA = 255;

  const targetIndex = (y * width + x) * 4;
  const targetR = data[targetIndex];
  const targetG = data[targetIndex + 1];
  const targetB = data[targetIndex + 2];
  const targetA = data[targetIndex + 3];

  if (
    Math.abs(targetR - fillR) < 5 &&
    Math.abs(targetG - fillG) < 5 &&
    Math.abs(targetB - fillB) < 5 &&
    Math.abs(targetA - fillA) < 5
  ) {
    return;
  }

  function matches(pixelIndex: number) {
    const dr = Math.abs(data[pixelIndex] - targetR);
    const dg = Math.abs(data[pixelIndex + 1] - targetG);
    const db = Math.abs(data[pixelIndex + 2] - targetB);
    const da = Math.abs(data[pixelIndex + 3] - targetA);
    return dr <= tolerance && dg <= tolerance && db <= tolerance && da <= tolerance;
  }

  const pixelStack: [number, number][] = [[x, y]];
  const visited = new Uint8Array(width * height);

  while (pixelStack.length > 0) {
    const [curX, curY] = pixelStack.pop()!;
    let lineY = curY;
    let lineX = curX;

    let index = (lineY * width + lineX) * 4;
    let vIndex = lineY * width + lineX;

    if (visited[vIndex]) continue;

    while (lineX > 0 && matches(index - 4) && !visited[vIndex - 1]) {
      lineX--;
      index -= 4;
      vIndex--;
    }

    let spanAbove = false;
    let spanBelow = false;

    while (lineX < width && matches(index) && !visited[vIndex]) {
      visited[vIndex] = 1;
      data[index] = fillR;
      data[index + 1] = fillG;
      data[index + 2] = fillB;
      data[index + 3] = fillA;

      if (lineY > 0) {
        const aboveIndex = index - width * 4;
        const aboveV = vIndex - width;
        if (!visited[aboveV] && matches(aboveIndex)) {
          if (!spanAbove) {
            pixelStack.push([lineX, lineY - 1]);
            spanAbove = true;
          }
        } else if (spanAbove) {
          spanAbove = false;
        }
      }

      if (lineY < height - 1) {
        const belowIndex = index + width * 4;
        const belowV = vIndex + width;
        if (!visited[belowV] && matches(belowIndex)) {
          if (!spanBelow) {
            pixelStack.push([lineX, lineY + 1]);
            spanBelow = true;
          }
        } else if (spanBelow) {
          spanBelow = false;
        }
      }

      lineX++;
      index += 4;
      vIndex++;
    }
  }

  ctx.putImageData(imgData, 0, 0);
}
