import React, { useEffect, useRef } from 'react';
import { GRID_COLS, GRID_ROWS } from '../data/stages';
import {
  Direction,
  FloatingText,
  GameState,
  GridPoint,
  Orb,
  Particle,
  StageConfig,
} from '../types/game';

interface GameCanvasProps {
  stage: StageConfig;
  snake: GridPoint[];
  prevSnake: GridPoint[];
  direction: Direction;
  orbs: Orb[];
  particlesRef: React.MutableRefObject<Particle[]>;
  floatingTextsRef: React.MutableRefObject<FloatingText[]>;
  lastTickTime: number;
  tickDuration: number;
  gameState: GameState;
  frostActiveUntil: number;
  shakeUntil: number;
  onDirectionInput: (dir: Direction) => void;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerRadius, cy + Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerRadius, cy + Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.closePath();
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  stage,
  snake,
  prevSnake,
  direction,
  orbs,
  particlesRef,
  floatingTextsRef,
  lastTickTime,
  tickDuration,
  gameState,
  frostActiveUntil,
  shakeUntil,
  onDirectionInput,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Keep latest props in a ref so the RAF loop runs smoothly without resetting
  const stateRef = useRef({
    stage,
    snake,
    prevSnake,
    direction,
    orbs,
    lastTickTime,
    tickDuration,
    gameState,
    frostActiveUntil,
    shakeUntil,
  });

  stateRef.current = {
    stage,
    snake,
    prevSnake,
    direction,
    orbs,
    lastTickTime,
    tickDuration,
    gameState,
    frostActiveUntil,
    shakeUntil,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.floor((width * GRID_ROWS) / GRID_COLS);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastFrameTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
      lastFrameTime = now;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const {
        stage: st,
        snake: snk,
        prevSnake: pSnk,
        direction: dir,
        orbs: currentOrbs,
        lastTickTime: ltt,
        tickDuration: td,
        gameState: gs,
        frostActiveUntil: frostUntil,
        shakeUntil: shkUntil,
      } = stateRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const cell = w / GRID_COLS;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Subtle screen shake on crash
      if (now < shkUntil) {
        const intensity = ((shkUntil - now) / 260) * 6;
        ctx.translate(
          (Math.random() - 0.5) * intensity * 2,
          (Math.random() - 0.5) * intensity * 2
        );
      }

      // 1. Arena Background
      ctx.fillStyle = st.theme.floorBg;
      ctx.fillRect(0, 0, w, h);

      // Subtle radial vignette for depth
      const bgGrad = ctx.createRadialGradient(w / 2, h / 2, cell * 2, w / 2, h / 2, w * 0.75);
      bgGrad.addColorStop(0, 'rgba(255,255,255,0.02)');
      bgGrad.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Grid lines
      ctx.strokeStyle = st.theme.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let c = 1; c < GRID_COLS; c++) {
        const x = Math.round(c * cell) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let r = 1; r < GRID_ROWS; r++) {
        const y = Math.round(r * cell) + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Frost overlay tint when slow-mo powerup is active
      if (frostUntil > now && gs === 'PLAYING') {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.045)';
        ctx.fillRect(0, 0, w, h);
      }

