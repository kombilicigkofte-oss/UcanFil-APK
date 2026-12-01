import React, { useEffect, useRef } from 'react';
import { BodyType, ElephantState, EntryEffectState, EquippedCosmetics } from '../types/game';
import {
  drawEntryEffectBack,
  drawEntryEffectFront,
  getEntryElephantTransform,
} from '../utils/entryEffects';
import { drawElephant } from '../utils/renderer';

interface EntryAnimationPreviewProps {
  entryId: string;
  bodyType?: BodyType;
  equipped?: EquippedCosmetics;
  size?: 'sm' | 'card' | 'hero';
  replaySeed?: number;
  className?: string;
}

const DEFAULT_EQUIPPED: EquippedCosmetics = {
  hat: 'hat_none',
  glasses: 'glasses_none',
  skin: 'skin_classic',
  trail: 'trail_none',
  suit: 'suit_none',
  pet: 'pet_none',
};

export default function EntryAnimationPreview({
  entryId,
  bodyType = 'normal',
  equipped = DEFAULT_EQUIPPED,
  size = 'card',
  replaySeed = 0,
  className = '',
}: EntryAnimationPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dims =
      size === 'sm'
        ? { w: 48, h: 48, scale: 0.42 }
        : size === 'hero'
          ? { w: 220, h: 112, scale: 0.86 }
          : { w: 148, h: 64, scale: 0.56 };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(dims.w * dpr);
    canvas.height = Math.round(dims.h * dpr);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const loopPeriod = 1.65;
    const effectDuration =
      entryId === 'ea_bp_prem_47' || entryId === 'ea_trophy_legend'
        ? 1.35
        : entryId === 'ea_bp_prem_30' || entryId === 'ea_plasma_thunder'
          ? 1.18
          : entryId === 'ea_none'
            ? 0.72
            : 1.05;

    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (nowMs: number) => {
      const totalSec = reducedMotion ? 0.34 : (nowMs - startMs) / 1000;
      const cycleSec = totalSec % loopPeriod;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, dims.w, dims.h);

      // Subtle atmospheric dark stage backdrop
      const bg = ctx.createRadialGradient(
        dims.w * 0.52,
        dims.h * 0.5,
        2,
        dims.w * 0.52,
        dims.h * 0.5,
        dims.w * 0.72
      );
      bg.addColorStop(0, '#1E293B');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, dims.w, dims.h);

      // Coordinate space scaled around virtual center (0, 0)
      const cx = dims.w * 0.52;
      const cy = dims.h * 0.52;
      ctx.translate(cx, cy);
      ctx.scale(dims.scale, dims.scale);

      const effect: EntryEffectState | null =
        cycleSec < effectDuration
          ? {
              id: entryId,
              originX: -6,
              originY: 0,
              elapsed: cycleSec,
              duration: effectDuration,
              driftSpeed: 34,
            }
          : null;

      const elX = effect ? Math.min(18, cycleSec * 22 - 4) : 14;
      const elY = Math.sin(totalSec * 4.2) * 3;
      const elephant: ElephantState = {
        x: elX,
        y: elY,
        vy: -35,
        rotation: -0.06,
        earPhase: totalSec * 7.5,
        earFlapTimer: 0.15,
        trunkPhase: totalSec * 3,
        scarfWave: totalSec * 6,
        blinkTimer: 2,
        isHurt: false,
        invincibleTimer: 0,
      };

      const tr = getEntryElephantTransform(effect);
      drawEntryEffectBack(ctx, effect, elX, elY, totalSec, false);

      ctx.save();
      ctx.globalAlpha = tr.alpha;
      ctx.translate(elX, elY);
      ctx.scale(tr.scaleX, tr.scaleY);
      ctx.translate(-elX, -elY);

      if (tr.glowColor && tr.glowAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = tr.glowAlpha;
        const g = ctx.createRadialGradient(elX, elY, 2, elX, elY, tr.glowRadius);
        g.addColorStop(0, tr.glowColor);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(elX, elY, tr.glowRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawElephant(ctx, elephant, bodyType, equipped, false, totalSec, false);
      ctx.restore();

      drawEntryEffectFront(ctx, effect, elX, elY, totalSec, false);

      ctx.restore();

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(startMs);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [entryId, bodyType, equipped, size, replaySeed]);

  return (
    <canvas
      ref={canvasRef}
      className={`block w-full h-full ${className}`}
      aria-hidden="true"
    />
  );
}
