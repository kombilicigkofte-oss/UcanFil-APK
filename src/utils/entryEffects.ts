import { EntryEffectState } from '../types/game';

export interface EntryElephantTransform {
  scaleX: number;
  scaleY: number;
  alpha: number;
  glowColor: string | null;
  glowRadius: number;
  glowAlpha: number;
  flashTint: string | null;
  flashAlpha: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function getAnchorX(effect: EntryEffectState): number {
  const drift = effect.driftSpeed ?? 125;
  return effect.originX - Math.min(effect.elapsed, effect.duration * 0.85) * drift;
}

export function getEntryElephantTransform(
  effect: EntryEffectState | null | undefined
): EntryElephantTransform {
  if (!effect || effect.elapsed >= effect.duration) {
    return {
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      glowColor: null,
      glowRadius: 0,
      glowAlpha: 0,
      flashTint: null,
      flashAlpha: 0,
    };
  }

  const t = effect.elapsed;
  const p = clamp01(t / Math.max(0.001, effect.duration));

  if (effect.id === 'ea_none') {
    const pop = easeOutBack(clamp01(t / 0.3));
    const scale = 0.84 + 0.16 * pop;
    return {
      scaleX: scale,
      scaleY: scale,
      alpha: clamp01(t / 0.14 + 0.3),
      glowColor: '#BAE6FD',
      glowRadius: 34,
      glowAlpha: (1 - p) * 0.28,
      flashTint: null,
      flashAlpha: 0,
    };
  }

  if (effect.id === 'ea_bp_prem_15') {
    const mat = clamp01(t / 0.34);
    const bounce = easeOutBack(mat);
    const sx = 0.35 + 0.65 * bounce;
    const sy = 1.24 - 0.24 * bounce;
    return {
      scaleX: sx,
      scaleY: sy,
      alpha: clamp01(mat * 1.25),
      glowColor: '#22D3EE',
      glowRadius: 46 + Math.sin(t * 20) * 4,
      glowAlpha: Math.max(0, 1 - p * 1.15) * 0.55,
      flashTint: 'rgba(34, 211, 238, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.26) * 0.16,
    };
  }

  if (effect.id === 'ea_bp_prem_30' || effect.id === 'ea_shop_crimson_inferno') {
    const isCrimson = effect.id === 'ea_shop_crimson_inferno';
    if (t < 0.2) {
      const pre = clamp01(t / 0.2);
      return {
        scaleX: 0.4 + 0.25 * pre,
        scaleY: 0.4 + 0.25 * pre,
        alpha: 0.25 + 0.55 * pre,
        glowColor: isCrimson ? '#EF4444' : '#F97316',
        glowRadius: 56,
        glowAlpha: 0.78,
        flashTint: isCrimson ? 'rgba(239, 68, 68, 1)' : 'rgba(251, 146, 60, 1)',
        flashAlpha: 0.1,
      };
    }
    const post = easeOutBack(clamp01((t - 0.2) / 0.28));
    const impactFade = Math.max(0, 1 - (t - 0.2) / 0.35);
    return {
      scaleX: 0.65 + 0.35 * post,
      scaleY: 0.65 + 0.35 * post,
      alpha: 1,
      glowColor: isCrimson ? '#FDE047' : '#FACC15',
      glowRadius: 58 * (1 - p * 0.32),
      glowAlpha: Math.max(0, 1 - p) * 0.66,
      flashTint: isCrimson ? 'rgba(244, 63, 94, 1)' : 'rgba(253, 224, 71, 1)',
      flashAlpha: impactFade * 0.24,
    };
  }

  if (effect.id === 'ea_shop_cosmic_rift') {
    const emerge = easeOutBack(clamp01((t - 0.05) / 0.38));
    const scale = 0.25 + 0.75 * emerge;
    return {
      scaleX: scale,
      scaleY: scale,
      alpha: clamp01((t - 0.02) / 0.22),
      glowColor: t % 0.18 < 0.09 ? '#A855F7' : '#22D3EE',
      glowRadius: 64,
      glowAlpha: Math.max(0, 1 - p * 0.9) * 0.7,
      flashTint: 'rgba(168, 85, 247, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.34) * 0.22,
    };
  }

  if (effect.id === 'ea_league_diamond') {
    const mat = clamp01(t / 0.32);
    const bounce = easeOutBack(mat);
    return {
      scaleX: 0.45 + 0.55 * bounce,
      scaleY: 1.15 - 0.15 * bounce,
      alpha: clamp01(mat * 1.3),
      glowColor: '#38BDF8',
      glowRadius: 56,
      glowAlpha: Math.max(0, 1 - p * 1.05) * 0.62,
      flashTint: 'rgba(224, 242, 254, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.28) * 0.2,
    };
  }

  if (effect.id === 'ea_league_master') {
    const mat = clamp01(t / 0.32);
    const bounce = easeOutBack(mat);
    return {
      scaleX: 0.38 + 0.62 * bounce,
      scaleY: 0.38 + 0.62 * bounce,
      alpha: clamp01(mat * 1.3),
      glowColor: t % 0.2 < 0.1 ? '#A855F7' : '#FACC15',
      glowRadius: 60,
      glowAlpha: Math.max(0, 1 - p * 0.95) * 0.66,
      flashTint: 'rgba(192, 132, 252, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.3) * 0.2,
    };
  }

  if (effect.id === 'ea_league_legend') {
    const emerge = easeOutBack(clamp01((t - 0.04) / 0.34));
    const scale = 0.35 + 0.65 * emerge;
    return {
      scaleX: scale,
      scaleY: scale,
      alpha: clamp01((t - 0.02) / 0.2),
      glowColor: t % 0.16 < 0.08 ? '#F43F5E' : '#FDE047',
      glowRadius: 66,
      glowAlpha: Math.max(0, 1 - p * 0.88) * 0.72,
      flashTint: 'rgba(244, 63, 94, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.34) * 0.24,
    };
  }

  if (
    effect.id === 'ea_bp_prem_47' ||
    effect.id === 'ea_trophy_legend' ||
    effect.id === 'ea_trophy_eternal'
  ) {
    const isTrophy = effect.id === 'ea_trophy_legend' || effect.id === 'ea_trophy_eternal';
    const emerge = easeOutBack(clamp01((t - 0.06) / 0.36));
    const scale = 0.3 + 0.7 * emerge;
    return {
      scaleX: scale,
      scaleY: scale,
      alpha: clamp01((t - 0.03) / 0.22),
      glowColor: isTrophy
        ? t % 0.18 < 0.09
          ? '#FACC15'
          : '#22D3EE'
        : t % 0.18 < 0.09
          ? '#FACC15'
          : '#F43F5E',
      glowRadius: 62,
      glowAlpha: Math.max(0, 1 - p * 0.92) * 0.68,
      flashTint: isTrophy ? 'rgba(250, 204, 21, 1)' : 'rgba(244, 63, 94, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.34) * 0.22,
    };
  }

  if (effect.id === 'ea_plasma_thunder') {
    const pop = easeOutBack(clamp01(t / 0.28));
    return {
      scaleX: 0.55 + 0.45 * pop,
      scaleY: 0.55 + 0.45 * pop,
      alpha: 1,
      glowColor: '#38BDF8',
      glowRadius: 50,
      glowAlpha: Math.max(0, 1 - p) * 0.6,
      flashTint: 'rgba(186, 230, 253, 1)',
      flashAlpha: t < 0.08 || (t > 0.14 && t < 0.2) ? 0.22 : 0,
    };
  }

  const isSakura = effect.id === 'ea_shop_sakura_wind';
  const pop = easeOutBack(clamp01(t / 0.32));
  return {
    scaleX: 0.6 + 0.4 * pop,
    scaleY: 0.6 + 0.4 * pop,
    alpha: clamp01(t / 0.16 + 0.25),
    glowColor: isSakura ? '#F472B6' : '#FACC15',
    glowRadius: 48,
    glowAlpha: Math.max(0, 1 - p) * 0.52,
    flashTint: isSakura ? 'rgba(244, 114, 182, 1)' : null,
    flashAlpha: isSakura ? Math.max(0, 1 - t / 0.28) * 0.14 : 0,
  };
}

function drawJaggedBolt(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  jitter: number,
  segments = 6
) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const f = i / segments;
    const bx = x1 + (x2 - x1) * f;
    const by = y1 + (y2 - y1) * f;
    const offset = Math.sin(seed * 17.3 + i * 9.7) * jitter;
    const nx = -(y2 - y1);
    const ny = x2 - x1;
    const len = Math.hypot(nx, ny) || 1;
    ctx.lineTo(bx + (nx / len) * offset, by + (ny / len) * offset);
  }
  ctx.lineTo(x2, y2);
}

function drawStarFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.02 || r <= 1) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.22, -r * 0.22);
  ctx.lineTo(r, 0);
  ctx.lineTo(r * 0.22, r * 0.22);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.22, r * 0.22);
  ctx.lineTo(-r, 0);
  ctx.lineTo(-r * 0.22, -r * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSakuraPetal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rot: number,
  color: string,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.bezierCurveTo(size * 0.85, -size * 0.55, size * 0.75, size * 0.65, 0, size * 0.9);
  ctx.bezierCurveTo(-size * 0.75, size * 0.65, -size * 0.85, -size * 0.55, 0, -size);
  ctx.fill();
  ctx.restore();
}

function drawCrystalShard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  wid: number,
  rot: number,
  fill: string,
  stroke: string,
  alpha: number
) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -len);
  ctx.lineTo(wid, 0);
  ctx.lineTo(0, len * 0.65);
  ctx.lineTo(-wid, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawEntryEffectBack(
  ctx: CanvasRenderingContext2D,
  effect: EntryEffectState | null | undefined,
  elephantX: number,
  elephantY: number,
  time: number,
  mobilePerf = false
) {
  if (!effect || effect.elapsed >= effect.duration) return;
  const t = effect.elapsed;
  const p = clamp01(t / Math.max(0.001, effect.duration));
  const anchorX = getAnchorX(effect);
  const anchorY = effect.originY;
  const fadeOut = clamp01(1 - Math.pow(p, 1.8));

  ctx.save();

  if (effect.id === 'ea_none') {
    const expand = easeOutCubic(p);
    ctx.globalAlpha = (1 - p) * 0.5;
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.6 * (1 - p * 0.6);
    ctx.beginPath();
    ctx.ellipse(anchorX - 8, anchorY, 16 + expand * 34, 24 + expand * 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_shop_sakura_wind') {
    // Pink blossom vortex + 5-petal sakura halo behind elephant
    const open = easeOutBack(clamp01(t / 0.26));
    const swirlR = (30 + p * 46) * Math.max(0.45, open);
    ctx.translate(anchorX - 8, anchorY);
    ctx.rotate(t * 5.2);
    ctx.globalAlpha = fadeOut * 0.85;

    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, swirlR);
    grad.addColorStop(0, 'rgba(255, 241, 242, 0.72)');
    grad.addColorStop(0.5, 'rgba(244, 114, 182, 0.45)');
    grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, swirlR, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      drawSakuraPetal(
        ctx,
        Math.cos(a) * swirlR * 0.62,
        Math.sin(a) * swirlR * 0.62,
        9 + (1 - p) * 4,
        a + Math.PI * 0.5,
        i % 2 === 0 ? '#F9A8D4' : '#FFF1F2',
        fadeOut * 0.85
      );
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_cloud_burst') {
    const open = easeOutBack(clamp01(t / 0.28));
    const swirlR = (26 + p * 44) * Math.max(0.4, open);
    ctx.translate(anchorX - 10, anchorY);
    ctx.rotate(t * 7.5);
    ctx.globalAlpha = fadeOut * 0.82;

    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, swirlR);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.48)');
    grad.addColorStop(0.6, 'rgba(52, 211, 153, 0.24)');
    grad.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, swirlR, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const a0 = (Math.PI * 0.5) * i;
      ctx.strokeStyle = i % 2 === 0 ? '#FACC15' : '#34D399';
      ctx.lineWidth = 3 * (1 - p * 0.6);
      ctx.beginPath();
      ctx.arc(0, 0, swirlR * (0.55 + (i % 2) * 0.22), a0, a0 + Math.PI * 0.68);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_plasma_thunder') {
    const pulse = 1 + Math.sin(t * 28) * 0.08;
    const r = (44 + easeOutCubic(p) * 32) * pulse;
    const grad = ctx.createRadialGradient(anchorX, anchorY, 4, anchorX, anchorY, r);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.52)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.55)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 24 + p * 38, t * 8, t * 8 + Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_league_diamond') {
    // Rotating faceted diamond crystal prism + luminous snow aura
    const openFrac = clamp01(t / 0.22);
    const closeFrac = clamp01((effect.duration - t) / 0.34);
    const gateScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));
    ctx.translate(anchorX - 10, anchorY);
    ctx.globalAlpha = fadeOut;

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(8, 74 * gateScale));
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.94)');
    grad.addColorStop(0.4, 'rgba(56, 189, 248, 0.62)');
    grad.addColorStop(0.8, 'rgba(129, 140, 248, 0.32)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 74 * gateScale, 0, Math.PI * 2);
    ctx.fill();

    const shardCount = mobilePerf ? 6 : 8;
    for (let i = 0; i < shardCount; i++) {
      const a = t * 2.2 + (Math.PI * 2 * i) / shardCount;
      const dist = (30 + p * 28) * gateScale;
      drawCrystalShard(
        ctx,
        Math.cos(a) * dist,
        Math.sin(a) * dist,
        14 * gateScale,
        6.5 * gateScale,
        a + Math.PI * 0.5,
        'rgba(224, 242, 254, 0.68)',
        '#38BDF8',
        fadeOut * 0.9
      );
    }

    ctx.rotate(t * 1.8);
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.6;
    const d = 42 * gateScale;
    ctx.beginPath();
    ctx.moveTo(0, -d);
    ctx.lineTo(d * 0.85, 0);
    ctx.lineTo(0, d);
    ctx.lineTo(-d * 0.85, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_league_master') {
    // Celestial violet-gold astrolabe with orbiting cosmic moons
    const openFrac = clamp01(t / 0.24);
    const closeFrac = clamp01((effect.duration - t) / 0.34);
    const gateScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));
    ctx.translate(anchorX - 12, anchorY);
    ctx.globalAlpha = fadeOut;

    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(8, 76 * gateScale));
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    grad.addColorStop(0.45, 'rgba(168, 85, 247, 0.62)');
    grad.addColorStop(1, 'rgba(126, 34, 206, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 76 * gateScale, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(t * 3.8);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, 44 * gateScale, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI * 2 * i) / 3;
      const mx = Math.cos(a) * 44 * gateScale;
      const my = Math.sin(a) * 44 * gateScale;
      ctx.fillStyle = i === 0 ? '#FDE047' : '#C084FC';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5 * gateScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.rotate(-t * 2.4);
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56 * gateScale, 26 * gateScale, 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 56 * gateScale, 26 * gateScale, -0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    return;
  }

  if (effect.id === 'ea_bp_prem_15') {
    const openFrac = clamp01(t / 0.22);
    const closeFrac = clamp01((effect.duration - t) / 0.34);
    const gateScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));
    const rx = 28 * gateScale;
    const ry = 62 * gateScale;

    ctx.translate(anchorX - 18, anchorY);

    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(8, ry * 1.25));
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.94)');
    grad.addColorStop(0.35, 'rgba(34, 211, 238, 0.65)');
    grad.addColorStop(0.75, 'rgba(168, 85, 247, 0.36)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.45, ry * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.rotate(t * 5.2);
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2.4;
    for (let s = 0; s < 4; s++) {
      const sa = (Math.PI * 0.5) * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, rx * 1.28), Math.max(4, ry * 0.85), 0, sa, sa + Math.PI * 0.32);
      ctx.stroke();
    }
    ctx.restore();

    if (!mobilePerf) {
      ctx.save();
      ctx.rotate(-t * 3.6);
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
      ctx.lineWidth = 1.6;
      const hexR = 38 * gateScale;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ha = (Math.PI / 3) * i;
        const hx = Math.cos(ha) * hexR * 0.7;
        const hy = Math.sin(ha) * hexR * 1.25;
        if (i === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  if (effect.id === 'ea_shop_crimson_inferno') {
    // Volcanic magma inferno pillar + swirling fire vortex
    if (t < 0.24) {
      const dive = easeOutCubic(t / 0.24);
      const mx = anchorX - (1 - dive) * 165;
      const my = anchorY - (1 - dive) * 185;
      const tailGrad = ctx.createLinearGradient(mx - 140, my - 150, mx, my);
      tailGrad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      tailGrad.addColorStop(0.5, 'rgba(239, 68, 68, 0.82)');
      tailGrad.addColorStop(1, 'rgba(254, 240, 138, 0.98)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 24 * (0.7 + dive * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - 140, my - 150);
      ctx.lineTo(mx, my);
      ctx.stroke();
    } else {
      const impP = clamp01((t - 0.24) / Math.max(0.1, effect.duration - 0.24));
      const impactFade = 1 - impP;
      const coronaR = 38 + easeOutCubic(impP) * 86;

      const fireGrad = ctx.createRadialGradient(anchorX, anchorY, 4, anchorX, anchorY, coronaR);
      fireGrad.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      fireGrad.addColorStop(0.4, 'rgba(239, 68, 68, 0.62)');
      fireGrad.addColorStop(0.75, 'rgba(153, 27, 27, 0.35)');
      fireGrad.addColorStop(1, 'rgba(127, 29, 29, 0)');
      ctx.globalAlpha = impactFade;
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, coronaR, 0, Math.PI * 2);
      ctx.fill();

      // Flame petals swirling around core
      ctx.save();
      ctx.translate(anchorX, anchorY);
      ctx.rotate(t * 4.5);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.fillStyle = i % 2 === 0 ? '#EF4444' : '#FACC15';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
        ctx.quadraticCurveTo(
          Math.cos(a + 0.35) * (32 + impP * 30),
          Math.sin(a + 0.35) * (32 + impP * 30),
          Math.cos(a + 0.12) * (46 + impP * 42),
          Math.sin(a + 0.12) * (46 + impP * 42)
        );
        ctx.quadraticCurveTo(
          Math.cos(a - 0.25) * 28,
          Math.sin(a - 0.25) * 28,
          Math.cos(a) * 18,
          Math.sin(a) * 18
        );
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_bp_prem_30') {
    if (t < 0.24) {
      const dive = easeOutCubic(t / 0.24);
      const mx = anchorX - (1 - dive) * 180;
      const my = anchorY - (1 - dive) * 195;

      const tailGrad = ctx.createLinearGradient(mx - 150, my - 165, mx, my);
      tailGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
      tailGrad.addColorStop(0.55, 'rgba(249, 115, 22, 0.72)');
      tailGrad.addColorStop(1, 'rgba(254, 240, 138, 0.98)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 22 * (0.7 + dive * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - 140, my - 152);
      ctx.lineTo(mx, my);
      ctx.stroke();

      const coreGrad = ctx.createRadialGradient(mx, my, 2, mx, my, 36);
      coreGrad.addColorStop(0, '#FFFFFF');
      coreGrad.addColorStop(0.4, '#FDE047');
      coreGrad.addColorStop(0.8, 'rgba(249, 115, 22, 0.6)');
      coreGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(mx, my, 36, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const impP = clamp01((t - 0.24) / Math.max(0.1, effect.duration - 0.24));
      const impactFade = 1 - impP;
      const coronaR = 32 + easeOutCubic(impP) * 76;

      const fireGrad = ctx.createRadialGradient(anchorX, anchorY, 4, anchorX, anchorY, coronaR);
      fireGrad.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      fireGrad.addColorStop(0.45, 'rgba(249, 115, 22, 0.48)');
      fireGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.globalAlpha = impactFade;
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, coronaR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_shop_cosmic_rift') {
    // Deep black-hole singularity core with swirling purple-cyan spiral galaxy arms
    const openFrac = clamp01(t / 0.26);
    const closeFrac = clamp01((effect.duration - t) / 0.36);
    const riftScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));

    ctx.translate(anchorX - 14, anchorY);
    ctx.globalAlpha = fadeOut;

    const nebula = ctx.createRadialGradient(0, 0, 8, 0, 0, Math.max(12, 86 * riftScale));
    nebula.addColorStop(0, 'rgba(15, 23, 42, 0.96)');
    nebula.addColorStop(0.28, 'rgba(168, 85, 247, 0.82)');
    nebula.addColorStop(0.62, 'rgba(34, 211, 238, 0.46)');
    nebula.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = nebula;
    ctx.beginPath();
    ctx.arc(0, 0, 86 * riftScale, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.rotate(t * 5.6);
    for (let arm = 0; arm < 3; arm++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.strokeStyle = arm % 2 === 0 ? '#A855F7' : '#22D3EE';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let s = 0; s < 14; s++) {
        const ang = s * 0.25;
        const rad = (10 + s * 4.2) * riftScale;
        const sx = Math.cos(ang) * rad;
        const sy = Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(4, 26 * riftScale), 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (effect.id === 'ea_league_legend') {
    // Blazing royal ruby-gold phoenix wings unfurling behind the elephant + golden crown halo
    const openFrac = clamp01(t / 0.24);
    const closeFrac = clamp01((effect.duration - t) / 0.36);
    const wingScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));

    ctx.translate(anchorX - 8, anchorY);
    ctx.globalAlpha = fadeOut;

    const rubyGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, Math.max(12, 86 * wingScale));
    rubyGlow.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    rubyGlow.addColorStop(0.4, 'rgba(244, 63, 94, 0.65)');
    rubyGlow.addColorStop(1, 'rgba(159, 18, 57, 0)');
    ctx.fillStyle = rubyGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 86 * wingScale, 0, Math.PI * 2);
    ctx.fill();

    // Dual phoenix wing plumes left & right
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side * wingScale, wingScale);
      for (let f = 0; f < 4; f++) {
        const flap = Math.sin(t * 10 + f * 0.4) * 0.08;
        ctx.save();
        ctx.rotate(-0.55 + f * 0.28 + flap);
        const wGrad = ctx.createLinearGradient(8, 0, 68 - f * 7, -14);
        wGrad.addColorStop(0, '#FACC15');
        wGrad.addColorStop(0.6, '#F43F5E');
        wGrad.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.moveTo(8, -4);
        ctx.quadraticCurveTo(36, -18, 68 - f * 8, -4);
        ctx.quadraticCurveTo(36, 10, 8, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ea_bp_prem_47 | ea_trophy_legend | ea_trophy_eternal
  const isTrophy = effect.id === 'ea_trophy_legend' || effect.id === 'ea_trophy_eternal';
  const openFrac = clamp01(t / 0.26);
  const closeFrac = clamp01((effect.duration - t) / 0.38);
  const riftScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));

  if (t < 0.75) {
    const pillarFade = clamp01(1 - t / 0.75) * clamp01(t / 0.12);
    const pillarW = 46 * (1 - p * 0.45);
    const pillarGrad = ctx.createLinearGradient(anchorX - pillarW, 0, anchorX + pillarW, 0);
    pillarGrad.addColorStop(0, isTrophy ? 'rgba(34, 211, 238, 0)' : 'rgba(244, 63, 94, 0)');
    pillarGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.58)');
    pillarGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.globalAlpha = pillarFade;
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(anchorX - pillarW, -220, pillarW * 2, 540);
  }

  ctx.translate(anchorX - 16, anchorY);
  ctx.globalAlpha = fadeOut;

  const riftGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(10, 82 * riftScale));
  riftGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  riftGrad.addColorStop(0.28, 'rgba(250, 204, 21, 0.78)');
  riftGrad.addColorStop(0.62, isTrophy ? 'rgba(34, 211, 238, 0.48)' : 'rgba(244, 63, 94, 0.48)');
  riftGrad.addColorStop(0.88, 'rgba(56, 189, 248, 0.28)');
  riftGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = riftGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44 * riftScale, 82 * riftScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(t * 4.4);
  const spokeCount = mobilePerf ? 6 : 10;
  for (let i = 0; i < spokeCount; i++) {
    const a = (Math.PI * 2 * i) / spokeCount;
    ctx.strokeStyle = i % 2 === 0 ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 18 * riftScale, Math.sin(a) * 30 * riftScale);
    ctx.lineTo(Math.cos(a) * 42 * riftScale, Math.sin(a) * 68 * riftScale);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = isTrophy ? '#FACC15' : '#F43F5E';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(3, 34 * riftScale), Math.max(3, 70 * riftScale), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = isTrophy ? '#22D3EE' : '#FDE047';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    Math.max(3, 25 * riftScale),
    Math.max(3, 56 * riftScale),
    Math.sin(time * 2) * 0.1,
    0,
    Math.PI * 2
  );
  ctx.stroke();

  ctx.restore();
}