      // 2. Portals
      for (const portal of st.portals) {
        const endpoints = [portal.a, portal.b];
        for (const ep of endpoints) {
          const cx = (ep.x + 0.5) * cell;
          const cy = (ep.y + 0.5) * cell;
          const r = cell * 0.42;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(now * 0.003);

          // Glow
          const pGrad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.3);
          pGrad.addColorStop(0, portal.glow);
          pGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
          ctx.fill();

          // Outer dashed vortex ring
          ctx.strokeStyle = portal.color;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([cell * 0.18, cell * 0.12]);
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
          ctx.stroke();

          // Inner core
          ctx.setLineDash([]);
          ctx.fillStyle = portal.color;
          ctx.globalAlpha = 0.25 + 0.15 * Math.sin(now * 0.008);
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 3. Stone Obstacles
      for (const obs of st.obstacles) {
        const ox = obs.x * cell + 1.5;
        const oy = obs.y * cell + 1.5;
        const size = cell - 3;
        const radius = Math.max(3, cell * 0.18);

        ctx.fillStyle = st.theme.wallColor;
        ctx.beginPath();
        ctx.roundRect(ox, oy, size, size, radius);
        ctx.fill();

        ctx.strokeStyle = st.theme.wallBorder;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(ox, oy, size, size, radius);
        ctx.stroke();

        // Top bevel highlight
        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        ctx.beginPath();
        ctx.roundRect(ox + 2, oy + 2, size - 4, size * 0.28, radius * 0.5);
        ctx.fill();
      }

      // 4. Orbs
      for (const orb of currentOrbs) {
        const cx = (orb.x + 0.5) * cell;
        const cy = (orb.y + 0.5) * cell;
        const pulse = 1 + Math.sin(now * 0.007 + orb.x) * 0.08;

        // Countdown ring for timed orbs
        if (orb.expiresAt && orb.expiresAt > now) {
          const total = orb.expiresAt - orb.spawnedAt;
          const remaining = Math.max(0, orb.expiresAt - now);
          const ratio = remaining / total;
          ctx.strokeStyle =
            orb.type === 'GOLDEN'
              ? 'rgba(251, 191, 36, 0.55)'
              : orb.type === 'FROST'
                ? 'rgba(56, 189, 248, 0.55)'
                : 'rgba(239, 68, 68, 0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(
            cx,
            cy,
            cell * 0.45,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * ratio
          );
          ctx.stroke();
        }

        if (orb.type === 'NORMAL') {
          const r = cell * 0.34 * pulse;
          const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.8);
          g.addColorStop(0, 'rgba(16, 185, 129, 0.45)');
          g.addColorStop(1, 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#10B981';
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();

          // Highlight dot
          ctx.fillStyle = '#A7F3D0';
          ctx.beginPath();
          ctx.arc(cx - r * 0.28, cy - r * 0.28, r * 0.26, 0, Math.PI * 2);
          ctx.fill();
        } else if (orb.type === 'GOLDEN') {
          const r = cell * 0.38 * pulse;
          const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.9);
          g.addColorStop(0, 'rgba(245, 158, 11, 0.5)');
          g.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.9, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(Math.sin(now * 0.004) * 0.2);
          ctx.fillStyle = '#FBBF24';
          drawStar(ctx, 0, 0, 5, r, r * 0.5);
          ctx.fill();
          ctx.strokeStyle = '#FEF3C7';
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        } else if (orb.type === 'FROST') {
          const r = cell * 0.36 * pulse;
          const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.8);
          g.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
          g.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
          ctx.fill();

