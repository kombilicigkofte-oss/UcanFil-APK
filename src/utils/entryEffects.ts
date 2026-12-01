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
    // Cyber teleport materialize: horizontal compression decompresses into crisp pop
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
      glowAlpha: Math.max(0, 1 - p * 1.15) * 0.52,
      flashTint: 'rgba(34, 211, 238, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.26) * 0.16,
    };
  }

  if (effect.id === 'ea_bp_prem_30') {
    // Meteor dive & impact punch: hides briefly in fireball, then explosive pop at 0.2s
    if (t < 0.2) {
      const pre = clamp01(t / 0.2);
      return {
        scaleX: 0.4 + 0.25 * pre,
        scaleY: 0.4 + 0.25 * pre,
        alpha: 0.25 + 0.55 * pre,
        glowColor: '#F97316',
        glowRadius: 52,
        glowAlpha: 0.75,
        flashTint: 'rgba(251, 146, 60, 1)',
        flashAlpha: 0.08,
      };
    }
    const post = easeOutBack(clamp01((t - 0.2) / 0.28));
    const impactFade = Math.max(0, 1 - (t - 0.2) / 0.35);
    return {
      scaleX: 0.65 + 0.35 * post,
      scaleY: 0.65 + 0.35 * post,
      alpha: 1,
      glowColor: '#FACC15',
      glowRadius: 54 * (1 - p * 0.35),
      glowAlpha: Math.max(0, 1 - p) * 0.62,
      flashTint: 'rgba(253, 224, 71, 1)',
      flashAlpha: impactFade * 0.24,
    };
  }

  if (effect.id === 'ea_bp_prem_47' || effect.id === 'ea_trophy_legend') {
    const isTrophy = effect.id === 'ea_trophy_legend';
    const emerge = easeOutBack(clamp01((t - 0.06) / 0.36));
    const scale = 0.3 + 0.7 * emerge;
    return {
      scaleX: scale,
      scaleY: scale,
      alpha: clamp01((t - 0.03) / 0.22),
      glowColor: isTrophy
        ? t % 0.18 < 0.09 ? '#FACC15' : '#F43F5E'
        : t % 0.18 < 0.09 ? '#FACC15' : '#38BDF8',
      glowRadius: 58,
      glowAlpha: Math.max(0, 1 - p * 0.95) * 0.64,
      flashTint: isTrophy ? 'rgba(250, 204, 21, 1)' : 'rgba(244, 63, 94, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.34) * 0.22,
    };
  }

  if (effect.id === 'ea_league_diamond') {
    const mat = clamp01(t / 0.32);
    const bounce = easeOutBack(mat);
    return {
      scaleX: 0.4 + 0.6 * bounce,
      scaleY: 1.18 - 0.18 * bounce,
      alpha: clamp01(mat * 1.25),
      glowColor: '#38BDF8',
      glowRadius: 50,
      glowAlpha: Math.max(0, 1 - p * 1.1) * 0.56,
      flashTint: 'rgba(224, 242, 254, 1)',
      flashAlpha: Math.max(0, 1 - t / 0.28) * 0.18,
    };
  }

  if (effect.id === 'ea_plasma_thunder') {
    const pop = easeOutBack(clamp01(t / 0.28));
    return {
      scaleX: 0.55 + 0.45 * pop,
      scaleY: 0.55 + 0.45 * pop,
      alpha: 1,
      glowColor: '#38BDF8',
      glowRadius: 48,
      glowAlpha: Math.max(0, 1 - p) * 0.58,
      flashTint: 'rgba(186, 230, 253, 1)',
      flashAlpha: (t < 0.08 || (t > 0.14 && t < 0.2)) ? 0.22 : 0,
    };
  }

  // ea_cloud_burst
  const pop = easeOutBack(clamp01(t / 0.32));
  return {
    scaleX: 0.6 + 0.4 * pop,
    scaleY: 0.6 + 0.4 * pop,
    alpha: clamp01(t / 0.16 + 0.25),
    glowColor: '#FACC15',
    glowRadius: 44,
    glowAlpha: Math.max(0, 1 - p) * 0.45,
    flashTint: null,
    flashAlpha: 0,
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
    // Crisp wind cushion halo behind elephant
    const expand = easeOutCubic(p);
    ctx.globalAlpha = (1 - p) * 0.45;
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.5 * (1 - p * 0.6);
    ctx.beginPath();
    ctx.ellipse(anchorX - 8, anchorY, 16 + expand * 34, 24 + expand * 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_cloud_burst') {
    // Golden cyclone vortex behind elephant
    const open = easeOutBack(clamp01(t / 0.28));
    const swirlR = (26 + p * 44) * Math.max(0.4, open);
    ctx.translate(anchorX - 10, anchorY);
    ctx.rotate(t * 7.5);
    ctx.globalAlpha = fadeOut * 0.82;

    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, swirlR);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
    grad.addColorStop(0.6, 'rgba(52, 211, 153, 0.22)');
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
    // Dark storm aura + swirling electric vortex behind elephant
    const pulse = 1 + Math.sin(t * 28) * 0.08;
    const r = (44 + easeOutCubic(p) * 32) * pulse;
    const grad = ctx.createRadialGradient(anchorX, anchorY, 4, anchorX, anchorY, r);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.48)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.55)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner spinning plasma ring
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(anchorX, anchorY, 24 + p * 38, t * 8, t * 8 + Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_bp_prem_15' || effect.id === 'ea_league_diamond') {
    const isDiamond = effect.id === 'ea_league_diamond';
    // CYBER TELEPORTATION PORTAL: Vertical glowing warp gate + twin counter-rotating HUD rings
    const openFrac = clamp01(t / 0.22);
    const closeFrac = clamp01((effect.duration - t) / 0.34);
    const gateScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));
    const rx = 28 * gateScale;
    const ry = 62 * gateScale;

    ctx.translate(anchorX - 18, anchorY);

    // Neon portal core glow
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, Math.max(8, ry * 1.25));
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.94)');
    grad.addColorStop(0.35, isDiamond ? 'rgba(56, 189, 248, 0.72)' : 'rgba(34, 211, 238, 0.62)');
    grad.addColorStop(0.75, isDiamond ? 'rgba(14, 165, 233, 0.4)' : 'rgba(168, 85, 247, 0.35)');
    grad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 1.45, ry * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Portal elliptical rim
    ctx.strokeStyle = isDiamond ? '#E0F2FE' : '#22D3EE';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
    ctx.stroke();

    // Segmented rotating cyber HUD rings around elephant
    ctx.save();
    ctx.rotate(t * 5.2);
    ctx.strokeStyle = isDiamond ? '#38BDF8' : '#A855F7';
    ctx.lineWidth = 2.4;
    for (let s = 0; s < 4; s++) {
      const sa = (Math.PI * 0.5) * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(4, rx * 1.28), Math.max(4, ry * 0.85), 0, sa, sa + Math.PI * 0.32);
      ctx.stroke();
    }
    ctx.restore();

    // Outer hexagonal tech ring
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

  if (effect.id === 'ea_bp_prem_30') {
    // LEGENDARY METEOR ENTRY: Descending blazing comet -> fiery magma impact corona
    if (t < 0.24) {
      const dive = easeOutCubic(t / 0.24);
      const mx = anchorX - (1 - dive) * 180;
      const my = anchorY - (1 - dive) * 195;

      // Blazing comet plasma tail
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

      // Meteor incandescent core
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

  // ea_bp_prem_47: EMPEROR COSMIC PORTAL EXIT (Mythic)
  const openFrac = clamp01(t / 0.26);
  const closeFrac = clamp01((effect.duration - t) / 0.38);
  const riftScale = Math.min(easeOutBack(openFrac), easeOutCubic(closeFrac));

  // Vertical imperial celestial light pillar behind elephant
  if (t < 0.75) {
    const pillarFade = clamp01(1 - t / 0.75) * clamp01(t / 0.12);
    const pillarW = 46 * (1 - p * 0.45);
    const pillarGrad = ctx.createLinearGradient(anchorX - pillarW, 0, anchorX + pillarW, 0);
    pillarGrad.addColorStop(0, 'rgba(244, 63, 94, 0)');
    pillarGrad.addColorStop(0.5, 'rgba(253, 224, 71, 0.55)');
    pillarGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.globalAlpha = pillarFade;
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(anchorX - pillarW, 0, pillarW * 2, 540);
  }

  ctx.translate(anchorX - 16, anchorY);
  ctx.globalAlpha = fadeOut;

  // Deep crimson-indigo cosmic rift nebula core
  const riftGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, Math.max(10, 82 * riftScale));
  riftGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  riftGrad.addColorStop(0.28, 'rgba(250, 204, 21, 0.75)');
  riftGrad.addColorStop(0.62, 'rgba(244, 63, 94, 0.48)');
  riftGrad.addColorStop(0.88, 'rgba(56, 189, 248, 0.28)');
  riftGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = riftGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44 * riftScale, 82 * riftScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Counter-spinning imperial rune spokes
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

  // Outer prismatic elliptical dimensional frame
  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(3, 34 * riftScale), Math.max(3, 70 * riftScale), 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, Math.max(3, 25 * riftScale), Math.max(3, 56 * riftScale), Math.sin(time * 2) * 0.1, 0, Math.PI * 2);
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
    // Crisp aerodynamic slipstream ribbons trailing off the elephant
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

  if (effect.id === 'ea_cloud_burst') {
    // Expanding golden + emerald wind rings and spiral ribbons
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

    // Wind-speed ribbons flying backward past elephant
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
    // Triple jagged sky-to-elephant lightning strikes during first 0.42s
    if (t < 0.45) {
      const boltFade = clamp01(1 - t / 0.45);
      ctx.globalAlpha = boltFade;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const targets = [
        { sx: elephantX - 48, sy: 0, ex: elephantX, ey: elephantY },
        { sx: elephantX + 35, sy: 0, ex: elephantX + 6, ey: elephantY - 4 },
        { sx: anchorX - 75, sy: anchorY - 120, ex: anchorX + 20, ey: anchorY + 26 },
      ];
      targets.forEach((b, idx) => {
        ctx.strokeStyle = idx === 0 ? '#E0F2FE' : '#38BDF8';
        ctx.lineWidth = idx === 0 ? 4.2 : 2.6;
        drawJaggedBolt(ctx, b.sx, b.sy, b.ex, b.ey, Math.floor(t * 30) + idx * 5, 14, 7);
        ctx.stroke();
      });
    }

    // Expanding electric torus rings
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

  if (effect.id === 'ea_bp_prem_15' || effect.id === 'ea_league_diamond') {
    const isDiamond = effect.id === 'ea_league_diamond';
    // Vertical laser holographic materialize scanline across the elephant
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

    // Dual expanding cyber/diamond shock rings
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      const rp = clamp01((t - 0.06 - rIdx * 0.14) / (effect.duration * 0.72));
      if (rp <= 0 || rp >= 1) continue;
      ctx.globalAlpha = (1 - rp) * 0.82;
      ctx.strokeStyle = isDiamond
        ? rIdx === 0 ? '#E0F2FE' : '#38BDF8'
        : rIdx === 0 ? '#22D3EE' : '#C084FC';
      ctx.lineWidth = 3 * (1 - rp * 0.5);
      ctx.beginPath();
      ctx.ellipse(anchorX, anchorY, 18 + easeOutCubic(rp) * 56, 30 + easeOutCubic(rp) * 66, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crisp neon dash streaks shooting forward with elephant
    ctx.globalAlpha = fadeOut * 0.85;
    for (let i = 0; i < 4; i++) {
      const sy = elephantY + (i - 1.5) * 14;
      const sx = elephantX - 18 - p * (34 + i * 12);
      ctx.strokeStyle = isDiamond
        ? i % 2 === 0 ? '#E0F2FE' : '#38BDF8'
        : i % 2 === 0 ? '#22D3EE' : '#A855F7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 28, sy);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (effect.id === 'ea_bp_prem_30') {
    // Fiery meteor shockwaves & lightning crown after impact (t >= 0.2s)
    if (t >= 0.2) {
      const impT = t - 0.2;
      const impDur = Math.max(0.2, effect.duration - 0.2);

      // Twin tilted fiery shockwaves
      for (let rIdx = 0; rIdx < 2; rIdx++) {
        const rp = clamp01((impT - rIdx * 0.1) / (impDur * 0.78));
        if (rp <= 0 || rp >= 1) continue;
        ctx.globalAlpha = (1 - rp) * 0.9;
        ctx.strokeStyle = rIdx === 0 ? '#FDE047' : '#F97316';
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

      // Crackling golden lightning crown arcs around elephant
      if (impT < 0.48) {
        const arcFade = clamp01(1 - impT / 0.48);
        ctx.globalAlpha = arcFade;
        for (let i = 0; i < 4; i++) {
          const ang = (Math.PI * 2 * i) / 4 + t * 2;
          const ex = elephantX + Math.cos(ang) * 44;
          const ey = elephantY + Math.sin(ang) * 44;
          ctx.strokeStyle = i % 2 === 0 ? '#FEF08A' : '#FB923C';
          ctx.lineWidth = 2.4;
          drawJaggedBolt(ctx, elephantX, elephantY, ex, ey, Math.floor(t * 24) + i * 7, 8, 4);
          ctx.stroke();
        }
      }

      // Star flare at impact center
      drawStarFlare(ctx, anchorX, anchorY, (1 - clamp01(impT / 0.45)) * 34, '#FFFFFF', 0.85);
    }

    ctx.restore();
    return;
  }

  // ea_bp_prem_47: EMPEROR PORTAL FRONT SPECTACLE
  // 1. Expanding dual prismatic cosmic shockwaves
  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const rp = clamp01((t - 0.08 - rIdx * 0.11) / (effect.duration * 0.74));
    if (rp <= 0 || rp >= 1) continue;
    ctx.globalAlpha = (1 - rp) * 0.88;
    ctx.strokeStyle = rIdx === 0 ? '#FDE047' : rIdx === 1 ? '#F43F5E' : '#38BDF8';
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

  // 2. Orbiting golden imperial star flares around the emerging elephant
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

  // 3. Radiant front speed-rays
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
