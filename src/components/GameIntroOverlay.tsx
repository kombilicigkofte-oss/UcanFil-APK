import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { BodyType, ElephantState, EquippedCosmetics } from '../types/game';
import { drawElephant } from '../utils/renderer';

interface GameIntroOverlayProps {
  isOpen: boolean;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
  onFinish: () => void;
}

interface IntroParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

interface IntroStar {
  nx: number;
  ny: number;
  r: number;
  phase: number;
}

const INTRO_STARS: IntroStar[] = Array.from({ length: 44 }, (_, i) => ({
  nx: ((i * 73 + 19) % 100) / 100,
  ny: ((i * 41 + 11) % 68) / 100,
  r: i % 3 === 0 ? 1.8 : 1.1,
  phase: i * 0.7,
}));

export default function GameIntroOverlay({
  isOpen,
  bodyType,
  equipped,
  onFinish,
}: GameIntroOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fadingOut, setFadingOut] = useState(false);
  const [titleVisible, setTitleVisible] = useState(false);
  const finishedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const handleSkip = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFadingOut(true);
    window.setTimeout(() => {
      onFinishRef.current();
    }, 200);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      finishedRef.current = false;
      setFadingOut(false);
      setTitleVisible(false);
      return;
    }

    finishedRef.current = false;
    setFadingOut(false);
    setTitleVisible(false);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const titleTimer = window.setTimeout(() => {
      setTitleVisible(true);
    }, reducedMotion ? 80 : 880);

    const fadeTimer = window.setTimeout(() => {
      if (!finishedRef.current) {
        setFadingOut(true);
      }
    }, reducedMotion ? 1400 : 2920);

    const endTimer = window.setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onFinishRef.current();
      }
    }, reducedMotion ? 1650 : 3220);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(titleTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(endTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleSkip, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    const particles: IntroParticle[] = [];
    const trailHistory: { x: number; y: number; alpha: number }[] = [];
    const collectedPeanuts = new Set<number>();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const drawPeanut = (px: number, py: number, pulse: number) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(pulse, pulse);

      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 22);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-0.35);
      ctx.fillStyle = '#F59E0B';
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(-4, 0, 7.5, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(4.5, 0, 6.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const elapsed = reducedMotion ? 1.85 : (nowMs - startMs) / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Deep twilight to warm savanna dawn sky
      const dawnBlend = Math.min(1, Math.max(0, (elapsed - 0.55) / 1.15));
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#050914');
      skyGrad.addColorStop(0.58, '#0F172A');
      skyGrad.addColorStop(1, dawnBlend > 0.2 ? '#451A03' : '#1E293B');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Warm horizon sun bloom
      const sunY = h * 0.64;
      const sunRadius = Math.max(w, h) * (0.28 + dawnBlend * 0.2);
      const sunGlow = ctx.createRadialGradient(w * 0.5, sunY, 8, w * 0.5, sunY, sunRadius);
      sunGlow.addColorStop(0, `rgba(251, 191, 36, ${0.14 + dawnBlend * 0.24})`);
      sunGlow.addColorStop(0.45, `rgba(245, 158, 11, ${0.06 + dawnBlend * 0.12})`);
      sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, w, h);

      // 2. Stars
      for (const s of INTRO_STARS) {
        const twinkle = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * 3.1 + s.phase));
        ctx.fillStyle = `rgba(248, 250, 252, ${twinkle * (1 - dawnBlend * 0.35)})`;
        ctx.beginPath();
        ctx.arc(s.nx * w, s.ny * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Soft drifting background clouds
      const cloudPositions = [
        { bx: 0.18, by: 0.26, scale: 1.15, speed: 18 },
        { bx: 0.78, by: 0.21, scale: 0.95, speed: 14 },
        { bx: 0.52, by: 0.34, scale: 0.8, speed: 22 },
      ];
      for (const cp of cloudPositions) {
        const cx =
          (((cp.bx * w - elapsed * cp.speed) % (w + 220)) + (w + 220)) % (w + 220) - 110;
        const cy = cp.by * h;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24 * cp.scale, 0, Math.PI * 2);
        ctx.arc(cx + 22 * cp.scale, cy - 8 * cp.scale, 28 * cp.scale, 0, Math.PI * 2);
        ctx.arc(cx + 48 * cp.scale, cy, 22 * cp.scale, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Distant savanna ridge silhouette along the lower horizon
      ctx.fillStyle = '#090F1D';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.85);
      ctx.quadraticCurveTo(w * 0.24, h * 0.77, w * 0.48, h * 0.83);
      ctx.quadraticCurveTo(w * 0.76, h * 0.89, w, h * 0.79);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // 5. Elephant swoop path across sky into heroic center hover
      const swoopT = Math.min(1, elapsed / 1.38);
      const easeOut = 1 - Math.pow(1 - swoopT, 3);

      const startX = -70;
      const startY = h * 0.48;
      const ctrlX = w * 0.26;
      const ctrlY = h * 0.16;
      const endX = w * 0.5;
      const endY = h * 0.34;

      const u = 1 - easeOut;
      const ex = u * u * startX + 2 * u * easeOut * ctrlX + easeOut * easeOut * endX;
      const ey =
        u * u * startY +
        2 * u * easeOut * ctrlY +
        easeOut * easeOut * endY +
        (swoopT >= 1 ? Math.sin((elapsed - 1.38) * 4.2) * 7 : 0);

      // 3 Golden Peanuts along the arc
      const arcPoints = [0.34, 0.56, 0.78];
      arcPoints.forEach((pt, idx) => {
        if (collectedPeanuts.has(idx)) return;
        const pu = 1 - pt;
        const px = pu * pu * startX + 2 * pu * pt * ctrlX + pt * pt * endX;
        const py = pu * pu * startY + 2 * pu * pt * ctrlY + pt * pt * endY;
        if (easeOut >= pt - 0.03) {
          collectedPeanuts.add(idx);
          for (let p = 0; p < 12; p++) {
            const ang = (Math.PI * 2 * p) / 12 + Math.random() * 0.3;
            const spd = 65 + Math.random() * 115;
            particles.push({
              x: px,
              y: py,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 20,
              size: 2.2 + Math.random() * 2.8,
              life: 0.58,
              maxLife: 0.58,
              color: p % 2 === 0 ? '#FDE047' : '#FB923C',
            });
          }
        } else {
          drawPeanut(px, py, 1 + Math.sin(elapsed * 6 + idx) * 0.08);
        }
      });

      // Wind ribbon trail behind elephant
      if (swoopT < 1 && !reducedMotion) {
        trailHistory.push({ x: ex - 18, y: ey + 4, alpha: 0.85 });
      }
      for (let i = trailHistory.length - 1; i >= 0; i--) {
        trailHistory[i].alpha -= dt * 1.45;
        if (trailHistory[i].alpha <= 0) trailHistory.splice(i, 1);
      }
      if (trailHistory.length >= 2) {
        for (let i = 1; i < trailHistory.length; i++) {
          const prev = trailHistory[i - 1];
          const curr = trailHistory[i];
          ctx.strokeStyle = `rgba(251, 191, 36, ${Math.max(0, curr.alpha * 0.52)})`;
          ctx.lineWidth = Math.max(1.5, curr.alpha * 7);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        }
      }

      // Burst particles update & draw
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const a = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Spotlight halo behind hovering elephant once settled
      if (swoopT > 0.72) {
        const haloAlpha = Math.min(1, (swoopT - 0.72) / 0.28) * 0.35;
        const halo = ctx.createRadialGradient(ex, ey, 6, ex, ey, 84);
        halo.addColorStop(0, `rgba(253, 224, 71, ${haloAlpha})`);
        halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(ex, ey, 84, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw actual player elephant
      const introScale = Math.min(1.65, Math.max(1.22, w / 420));
      const fakeElephant: ElephantState = {
        x: 0,
        y: 0,
        vy: swoopT < 1 ? -110 : 0,
        rotation: swoopT < 1 ? -0.18 * (1 - swoopT) : Math.sin(elapsed * 4.2) * 0.05,
        earPhase: elapsed * 12,
        earFlapTimer: swoopT < 1 ? 0.2 : 0,
        trunkPhase: elapsed * 3.5,
        scarfWave: elapsed * 3.5,
        blinkTimer: 2,
        isHurt: false,
        invincibleTimer: 0,
      };
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(introScale, introScale);
      drawElephant(ctx, fakeElephant, bodyType, equipped, false, elapsed, false);
      ctx.restore();

      ctx.restore();
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [bodyType, equipped, isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-[90] bg-[#060B16] overflow-hidden select-none transition-opacity duration-200 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Center Wordmark Reveal */}
      <div className="pointer-events-none fixed inset-0 flex flex-col items-center justify-center px-6 pt-28 sm:pt-32 text-center">
        <div
          className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            titleVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-5 scale-95'
          }`}
        >
          <h1
            className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-white leading-none"
            style={{
              textShadow: '0 4px 24px rgba(245, 158, 11, 0.35), 0 2px 0 rgba(15, 23, 42, 0.9)',
            }}
          >
            UÇAN FİL
          </h1>
        </div>
      </div>

      {/* Skip Control */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSkip();
        }}
        className="fixed bottom-5 right-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900/85 hover:bg-slate-800 border border-white/15 text-xs font-bold text-slate-100 inline-flex items-center gap-1.5 shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer touch-manipulation"
      >
        <span>Atla</span>
        <ArrowRight className="w-3.5 h-3.5 text-amber-300" />
      </button>
    </div>
  );
}
