import React, { useEffect, useRef } from 'react';
import { COSMETIC_BY_ID } from '../data/cosmetics';
import { PROFILE_ITEM_BY_ID } from '../data/profileCustomization';
import { BodyType, ElephantState, EntryEffectState, EquippedCosmetics } from '../types/game';
import {
  drawEntryEffectBack,
  drawEntryEffectFront,
  getEntryElephantTransform,
} from '../utils/entryEffects';
import { drawElephant, drawPetSprite } from '../utils/renderer';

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
        ? { w: 48, h: 48, scale: 0.4 }
        : size === 'hero'
          ? { w: 280, h: 144, scale: 1.0 }
          : { w: 164, h: 72, scale: 0.52 };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(dims.w * dpr);
    canvas.height = Math.round(dims.h * dpr);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    const profMeta = PROFILE_ITEM_BY_ID[entryId];
    const glowTint = profMeta?.previewColor || '#38BDF8';
    const accentTint = profMeta?.accentColor || '#FACC15';

    const loopPeriod = 1.65;
    const effectDuration =
      entryId === 'ea_bp_prem_47' ||
      entryId === 'ea_trophy_legend' ||
      entryId === 'ea_league_legend' ||
      entryId === 'ea_shop_cosmic_rift' ||
      entryId === 'ea_trophy_eternal'
        ? 1.38
        : entryId === 'ea_bp_prem_30' ||
            entryId === 'ea_plasma_thunder' ||
            entryId === 'ea_shop_crimson_inferno' ||
            entryId === 'ea_league_diamond' ||
            entryId === 'ea_league_master'
          ? 1.22
          : entryId === 'ea_none'
            ? 0.72
            : 1.08;

    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (nowMs: number) => {
      const totalSec = reducedMotion ? 0.34 : (nowMs - startMs) / 1000;
      const cycleSec = totalSec % loopPeriod;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, dims.w, dims.h);

      // Rich themed dark backdrop so effects contrast crisply
      const bg = ctx.createRadialGradient(
        dims.w * 0.5,
        dims.h * 0.5,
        2,
        dims.w * 0.5,
        dims.h * 0.5,
        dims.w * 0.76
      );
      bg.addColorStop(0, `${glowTint}28`);
      bg.addColorStop(0.55, '#0F172A');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, dims.w, dims.h);

      // Ambient drifting sparks inside stage
      const sparkCount = size === 'sm' ? 4 : 10;
      for (let i = 0; i < sparkCount; i++) {
        const sx = ((i * 37 + totalSec * (26 + (i % 3) * 10)) % (dims.w + 16)) - 8;
        const sy = ((i * 23 + Math.sin(totalSec * 2 + i) * 9) % (dims.h - 8)) + 4;
        ctx.globalAlpha = 0.38 + 0.3 * Math.sin(totalSec * 4 + i);
        ctx.fillStyle = i % 2 === 0 ? glowTint : accentTint;
        ctx.beginPath();
        ctx.arc(dims.w - sx, sy, size === 'hero' ? 1.8 : 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Coordinate space scaled around virtual center (0, 0)
      const cx = dims.w * 0.52;
      const cy = dims.h * 0.54;
      ctx.translate(cx, cy);
      ctx.scale(dims.scale, dims.scale);

      const effect: EntryEffectState | null =
        cycleSec < effectDuration
          ? {
              id: entryId,
              originX: -4,
              originY: 0,
              elapsed: cycleSec,
              duration: effectDuration,
              driftSpeed: 28,
            }
          : null;

      const elX = effect ? Math.min(20, cycleSec * 20 - 4) : 14;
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

      const petItem = COSMETIC_BY_ID[equipped.pet || 'pet_none'];
      if (petItem && petItem.shape !== 'none' && size !== 'sm') {
        drawPetSprite(
          ctx,
          elX - 36,
          elY - 20 + Math.sin(totalSec * 4.5) * 4,
          petItem,
          totalSec,
          0.85
        );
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