          // Diamond crystal shape (distinct from circles/stars)
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(now * 0.002);
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(0, -r);
          ctx.lineTo(r * 0.8, 0);
          ctx.lineTo(0, r);
          ctx.lineTo(-r * 0.8, 0);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        } else if (orb.type === 'HAZARD') {
          const r = cell * 0.39 * pulse;
          const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.7);
          g.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
          g.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 1.7, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(-now * 0.0025);
          ctx.fillStyle = '#991B1B';
          drawStar(ctx, 0, 0, 8, r, r * 0.58);
          ctx.fill();
          ctx.strokeStyle = '#EF4444';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Warning X symbol inside for accessibility
          ctx.strokeStyle = '#FEE2E2';
          ctx.lineWidth = 2;
          const xOff = r * 0.26;
          ctx.beginPath();
          ctx.moveTo(-xOff, -xOff);
          ctx.lineTo(xOff, xOff);
          ctx.moveTo(xOff, -xOff);
          ctx.lineTo(-xOff, xOff);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 5. Snake Rendering with smooth interpolation
      const progress =
        gs === 'PLAYING' ? Math.min(1, Math.max(0, (now - ltt) / td)) : 1;

      const interpPoints: { x: number; y: number }[] = snk.map((seg, i) => {
        const prev = pSnk[i] || pSnk[pSnk.length - 1] || seg;
        const adjacent =
          Math.abs(seg.x - prev.x) <= 1 && Math.abs(seg.y - prev.y) <= 1;
        const ix = adjacent ? lerp(prev.x, seg.x, progress) : seg.x;
        const iy = adjacent ? lerp(prev.y, seg.y, progress) : seg.y;
        return {
          x: (ix + 0.5) * cell,
          y: (iy + 0.5) * cell,
        };
      });

      // Draw body segments from tail to head
      for (let i = interpPoints.length - 1; i >= 0; i--) {
        const pt = interpPoints[i];
        const ratio = i / Math.max(1, interpPoints.length - 1);
        const radius =
          i === 0
            ? cell * 0.43
            : cell * (0.41 - ratio * 0.14);

        // Bridge gap to previous segment smoothly if adjacent
        if (i > 0) {
          const nextPt = interpPoints[i - 1];
          const dist = Math.hypot(nextPt.x - pt.x, nextPt.y - pt.y);
          if (dist < cell * 1.6) {
            ctx.strokeStyle =
              frostUntil > now ? '#38BDF8' : st.theme.snakeBodyStart;
            ctx.lineWidth = radius * 1.9;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(pt.x, pt.y);
            ctx.lineTo(nextPt.x, nextPt.y);
            ctx.stroke();
          }
        }

        if (i === 0) {
          // Head
          ctx.fillStyle =
            frostUntil > now ? '#7DD3FC' : st.theme.snakeHead;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();

          // Subtle head outline
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Directional eyes
          let dx = 0;
          let dy = 0;
          if (dir === 'RIGHT') dx = 1;
          if (dir === 'LEFT') dx = -1;
          if (dir === 'UP') dy = -1;
          if (dir === 'DOWN') dy = 1;

          const eyeOffsetForward = radius * 0.34;
          const eyeOffsetSide = radius * 0.42;
          const perpX = -dy;
          const perpY = dx;

          const e1x = pt.x + dx * eyeOffsetForward + perpX * eyeOffsetSide;
          const e1y = pt.y + dy * eyeOffsetForward + perpY * eyeOffsetSide;
          const e2x = pt.x + dx * eyeOffsetForward - perpX * eyeOffsetSide;
          const e2y = pt.y + dy * eyeOffsetForward - perpY * eyeOffsetSide;

          const eyeR = Math.max(2.2, cell * 0.11);
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(e1x, e1y, eyeR, 0, Math.PI * 2);
          ctx.arc(e2x, e2y, eyeR, 0, Math.PI * 2);
          ctx.fill();

          // Pupils looking slightly forward
          ctx.fillStyle = '#090D16';
          const pupilR = eyeR * 0.56;
          ctx.beginPath();
          ctx.arc(e1x + dx * 1, e1y + dy * 1, pupilR, 0, Math.PI * 2);
          ctx.arc(e2x + dx * 1, e2y + dy * 1, pupilR, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Segment scale accent
          ctx.fillStyle =
            frostUntil > now
              ? i % 2 === 0
                ? '#38BDF8'
                : '#0284C7'
              : i % 2 === 0
                ? st.theme.snakeBodyStart
                : st.theme.snakeBodyEnd;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. Particles (60fps step & draw)
      const pts = particlesRef.current;
      for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          pts.splice(i, 1);
          continue;
        }
        const alpha = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * cell, p.y * cell, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 7. Floating Score Texts (60fps step & draw)
      const fTexts = floatingTextsRef.current;
      for (let i = fTexts.length - 1; i >= 0; i--) {
        const ft = fTexts[i];
        ft.y -= 1.2 * dt;
        ft.life -= dt;
        if (ft.life <= 0) {
          fTexts.splice(i, 1);
          continue;
        }
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `700 ${Math.max(12, Math.round(cell * 0.45))}px "Cairo", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#000000';
        ctx.fillText(ft.text, ft.x * cell + 1, ft.y * cell + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x * cell, ft.y * cell);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    const minSwipe = 22;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) >= minSwipe) {
      onDirectionInput(dx > 0 ? 'RIGHT' : 'LEFT');
    } else if (Math.abs(dy) >= minSwipe) {
      onDirectionInput(dy > 0 ? 'DOWN' : 'UP');
    }
    touchStartRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative w-full max-w-[780px] mx-auto rounded-xl overflow-hidden border border-white/15 bg-[#0D171A] shadow-2xl touch-none select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-auto" />
    </div>
  );
};