export function drawEntryEffectFront(
  ctx: CanvasRenderingContext2D,
  effect: EntryEffectState | null | undefined,
  elephantX: number,
  elephantY: number,
  time: number,
  mobilePerf = false
) {
  if (!effect || effect.elapsed >= effect.duration) return;
  const t = effect.elapsed;
  const p = clamp01(t / Math.max(0.001, effect.duration));
  const anchorX = getAnchorX(effect);
  const anchorY = effect.originY;
  const fadeOut = clamp01(1 - Math.pow(p, 1.5));

  ctx.save();

  if (effect.id === 'ea_none') {
    ctx.globalAlpha = fadeOut * 0.72;
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const sy = elephantY + (i - 1) * 14;
      const sx = elephantX - 18 - p * (36 + i * 14);
      ctx.lineWidth = 2.2 - i * 0.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 24 * (1 - p * 0.5), sy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_shop_sakura_wind') {
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - rIdx * 0.11) / (effect.duration * 0.75));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.78;
      ctx.strokeStyle = rIdx === 0 ? '#F472B6' : '#FFF1F2';
      ctx.lineWidth = 3 * (1 - rp * 0.55);
      ctx.beginPath();
      ctx.ellipse(anchorX, anchorY, 18 + easeOutCubic(rp) * 64, 22 + easeOutCubic(rp) * 50, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const petalCount = mobilePerf ? 7 : 12;
    for (let i = 0; i < petalCount; i++) {
      const a = (Math.PI * 2 * i) / petalCount + t * 2.2;
      const dist = 16 + easeOutCubic(p) * (46 + (i % 3) * 14);
      drawSakuraPetal(
        ctx,
        elephantX + Math.cos(a) * dist - p * 22,
        elephantY + Math.sin(a) * dist * 0.75,
        6.5 + (i % 2) * 2.5,
        t * 5 + i,
        i % 3 === 0 ? '#FFF1F2' : i % 2 === 0 ? '#F472B6' : '#FBCFE8',
        fadeOut * 0.92
      );
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_cloud_burst') {
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - rIdx * 0.11) / (effect.duration * 0.75));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.78;
      ctx.strokeStyle = rIdx === 0 ? '#FACC15' : '#34D399';
      ctx.lineWidth = 3 * (1 - rp * 0.55);
      ctx.beginPath();
      ctx.ellipse(anchorX, anchorY, 16 + easeOutCubic(rp) * 62, 22 + easeOutCubic(rp) * 48, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = fadeOut * 0.85;
    for (let i = 0; i < 5; i++) {
      const ry = elephantY + (i - 2) * 13;
      const rx = elephantX - 14 - p * (48 + (i % 3) * 18);
      ctx.strokeStyle = i % 2 === 0 ? '#FDE047' : '#6EE7B7';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.quadraticCurveTo(rx - 14, ry + Math.sin(t * 14 + i) * 5, rx - 30, ry);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_plasma_thunder') {
    if (t < 0.45) {
      const boltFade = clamp01(1 - t / 0.45);
      ctx.globalAlpha = boltFade;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const targets = [
        { sx: elephantX - 48, sy: elephantY - 90, ex: elephantX, ey: elephantY },
        { sx: elephantX + 35, sy: elephantY - 85, ex: elephantX + 6, ey: elephantY - 4 },
        { sx: anchorX - 75, sy: anchorY - 110, ex: anchorX + 20, ey: anchorY + 26 },
      ];
      targets.forEach((b, idx) => {
        ctx.strokeStyle = idx === 0 ? '#E0F2FE' : '#38BDF8';
        ctx.lineWidth = idx === 0 ? 4.2 : 2.6;
        drawJaggedBolt(ctx, b.sx, b.sy, b.ex, b.ey, Math.floor(t * 30) + idx * 5, 14, 7);
        ctx.stroke();
      });
    }

    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - rIdx * 0.12) / (effect.duration * 0.75));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.strokeStyle = rIdx === 0 ? '#38BDF8' : '#FDE047';
      ctx.lineWidth = 3.2 * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, 18 + easeOutCubic(rp) * 74, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_league_diamond') {
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - 0.05 - rIdx * 0.12) / (effect.duration * 0.72));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.strokeStyle = rIdx === 0 ? '#E0F2FE' : '#38BDF8';
      ctx.lineWidth = 2.8 * (1 - rp * 0.5);
      ctx.beginPath();
      const s = 24 + easeOutCubic(rp) * 64;
      ctx.moveTo(anchorX, anchorY - s);
      ctx.lineTo(anchorX + s * 0.85, anchorY);
      ctx.lineTo(anchorX, anchorY + s);
      ctx.lineTo(anchorX - s * 0.85, anchorY);
      ctx.closePath();
      ctx.stroke();
    }

    const starCount = mobilePerf ? 4 : 7;
    for (let i = 0; i < starCount; i++) {
      const ang = (Math.PI * 2 * i) / starCount + t * 2.5;
      const dist = 24 + easeOutCubic(p) * 42;
      drawStarFlare(
        ctx,
        elephantX + Math.cos(ang) * dist,
        elephantY + Math.sin(ang) * dist,
        (7 + (i % 2) * 4) * fadeOut,
        i % 2 === 0 ? '#FFFFFF' : '#38BDF8',
        fadeOut * 0.92
      );
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_league_master') {
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - 0.06 - rIdx * 0.14) / (effect.duration * 0.74));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.85;
      ctx.strokeStyle = rIdx === 0 ? '#FACC15' : '#C084FC';
      ctx.lineWidth = 3 * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, 20 + easeOutCubic(rp) * 76, 0, Math.PI * 2);
      ctx.stroke();
    }

    const count = mobilePerf ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + t * 3.4;
      const dist = 30 + easeOutCubic(p) * 42;
      drawStarFlare(
        ctx,
        elephantX + Math.cos(ang) * dist,
        elephantY + Math.sin(ang) * dist * 0.85,
        (8 + (i % 2) * 3) * fadeOut,
        i % 2 === 0 ? '#FDE047' : '#E879F9',
        fadeOut * 0.95
      );
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_bp_prem_15') {
    if (t < 0.46) {
      const scanP = clamp01(t / 0.46);
      const scanY = elephantY - 42 + scanP * 84;
      ctx.globalAlpha = (1 - scanP * 0.3) * 0.95;
      const beamGrad = ctx.createLinearGradient(elephantX - 46, scanY, elephantX + 46, scanY);
      beamGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
      beamGrad.addColorStop(0.5, '#E0F2FE');
      beamGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = beamGrad;
      ctx.fillRect(elephantX - 46, scanY - 2.5, 92, 5);
    }

    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - 0.06 - rIdx * 0.14) / (effect.duration * 0.72));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.82;
      ctx.strokeStyle = rIdx === 0 ? '#22D3EE' : '#C084FC';
      ctx.lineWidth = 3 * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.ellipse(anchorX, anchorY, 18 + easeOutCubic(rp) * 56, 30 + easeOutCubic(rp) * 66, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = fadeOut * 0.85;
    for (let i = 0; i < 4; i++) {
      const sy = elephantY + (i - 1.5) * 14;
      const sx = elephantX - 18 - p * (34 + i * 12);
      ctx.strokeStyle = i % 2 === 0 ? '#22D3EE' : '#A855F7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 28, sy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_bp_prem_30' || effect.id === 'ea_shop_crimson_inferno') {
    const isCrimson = effect.id === 'ea_shop_crimson_inferno';
    if (t >= 0.2) {
      const impT = t - 0.2;
      const impDur = Math.max(0.2, effect.duration - 0.2);

      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const rp = clamp01((impT - rIdx * 0.1) / (impDur * 0.78));
        if (rp <= 0 || rp >= 1) continue;
        ctx.globalAlpha = (1 - rp) * 0.92;
        ctx.strokeStyle = isCrimson
          ? rIdx === 0
            ? '#EF4444'
            : '#FDE047'
          : rIdx === 0
            ? '#FDE047'
            : '#F97316';
        ctx.lineWidth = (4.2 - rIdx) * (1 - rp * 0.45);
        ctx.beginPath();
        ctx.ellipse(
          anchorX,
          anchorY,
          20 + easeOutCubic(rp) * 84,
          14 + easeOutCubic(rp) * 52,
          -0.25 + rIdx * 0.5,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      if (impT < 0.48) {
        const arcFade = clamp01(1 - impT / 0.48);
        ctx.globalAlpha = arcFade;
        for (let i = 0; i < 4; i++) {
          const ang = (Math.PI * 2 * i) / 4 + t * 2;
          const ex = elephantX + Math.cos(ang) * 44;
          const ey = elephantY + Math.sin(ang) * 44;
          ctx.strokeStyle = isCrimson
            ? i % 2 === 0
              ? '#FCA5A5'
              : '#FACC15'
            : i % 2 === 0
              ? '#FEF08A'
              : '#FB923C';
          ctx.lineWidth = 2.4;
          drawJaggedBolt(ctx, elephantX, elephantY, ex, ey, Math.floor(t * 24) + i * 7, 8, 4);
          ctx.stroke();
        }
      }

      drawStarFlare(
        ctx,
        anchorX,
        anchorY,
        (1 - clamp01(impT / 0.45)) * 34,
        isCrimson ? '#FDE047' : '#FFFFFF',
        0.85
      );
    }

    ctx.restore();
    return;
  }

  if (effect.id === 'ea_shop_cosmic_rift') {
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rp = clamp01((t - 0.06 - rIdx * 0.1) / (effect.duration * 0.72));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.88;
      ctx.strokeStyle = rIdx === 0 ? '#A855F7' : rIdx === 1 ? '#22D3EE' : '#EC4899';
      ctx.lineWidth = (3.6 - rIdx * 0.6) * (1 - rp * 0.45);
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, 18 + easeOutCubic(rp) * 86, 0, Math.PI * 2);
      ctx.stroke();
    }

    const starCount = mobilePerf ? 5 : 8;
    for (let i = 0; i < starCount; i++) {
      const ang = time * 4.5 + (Math.PI * 2 * i) / starCount;
      const dist = 28 + easeOutCubic(p) * 46;
      drawStarFlare(
        ctx,
        elephantX + Math.cos(ang) * dist,
        elephantY + Math.sin(ang) * dist * 0.85,
        (8 + (i % 3) * 3) * fadeOut,
        i % 2 === 0 ? '#22D3EE' : '#E879F9',
        fadeOut * 0.95
      );
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_league_legend') {
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const rp = clamp01((t - 0.06 - rIdx * 0.1) / (effect.duration * 0.74));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.9;
      ctx.strokeStyle = rIdx === 0 ? '#F43F5E' : rIdx === 1 ? '#FDE047' : '#FFFFFF';
      ctx.lineWidth = (4 - rIdx * 0.7) * (1 - rp * 0.45);
      ctx.beginPath();
      ctx.arc(anchorX, anchorY, 22 + easeOutCubic(rp) * 90, 0, Math.PI * 2);
      ctx.stroke();
    }
    const flareCount = mobilePerf ? 4 : 6;
    for (let i = 0; i < flareCount; i++) {
      const ang = time * 4.2 + (Math.PI * 2 * i) / flareCount;
      const dist = 32 + easeOutCubic(p) * 40;
      drawStarFlare(
        ctx,
        elephantX + Math.cos(ang) * dist,
        elephantY + Math.sin(ang) * dist * 0.85,
        (10 + (i % 2) * 4) * fadeOut,
        i % 2 === 0 ? '#FDE047' : '#FB7185',
        fadeOut * 0.96
      );
    }
    ctx.restore();
    return;
  }

  // ea_bp_prem_47 | ea_trophy_legend | ea_trophy_eternal
  const isTrophy = effect.id === 'ea_trophy_legend' || effect.id === 'ea_trophy_eternal';
  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const rp = clamp01((t - 0.08 - rIdx * 0.11) / (effect.duration * 0.74));
    if (rp <= 0 || rp >= 1) continue;
    ctx.globalAlpha = (1 - rp) * 0.88;
    ctx.strokeStyle = isTrophy
      ? rIdx === 0
        ? '#FDE047'
        : rIdx === 1
          ? '#22D3EE'
          : '#34D399'
      : rIdx === 0
        ? '#FDE047'
        : rIdx === 1
          ? '#F43F5E'
          : '#38BDF8';
    ctx.lineWidth = (4 - rIdx * 0.7) * (1 - rp * 0.45);
    ctx.beginPath();
    ctx.ellipse(
      anchorX,
      anchorY,
      20 + easeOutCubic(rp) * 92,
      28 + easeOutCubic(rp) * 86,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
  }

  const flareCount = mobilePerf ? 3 : 5;
  for (let i = 0; i < flareCount; i++) {
    const ang = time * 4 + (Math.PI * 2 * i) / flareCount;
    const dist = 34 + easeOutCubic(p) * 34;
    const fx = elephantX + Math.cos(ang) * dist;
    const fy = elephantY + Math.sin(ang) * dist * 0.82;
    drawStarFlare(
      ctx,
      fx,
      fy,
      (9 + (i % 2) * 4) * fadeOut,
      i % 2 === 0 ? '#FDE047' : '#38BDF8',
      fadeOut * 0.95
    );
  }

  if (t < 0.72) {
    const rayFade = clamp01(1 - t / 0.72);
    ctx.globalAlpha = rayFade * 0.82;
    for (let i = 0; i < 6; i++) {
      const sy = elephantY + (i - 2.5) * 14;
      const sx = elephantX - 16 - p * (38 + (i % 3) * 14);
      ctx.strokeStyle = i % 3 === 0 ? '#FDE047' : i % 3 === 1 ? '#F43F5E' : '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 34, sy);
      ctx.stroke();
    }
  }

  ctx.restore();
}
