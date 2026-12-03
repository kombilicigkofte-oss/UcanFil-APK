import { COSMETIC_BY_ID } from '../data/cosmetics';
import {
  BODY_TYPE_CONFIGS,
  BodyType,
  BossProjectile,
  BossState,
  Cloud,
  CosmeticCrate,
  CosmeticItem,
  DynamicWeatherType,
  ELEPHANT_RADIUS,
  ElephantState,
  EntryEffectState,
  EquippedCosmetics,
  FinishGate,
  FloatingText,
  GROUND_HEIGHT,
  LeveledPlayVisualState,
  Particle,
  PeanutBonus,
  PipePair,
  PlayerBolt,
  SkyAnchorRing,
  StormCloudHazard,
  ThermalBarrierGate,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../types/game';
import {
  drawEntryEffectBack,
  drawEntryEffectFront,
  getEntryElephantTransform,
} from './entryEffects';

interface RenderSceneParams {
  ctx: CanvasRenderingContext2D;
  elephant: ElephantState;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
  hasShield: boolean;
  pipes: PipePair[];
  peanuts: PeanutBonus[];
  crates: CosmeticCrate[];
  finishGate?: FinishGate | null;
  boss?: BossState | null;
  bossProjectiles?: BossProjectile[];
  playerBolts?: PlayerBolt[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  clouds: Cloud[];
  groundOffset: number;
  bgOffset: number;
  score: number;
  biomeScoreOverride?: number;
  biomeIndexOverride?: number | null;
  biomeIdOverride?: string | null;
  time: number;
  flashAlpha: number;
  mobilePerf?: boolean;
  entryEffect?: EntryEffectState | null;
  weatherPhase?: DynamicWeatherType;
  leveledPlayVisuals?: LeveledPlayVisualState | null;
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.min(255, Math.max(0, ((num >> 16) & 0xff) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

interface PipeSpritePair {
  body: HTMLCanvasElement;
  cap: HTMLCanvasElement;
}

const skyBackdropCache = new Map<string, HTMLCanvasElement>();
const groundTileCache = new Map<string, HTMLCanvasElement>();
const pipeSpriteCache = new Map<string, PipeSpritePair>();

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function getSkyBackdropCanvas(biome: BiomeTheme, playableHeight: number): HTMLCanvasElement | null {
  const key = `${biome.id}:${playableHeight}`;
  const cached = skyBackdropCache.get(key);
  if (cached) return cached;

  const canvas = createOffscreenCanvas(WORLD_WIDTH, playableHeight);
  if (!canvas) return null;
  const c = canvas.getContext('2d');
  if (!c) return null;

  const skyGrad = c.createLinearGradient(0, 0, 0, playableHeight);
  skyGrad.addColorStop(0, biome.skyTop);
  skyGrad.addColorStop(0.55, biome.skyMid);
  skyGrad.addColorStop(0.9, biome.skyBottom);
  skyGrad.addColorStop(1, adjustHex(biome.skyBottom, biome.isNight ? 10 : 18));
  c.fillStyle = skyGrad;
  c.fillRect(0, 0, WORLD_WIDTH, playableHeight);

  // Horizon atmospheric haze glow
  const hazeGrad = c.createLinearGradient(0, playableHeight * 0.56, 0, playableHeight);
  hazeGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hazeGrad.addColorStop(1, biome.isNight ? 'rgba(148, 163, 184, 0.14)' : 'rgba(255, 255, 255, 0.24)');
  c.fillStyle = hazeGrad;
  c.fillRect(0, playableHeight * 0.56, WORLD_WIDTH, playableHeight * 0.44);

  // Subtle baked aurora ribbons for night/aurora biomes (works great on mobile with 0 cost!)
  if (biome.hasAurora) {
    c.save();
    for (let band = 0; band < 2; band++) {
      const aGrad = c.createLinearGradient(0, 26 + band * 24, 0, 148 + band * 24);
      aGrad.addColorStop(0, 'rgba(0,0,0,0)');
      aGrad.addColorStop(0.5, band === 0 ? biome.auroraColors[0] : biome.auroraColors[1]);
      aGrad.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.22;
      c.fillStyle = aGrad;
      c.beginPath();
      c.moveTo(0, 96 + band * 22);
      for (let x = 0; x <= WORLD_WIDTH; x += 48) {
        const y = 66 + band * 22 + Math.sin(x * 0.0085 + band * 1.4) * 18;
        c.lineTo(x, y);
      }
      c.lineTo(WORLD_WIDTH, 164 + band * 20);
      c.lineTo(0, 164 + band * 20);
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  // Baked night starfield so mobile night skies look crisp without per-frame loops
  if (biome.isNight) {
    const count = biome.id === 'cosmic_galaxy' ? 52 : 28;
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < count; i++) {
      const sx = (i * 137 + 29) % WORLD_WIDTH;
      const sy = ((i * 73 + 17) % (playableHeight * 0.62)) + 14;
      c.globalAlpha = biome.id === 'volcanic_inferno' ? 0.32 : i % 3 === 0 ? 0.85 : 0.48;
      c.beginPath();
      c.arc(sx, sy, i % 5 === 0 ? 1.8 : 1.05, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  skyBackdropCache.set(key, canvas);
  return canvas;
}

function getPipeSprites(
  biome: BiomeTheme,
  pipeWidth: number,
  capWidth: number,
  capHeight: number
): PipeSpritePair | null {
  const pw = Math.max(24, Math.round(pipeWidth));
  const cw = Math.max(32, Math.round(capWidth));
  const ch = Math.max(16, Math.round(capHeight));
  const key = `${biome.id}:${pw}:${cw}:${ch}`;
  const cached = pipeSpriteCache.get(key);
  if (cached) return cached;

  const bodyH = 64;
  const bodyCanvas = createOffscreenCanvas(pw, bodyH);
  const capCanvas = createOffscreenCanvas(cw, ch);
  if (!bodyCanvas || !capCanvas) return null;

  const bc = bodyCanvas.getContext('2d');
  const cc = capCanvas.getContext('2d');
  if (!bc || !cc) return null;

  // 1. Cylindrical shaded Pipe Body Sprite
  const bodyGrad = bc.createLinearGradient(0, 0, pw, 0);
  bodyGrad.addColorStop(0, adjustHex(biome.pipeDark, -10));
  bodyGrad.addColorStop(0.14, biome.pipeMid);
  bodyGrad.addColorStop(0.28, biome.pipeLight);
  bodyGrad.addColorStop(0.42, adjustHex(biome.pipeCapHighlight, -8));
  bodyGrad.addColorStop(0.62, biome.pipeMid);
  bodyGrad.addColorStop(0.88, biome.pipeDark);
  bodyGrad.addColorStop(1, adjustHex(biome.pipeDark, -18));
  bc.fillStyle = bodyGrad;
  bc.fillRect(0, 0, pw, bodyH);

  // Specular highlight strip + warm right rim bounce light
  bc.fillStyle = 'rgba(255, 255, 255, 0.28)';
  bc.fillRect(Math.round(pw * 0.24), 0, Math.max(3, Math.round(pw * 0.08)), bodyH);
  bc.fillStyle = 'rgba(255, 255, 255, 0.14)';
  bc.fillRect(Math.round(pw * 0.35), 0, 2, bodyH);
  bc.fillStyle = 'rgba(255, 255, 255, 0.1)';
  bc.fillRect(pw - 6, 0, 2, bodyH);

  if (biome.pipeTrim) {
    bc.fillStyle = 'rgba(15, 23, 42, 0.25)';
    bc.fillRect(10, 0, 6, bodyH);
    bc.fillStyle = biome.pipeTrim;
    bc.fillRect(11, 0, 4, bodyH);
  }

  // Crisp wall outlines
  bc.fillStyle = '#0F172A';
  bc.fillRect(0, 0, 2.5, bodyH);
  bc.fillRect(pw - 2.5, 0, 2.5, bodyH);

  // 2. Rounded Beveled Pipe Cap Sprite with Rivets
  const r = Math.min(5, cw / 2, ch / 2);
  const capGrad = cc.createLinearGradient(0, 0, cw, 0);
  capGrad.addColorStop(0, adjustHex(biome.pipeDark, -10));
  capGrad.addColorStop(0.14, biome.pipeMid);
  capGrad.addColorStop(0.28, biome.pipeCapHighlight);
  capGrad.addColorStop(0.45, biome.pipeLight);
  capGrad.addColorStop(0.66, biome.pipeMid);
  capGrad.addColorStop(0.88, biome.pipeDark);
  capGrad.addColorStop(1, adjustHex(biome.pipeDark, -18));

  cc.save();
  cc.beginPath();
  if (typeof cc.roundRect === 'function') {
    cc.roundRect(1.25, 1.25, cw - 2.5, ch - 2.5, r);
  } else {
    cc.rect(1.25, 1.25, cw - 2.5, ch - 2.5);
  }
  cc.fillStyle = capGrad;
  cc.fill();
  cc.clip();

  // Gloss specular pillar on cap
  cc.fillStyle = 'rgba(255, 255, 255, 0.34)';
  cc.fillRect(Math.round(cw * 0.22), 0, Math.max(4, Math.round(cw * 0.09)), ch);
  // Top bevel bright edge & bottom bevel shadow
  cc.fillStyle = 'rgba(255, 255, 255, 0.28)';
  cc.fillRect(2, 2, cw - 4, 3);
  cc.fillStyle = 'rgba(2, 6, 23, 0.22)';
  cc.fillRect(2, ch - 5, cw - 4, 3);

  if (biome.pipeTrim) {
    cc.fillStyle = 'rgba(15, 23, 42, 0.28)';
    cc.fillRect(4, Math.round(ch * 0.5 - 3), cw - 8, 6);
    cc.fillStyle = biome.pipeTrim;
    cc.fillRect(4, Math.round(ch * 0.5 - 2), cw - 8, 4);
  }

  // Twin metallic rivets on cap ends
  for (const rx of [9, cw - 9]) {
    cc.fillStyle = 'rgba(15, 23, 42, 0.5)';
    cc.beginPath();
    cc.arc(rx, ch * 0.5 + 0.6, 2.3, 0, Math.PI * 2);
    cc.fill();
    cc.fillStyle = 'rgba(255, 255, 255, 0.55)';
    cc.beginPath();
    cc.arc(rx - 0.4, ch * 0.5 - 0.3, 1.5, 0, Math.PI * 2);
    cc.fill();
  }
  cc.restore();

  cc.strokeStyle = '#0F172A';
  cc.lineWidth = 2.5;
  cc.lineJoin = 'round';
  cc.beginPath();
  if (typeof cc.roundRect === 'function') {
    cc.roundRect(1.25, 1.25, cw - 2.5, ch - 2.5, r);
  } else {
    cc.rect(1.25, 1.25, cw - 2.5, ch - 2.5);
  }
  cc.stroke();

  const pair = { body: bodyCanvas, cap: capCanvas };
  pipeSpriteCache.set(key, pair);
  return pair;
}

const GROUND_TILE_W = 112;

function getGroundTileCanvas(biome: BiomeTheme): HTMLCanvasElement | null {
  const cached = groundTileCache.get(biome.id);
  if (cached) return cached;

  const canvas = createOffscreenCanvas(GROUND_TILE_W, GROUND_HEIGHT);
  if (!canvas) return null;
  const c = canvas.getContext('2d');
  if (!c) return null;

  // Turf band with subtle vertical highlight
  const turfGrad = c.createLinearGradient(0, 0, 0, 18);
  turfGrad.addColorStop(0, adjustHex(biome.groundTop, 18));
  turfGrad.addColorStop(0.55, biome.groundTop);
  turfGrad.addColorStop(1, adjustHex(biome.groundTop, -18));
  c.fillStyle = turfGrad;
  c.fillRect(0, 0, GROUND_TILE_W, 18);

  // Seamless repeating stripes (pattern period = 56 -> tiles cleanly inside 112)
  c.save();
  c.beginPath();
  c.rect(0, 0, GROUND_TILE_W, 17);
  c.clip();
  c.fillStyle = biome.groundStripe;
  const stripeW = 28;
  for (let x = -stripeW * 2; x < GROUND_TILE_W + stripeW * 2; x += stripeW * 2) {
    if (biome.groundStripeStyle === 'grid') {
      c.fillRect(x + 4, 3, stripeW - 4, 10);
    } else if (biome.groundStripeStyle === 'crystal') {
      c.beginPath();
      c.moveTo(x, 17);
      c.lineTo(x + stripeW * 0.5, 1);
      c.lineTo(x + stripeW, 17);
      c.closePath();
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(x, 17);
      c.lineTo(x + 12, 0);
      c.lineTo(x + 12 + stripeW, 0);
      c.lineTo(x + stripeW, 17);
      c.closePath();
      c.fill();
    }
  }
  c.restore();

  // Crisp sunlit top highlight + turf bottom divider
  c.fillStyle = 'rgba(255, 255, 255, 0.28)';
  c.fillRect(0, 2, GROUND_TILE_W, 2.5);
  c.fillStyle = '#0F172A';
  c.fillRect(0, 0, GROUND_TILE_W, 3);
  c.fillRect(0, 16, GROUND_TILE_W, 2);

  // Earth strata gradient
  const earthGrad = c.createLinearGradient(0, 18, 0, GROUND_HEIGHT);
  earthGrad.addColorStop(0, biome.earthTop);
  earthGrad.addColorStop(0.32, biome.earthMid);
  earthGrad.addColorStop(1, biome.earthBottom);
  c.fillStyle = earthGrad;
  c.fillRect(0, 18, GROUND_TILE_W, GROUND_HEIGHT - 18);

  // Cast shadow under turf overhang + mid soil strata ridge
  c.fillStyle = 'rgba(2, 6, 23, 0.22)';
  c.fillRect(0, 18, GROUND_TILE_W, 5);
  c.fillStyle = 'rgba(2, 6, 23, 0.12)';
  c.fillRect(0, 44, GROUND_TILE_W, 2);

  // Textured dual-tone pebbles
  c.fillStyle = biome.pebbleColor;
  c.beginPath();
  c.ellipse(22, 34, 8, 3.6, 0.12, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(76, 52, 6.5, 3, -0.18, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.ellipse(50, 62, 4.5, 2.2, 0.08, 0, Math.PI * 2);
  c.fill();

  groundTileCache.set(biome.id, canvas);
  return canvas;
}

export interface BiomeTheme {
  id: string;
  name: string;
  badgeColor: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  celestialStyle: 'sun' | 'sunset' | 'crescent' | 'arctic' | 'volcanic' | 'cyber' | 'cosmic';
  sunColor: string;
  sunGlow: string;
  cloudTint: string;
  cloudOpacityMult: number;
  hillFar: string;
  hillNear: string;
  sceneryStyle: 'acacia' | 'sakura' | 'pine' | 'volcano' | 'cyber' | 'crystal';
  sceneryPrimary: string;
  sceneryAccent: string;
  ambientStyle: 'none' | 'dust' | 'sakura' | 'snow' | 'embers' | 'sparks' | 'cosmic';
  isNight: boolean;
  hasAurora: boolean;
  auroraColors: [string, string];
  pipeDark: string;
  pipeMid: string;
  pipeLight: string;
  pipeCapHighlight: string;
  pipeTrim: string | null;
  groundTop: string;
  groundStripe: string;
  groundStripeStyle: 'slanted' | 'grid' | 'cracks' | 'crystal';
  earthTop: string;
  earthMid: string;
  earthBottom: string;
  pebbleColor: string;
}

export const BIOME_THEMES: BiomeTheme[] = [
  {
    id: 'savanna_day',
    name: 'Savan Sabahı',
    badgeColor: '#38BDF8',
    skyTop: '#0284C7',
    skyMid: '#7DD3FC',
    skyBottom: '#FEF3C7',
    celestialStyle: 'sun',
    sunColor: '#FEF08A',
    sunGlow: 'rgba(254, 240, 138, 0.34)',
    cloudTint: '255, 255, 255',
    cloudOpacityMult: 1,
    hillFar: '#60A5FA',
    hillNear: '#2E7D32',
    sceneryStyle: 'acacia',
    sceneryPrimary: '#1B5E20',
    sceneryAccent: '#4ADE80',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#2DD4BF', '#A855F7'],
    pipeDark: '#14532D',
    pipeMid: '#22C55E',
    pipeLight: '#4ADE80',
    pipeCapHighlight: '#86EFAC',
    pipeTrim: null,
    groundTop: '#4ADE80',
    groundStripe: '#16A34A',
    groundStripeStyle: 'slanted',
    earthTop: '#D97706',
    earthMid: '#B45309',
    earthBottom: '#78350F',
    pebbleColor: 'rgba(254, 243, 199, 0.16)',
  },
  {
    id: 'emerald_rainforest',
    name: 'Zümrüt Orman',
    badgeColor: '#10B981',
    skyTop: '#064E3B',
    skyMid: '#059669',
    skyBottom: '#A7F3D0',
    celestialStyle: 'sun',
    sunColor: '#ECFDF5',
    sunGlow: 'rgba(52, 211, 153, 0.35)',
    cloudTint: '209, 250, 229',
    cloudOpacityMult: 0.9,
    hillFar: '#047857',
    hillNear: '#065F46',
    sceneryStyle: 'acacia',
    sceneryPrimary: '#022C22',
    sceneryAccent: '#34D399',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#34D399', '#2DD4BF'],
    pipeDark: '#064E3B',
    pipeMid: '#10B981',
    pipeLight: '#34D399',
    pipeCapHighlight: '#A7F3D0',
    pipeTrim: '#6EE7B7',
    groundTop: '#10B981',
    groundStripe: '#047857',
    groundStripeStyle: 'slanted',
    earthTop: '#78350F',
    earthMid: '#57280B',
    earthBottom: '#3B1A06',
    pebbleColor: 'rgba(167, 243, 208, 0.18)',
  },
  {
    id: 'golden_sunset',
    name: 'Altın Günbatımı',
    badgeColor: '#FB923C',
    skyTop: '#9A3412',
    skyMid: '#FB923C',
    skyBottom: '#FEF08A',
    celestialStyle: 'sunset',
    sunColor: '#FEF9C3',
    sunGlow: 'rgba(251, 146, 60, 0.42)',
    cloudTint: '254, 215, 170',
    cloudOpacityMult: 0.9,
    hillFar: '#B45309',
    hillNear: '#7C2D12',
    sceneryStyle: 'acacia',
    sceneryPrimary: '#431407',
    sceneryAccent: '#F59E0B',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#F59E0B', '#EF4444'],
    pipeDark: '#78350F',
    pipeMid: '#D97706',
    pipeLight: '#FBBF24',
    pipeCapHighlight: '#FDE68A',
    pipeTrim: '#FEF08A',
    groundTop: '#FBBF24',
    groundStripe: '#D97706',
    groundStripeStyle: 'slanted',
    earthTop: '#B45309',
    earthMid: '#92400E',
    earthBottom: '#451A03',
    pebbleColor: 'rgba(254, 215, 170, 0.20)',
  },
  {
    id: 'crimson_desert',
    name: 'Kızıl Çöl',
    badgeColor: '#F87171',
    skyTop: '#7F1D1D',
    skyMid: '#EA580C',
    skyBottom: '#FDBA74',
    celestialStyle: 'sunset',
    sunColor: '#FFEDD5',
    sunGlow: 'rgba(251, 146, 60, 0.45)',
    cloudTint: '254, 215, 170',
    cloudOpacityMult: 0.65,
    hillFar: '#C2410C',
    hillNear: '#9A3412',
    sceneryStyle: 'volcano',
    sceneryPrimary: '#7C2D12',
    sceneryAccent: '#FB923C',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#FB923C', '#F87171'],
    pipeDark: '#7C2D12',
    pipeMid: '#EA580C',
    pipeLight: '#FB923C',
    pipeCapHighlight: '#FED7AA',
    pipeTrim: '#FDE047',
    groundTop: '#FDBA74',
    groundStripe: '#C2410C',
    groundStripeStyle: 'cracks',
    earthTop: '#9A3412',
    earthMid: '#7C2D12',
    earthBottom: '#431407',
    pebbleColor: 'rgba(255, 237, 213, 0.20)',
  },
  {
    id: 'bamboo_valley',
    name: 'Bambu Vadisi',
    badgeColor: '#4ADE80',
    skyTop: '#0F766E',
    skyMid: '#2DD4BF',
    skyBottom: '#ECFCCB',
    celestialStyle: 'sun',
    sunColor: '#FEF9C3',
    sunGlow: 'rgba(163, 230, 53, 0.34)',
    cloudTint: '236, 253, 245',
    cloudOpacityMult: 0.88,
    hillFar: '#0D9488',
    hillNear: '#15803D',
    sceneryStyle: 'pine',
    sceneryPrimary: '#14532D',
    sceneryAccent: '#A3E635',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#4ADE80', '#2DD4BF'],
    pipeDark: '#365314',
    pipeMid: '#65A30D',
    pipeLight: '#A3E635',
    pipeCapHighlight: '#ECFCCB',
    pipeTrim: '#BEF264',
    groundTop: '#84CC16',
    groundStripe: '#4D7C0F',
    groundStripeStyle: 'slanted',
    earthTop: '#854D0E',
    earthMid: '#713F12',
    earthBottom: '#422006',
    pebbleColor: 'rgba(236, 252, 203, 0.20)',
  },
  {
    id: 'sakura_valley',
    name: 'Kiraz Çiçeği Vadisi',
    badgeColor: '#F472B6',
    skyTop: '#4C1D95',
    skyMid: '#DB2777',
    skyBottom: '#FBCFE8',
    celestialStyle: 'crescent',
    sunColor: '#FFF1F2',
    sunGlow: 'rgba(244, 114, 182, 0.35)',
    cloudTint: '253, 224, 239',
    cloudOpacityMult: 0.72,
    hillFar: '#7E22CE',
    hillNear: '#581C87',
    sceneryStyle: 'sakura',
    sceneryPrimary: '#3B0764',
    sceneryAccent: '#F9A8D4',
    ambientStyle: 'sakura',
    isNight: true,
    hasAurora: false,
    auroraColors: ['#F472B6', '#C084FC'],
    pipeDark: '#831843',
    pipeMid: '#DB2777',
    pipeLight: '#F472B6',
    pipeCapHighlight: '#FBCFE8',
    pipeTrim: '#FDF2F8',
    groundTop: '#F472B6',
    groundStripe: '#BE185D',
    groundStripeStyle: 'slanted',
    earthTop: '#6B21A8',
    earthMid: '#581C87',
    earthBottom: '#3B0764',
    pebbleColor: 'rgba(251, 207, 232, 0.20)',
  },
  {
    id: 'coral_reef',
    name: 'Mercan Ufukları',
    badgeColor: '#2DD4BF',
    skyTop: '#0369A1',
    skyMid: '#06B6D4',
    skyBottom: '#FECDD3',
    celestialStyle: 'sun',
    sunColor: '#FFF1F2',
    sunGlow: 'rgba(45, 212, 191, 0.38)',
    cloudTint: '224, 242, 254',
    cloudOpacityMult: 0.9,
    hillFar: '#0891B2',
    hillNear: '#0E7490',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#164E63',
    sceneryAccent: '#FB7185',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#2DD4BF', '#FB7185'],
    pipeDark: '#9F1239',
    pipeMid: '#FB7185',
    pipeLight: '#FDA4AF',
    pipeCapHighlight: '#FFE4E6',
    pipeTrim: '#2DD4BF',
    groundTop: '#2DD4BF',
    groundStripe: '#0F766E',
    groundStripeStyle: 'crystal',
    earthTop: '#0E7490',
    earthMid: '#155E75',
    earthBottom: '#083344',
    pebbleColor: 'rgba(254, 205, 211, 0.22)',
  },
  {
    id: 'autumn_woods',
    name: 'Sonbahar Korusu',
    badgeColor: '#F59E0B',
    skyTop: '#78350F',
    skyMid: '#D97706',
    skyBottom: '#FDE68A',
    celestialStyle: 'sunset',
    sunColor: '#FEF3C7',
    sunGlow: 'rgba(245, 158, 11, 0.38)',
    cloudTint: '254, 243, 199',
    cloudOpacityMult: 0.85,
    hillFar: '#92400E',
    hillNear: '#991B1B',
    sceneryStyle: 'sakura',
    sceneryPrimary: '#451A03',
    sceneryAccent: '#F97316',
    ambientStyle: 'sakura',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#F59E0B', '#DC2626'],
    pipeDark: '#7F1D1D',
    pipeMid: '#DC2626',
    pipeLight: '#F97316',
    pipeCapHighlight: '#FED7AA',
    pipeTrim: '#FACC15',
    groundTop: '#F59E0B',
    groundStripe: '#B45309',
    groundStripeStyle: 'slanted',
    earthTop: '#78350F',
    earthMid: '#451A03',
    earthBottom: '#291002',
    pebbleColor: 'rgba(253, 224, 71, 0.2)',
  },
  {
    id: 'lavender_steppe',
    name: 'Lavanta Bozkırı',
    badgeColor: '#A78BFA',
    skyTop: '#312E81',
    skyMid: '#7C3AED',
    skyBottom: '#DDD6FE',
    celestialStyle: 'crescent',
    sunColor: '#F5F3FF',
    sunGlow: 'rgba(167, 139, 250, 0.36)',
    cloudTint: '237, 233, 254',
    cloudOpacityMult: 0.85,
    hillFar: '#5B21B6',
    hillNear: '#4C1D95',
    sceneryStyle: 'acacia',
    sceneryPrimary: '#2E1065',
    sceneryAccent: '#C4B5FD',
    ambientStyle: 'cosmic',
    isNight: false,
    hasAurora: true,
    auroraColors: ['#A78BFA', '#F472B6'],
    pipeDark: '#4C1D95',
    pipeMid: '#8B5CF6',
    pipeLight: '#C4B5FD',
    pipeCapHighlight: '#EDE9FE',
    pipeTrim: '#FDE047',
    groundTop: '#A78BFA',
    groundStripe: '#6D28D9',
    groundStripeStyle: 'slanted',
    earthTop: '#5B21B6',
    earthMid: '#4C1D95',
    earthBottom: '#2E1065',
    pebbleColor: 'rgba(221, 214, 254, 0.2)',
  },
  {
    id: 'golden_temple',
    name: 'Altın Tapınak',
    badgeColor: '#FACC15',
    skyTop: '#1E293B',
    skyMid: '#854D0E',
    skyBottom: '#FEF08A',
    celestialStyle: 'sun',
    sunColor: '#FEF9C3',
    sunGlow: 'rgba(250, 204, 21, 0.42)',
    cloudTint: '254, 240, 138',
    cloudOpacityMult: 0.65,
    hillFar: '#713F12',
    hillNear: '#422006',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#292524',
    sceneryAccent: '#FACC15',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#FACC15', '#F59E0B'],
    pipeDark: '#713F12',
    pipeMid: '#CA8A04',
    pipeLight: '#FACC15',
    pipeCapHighlight: '#FEF9C3',
    pipeTrim: '#FFFFFF',
    groundTop: '#EAB308',
    groundStripe: '#854D0E',
    groundStripeStyle: 'grid',
    earthTop: '#713F12',
    earthMid: '#422006',
    earthBottom: '#1C1917',
    pebbleColor: 'rgba(254, 240, 138, 0.25)',
  },
  {
    id: 'frozen_glacier',
    name: 'Buzul Diyarı',
    badgeColor: '#67E8F9',
    skyTop: '#0F172A',
    skyMid: '#0284C7',
    skyBottom: '#E0F2FE',
    celestialStyle: 'arctic',
    sunColor: '#E0F2FE',
    sunGlow: 'rgba(103, 232, 249, 0.36)',
    cloudTint: '224, 242, 254',
    cloudOpacityMult: 0.85,
    hillFar: '#38BDF8',
    hillNear: '#0369A1',
    sceneryStyle: 'pine',
    sceneryPrimary: '#0C4A6E',
    sceneryAccent: '#F0F9FF',
    ambientStyle: 'snow',
    isNight: false,
    hasAurora: true,
    auroraColors: ['#22D3EE', '#A5F3FC'],
    pipeDark: '#0369A1',
    pipeMid: '#06B6D4',
    pipeLight: '#67E8F9',
    pipeCapHighlight: '#ECFEFF',
    pipeTrim: '#E0F2FE',
    groundTop: '#F0F9FF',
    groundStripe: '#7DD3FC',
    groundStripeStyle: 'slanted',
    earthTop: '#0284C7',
    earthMid: '#0369A1',
    earthBottom: '#082F49',
    pebbleColor: 'rgba(224, 242, 254, 0.25)',
  },
  {
    id: 'snowy_pine_forest',
    name: 'Karlı Çamlık',
    badgeColor: '#93C5FD',
    skyTop: '#1E3A8A',
    skyMid: '#3B82F6',
    skyBottom: '#DBEAFE',
    celestialStyle: 'arctic',
    sunColor: '#EFF6FF',
    sunGlow: 'rgba(147, 197, 253, 0.35)',
    cloudTint: '239, 246, 255',
    cloudOpacityMult: 0.9,
    hillFar: '#1D4ED8',
    hillNear: '#1E40AF',
    sceneryStyle: 'pine',
    sceneryPrimary: '#172554',
    sceneryAccent: '#FFFFFF',
    ambientStyle: 'snow',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#60A5FA', '#E0F2FE'],
    pipeDark: '#1E3A8A',
    pipeMid: '#2563EB',
    pipeLight: '#60A5FA',
    pipeCapHighlight: '#DBEAFE',
    pipeTrim: '#FFFFFF',
    groundTop: '#EFF6FF',
    groundStripe: '#93C5FD',
    groundStripeStyle: 'slanted',
    earthTop: '#1D4ED8',
    earthMid: '#1E3A8A',
    earthBottom: '#0F172A',
    pebbleColor: 'rgba(219, 234, 254, 0.24)',
  },
  {
    id: 'polar_night',
    name: 'Kutup Gecesi',
    badgeColor: '#34D399',
    skyTop: '#020617',
    skyMid: '#0F172A',
    skyBottom: '#134E4A',
    celestialStyle: 'crescent',
    sunColor: '#ECFDF5',
    sunGlow: 'rgba(52, 211, 153, 0.42)',
    cloudTint: '153, 246, 228',
    cloudOpacityMult: 0.35,
    hillFar: '#115E59',
    hillNear: '#0F172A',
    sceneryStyle: 'pine',
    sceneryPrimary: '#042F2E',
    sceneryAccent: '#5EEAD4',
    ambientStyle: 'snow',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#34D399', '#22D3EE'],
    pipeDark: '#0F172A',
    pipeMid: '#0D9488',
    pipeLight: '#2DD4BF',
    pipeCapHighlight: '#99F6E4',
    pipeTrim: '#34D399',
    groundTop: '#2DD4BF',
    groundStripe: '#0F766E',
    groundStripeStyle: 'crystal',
    earthTop: '#134E4A',
    earthMid: '#0F172A',
    earthBottom: '#020617',
    pebbleColor: 'rgba(94, 234, 212, 0.22)',
  },
  {
    id: 'crystal_cavern',
    name: 'Kristal Mağara',
    badgeColor: '#38BDF8',
    skyTop: '#090D24',
    skyMid: '#1E3A8A',
    skyBottom: '#0E7490',
    celestialStyle: 'cosmic',
    sunColor: '#BAE6FD',
    sunGlow: 'rgba(56, 189, 248, 0.38)',
    cloudTint: '125, 211, 252',
    cloudOpacityMult: 0.25,
    hillFar: '#1E293B',
    hillNear: '#0F172A',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#020617',
    sceneryAccent: '#38BDF8',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#38BDF8', '#818CF8'],
    pipeDark: '#1E3A8A',
    pipeMid: '#0284C7',
    pipeLight: '#38BDF8',
    pipeCapHighlight: '#E0F2FE',
    pipeTrim: '#7DD3FC',
    groundTop: '#38BDF8',
    groundStripe: '#0369A1',
    groundStripeStyle: 'crystal',
    earthTop: '#1E293B',
    earthMid: '#0F172A',
    earthBottom: '#020617',
    pebbleColor: 'rgba(125, 211, 252, 0.25)',
  },
  {
    id: 'misty_swamp',
    name: 'Sisli Bataklık',
    badgeColor: '#A3E635',
    skyTop: '#14532D',
    skyMid: '#365314',
    skyBottom: '#A3E635',
    celestialStyle: 'crescent',
    sunColor: '#ECFCCB',
    sunGlow: 'rgba(163, 230, 53, 0.35)',
    cloudTint: '217, 249, 157',
    cloudOpacityMult: 0.72,
    hillFar: '#3F6212',
    hillNear: '#1A2E05',
    sceneryStyle: 'acacia',
    sceneryPrimary: '#052E16',
    sceneryAccent: '#84CC16',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: false,
    auroraColors: ['#84CC16', '#10B981'],
    pipeDark: '#1A2E05',
    pipeMid: '#4D7C0F',
    pipeLight: '#84CC16',
    pipeCapHighlight: '#D9F99D',
    pipeTrim: '#BEF264',
    groundTop: '#65A30D',
    groundStripe: '#365314',
    groundStripeStyle: 'slanted',
    earthTop: '#365314',
    earthMid: '#1A2E05',
    earthBottom: '#090E02',
    pebbleColor: 'rgba(190, 242, 100, 0.22)',
  },
  {
    id: 'thunder_peak',
    name: 'Fırtına Tepesi',
    badgeColor: '#60A5FA',
    skyTop: '#0F172A',
    skyMid: '#334155',
    skyBottom: '#475569',
    celestialStyle: 'cyber',
    sunColor: '#93C5FD',
    sunGlow: 'rgba(56, 189, 248, 0.36)',
    cloudTint: '148, 163, 184',
    cloudOpacityMult: 0.8,
    hillFar: '#1E293B',
    hillNear: '#0F172A',
    sceneryStyle: 'volcano',
    sceneryPrimary: '#020617',
    sceneryAccent: '#38BDF8',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#38BDF8', '#FDE047'],
    pipeDark: '#1E293B',
    pipeMid: '#475569',
    pipeLight: '#94A3B8',
    pipeCapHighlight: '#E2E8F0',
    pipeTrim: '#38BDF8',
    groundTop: '#64748B',
    groundStripe: '#334155',
    groundStripeStyle: 'cracks',
    earthTop: '#334155',
    earthMid: '#1E293B',
    earthBottom: '#020617',
    pebbleColor: 'rgba(56, 189, 248, 0.22)',
  },
  {
    id: 'volcanic_inferno',
    name: 'Volkanik Cehennem',
    badgeColor: '#F97316',
    skyTop: '#180505',
    skyMid: '#7F1D1D',
    skyBottom: '#EA580C',
    celestialStyle: 'volcanic',
    sunColor: '#FDBA74',
    sunGlow: 'rgba(239, 68, 68, 0.45)',
    cloudTint: '127, 29, 29',
    cloudOpacityMult: 0.55,
    hillFar: '#450A0A',
    hillNear: '#1C1917',
    sceneryStyle: 'volcano',
    sceneryPrimary: '#0C0A09',
    sceneryAccent: '#F97316',
    ambientStyle: 'embers',
    isNight: true,
    hasAurora: false,
    auroraColors: ['#EF4444', '#F97316'],
    pipeDark: '#1C1917',
    pipeMid: '#44403C',
    pipeLight: '#78716C',
    pipeCapHighlight: '#F97316',
    pipeTrim: '#EF4444',
    groundTop: '#EA580C',
    groundStripe: '#7C2D12',
    groundStripeStyle: 'cracks',
    earthTop: '#292524',
    earthMid: '#1C1917',
    earthBottom: '#09090B',
    pebbleColor: 'rgba(249, 115, 22, 0.30)',
  },
  {
    id: 'ash_wasteland',
    name: 'Kül Çölü',
    badgeColor: '#FB7185',
    skyTop: '#18181B',
    skyMid: '#3F3F46',
    skyBottom: '#71717A',
    celestialStyle: 'volcanic',
    sunColor: '#FCA5A5',
    sunGlow: 'rgba(244, 63, 94, 0.35)',
    cloudTint: '161, 161, 170',
    cloudOpacityMult: 0.6,
    hillFar: '#27272A',
    hillNear: '#18181B',
    sceneryStyle: 'volcano',
    sceneryPrimary: '#09090B',
    sceneryAccent: '#FB7185',
    ambientStyle: 'embers',
    isNight: true,
    hasAurora: false,
    auroraColors: ['#F43F5E', '#A1A1AA'],
    pipeDark: '#18181B',
    pipeMid: '#52525B',
    pipeLight: '#A1A1AA',
    pipeCapHighlight: '#FDA4AF',
    pipeTrim: '#FB7185',
    groundTop: '#52525B',
    groundStripe: '#27272A',
    groundStripeStyle: 'cracks',
    earthTop: '#27272A',
    earthMid: '#18181B',
    earthBottom: '#09090B',
    pebbleColor: 'rgba(251, 113, 133, 0.22)',
  },
  {
    id: 'toxic_canyon',
    name: 'Zehirli Kanyon',
    badgeColor: '#BEF264',
    skyTop: '#052E16',
    skyMid: '#166534',
    skyBottom: '#84CC16',
    celestialStyle: 'volcanic',
    sunColor: '#D9F99D',
    sunGlow: 'rgba(132, 204, 22, 0.44)',
    cloudTint: '190, 242, 100',
    cloudOpacityMult: 0.45,
    hillFar: '#14532D',
    hillNear: '#090E08',
    sceneryStyle: 'volcano',
    sceneryPrimary: '#090D08',
    sceneryAccent: '#BEF264',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#84CC16', '#22D3EE'],
    pipeDark: '#14532D',
    pipeMid: '#22C55E',
    pipeLight: '#A3E635',
    pipeCapHighlight: '#ECFCCB',
    pipeTrim: '#BEF264',
    groundTop: '#A3E635',
    groundStripe: '#3F6212',
    groundStripeStyle: 'cracks',
    earthTop: '#1A2E05',
    earthMid: '#142204',
    earthBottom: '#070B01',
    pebbleColor: 'rgba(190, 242, 100, 0.30)',
  },
  {
    id: 'blood_moon',
    name: 'Kanlı Ay',
    badgeColor: '#F43F5E',
    skyTop: '#090206',
    skyMid: '#4C0519',
    skyBottom: '#BE123C',
    celestialStyle: 'sunset',
    sunColor: '#FB7185',
    sunGlow: 'rgba(244, 63, 94, 0.5)',
    cloudTint: '190, 18, 60',
    cloudOpacityMult: 0.4,
    hillFar: '#4C0519',
    hillNear: '#1F040C',
    sceneryStyle: 'pine',
    sceneryPrimary: '#0F0206',
    sceneryAccent: '#F43F5E',
    ambientStyle: 'embers',
    isNight: true,
    hasAurora: false,
    auroraColors: ['#F43F5E', '#9F1239'],
    pipeDark: '#4C0519',
    pipeMid: '#9F1239',
    pipeLight: '#E11D48',
    pipeCapHighlight: '#FDA4AF',
    pipeTrim: '#FECDD3',
    groundTop: '#E11D48',
    groundStripe: '#881337',
    groundStripeStyle: 'cracks',
    earthTop: '#4C0519',
    earthMid: '#2A030E',
    earthBottom: '#090205',
    pebbleColor: 'rgba(253, 164, 175, 0.24)',
  },
  {
    id: 'cyber_neon',
    name: 'Siber Neon Şehri',
    badgeColor: '#22D3EE',
    skyTop: '#090D16',
    skyMid: '#311042',
    skyBottom: '#0E7490',
    celestialStyle: 'cyber',
    sunColor: '#22D3EE',
    sunGlow: 'rgba(232, 121, 249, 0.38)',
    cloudTint: '192, 132, 252',
    cloudOpacityMult: 0.3,
    hillFar: '#1E1B4B',
    hillNear: '#0F172A',
    sceneryStyle: 'cyber',
    sceneryPrimary: '#020617',
    sceneryAccent: '#22D3EE',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#22D3EE', '#E879F9'],
    pipeDark: '#0F172A',
    pipeMid: '#1E293B',
    pipeLight: '#334155',
    pipeCapHighlight: '#22D3EE',
    pipeTrim: '#E879F9',
    groundTop: '#06B6D4',
    groundStripe: '#0F172A',
    groundStripeStyle: 'grid',
    earthTop: '#1E1B4B',
    earthMid: '#0F172A',
    earthBottom: '#020617',
    pebbleColor: 'rgba(34, 211, 238, 0.25)',
  },
  {
    id: 'hologram_boulevard',
    name: 'Hologram Bulvarı',
    badgeColor: '#E879F9',
    skyTop: '#1E1B4B',
    skyMid: '#701A75',
    skyBottom: '#22D3EE',
    celestialStyle: 'cyber',
    sunColor: '#E879F9',
    sunGlow: 'rgba(34, 211, 238, 0.42)',
    cloudTint: '240, 171, 252',
    cloudOpacityMult: 0.32,
    hillFar: '#4A044E',
    hillNear: '#1E1B4B',
    sceneryStyle: 'cyber',
    sceneryPrimary: '#09061E',
    sceneryAccent: '#F0ABFC',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#F0ABFC', '#67E8F9'],
    pipeDark: '#4A044E',
    pipeMid: '#A21CAF',
    pipeLight: '#E879F9',
    pipeCapHighlight: '#FAE8FF',
    pipeTrim: '#22D3EE',
    groundTop: '#E879F9',
    groundStripe: '#4A044E',
    groundStripeStyle: 'grid',
    earthTop: '#312E81',
    earthMid: '#1E1B4B',
    earthBottom: '#090420',
    pebbleColor: 'rgba(240, 171, 252, 0.28)',
  },
  {
    id: 'electro_grid',
    name: 'Elektro Şebeke',
    badgeColor: '#FDE047',
    skyTop: '#020617',
    skyMid: '#1E3A8A',
    skyBottom: '#0F766E',
    celestialStyle: 'cyber',
    sunColor: '#FDE047',
    sunGlow: 'rgba(253, 224, 71, 0.36)',
    cloudTint: '103, 232, 249',
    cloudOpacityMult: 0.25,
    hillFar: '#172554',
    hillNear: '#0F172A',
    sceneryStyle: 'cyber',
    sceneryPrimary: '#020617',
    sceneryAccent: '#FDE047',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#FDE047', '#22D3EE'],
    pipeDark: '#0F172A',
    pipeMid: '#0369A1',
    pipeLight: '#38BDF8',
    pipeCapHighlight: '#FEF08A',
    pipeTrim: '#FACC15',
    groundTop: '#FACC15',
    groundStripe: '#0F172A',
    groundStripeStyle: 'grid',
    earthTop: '#0F172A',
    earthMid: '#020617',
    earthBottom: '#00030A',
    pebbleColor: 'rgba(250, 204, 21, 0.26)',
  },
  {
    id: 'laser_fortress',
    name: 'Lazer Hisarı',
    badgeColor: '#FB7185',
    skyTop: '#09090B',
    skyMid: '#31102F',
    skyBottom: '#881337',
    celestialStyle: 'cyber',
    sunColor: '#FB7185',
    sunGlow: 'rgba(244, 63, 94, 0.44)',
    cloudTint: '251, 113, 133',
    cloudOpacityMult: 0.26,
    hillFar: '#27272A',
    hillNear: '#18181B',
    sceneryStyle: 'cyber',
    sceneryPrimary: '#09090B',
    sceneryAccent: '#F43F5E',
    ambientStyle: 'sparks',
    isNight: true,
    hasAurora: false,
    auroraColors: ['#F43F5E', '#38BDF8'],
    pipeDark: '#18181B',
    pipeMid: '#3F3F46',
    pipeLight: '#71717A',
    pipeCapHighlight: '#FDA4AF',
    pipeTrim: '#F43F5E',
    groundTop: '#F43F5E',
    groundStripe: '#18181B',
    groundStripeStyle: 'grid',
    earthTop: '#27272A',
    earthMid: '#18181B',
    earthBottom: '#09090B',
    pebbleColor: 'rgba(244, 63, 94, 0.28)',
  },
  {
    id: 'shadow_kingdom',
    name: 'Gölge Krallığı',
    badgeColor: '#818CF8',
    skyTop: '#02040D',
    skyMid: '#1E1B4B',
    skyBottom: '#312E81',
    celestialStyle: 'crescent',
    sunColor: '#C7D2FE',
    sunGlow: 'rgba(129, 140, 248, 0.36)',
    cloudTint: '129, 140, 248',
    cloudOpacityMult: 0.28,
    hillFar: '#1E1B4B',
    hillNear: '#0B0A1F',
    sceneryStyle: 'pine',
    sceneryPrimary: '#050412',
    sceneryAccent: '#818CF8',
    ambientStyle: 'cosmic',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#6366F1', '#38BDF8'],
    pipeDark: '#0F172A',
    pipeMid: '#312E81',
    pipeLight: '#6366F1',
    pipeCapHighlight: '#C7D2FE',
    pipeTrim: '#A5B4FC',
    groundTop: '#6366F1',
    groundStripe: '#1E1B4B',
    groundStripeStyle: 'crystal',
    earthTop: '#1E1B4B',
    earthMid: '#0F172A',
    earthBottom: '#02040D',
    pebbleColor: 'rgba(165, 180, 252, 0.22)',
  },
  {
    id: 'amethyst_nebula',
    name: 'Ametist Bulutsusu',
    badgeColor: '#D8B4FE',
    skyTop: '#1E0836',
    skyMid: '#581C87',
    skyBottom: '#A855F7',
    celestialStyle: 'cosmic',
    sunColor: '#F3E8FF',
    sunGlow: 'rgba(192, 132, 252, 0.45)',
    cloudTint: '216, 180, 254',
    cloudOpacityMult: 0.34,
    hillFar: '#4C1D95',
    hillNear: '#2E1065',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#1E0836',
    sceneryAccent: '#E879F9',
    ambientStyle: 'cosmic',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#E879F9', '#A855F7'],
    pipeDark: '#3B0764',
    pipeMid: '#9333EA',
    pipeLight: '#C084FC',
    pipeCapHighlight: '#F3E8FF',
    pipeTrim: '#E879F9',
    groundTop: '#C084FC',
    groundStripe: '#581C87',
    groundStripeStyle: 'crystal',
    earthTop: '#4C1D95',
    earthMid: '#2E1065',
    earthBottom: '#14062E',
    pebbleColor: 'rgba(243, 232, 255, 0.25)',
  },
  {
    id: 'solar_flare',
    name: 'Güneş Patlaması',
    badgeColor: '#FBBF24',
    skyTop: '#0B0614',
    skyMid: '#7C2D12',
    skyBottom: '#F59E0B',
    celestialStyle: 'sun',
    sunColor: '#FEF08A',
    sunGlow: 'rgba(251, 191, 36, 0.55)',
    cloudTint: '253, 224, 71',
    cloudOpacityMult: 0.32,
    hillFar: '#451A03',
    hillNear: '#1C0A02',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#1C0A02',
    sceneryAccent: '#FBBF24',
    ambientStyle: 'embers',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#FBBF24', '#F97316'],
    pipeDark: '#451A03',
    pipeMid: '#D97706',
    pipeLight: '#FBBF24',
    pipeCapHighlight: '#FEF9C3',
    pipeTrim: '#FDE047',
    groundTop: '#FBBF24',
    groundStripe: '#92400E',
    groundStripeStyle: 'crystal',
    earthTop: '#78350F',
    earthMid: '#451A03',
    earthBottom: '#1A0801',
    pebbleColor: 'rgba(254, 240, 138, 0.28)',
  },
  {
    id: 'supernova_harbor',
    name: 'Süpernova Limanı',
    badgeColor: '#F472B6',
    skyTop: '#030712',
    skyMid: '#1D4ED8',
    skyBottom: '#DB2777',
    celestialStyle: 'cosmic',
    sunColor: '#FBCFE8',
    sunGlow: 'rgba(236, 72, 153, 0.45)',
    cloudTint: '244, 114, 182',
    cloudOpacityMult: 0.28,
    hillFar: '#1E3A8A',
    hillNear: '#172554',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#0F172A',
    sceneryAccent: '#F472B6',
    ambientStyle: 'cosmic',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#38BDF8', '#F472B6'],
    pipeDark: '#1E3A8A',
    pipeMid: '#3B82F6',
    pipeLight: '#F472B6',
    pipeCapHighlight: '#FCE7F3',
    pipeTrim: '#38BDF8',
    groundTop: '#EC4899',
    groundStripe: '#1D4ED8',
    groundStripeStyle: 'crystal',
    earthTop: '#1E3A8A',
    earthMid: '#172554',
    earthBottom: '#030712',
    pebbleColor: 'rgba(251, 207, 232, 0.26)',
  },
  {
    id: 'cosmic_galaxy',
    name: 'Kozmik Galaksi',
    badgeColor: '#C084FC',
    skyTop: '#020617',
    skyMid: '#1E1B4B',
    skyBottom: '#581C87',
    celestialStyle: 'cosmic',
    sunColor: '#FDE68A',
    sunGlow: 'rgba(168, 85, 247, 0.45)',
    cloudTint: '167, 139, 250',
    cloudOpacityMult: 0.25,
    hillFar: '#2E1065',
    hillNear: '#170B3B',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#0F0728',
    sceneryAccent: '#C084FC',
    ambientStyle: 'cosmic',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#34D399', '#A855F7'],
    pipeDark: '#3B0764',
    pipeMid: '#7E22CE',
    pipeLight: '#A855F7',
    pipeCapHighlight: '#FDE047',
    pipeTrim: '#FACC15',
    groundTop: '#A855F7',
    groundStripe: '#6B21A8',
    groundStripeStyle: 'crystal',
    earthTop: '#312E81',
    earthMid: '#1E1B4B',
    earthBottom: '#090420',
    pebbleColor: 'rgba(250, 204, 21, 0.28)',
  },
  {
    id: 'eternal_zenith',
    name: 'Ebedi Sonsuzluk',
    badgeColor: '#FDE047',
    skyTop: '#020617',
    skyMid: '#0F172A',
    skyBottom: '#065F46',
    celestialStyle: 'cosmic',
    sunColor: '#FEF08A',
    sunGlow: 'rgba(52, 211, 153, 0.48)',
    cloudTint: '167, 243, 208',
    cloudOpacityMult: 0.26,
    hillFar: '#064E3B',
    hillNear: '#022C22',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#020617',
    sceneryAccent: '#FDE047',
    ambientStyle: 'cosmic',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#FDE047', '#34D399'],
    pipeDark: '#064E3B',
    pipeMid: '#059669',
    pipeLight: '#34D399',
    pipeCapHighlight: '#FEF08A',
    pipeTrim: '#FACC15',
    groundTop: '#10B981',
    groundStripe: '#064E3B',
    groundStripeStyle: 'crystal',
    earthTop: '#065F46',
    earthMid: '#064E3B',
    earthBottom: '#020617',
    pebbleColor: 'rgba(253, 224, 71, 0.30)',
  },
  // Special Biome for Seviyeli: Paraşüt & Gülle
  {
    id: 'wind_canyon_thermals',
    name: 'Rüzgarlı Gök Kanyonu',
    badgeColor: '#38BDF8',
    skyTop: '#0C4A6E',
    skyMid: '#0EA5E9',
    skyBottom: '#FDE68A',
    celestialStyle: 'sun',
    sunColor: '#FEF9C3',
    sunGlow: 'rgba(56, 189, 248, 0.42)',
    cloudTint: '254, 249, 195',
    cloudOpacityMult: 0.92,
    hillFar: '#B45309',
    hillNear: '#92400E',
    sceneryStyle: 'crystal',
    sceneryPrimary: '#78350F',
    sceneryAccent: '#38BDF8',
    ambientStyle: 'dust',
    isNight: false,
    hasAurora: false,
    auroraColors: ['#38BDF8', '#FACC15'],
    pipeDark: '#78350F',
    pipeMid: '#D97706',
    pipeLight: '#FBBF24',
    pipeCapHighlight: '#FEF3C7',
    pipeTrim: '#38BDF8',
    groundTop: '#F59E0B',
    groundStripe: '#B45309',
    groundStripeStyle: 'cracks',
    earthTop: '#92400E',
    earthMid: '#78350F',
    earthBottom: '#451A03',
    pebbleColor: 'rgba(254, 240, 138, 0.25)',
  },
  // Special Biome for Seviyeli: Hortum Sarkaçı
  {
    id: 'cloud_canopy_lanterns',
    name: 'Fenerli Bulut Tepesi',
    badgeColor: '#F472B6',
    skyTop: '#1E1B4B',
    skyMid: '#4338CA',
    skyBottom: '#FB7185',
    celestialStyle: 'crescent',
    sunColor: '#FFF1F2',
    sunGlow: 'rgba(251, 113, 133, 0.44)',
    cloudTint: '254, 205, 211',
    cloudOpacityMult: 0.95,
    hillFar: '#312E81',
    hillNear: '#1E1B4B',
    sceneryStyle: 'sakura',
    sceneryPrimary: '#0F172A',
    sceneryAccent: '#FBBF24',
    ambientStyle: 'sakura',
    isNight: true,
    hasAurora: true,
    auroraColors: ['#F472B6', '#FACC15'],
    pipeDark: '#312E81',
    pipeMid: '#6366F1',
    pipeLight: '#A5B4FC',
    pipeCapHighlight: '#FDE68A',
    pipeTrim: '#F472B6',
    groundTop: '#818CF8',
    groundStripe: '#4338CA',
    groundStripeStyle: 'crystal',
    earthTop: '#312E81',
    earthMid: '#1E1B4B',
    earthBottom: '#090920',
    pebbleColor: 'rgba(251, 191, 36, 0.26)',
  },
];

const CORE_BIOME_COUNT = BIOME_THEMES.length - 2;

export function getBiomeTheme(
  score: number,
  overrideBiomeId?: string | null,
  biomeIndexOverride?: number | null
): BiomeTheme {
  if (overrideBiomeId) {
    const found = BIOME_THEMES.find((b) => b.id === overrideBiomeId);
    if (found) return found;
  }
  if (typeof biomeIndexOverride === 'number' && !Number.isNaN(biomeIndexOverride)) {
    const idx = ((Math.floor(biomeIndexOverride) % CORE_BIOME_COUNT) + CORE_BIOME_COUNT) % CORE_BIOME_COUNT;
    return BIOME_THEMES[idx];
  }
  // Arka plan sürekli değişmesin: her 50 puanda bir sakin şekilde yeni biyoma geçer
  const index = Math.min(CORE_BIOME_COUNT - 1, Math.max(0, Math.floor(score / 50)));
  return BIOME_THEMES[index];
}

export function renderGameScene({
  ctx,
  elephant,
  bodyType,
  equipped,
  hasShield,
  pipes,
  peanuts,
  crates,
  finishGate,
  boss,
  bossProjectiles = [],
  playerBolts = [],
  particles,
  floatingTexts,
  clouds,
  groundOffset,
  bgOffset,
  score,
  biomeScoreOverride,
  biomeIndexOverride,
  biomeIdOverride,
  time,
  flashAlpha,
  mobilePerf = false,
  entryEffect = null,
  weatherPhase = 'clear',
  leveledPlayVisuals = null,
}: RenderSceneParams) {
  const biome = getBiomeTheme(
    biomeScoreOverride !== undefined ? biomeScoreOverride : score,
    biomeIdOverride,
    biomeIndexOverride
  );
  const playableHeight = WORLD_HEIGHT - GROUND_HEIGHT;

  // 1. Sky (Cached smooth gradient + horizon haze + aurora wash per biome = 1 blit on mobile!)
  const skySprite = getSkyBackdropCanvas(biome, playableHeight);
  if (skySprite) {
    ctx.drawImage(skySprite, 0, 0);
  } else {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    skyGrad.addColorStop(0, biome.skyTop);
    skyGrad.addColorStop(0.6, biome.skyMid);
    skyGrad.addColorStop(1, biome.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);
  }

  // Twinkling accent stars & shooting star
  if (biome.isNight) {
    const twinkleCount = mobilePerf ? 6 : biome.id === 'cosmic_galaxy' ? 20 : 12;
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < twinkleCount; i++) {
      const sx = (i * 193 + 53) % WORLD_WIDTH;
      const sy = ((i * 97 + 23) % (playableHeight * 0.56)) + 16;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * (2.4 + (i % 3)) + i));
      ctx.globalAlpha = twinkle * (biome.id === 'volcanic_inferno' ? 0.35 : 0.9);
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 1.9 : 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!mobilePerf && (biome.id === 'cosmic_galaxy' || biome.id === 'sakura_valley')) {
      const shootPhase = (time * 0.35) % 1;
      if (shootPhase < 0.25) {
        const progress = shootPhase / 0.25;
        const sx = WORLD_WIDTH * (0.85 - progress * 0.55);
        const sy = 36 + progress * 90;
        ctx.save();
        const trail = ctx.createLinearGradient(sx, sy, sx + 55, sy - 22);
        trail.addColorStop(0, 'rgba(255,255,255,0.95)');
        trail.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 55, sy - 22);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // Animated Aurora wave overlay on desktop (static aurora already cached inside skySprite for mobile!)
  if (biome.hasAurora && !mobilePerf) {
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const grad = ctx.createLinearGradient(0, 28 + band * 26, 0, 145 + band * 24);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, band === 0 ? biome.auroraColors[0] : biome.auroraColors[1]);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 95 + band * 25);
      for (let x = 0; x <= WORLD_WIDTH; x += 40) {
        const y =
          70 +
          band * 24 +
          Math.sin(x * 0.008 + time * (1.1 + band * 0.4) + band) * 20;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(WORLD_WIDTH, 160 + band * 20);
      ctx.lineTo(0, 160 + band * 20);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Celestial Body (Sun / Sunset / Crescent Moon / Eclipse / Cyber Sun / Ringed Planet)
  drawCelestialBody(ctx, biome, time);

  // 3. Clouds (Volumetric 2-tone puffs)
  for (const cloud of clouds) {
    drawCloud(
      ctx,
      cloud.x,
      cloud.y,
      cloud.scale,
      cloud.opacity * biome.cloudOpacityMult,
      biome.cloudTint
    );
  }

  // 4. 3-Layer Parallax Hills with Sunlit Rim Highlight
  drawHills(ctx, bgOffset * 0.14, playableHeight, adjustHex(biome.hillFar, 16), 94, 310, 0.45);
  drawHills(ctx, bgOffset * 0.26, playableHeight, biome.hillFar, 66, 235, 0.9);
  drawHills(ctx, bgOffset * 0.5, playableHeight, biome.hillNear, 40, 172, 1, adjustHex(biome.hillNear, 28));

  // 5. Biome Scenery Silhouettes (Acacia / Sakura / Frost Pines / Volcano Spires / Cyber Skyline / Cosmic Crystals)
  drawBiomeScenery(ctx, bgOffset * 0.65, playableHeight, biome, time);

  // 5.5 Ambient Weather / Atmosphere Particles behind gameplay layer
  drawBiomeAtmosphere(ctx, biome, playableHeight, time, mobilePerf);
  if (weatherPhase && weatherPhase !== 'clear') {
    drawDynamicWeatherBackdrop(ctx, weatherPhase, playableHeight, time, mobilePerf);
  }

  // 6. Pipes / Mode-Specific Obstacles & Sky Rings
  if (pipes.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_WIDTH, playableHeight);
    ctx.clip();
    for (const pipe of pipes) {
      drawPipePair(ctx, pipe, playableHeight, biome, mobilePerf);
    }
    ctx.restore();
  }
  if (leveledPlayVisuals?.thermalBarriers && leveledPlayVisuals.thermalBarriers.length > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_WIDTH, playableHeight);
    ctx.clip();
    for (const gate of leveledPlayVisuals.thermalBarriers) {
      drawThermalBarrierGate(ctx, gate, playableHeight, biome, time, mobilePerf);
    }
    ctx.restore();
  }
  if (leveledPlayVisuals?.stormClouds && leveledPlayVisuals.stormClouds.length > 0) {
    for (const cloudHazard of leveledPlayVisuals.stormClouds) {
      drawStormCloudHazard(ctx, cloudHazard, time, mobilePerf);
    }
  }
  if (leveledPlayVisuals?.swingRings && leveledPlayVisuals.swingRings.length > 0) {
    for (const ring of leveledPlayVisuals.swingRings) {
      const isTargeted =
        Boolean(leveledPlayVisuals.nearestAnchor) &&
        Math.hypot(
          ring.x - leveledPlayVisuals.nearestAnchor!.x,
          ring.y - leveledPlayVisuals.nearestAnchor!.y
        ) < 4;
      const isLatched =
        Boolean(leveledPlayVisuals.swingAnchor) &&
        Math.hypot(
          ring.x - leveledPlayVisuals.swingAnchor!.x,
          ring.y - leveledPlayVisuals.swingAnchor!.y
        ) < 4;
      drawSkyAnchorRing(ctx, ring, isTargeted, isLatched, time);
    }
  }

  // 7. Peanuts
  for (const peanut of peanuts) {
    if (!peanut.collected) {
      drawPeanut(ctx, peanut, time);
    }
  }

  // 8. Cosmetic Crates
  for (const crate of crates) {
    if (!crate.collected) {
      drawCosmeticCrate(ctx, crate, time);
    }
  }

  // 8.5 Finish Gate (Seviyeli mode)
  if (finishGate && finishGate.x > -120 && finishGate.x < WORLD_WIDTH + 120) {
    drawFinishGate(ctx, finishGate, playableHeight, time, mobilePerf);
  }

  // 8.7 Boss Arena Entities (Player Bolts, Boss, Boss Projectiles & Beam)
  if (playerBolts.length > 0) {
    drawPlayerBolts(ctx, playerBolts, mobilePerf);
  }
  if (boss && boss.active && !boss.defeated) {
    drawBossEntity(ctx, boss, playableHeight, time, mobilePerf);
  }
  if (bossProjectiles.length > 0) {
    drawBossProjectiles(ctx, bossProjectiles, time, mobilePerf);
  }

  // 9. Ground
  drawGround(ctx, groundOffset, playableHeight, biome, mobilePerf);

  // 10. Particles
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.glyph === 'note') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      const r = Math.max(2.6, p.size * 0.65);
      ctx.beginPath();
      ctx.ellipse(p.x - 1, p.y + 2, r, r * 0.72, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + r * 0.6, p.y + 1);
      ctx.lineTo(p.x + r * 0.6, p.y - r * 2.2);
      ctx.lineTo(p.x + r * 1.9, p.y - r * 1.5);
      ctx.stroke();
    } else if (p.glyph === 'binary') {
      ctx.fillStyle = p.color;
      ctx.font = `800 ${Math.round(Math.max(9, p.size * 2.1))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.floor(p.x + p.y) % 2 === 0 ? '1' : '0', p.x, p.y);
    } else if (p.glyph === 'butterfly') {
      const flap = 0.55 + Math.abs(Math.sin(time * 22 + p.x * 0.1)) * 0.65;
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(-p.size * 0.55 * flap, -1, p.size * 0.7 * flap, p.size * 0.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(p.size * 0.55 * flap, -1, p.size * 0.7 * flap, p.size * 0.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.glyph === 'moon') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(p.x + p.size * 0.38, p.y - p.size * 0.15, p.size * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.glyph === 'golden_ring') {
      const rx = p.size * (1.85 - alpha * 0.4);
      const ry = rx * 0.46;
      const tilt = Math.sin(time * 5.2 + p.x * 0.04) * 0.52 - 0.35;
      ctx.translate(p.x, p.y);
      ctx.rotate(tilt);

      // Outer molten gold halo ring
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Counter-tilted inner cyan-white plasma ring
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.72, ry * 0.72, 0.58, 0, Math.PI * 2);
      ctx.stroke();

      // 4-point diamond star flare on ring edge
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(rx, -3.4);
      ctx.lineTo(rx + 1.5, -1);
      ctx.lineTo(rx + 3.8, 0);
      ctx.lineTo(rx + 1.5, 1);
      ctx.lineTo(rx, 3.4);
      ctx.lineTo(rx - 1.5, 1);
      ctx.lineTo(rx - 3.8, 0);
      ctx.lineTo(rx - 1.5, -1);
      ctx.closePath();
      ctx.fill();
    } else if (p.glyph === 'black_eclipse') {
      const rx = p.size * (1.8 - alpha * 0.35);
      const ry = rx * 0.45;
      const tilt = Math.sin(time * 4.5 + p.x * 0.05) * 0.45 + 0.32;
      ctx.translate(p.x, p.y);
      ctx.rotate(tilt);

      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = p.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 0.85, ry * 0.85, 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(rx, 0, 1.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.glyph === 'bubble') {
      ctx.strokeStyle = '#BAE6FD';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x - p.size * 0.32, p.y - p.size * 0.32, Math.max(1, p.size * 0.24), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.glyph === 'fish') {
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.1;
      const fs = Math.max(3, p.size * 0.9);
      ctx.beginPath();
      ctx.ellipse(0, 0, fs, fs * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-fs * 0.85, 0);
      ctx.lineTo(-fs * 1.55, -fs * 0.5);
      ctx.lineTo(-fs * 1.55, fs * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.glyph === 'retro_vhs') {
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.22);
      const w = p.size * 2.2;
      const h = p.size * 1.1;
      ctx.fillStyle = p.color;
      ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-w * 0.28, -h * 0.25, w * 0.56, h * 0.5);
    } else if (p.glyph === 'lightning_bolt') {
      ctx.translate(p.x, p.y);
      const r = Math.max(3.5, p.size * 1.15);
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, -r);
      ctx.lineTo(-r * 0.5, r * 0.1);
      ctx.lineTo(0, r * 0.1);
      ctx.lineTo(-r * 0.25, r);
      ctx.lineTo(r * 0.55, -r * 0.1);
      ctx.lineTo(0.05, -r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.type === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.4 - alpha * 0.4), 0, Math.PI * 2);
      ctx.stroke();
    } else if (mobilePerf) {
      ctx.fillStyle = p.color;
      const s = Math.max(2, p.size * (p.type === 'puff' ? 1.4 - alpha * 0.4 : alpha));
      ctx.fillRect(p.x - s, p.y - s, s * 2, s * 2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.type === 'puff' ? 1.4 - alpha * 0.4 : alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 11. Entry Effect (Back Layer) + Elephant + Trailing Pet + Entry Effect (Front Layer)
  const entryTransform = getEntryElephantTransform(entryEffect);
  if (entryEffect) {
    drawEntryEffectBack(ctx, entryEffect, elephant.x, elephant.y, time, mobilePerf);
  }

  ctx.save();
  if (
    entryTransform.scaleX !== 1 ||
    entryTransform.scaleY !== 1 ||
    entryTransform.alpha !== 1
  ) {
    ctx.globalAlpha = entryTransform.alpha;
    ctx.translate(elephant.x, elephant.y);
    ctx.scale(entryTransform.scaleX, entryTransform.scaleY);
    ctx.translate(-elephant.x, -elephant.y);
  }

  if (entryTransform.glowColor && entryTransform.glowAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = entryTransform.glowAlpha;
    const g = ctx.createRadialGradient(
      elephant.x,
      elephant.y,
      4,
      elephant.x,
      elephant.y,
      entryTransform.glowRadius
    );
    g.addColorStop(0, entryTransform.glowColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(elephant.x, elephant.y, entryTransform.glowRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const petItem = COSMETIC_BY_ID[equipped.pet || 'pet_none'];
  if (petItem && petItem.shape !== 'none') {
    const hoverY = Math.sin(time * 5.2) * 7 + Math.max(-10, Math.min(10, -elephant.vy * 0.02));
    const hoverX = Math.cos(time * 3.1) * 3;
    drawPetSprite(
      ctx,
      elephant.x - 42 * bodyTypeScaleX(bodyType) + hoverX,
      elephant.y - 22 + hoverY,
      petItem,
      time,
      1.0
    );
  }
  if (leveledPlayVisuals?.swingAnchor) {
    drawElephantTrunkGrappleLine(
      ctx,
      elephant,
      bodyType,
      leveledPlayVisuals.swingAnchor,
      time
    );
  }
  if (leveledPlayVisuals?.parachuteOpen) {
    drawParachuteEarsAura(ctx, elephant, bodyType, time);
  } else if (leveledPlayVisuals?.cannonballActive) {
    drawCannonballAura(ctx, elephant, bodyType, time);
  }
  drawElephant(ctx, elephant, bodyType, equipped, hasShield, time, mobilePerf);
  ctx.restore();

  if (entryEffect) {
    drawEntryEffectFront(ctx, entryEffect, elephant.x, elephant.y, time, mobilePerf);
  }

  if (weatherPhase && weatherPhase !== 'clear') {
    drawDynamicWeatherForeground(ctx, weatherPhase, playableHeight, time, mobilePerf);
  }

  // 12. Floating Texts
  for (const ft of floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 18px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    if (!mobilePerf) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0F172A';
      ctx.strokeText(ft.text, ft.x, ft.y);
    }
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // 13. Collision & Entry Flash
  if (entryTransform.flashTint && entryTransform.flashAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = entryTransform.flashAlpha;
    ctx.fillStyle = entryTransform.flashTint;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();
  }
  if (flashAlpha > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  }
}

function drawDynamicWeatherBackdrop(
  ctx: CanvasRenderingContext2D,
  weather: DynamicWeatherType,
  playableHeight: number,
  time: number,
  mobilePerf: boolean
) {
  ctx.save();
  if (weather === 'sunset_glow') {
    const grad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    grad.addColorStop(0, 'rgba(244, 63, 94, 0.22)');
    grad.addColorStop(0.5, 'rgba(249, 115, 22, 0.20)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0.24)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);
  } else if (weather === 'rain_storm') {
    const grad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.42)');
    grad.addColorStop(1, 'rgba(30, 58, 138, 0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);

    // Occasional distant lightning flash
    const flashWave = Math.sin(time * 1.9) * Math.sin(time * 5.7);
    if (flashWave > 0.92) {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);
    }
  } else if (weather === 'starry_night') {
    const grad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0.56)');
    grad.addColorStop(0.7, 'rgba(15, 23, 42, 0.44)');
    grad.addColorStop(1, 'rgba(6, 78, 59, 0.26)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);

    const starCount = mobilePerf ? 20 : 38;
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < starCount; i++) {
      const sx = (i * 151 + 41) % WORLD_WIDTH;
      const sy = ((i * 89 + 19) % (playableHeight * 0.68)) + 12;
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(time * (1.8 + (i % 4) * 0.6) + i));
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 4 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!mobilePerf) {
      const aur = ctx.createLinearGradient(0, 24, 0, 148);
      aur.addColorStop(0, 'rgba(0,0,0,0)');
      aur.addColorStop(0.5, 'rgba(52, 211, 153, 0.26)');
      aur.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aur;
      ctx.beginPath();
      ctx.moveTo(0, 96);
      for (let x = 0; x <= WORLD_WIDTH; x += 48) {
        ctx.lineTo(x, 70 + Math.sin(x * 0.01 + time * 1.4) * 18);
      }
      ctx.lineTo(WORLD_WIDTH, 150);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();
    }
  } else if (weather === 'meteor_shower') {
    const grad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    grad.addColorStop(0, 'rgba(17, 7, 38, 0.56)');
    grad.addColorStop(0.65, 'rgba(88, 28, 135, 0.34)');
    grad.addColorStop(1, 'rgba(190, 24, 93, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);

    const meteorCount = mobilePerf ? 3 : 6;
    for (let i = 0; i < meteorCount; i++) {
      const cycle = (time * (0.42 + (i % 3) * 0.14) + i * 0.27) % 1;
      const startX = ((i * 237 + 120) % WORLD_WIDTH) + 120;
      const mx = startX - cycle * 320;
      const my = -20 + cycle * (playableHeight + 40);
      const tailLen = mobilePerf ? 42 : 68;
      const tailGrad = ctx.createLinearGradient(mx, my, mx + tailLen, my - tailLen * 0.8);
      tailGrad.addColorStop(0, i % 2 === 0 ? 'rgba(251, 191, 36, 0.95)' : 'rgba(244, 114, 182, 0.95)');
      tailGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = mobilePerf ? 2.2 : 3;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + tailLen, my - tailLen * 0.8);
      ctx.stroke();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(mx, my, mobilePerf ? 2.5 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'gale_thermals') {
    const grad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    grad.addColorStop(0, 'rgba(14, 165, 233, 0.16)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.10)');
    grad.addColorStop(1, 'rgba(251, 191, 36, 0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);

    const ribbonCount = mobilePerf ? 5 : 9;
    ctx.lineWidth = 2.2;
    for (let i = 0; i < ribbonCount; i++) {
      const rx = ((i * 127 + time * 195) % (WORLD_WIDTH + 180)) - 90;
      const baseY = 55 + (i % 5) * 72;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.34)' : 'rgba(254, 240, 138, 0.28)';
      ctx.beginPath();
      for (let s = 0; s <= 6; s++) {
        const px = rx - s * 22;
        const py = baseY + Math.sin(time * 4.5 + i + s * 0.7) * 10 - s * 3;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (weather === 'sky_lanterns') {
    const grad = ctx.createLinearGradient(0, 0, 0, playableHeight);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.65, 'rgba(67, 56, 202, 0.22)');
    grad.addColorStop(1, 'rgba(244, 114, 182, 0.20)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_WIDTH, playableHeight);

    const lanternCount = mobilePerf ? 8 : 15;
    for (let i = 0; i < lanternCount; i++) {
      const lx = ((i * 113 + Math.sin(time * 0.9 + i) * 26 + time * 18) % (WORLD_WIDTH + 40)) - 20;
      const ly = playableHeight - ((time * (18 + (i % 4) * 5) + i * 67) % (playableHeight + 40));
      const scale = 0.7 + (i % 3) * 0.28;
      ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
      ctx.beginPath();
      ctx.arc(lx, ly, 14 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#FB923C' : '#F472B6';
      ctx.beginPath();
      ctx.roundRect(lx - 5 * scale, ly - 7 * scale, 10 * scale, 13 * scale, 3);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(lx, ly + 2 * scale, 2.5 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDynamicWeatherForeground(
  ctx: CanvasRenderingContext2D,
  weather: DynamicWeatherType,
  playableHeight: number,
  time: number,
  mobilePerf: boolean
) {
  ctx.save();
  if (weather === 'rain_storm') {
    const count = mobilePerf ? 34 : 64;
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const rx = ((i * 73 + time * 260) % (WORLD_WIDTH + 120)) - 60;
      const ry = ((i * 47 + time * 640) % (playableHeight + 30)) - 15;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 18);
    }
    ctx.stroke();

    // Subtle rain splash ripples on ground surface
    const splashCount = mobilePerf ? 6 : 12;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < splashCount; i++) {
      const sx = ((i * 119 + Math.floor(time * 2) * 37) % (WORLD_WIDTH - 40)) + 20;
      const p = (time * 3.5 + i * 0.41) % 1;
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.beginPath();
      ctx.ellipse(sx, playableHeight + 3, 3 + p * 8, 1.5 + p * 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (weather === 'sunset_glow') {
    const motes = mobilePerf ? 10 : 18;
    ctx.fillStyle = 'rgba(254, 240, 138, 0.42)';
    for (let i = 0; i < motes; i++) {
      const mx = (i * 97 + time * 28) % WORLD_WIDTH;
      const my = ((i * 61 + Math.sin(time * 1.4 + i) * 28) % (playableHeight - 40)) + 20;
      ctx.beginPath();
      ctx.arc(mx, my, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'meteor_shower') {
    const sparks = mobilePerf ? 12 : 24;
    for (let i = 0; i < sparks; i++) {
      const sx = WORLD_WIDTH - ((i * 83 + time * 95) % (WORLD_WIDTH + 40));
      const sy = ((i * 53 + time * 110) % (playableHeight - 20)) + 10;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.55)' : 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'gale_thermals') {
    const feathers = mobilePerf ? 10 : 18;
    for (let i = 0; i < feathers; i++) {
      const fx = WORLD_WIDTH - ((i * 89 + time * 210) % (WORLD_WIDTH + 50));
      const fy = ((i * 57 - time * 85 + playableHeight * 4) % (playableHeight - 20)) + 10;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(-0.4 + Math.sin(time * 5 + i) * 0.35);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(224, 242, 254, 0.7)' : 'rgba(253, 224, 71, 0.65)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 5.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (weather === 'sky_lanterns') {
    const sparks = mobilePerf ? 10 : 20;
    for (let i = 0; i < sparks; i++) {
      const sx = (i * 97 + time * 24) % WORLD_WIDTH;
      const sy = playableHeight - ((time * 36 + i * 47) % playableHeight);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 224, 71, 0.6)' : 'rgba(244, 114, 182, 0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawThermalBarrierGate(
  ctx: CanvasRenderingContext2D,
  gate: ThermalBarrierGate,
  playableHeight: number,
  biome: BiomeTheme,
  time: number,
  mobilePerf: boolean
) {
  ctx.save();
  const px = gate.x;
  const pw = gate.width;
  const gapTop = Math.max(36, Math.min(playableHeight - gate.gapHeight - 36, gate.gapTop));
  const gapBot = gapTop + gate.gapHeight;

  // Rock canyon barriers above & below gap
  const drawCanyonPillar = (yStart: number, height: number, isTop: boolean) => {
    if (height <= 0) return;
    const grad = ctx.createLinearGradient(px, 0, px + pw, 0);
    grad.addColorStop(0, biome.pipeDark);
    grad.addColorStop(0.35, biome.pipeLight);
    grad.addColorStop(0.85, biome.pipeMid);
    grad.addColorStop(1, biome.pipeDark);
    ctx.fillStyle = grad;
    ctx.fillRect(px, yStart, pw, height);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.strokeRect(px, yStart, pw, height);
    // Sandstone ridge trim at opening edge
    const edgeY = isTop ? yStart + height - 10 : yStart;
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(px - 4, edgeY, pw + 8, 10);
    ctx.strokeRect(px - 4, edgeY, pw + 8, 10);
  };

  drawCanyonPillar(0, gapTop, true);
  drawCanyonPillar(gapBot, playableHeight - gapBot, false);

  if (gate.gateKind === 'thermal_updraft') {
    // Rising golden-turquoise thermal updraft wind pillar inside the gap
    const thermGrad = ctx.createLinearGradient(px, gapBot, px, gapTop);
    thermGrad.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
    thermGrad.addColorStop(0.5, 'rgba(186, 230, 253, 0.24)');
    thermGrad.addColorStop(1, 'rgba(253, 224, 71, 0.32)');
    ctx.fillStyle = thermGrad;
    ctx.fillRect(px + 4, gapTop, pw - 8, gate.gapHeight);

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.lineWidth = 2;
    const chevronCount = mobilePerf ? 3 : 4;
    for (let i = 0; i < chevronCount; i++) {
      const phase = (time * 1.4 + i / chevronCount) % 1;
      const cy = gapBot - phase * gate.gapHeight;
      ctx.globalAlpha = Math.sin(phase * Math.PI);
      ctx.beginPath();
      ctx.moveTo(px + 12, cy + 7);
      ctx.lineTo(px + pw * 0.5, cy - 6);
      ctx.lineTo(px + pw - 12, cy + 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (gate.gateKind === 'crystal_wall') {
    if (!gate.crystalBroken) {
      // Shatterable crystal glass barrier inside the opening!
      const cGrad = ctx.createLinearGradient(px, gapTop, px + pw, gapBot);
      cGrad.addColorStop(0, 'rgba(103, 232, 249, 0.85)');
      cGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.62)');
      cGrad.addColorStop(1, 'rgba(224, 242, 254, 0.88)');
      ctx.fillStyle = cGrad;
      ctx.fillRect(px + 10, gapTop + 2, pw - 20, gate.gapHeight - 4);
      ctx.strokeStyle = '#ECFEFF';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(px + 10, gapTop + 2, pw - 20, gate.gapHeight - 4);

      // Faceted crystal crack lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px + 14, gapTop + gate.gapHeight * 0.25);
      ctx.lineTo(px + pw * 0.55, gapTop + gate.gapHeight * 0.48);
      ctx.lineTo(px + pw - 14, gapTop + gate.gapHeight * 0.35);
      ctx.moveTo(px + pw * 0.55, gapTop + gate.gapHeight * 0.48);
      ctx.lineTo(px + pw * 0.38, gapTop + gate.gapHeight * 0.78);
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = '900 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KIR!', px + pw * 0.5, gapTop + gate.gapHeight * 0.5);
    } else {
      // Broken crystal sparkle remnants at top & bottom of opening
      ctx.fillStyle = 'rgba(165, 243, 252, 0.65)';
      ctx.beginPath();
      ctx.moveTo(px + 12, gapTop);
      ctx.lineTo(px + pw * 0.5, gapTop + 14);
      ctx.lineTo(px + pw - 12, gapTop);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + 12, gapBot);
      ctx.lineTo(px + pw * 0.5, gapBot - 14);
      ctx.lineTo(px + pw - 12, gapBot);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSkyAnchorRing(
  ctx: CanvasRenderingContext2D,
  ring: SkyAnchorRing,
  isTargeted: boolean,
  isLatched: boolean,
  time: number
) {
  ctx.save();
  const y = ring.y + Math.sin(time * 2.8 + ring.bobPhase) * 6;
  const r = ring.radius;

  // Target lock / latch outer aura
  if (isLatched || isTargeted) {
    const pulse = 1 + Math.sin(time * 8) * 0.12;
    ctx.strokeStyle = isLatched ? '#34D399' : '#FACC15';
    ctx.lineWidth = isLatched ? 3.2 : 2.2;
    ctx.setLineDash(isLatched ? [] : [5, 4]);
    ctx.beginPath();
    ctx.arc(ring.x, y, (r + 11) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Hanging lantern ribbon above anchor ring
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ring.x, 0);
  ctx.lineTo(ring.x, y - r);
  ctx.stroke();

  // Golden/Jade Anchor Ring
  ctx.fillStyle = isLatched ? 'rgba(52, 211, 153, 0.25)' : 'rgba(250, 204, 21, 0.22)';
  ctx.beginPath();
  ctx.arc(ring.x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = ring.swung ? '#34D399' : '#FACC15';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(ring.x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(ring.x, y, r + 2.5, 0, Math.PI * 2);
  ctx.stroke();

  // Center jewel orb
  ctx.fillStyle = isLatched ? '#A7F3D0' : '#FEF08A';
  ctx.beginPath();
  ctx.arc(ring.x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStormCloudHazard(
  ctx: CanvasRenderingContext2D,
  hazard: StormCloudHazard,
  time: number,
  mobilePerf: boolean
) {
  ctx.save();
  const y = hazard.y + Math.sin(time * 2.4 + hazard.bobPhase) * hazard.driftAmp;
  const r = hazard.radius;
  ctx.translate(hazard.x, y);

  if (!mobilePerf) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Threatening dark storm cloud cluster
  ctx.fillStyle = '#312E81';
  ctx.strokeStyle = '#F43F5E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-r * 0.42, 4, r * 0.62, 0, Math.PI * 2);
  ctx.arc(r * 0.42, 4, r * 0.58, 0, Math.PI * 2);
  ctx.arc(0, -r * 0.22, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing lightning crack core
  ctx.fillStyle = Math.sin(time * 12 + hazard.id) > 0 ? '#FACC15' : '#FB7185';
  ctx.beginPath();
  ctx.moveTo(2, -10);
  ctx.lineTo(-7, 1);
  ctx.lineTo(-1, 1);
  ctx.lineTo(-4, 12);
  ctx.lineTo(7, -1);
  ctx.lineTo(1, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawElephantTrunkGrappleLine(
  ctx: CanvasRenderingContext2D,
  elephant: ElephantState,
  bodyType: BodyType,
  anchor: { x: number; y: number },
  time: number
) {
  const sx = elephant.x + 15 * BODY_TYPE_CONFIGS[bodyType].scaleX;
  const sy = elephant.y + 3 * BODY_TYPE_CONFIGS[bodyType].scaleY;
  const mx = (sx + anchor.x) * 0.5;
  const my = (sy + anchor.y) * 0.5 + 10 + Math.sin(time * 14) * 3;

  ctx.save();
  // Dark outline trunk rope
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx, my, anchor.x, anchor.y);
  ctx.stroke();

  // Elephant-skin inner trunk rope
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(mx, my, anchor.x, anchor.y);
  ctx.stroke();

  // Golden ring grip glow at tip
  ctx.fillStyle = '#34D399';
  ctx.beginPath();
  ctx.arc(anchor.x, anchor.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParachuteEarsAura(
  ctx: CanvasRenderingContext2D,
  elephant: ElephantState,
  bodyType: BodyType,
  time: number
) {
  const bScale = Math.max(BODY_TYPE_CONFIGS[bodyType].scaleX, BODY_TYPE_CONFIGS[bodyType].scaleY);
  ctx.save();
  ctx.translate(elephant.x, elephant.y - 6 * bScale);
  const flutter = Math.sin(time * 14) * 2.5;

  // Giant translucent glider canopy spread above elephant's ears
  const canopyGrad = ctx.createLinearGradient(0, -34 * bScale, 0, 0);
  canopyGrad.addColorStop(0, 'rgba(56, 189, 248, 0.85)');
  canopyGrad.addColorStop(1, 'rgba(254, 240, 138, 0.68)');
  ctx.fillStyle = canopyGrad;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-38 * bScale, -4 + flutter);
  ctx.quadraticCurveTo(-18 * bScale, -38 * bScale, 0, -34 * bScale);
  ctx.quadraticCurveTo(18 * bScale, -38 * bScale, 38 * bScale, -4 + flutter);
  ctx.quadraticCurveTo(16 * bScale, -13 * bScale, 0, -10 * bScale);
  ctx.quadraticCurveTo(-16 * bScale, -13 * bScale, -38 * bScale, -4 + flutter);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Parachute ear-ribs
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -33 * bScale);
  ctx.lineTo(-15 * bScale, -11 * bScale);
  ctx.moveTo(0, -33 * bScale);
  ctx.lineTo(15 * bScale, -11 * bScale);
  ctx.stroke();
  ctx.restore();
}

function drawCannonballAura(
  ctx: CanvasRenderingContext2D,
  elephant: ElephantState,
  bodyType: BodyType,
  time: number
) {
  const r = (ELEPHANT_RADIUS + 8) * Math.max(BODY_TYPE_CONFIGS[bodyType].scaleX, BODY_TYPE_CONFIGS[bodyType].scaleY);
  ctx.save();
  ctx.translate(elephant.x, elephant.y);
  ctx.rotate(time * 9);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
  ctx.beginPath();
  ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFinishGate(
  ctx: CanvasRenderingContext2D,
  gate: FinishGate,
  playableHeight: number,
  time: number,
  mobilePerf: boolean
) {
  ctx.save();
  const x = gate.x;
  const colW = 16;
  const sq = 16;

  // Ambient vertical celebration glow beam (lightweight translucent fill works on mobile too!)
  ctx.fillStyle = gate.isBoss ? 'rgba(244, 63, 94, 0.16)' : 'rgba(52, 211, 153, 0.16)';
  ctx.fillRect(x - 28, 0, 56, playableHeight);

  // Vertical checkered finish ribbon
  for (let y = 0; y < playableHeight; y += sq) {
    const row = Math.floor(y / sq);
    ctx.fillStyle = row % 2 === 0 ? '#FFFFFF' : '#0F172A';
    ctx.fillRect(x - colW / 2, y, colW / 2, Math.min(sq, playableHeight - y));
    ctx.fillStyle = row % 2 === 0 ? '#0F172A' : '#FFFFFF';
    ctx.fillRect(x, y, colW / 2, Math.min(sq, playableHeight - y));
  }

  // Glowing side rails
  ctx.fillStyle = gate.isBoss ? '#F43F5E' : '#34D399';
  ctx.fillRect(x - colW / 2 - 4, 0, 4, playableHeight);
  ctx.fillRect(x + colW / 2, 0, 4, playableHeight);

  // Floating celebratory stars along the gate
  const starCount = mobilePerf ? 3 : 5;
  for (let i = 0; i < starCount; i++) {
    const sy = ((playableHeight * (0.18 + i * 0.2) + Math.sin(time * 3 + i) * 14) % playableHeight);
    const sx = x + Math.cos(time * 4 + i * 1.7) * 22;
    ctx.fillStyle = gate.isBoss ? '#FDA4AF' : '#FDE047';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.8 + Math.sin(time * 6 + i) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Top pennant banner
  const bannerY = 38 + Math.sin(time * 4) * 3;
  ctx.fillStyle = gate.isBoss ? '#9F1239' : '#064E3B';
  ctx.strokeStyle = gate.isBoss ? '#FDA4AF' : '#34D399';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x - 58, bannerY, 116, 30, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (!mobilePerf) {
    ctx.fillStyle = '#020617';
    ctx.fillText(`SV.${gate.level} FİNİŞ`, x + 1, bannerY + 16);
  }
  ctx.fillStyle = gate.isBoss ? '#FFE4E6' : '#A7F3D0';
  ctx.fillText(`SV.${gate.level} FİNİŞ`, x, bannerY + 15);
  ctx.restore();
}

function drawPlayerBolts(
  ctx: CanvasRenderingContext2D,
  bolts: PlayerBolt[],
  mobilePerf: boolean
) {
  for (const b of bolts) {
    ctx.save();
    if (!mobilePerf) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.ellipse(b.x - 9, b.y, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, b.radius + 3, b.radius - 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(b.x + 2, b.y - 1, b.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBossProjectiles(
  ctx: CanvasRenderingContext2D,
  projectiles: BossProjectile[],
  time: number,
  mobilePerf: boolean
) {
  for (const proj of projectiles) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    if (!mobilePerf) {
      ctx.fillStyle = proj.color;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (proj.style === 'spike') {
      ctx.rotate(time * 9 + proj.id);
      ctx.fillStyle = proj.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? proj.radius * 1.2 : proj.radius * 0.55;
        const ang = (Math.PI * i) / 4;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = proj.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, proj.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = proj.coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, proj.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBossEntity(
  ctx: CanvasRenderingContext2D,
  boss: BossState,
  playableHeight: number,
  time: number,
  mobilePerf: boolean
) {
  // 1. Telegraphed Laser Beam (Charging warning OR Active Beam)
  if (boss.beamState === 'charging') {
    const pulse = 0.28 + Math.abs(Math.sin(time * 18)) * 0.35;
    ctx.save();
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
    ctx.fillRect(0, boss.beamY - boss.beamHeight * 0.5, boss.x, boss.beamHeight);
    ctx.strokeStyle = '#FDA4AF';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.moveTo(0, boss.beamY);
    ctx.lineTo(boss.x, boss.beamY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = '800 12px "Bricolage Grotesque", sans-serif';
    ctx.fillStyle = '#FFE4E6';
    ctx.textAlign = 'left';
    ctx.fillText('LAZER UYARISI!', 24, Math.max(24, boss.beamY - boss.beamHeight * 0.6));
    ctx.restore();
  } else if (boss.beamState === 'firing') {
    ctx.save();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.fillRect(0, boss.beamY - boss.beamHeight * 0.72, boss.x, boss.beamHeight * 1.44);
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(0, boss.beamY - boss.beamHeight * 0.48, boss.x, boss.beamHeight * 0.96);
    ctx.fillStyle = '#FFF1F2';
    ctx.fillRect(0, boss.beamY - boss.beamHeight * 0.2, boss.x, boss.beamHeight * 0.4);
    ctx.restore();
  }

  const palette =
    boss.archetype === 'cyber_drone'
      ? { body: '#1E293B', trim: '#22D3EE', eye: '#EC4899', aura: 'rgba(34, 211, 238, 0.28)' }
      : boss.archetype === 'lava_wyrm'
        ? { body: '#7F1D1D', trim: '#F97316', eye: '#FDE047', aura: 'rgba(249, 115, 22, 0.3)' }
        : boss.archetype === 'cosmic_titan'
          ? { body: '#4C1D95', trim: '#E879F9', eye: '#38BDF8', aura: 'rgba(168, 85, 247, 0.34)' }
          : { body: '#475569', trim: '#F59E0B', eye: '#EF4444', aura: 'rgba(245, 158, 11, 0.26)' };

  const isFullBoss = boss.kind === 'boss';
  const r = boss.radius;

  ctx.save();
  ctx.translate(boss.x, boss.y);

  // Outer aura ring
  if (!mobilePerf) {
    ctx.fillStyle = boss.enraged ? 'rgba(244, 63, 94, 0.36)' : palette.aura;
    ctx.beginPath();
    ctx.arc(0, 0, r + 14 + Math.sin(time * 7) * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated Boss Wings / Thrusters behind main hull
  const wingBeat = Math.sin(time * (boss.enraged ? 14 : 9)) * 0.28;
  ctx.save();
  ctx.rotate(wingBeat);
  ctx.fillStyle = boss.hitFlash > 0 ? '#FFFFFF' : palette.trim;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(4, -8);
  ctx.lineTo(r + 22, -r * 0.95);
  ctx.lineTo(r + 12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(4, 8);
  ctx.lineTo(r + 22, r * 0.95);
  ctx.lineTo(r + 12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Boss Body Hull
  ctx.fillStyle = boss.hitFlash > 0 ? '#FFFFFF' : palette.body;
  ctx.strokeStyle = boss.enraged ? '#F43F5E' : '#0F172A';
  ctx.lineWidth = isFullBoss ? 3.5 : 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Metallic armor bands
  ctx.strokeStyle = boss.hitFlash > 0 ? '#E2E8F0' : palette.trim;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.72, -Math.PI * 0.75, Math.PI * 0.75);
  ctx.stroke();

  // Full Boss Crown / Horns
  if (isFullBoss) {
    ctx.fillStyle = boss.enraged ? '#F43F5E' : '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -r + 5);
    ctx.lineTo(-20, -r - 16);
    ctx.lineTo(-4, -r - 4);
    ctx.lineTo(4, -r - 20);
    ctx.lineTo(12, -r - 4);
    ctx.lineTo(22, -r - 14);
    ctx.lineTo(16, -r + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Menacing Boss Visor / Glowing Eye facing LEFT toward player
  ctx.fillStyle = '#020617';
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, -r * 0.34, r * 0.75, r * 0.44, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = boss.enraged ? '#F43F5E' : palette.eye;
  ctx.beginPath();
  ctx.arc(-r * 0.45, -r * 0.12, isFullBoss ? 6.5 : 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.48, -r * 0.15, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Boss Cannon Snout / Jaw facing left
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = palette.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-r - 10, r * 0.08, 22, 14, 4);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Subtle ground danger shadow beneath boss
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.22)';
  ctx.beginPath();
  ctx.ellipse(boss.x, playableHeight - 4, r * 0.9, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCelestialBody(ctx: CanvasRenderingContext2D, biome: BiomeTheme, time: number) {
  const cx = WORLD_WIDTH * 0.78;
  const cy = biome.celestialStyle === 'sunset' ? 165 : biome.isNight ? 92 : 112;

  ctx.save();
  ctx.fillStyle = biome.sunGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, 62 + Math.sin(time * 2) * 3, 0, Math.PI * 2);
  ctx.fill();

  if (biome.celestialStyle === 'crescent') {
    ctx.fillStyle = biome.sunColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = biome.skyTop;
    ctx.beginPath();
    ctx.arc(cx + 10, cy - 6, 23, 0, Math.PI * 2);
    ctx.fill();
  } else if (biome.celestialStyle === 'volcanic') {
    ctx.fillStyle = biome.sunColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = biome.skyTop;
    ctx.beginPath();
    ctx.arc(cx, cy, 27, 0, Math.PI * 2);
    ctx.fill();
  } else if (biome.celestialStyle === 'cyber') {
    const cyberGrad = ctx.createLinearGradient(cx, cy - 36, cx, cy + 36);
    cyberGrad.addColorStop(0, '#FDE047');
    cyberGrad.addColorStop(0.55, '#EC4899');
    cyberGrad.addColorStop(1, '#22D3EE');
    ctx.fillStyle = cyberGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = biome.skyTop;
    for (let s = 0; s < 4; s++) {
      ctx.fillRect(cx - 38, cy + 6 + s * 7, 76, 2.5);
    }
  } else if (biome.celestialStyle === 'cosmic') {
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52, 12, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = biome.sunColor;
    ctx.beginPath();
    ctx.arc(cx, cy, biome.celestialStyle === 'sunset' ? 42 : 32, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  opacity: number,
  rgbTint: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Subtle shaded underside puff for volumetric cloud depth
  ctx.fillStyle = `rgba(${rgbTint}, ${Math.max(0.08, opacity * 0.55)})`;
  ctx.beginPath();
  ctx.ellipse(24, 11, 34, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright sunlit top puffs
  ctx.fillStyle = `rgba(${rgbTint}, ${opacity})`;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(22, -7, 26, 0, Math.PI * 2);
  ctx.arc(48, 0, 20, 0, Math.PI * 2);
  ctx.arc(24, 7, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHills(
  ctx: CanvasRenderingContext2D,
  offset: number,
  groundY: number,
  color: string,
  height: number,
  wavelength: number,
  alpha = 1,
  crestHighlight?: string
) {
  ctx.save();
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  const start = -(offset % wavelength);
  for (let x = start - wavelength; x <= WORLD_WIDTH + wavelength; x += wavelength) {
    ctx.quadraticCurveTo(x + wavelength * 0.5, groundY - height, x + wavelength, groundY);
  }
  ctx.lineTo(WORLD_WIDTH, groundY);
  ctx.closePath();
  ctx.fill();

  if (crestHighlight) {
    ctx.strokeStyle = crestHighlight;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    for (let x = start - wavelength; x <= WORLD_WIDTH + wavelength; x += wavelength) {
      if (x === start - wavelength) ctx.moveTo(x, groundY);
      ctx.quadraticCurveTo(x + wavelength * 0.5, groundY - height, x + wavelength, groundY);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawBiomeScenery(
  ctx: CanvasRenderingContext2D,
  offset: number,
  groundY: number,
  biome: BiomeTheme,
  time: number
) {
  const spacing = biome.sceneryStyle === 'cyber' ? 230 : 300;
  const start = -(offset % spacing);

  for (let x = start - spacing; x <= WORLD_WIDTH + spacing; x += spacing) {
    const anchorX = x + 90;
    if (biome.sceneryStyle === 'acacia' || biome.sceneryStyle === 'sakura') {
      const trunkH = 46;
      ctx.strokeStyle = biome.sceneryPrimary;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(anchorX, groundY);
      ctx.lineTo(anchorX, groundY - trunkH);
      ctx.moveTo(anchorX, groundY - trunkH + 16);
      ctx.lineTo(anchorX - 18, groundY - trunkH - 4);
      ctx.moveTo(anchorX, groundY - trunkH + 12);
      ctx.lineTo(anchorX + 20, groundY - trunkH - 2);
      ctx.stroke();

      const canopyColor =
        biome.sceneryStyle === 'sakura' ? biome.sceneryAccent : biome.sceneryPrimary;
      ctx.fillStyle = canopyColor;
      ctx.beginPath();
      ctx.ellipse(anchorX, groundY - trunkH - 6, 40, 12.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(anchorX - 18, groundY - trunkH - 2, 22, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(anchorX + 20, groundY - trunkH - 1, 20, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit canopy highlight
      ctx.fillStyle = adjustHex(canopyColor, 26);
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(anchorX - 4, groundY - trunkH - 10, 24, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (biome.sceneryStyle === 'pine') {
      // Multi-tiered frost pine
      ctx.fillStyle = biome.sceneryPrimary;
      ctx.fillRect(anchorX - 4, groundY - 14, 8, 14);
      for (let tier = 0; tier < 2; tier++) {
        const baseW = tier === 0 ? 26 : 19;
        const baseY = groundY - (tier === 0 ? 10 : 34);
        const topY = groundY - (tier === 0 ? 52 : 82);
        ctx.fillStyle = biome.sceneryPrimary;
        ctx.beginPath();
        ctx.moveTo(anchorX, topY);
        ctx.lineTo(anchorX - baseW, baseY);
        ctx.lineTo(anchorX + baseW, baseY);
        ctx.closePath();
        ctx.fill();
      }
      // Snow cap
      ctx.fillStyle = biome.sceneryAccent;
      ctx.beginPath();
      ctx.moveTo(anchorX, groundY - 82);
      ctx.lineTo(anchorX - 11, groundY - 54);
      ctx.lineTo(anchorX + 11, groundY - 54);
      ctx.closePath();
      ctx.fill();
    } else if (biome.sceneryStyle === 'volcano') {
      ctx.fillStyle = biome.sceneryPrimary;
      ctx.beginPath();
      ctx.moveTo(anchorX - 42, groundY);
      ctx.lineTo(anchorX - 10, groundY - 78);
      ctx.lineTo(anchorX + 10, groundY - 78);
      ctx.lineTo(anchorX + 44, groundY);
      ctx.closePath();
      ctx.fill();
      // Lava glow at crater rim & subtle magma fissure
      ctx.strokeStyle = biome.sceneryAccent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(anchorX - 9, groundY - 77);
      ctx.lineTo(anchorX + 9, groundY - 77);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(anchorX, groundY - 75);
      ctx.lineTo(anchorX - 6, groundY - 46);
      ctx.lineTo(anchorX + 4, groundY - 28);
      ctx.stroke();
    } else if (biome.sceneryStyle === 'cyber') {
      const h1 = 80;
      const h2 = 56;
      ctx.fillStyle = biome.sceneryPrimary;
      ctx.fillRect(anchorX - 26, groundY - h1, 30, h1);
      ctx.fillRect(anchorX + 12, groundY - h2, 26, h2);
      ctx.fillStyle = biome.sceneryAccent;
      ctx.fillRect(anchorX - 26, groundY - h1, 30, 3);
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 3 + x);
      for (let wy = 14; wy < h1 - 10; wy += 14) {
        ctx.fillRect(anchorX - 20, groundY - h1 + wy, 6, 4);
        ctx.fillRect(anchorX - 10, groundY - h1 + wy, 6, 4);
      }
      ctx.fillStyle = '#E879F9';
      ctx.fillRect(anchorX + 12, groundY - h2, 26, 2.5);
      ctx.fillRect(anchorX + 18, groundY - h2 + 12, 14, 3);
      ctx.fillRect(anchorX + 18, groundY - h2 + 24, 14, 3);
      ctx.globalAlpha = 1;
    } else if (biome.sceneryStyle === 'crystal') {
      ctx.fillStyle = biome.sceneryAccent;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(anchorX - 15, groundY);
      ctx.lineTo(anchorX - 4, groundY - 68);
      ctx.lineTo(anchorX + 8, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.moveTo(anchorX - 4, groundY - 68);
      ctx.lineTo(anchorX - 1, groundY);
      ctx.lineTo(anchorX + 8, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(anchorX + 4, groundY);
      ctx.lineTo(anchorX + 16, groundY - 46);
      ctx.lineTo(anchorX + 26, groundY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawBiomeAtmosphere(
  ctx: CanvasRenderingContext2D,
  biome: BiomeTheme,
  playableHeight: number,
  time: number,
  mobilePerf = false
) {
  if (biome.ambientStyle === 'none') return;
  ctx.save();
  const baseCount = biome.ambientStyle === 'snow' || biome.ambientStyle === 'sakura' ? 24 : 18;
  const count = mobilePerf ? Math.ceil(baseCount * 0.5) : baseCount;

  for (let i = 0; i < count; i++) {
    const seedX = (i * 193 + 47) % WORLD_WIDTH;
    const speedY =
      biome.ambientStyle === 'embers'
        ? -(28 + (i % 4) * 10)
        : biome.ambientStyle === 'dust'
          ? 8 + (i % 3) * 4
          : 26 + (i % 4) * 11;
    const driftX = Math.sin(time * 1.6 + i * 1.3) * 24 - time * (16 + (i % 3) * 7);
    const px = (((seedX + driftX) % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
    const rawY = ((i * 89 + time * speedY) % playableHeight + playableHeight) % playableHeight;

    if (mobilePerf) {
      if (biome.ambientStyle === 'sakura') {
        ctx.fillStyle = i % 2 === 0 ? '#FBCFE8' : '#F472B6';
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.ellipse(px, rawY, 3.8, 2, time * 1.6 + i, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome.ambientStyle === 'snow') {
        ctx.fillStyle = '#F0F9FF';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(px, rawY, i % 2 === 0 ? 2.6 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome.ambientStyle === 'embers') {
        ctx.fillStyle = i % 2 === 0 ? '#F97316' : '#FDE047';
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        ctx.arc(px, rawY, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome.ambientStyle === 'sparks') {
        ctx.fillStyle = i % 2 === 0 ? '#22D3EE' : '#E879F9';
        ctx.globalAlpha = 0.7;
        ctx.fillRect(px, rawY, 6, 2);
      } else {
        ctx.fillStyle = biome.ambientStyle === 'cosmic' ? '#C084FC' : '#FEF3C7';
        ctx.globalAlpha = biome.ambientStyle === 'cosmic' ? 0.65 : 0.4;
        ctx.beginPath();
        ctx.arc(px, rawY, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }

    if (biome.ambientStyle === 'sakura') {
      ctx.fillStyle = i % 2 === 0 ? '#FBCFE8' : '#F472B6';
      ctx.globalAlpha = 0.78;
      ctx.save();
      ctx.translate(px, rawY);
      ctx.rotate(time * 2 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (biome.ambientStyle === 'snow') {
      ctx.fillStyle = '#F0F9FF';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(px, rawY, i % 3 === 0 ? 3 : 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (biome.ambientStyle === 'embers') {
      ctx.fillStyle = i % 2 === 0 ? '#F97316' : '#FDE047';
      ctx.globalAlpha = 0.8;
      ctx.beginPath();
      ctx.arc(px, rawY, i % 3 === 0 ? 2.8 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (biome.ambientStyle === 'sparks') {
      ctx.fillStyle = i % 2 === 0 ? '#22D3EE' : '#E879F9';
      ctx.globalAlpha = 0.65;
      ctx.fillRect(px, rawY, 5, 2);
    } else if (biome.ambientStyle === 'cosmic') {
      ctx.fillStyle = i % 2 === 0 ? '#C084FC' : '#FDE047';
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(px, rawY, 2.1, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#FEF3C7';
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(px, rawY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPipePair(
  ctx: CanvasRenderingContext2D,
  pipe: PipePair,
  playableHeight: number,
  biome: BiomeTheme,
  mobilePerf = false
) {
  const capHeight = 26;
  const capOverhang = 6;
  const px = pipe.x;
  const pw = Math.max(24, pipe.width);
  const cw = pw + capOverhang * 2;
  const safeGapHeight = Math.max(48, pipe.gapHeight);
  const gapTop = Math.max(
    capHeight,
    Math.min(playableHeight - capHeight - safeGapHeight, pipe.gapTop)
  );
  const bottomY = Math.max(
    gapTop + safeGapHeight,
    Math.min(playableHeight - capHeight, gapTop + safeGapHeight)
  );

  const sprites = getPipeSprites(biome, pw, cw, capHeight);

  const topHeight = gapTop;
  if (topHeight > 0) {
    const segH = topHeight - capHeight;
    if (segH > 0) {
      drawPipeSegment(ctx, px, 0, pw, segH + 2, biome, mobilePerf, sprites?.body);
      // Soft under-cap shaft shadow
      ctx.fillStyle = 'rgba(2, 6, 23, 0.24)';
      ctx.fillRect(px + 2.5, Math.max(0, segH - 5), pw - 5, Math.min(5, segH));
    }
    drawPipeCap(
      ctx,
      px - capOverhang,
      topHeight - capHeight,
      cw,
      capHeight,
      biome,
      mobilePerf,
      sprites?.cap
    );
  }

  const bottomHeight = playableHeight - bottomY;
  if (bottomHeight > 0) {
    const segH = bottomHeight - capHeight;
    if (segH > 0) {
      drawPipeSegment(
        ctx,
        px,
        bottomY + capHeight - 2,
        pw,
        segH + 2,
        biome,
        mobilePerf,
        sprites?.body
      );
      // Soft cast shadow right beneath bottom cap
      ctx.fillStyle = 'rgba(2, 6, 23, 0.26)';
      ctx.fillRect(px + 2.5, bottomY + capHeight, pw - 5, Math.min(6, segH));
    }
    drawPipeCap(
      ctx,
      px - capOverhang,
      bottomY,
      cw,
      capHeight,
      biome,
      mobilePerf,
      sprites?.cap
    );
  }

  if (pipe.isRankedGold) {
    ctx.save();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
    ctx.lineWidth = 2.6;
    if (topHeight > 0) {
      ctx.strokeRect(px - capOverhang + 1, topHeight - capHeight + 1, cw - 2, capHeight - 2);
    }
    if (bottomHeight > 0) {
      ctx.strokeRect(px - capOverhang + 1, bottomY + 1, cw - 2, capHeight - 2);
    }
    ctx.fillStyle = '#FEF08A';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (topHeight > 16) {
      ctx.fillText('★ LİG +2', px + pw * 0.5, topHeight - capHeight * 0.5);
    }
    ctx.restore();
  }
}

function drawPipeSegment(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  biome: BiomeTheme,
  mobilePerf = false,
  cachedBody?: HTMLCanvasElement
) {
  if (h <= 0 || w <= 0) return;
  if (cachedBody) {
    ctx.drawImage(cachedBody, x, y, w, h);
    return;
  }

  if (mobilePerf) {
    ctx.fillStyle = biome.pipeMid;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = biome.pipeLight;
    ctx.fillRect(x + 8, y, 10, h);
    ctx.fillStyle = biome.pipeDark;
    ctx.fillRect(x + w - 12, y, 12, h);
  } else {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, biome.pipeDark);
    grad.addColorStop(0.22, biome.pipeLight);
    grad.addColorStop(0.45, biome.pipeMid);
    grad.addColorStop(0.85, biome.pipeDark);
    grad.addColorStop(1, adjustHex(biome.pipeDark, -15));
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }

  if (biome.pipeTrim) {
    ctx.fillStyle = biome.pipeTrim;
    ctx.fillRect(x + 8, y, 4, h);
  }

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'butt';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + h);
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
}

function drawPipeCap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  biome: BiomeTheme,
  mobilePerf = false,
  cachedCap?: HTMLCanvasElement
) {
  if (h <= 0 || w <= 0) return;
  if (cachedCap) {
    ctx.drawImage(cachedCap, x, y, w, h);
    return;
  }

  if (mobilePerf) {
    ctx.fillStyle = biome.pipeMid;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = biome.pipeCapHighlight;
    ctx.fillRect(x + 8, y + 2, 12, h - 4);
    ctx.fillStyle = biome.pipeDark;
    ctx.fillRect(x + w - 12, y, 12, h);
    if (biome.pipeTrim) {
      ctx.fillStyle = biome.pipeTrim;
      ctx.fillRect(x + 4, y + h * 0.5 - 2, w - 8, 4);
    }
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.strokeRect(x, y, w, h);
    return;
  }

  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, biome.pipeDark);
  grad.addColorStop(0.2, biome.pipeCapHighlight);
  grad.addColorStop(0.45, biome.pipeMid);
  grad.addColorStop(0.85, biome.pipeDark);
  grad.addColorStop(1, adjustHex(biome.pipeDark, -15));

  const r = Math.min(5, w / 2, h / 2);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.fill();

  if (biome.pipeTrim) {
    ctx.fillStyle = biome.pipeTrim;
    ctx.fillRect(x + 4, y + h * 0.5 - 2, w - 8, 4);
  }

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.stroke();
}

function drawGround(
  ctx: CanvasRenderingContext2D,
  groundOffset: number,
  groundY: number,
  biome: BiomeTheme,
  mobilePerf = false
) {
  const tile = getGroundTileCanvas(biome);
  if (tile) {
    const startX = -((groundOffset % GROUND_TILE_W + GROUND_TILE_W) % GROUND_TILE_W);
    for (let x = startX; x < WORLD_WIDTH; x += GROUND_TILE_W) {
      ctx.drawImage(tile, Math.round(x), groundY);
    }
    return;
  }

  ctx.fillStyle = biome.groundTop;
  ctx.fillRect(0, groundY, WORLD_WIDTH, 16);

  if (!mobilePerf) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, groundY, WORLD_WIDTH, 16);
    ctx.clip();

    ctx.fillStyle = biome.groundStripe;
    const stripeW = 28;
    const start = -(groundOffset % (stripeW * 2));
    for (let x = start - stripeW * 2; x < WORLD_WIDTH + stripeW * 2; x += stripeW * 2) {
      if (biome.groundStripeStyle === 'grid') {
        ctx.fillRect(x + 6, groundY + 3, stripeW - 4, 10);
      } else if (biome.groundStripeStyle === 'crystal') {
        ctx.beginPath();
        ctx.moveTo(x, groundY + 16);
        ctx.lineTo(x + stripeW * 0.5, groundY);
        ctx.lineTo(x + stripeW, groundY + 16);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(x, groundY + 16);
        ctx.lineTo(x + 12, groundY);
        ctx.lineTo(x + 12 + stripeW, groundY);
        ctx.lineTo(x + stripeW, groundY + 16);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  } else {
    ctx.fillStyle = biome.groundStripe;
    const stripeW = 28;
    const start = -(groundOffset % (stripeW * 2));
    for (let x = start; x < WORLD_WIDTH; x += stripeW * 2) {
      ctx.fillRect(x, groundY + 4, stripeW - 4, 9);
    }
  }

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(WORLD_WIDTH, groundY);
  ctx.stroke();

  const earthGrad = ctx.createLinearGradient(0, groundY + 16, 0, WORLD_HEIGHT);
  earthGrad.addColorStop(0, biome.earthTop);
  earthGrad.addColorStop(0.25, biome.earthMid);
  earthGrad.addColorStop(1, biome.earthBottom);
  ctx.fillStyle = earthGrad;
  ctx.fillRect(0, groundY + 16, WORLD_WIDTH, GROUND_HEIGHT - 16);
}

function drawPeanut(ctx: CanvasRenderingContext2D, peanut: PeanutBonus, time: number) {
  const bob = Math.sin(time * 5 + peanut.bobPhase) * 5;
  const px = peanut.x;
  const py = peanut.y + bob;

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.sin(time * 3 + peanut.bobPhase) * 0.25);

  ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
  ctx.beginPath();
  ctx.arc(0, 0, peanut.radius + 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F59E0B';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2.2;

  ctx.beginPath();
  ctx.ellipse(-5, 0, 8.5, 7, -0.2, 0, Math.PI * 2);
  ctx.ellipse(5, 0, 8, 6.5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.ellipse(-5, -2.5, 4, 2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCosmeticCrate(ctx: CanvasRenderingContext2D, crate: CosmeticCrate, time: number) {
  const bob = Math.sin(time * 4.2 + crate.bobPhase) * 6;
  const cx = crate.x;
  const cy = crate.y + bob;
  const half = crate.size / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(time * 2.5 + crate.bobPhase) * 0.12);

  const pulse = 1 + Math.sin(time * 6) * 0.12;
  ctx.fillStyle = 'rgba(168, 85, 247, 0.30)';
  ctx.beginPath();
  ctx.arc(0, 0, half * 1.55 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#9333EA';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-half, -half, crate.size, crate.size, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.fillRect(-3.5, -half + 1, 7, crate.size - 2);
  ctx.fillRect(-half + 1, -3.5, crate.size - 2, 7);

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.ellipse(-6, -half - 3, 6, 4, -0.35, 0, Math.PI * 2);
  ctx.ellipse(6, -half - 3, 6, 4, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 13px "Bricolage Grotesque", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 0, 1);

  ctx.restore();
}

function getSuitLegColors(suitShape: string): { fill: string; stroke: string } {
  switch (suitShape) {
    case 'police':
      return { fill: '#1E3A8A', stroke: '#0F172A' };
    case 'astronaut_suit':
      return { fill: '#CBD5E1', stroke: '#475569' };
    case 'knight':
      return { fill: '#94A3B8', stroke: '#1E293B' };
    case 'superhero':
      return { fill: '#1D4ED8', stroke: '#0F172A' };
    case 'samurai':
      return { fill: '#7F1D1D', stroke: '#0F172A' };
    case 'pharaoh':
      return { fill: '#D97706', stroke: '#451A03' };
    case 'king_robe':
      return { fill: '#4C1D95', stroke: '#0F172A' };
    case 'doctor':
    case 'chef_suit':
      return { fill: '#334155', stroke: '#0F172A' };
    case 'surypap':
      return { fill: '#EF4444', stroke: '#0F172A' };
    case 'bass':
      return { fill: '#0F172A', stroke: '#020617' };
    case 'swamp':
      return { fill: '#0F172A', stroke: '#020617' };
    case 'frind':
      return { fill: '#0B0F19', stroke: '#312E81' };
    case 'filyman':
      return { fill: '#15803D', stroke: '#052E16' };
    case 'golden_rings':
      return { fill: '#D97706', stroke: '#451A03' };
    case 'shadow_monarch':
      return { fill: '#09090B', stroke: '#A855F7' };
    case 'fisherman_coat':
      return { fill: '#1E3A8A', stroke: '#0F172A' };
    case 'diver_pro':
      return { fill: '#0369A1', stroke: '#0F172A' };
    case 'street_hoodie':
      return { fill: '#1E1B4B', stroke: '#22D3EE' };
    case 'cartoon_magician':
      return { fill: '#4C1D95', stroke: '#0F172A' };
    case 'toon_dino':
      return { fill: '#15803D', stroke: '#052E16' };
    case 'candy_knight':
      return { fill: '#EC4899', stroke: '#0F172A' };
    case 'mecha_titanium':
      return { fill: '#334155', stroke: '#0F172A' };
    case 'cosmic_wiz':
      return { fill: '#312E81', stroke: '#0F172A' };
    case 'secret_aurora_cloak':
      return { fill: '#0F766E', stroke: '#042F2E' };
    case 'secret_shadow_assassin':
      return { fill: '#18181B', stroke: '#F43F5E' };
    case 'secret_ancient_dragon':
      return { fill: '#7F1D1D', stroke: '#FACC15' };
    case 'secret_solar_pharaoh':
      return { fill: '#B45309', stroke: '#451A03' };
    case 'secret_star_guardian':
      return { fill: '#312E81', stroke: '#FDE047' };
    case 'secret_void_runes':
      return { fill: '#020617', stroke: '#22D3EE' };
    default:
      return { fill: '#0F172A', stroke: '#020617' };
  }
}

function drawElephantSuitOverlay(
  ctx: CanvasRenderingContext2D,
  suitShape: string,
  r: number,
  suitItem?: CosmeticItem
) {
  // 1. Clipped torso garment layered over body + lower ear
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-2, 1, r + 2, r - 2, 0, 0, Math.PI * 2);
  ctx.clip();

  const drawBaseTorsoPath = (topY = -1) => {
    ctx.beginPath();
    ctx.moveTo(-28, topY + 2);
    ctx.quadraticCurveTo(-8, topY - 4, 8, topY + 2);
    ctx.lineTo(24, topY + 6);
    ctx.lineTo(24, 24);
    ctx.lineTo(-28, 24);
    ctx.closePath();
  };

  if (suitShape === 'tuxedo') {
    const suitGrad = ctx.createLinearGradient(-16, -4, 16, 22);
    suitGrad.addColorStop(0, '#1E293B');
    suitGrad.addColorStop(0.45, '#0F172A');
    suitGrad.addColorStop(1, '#020617');
    ctx.fillStyle = suitGrad;
    drawBaseTorsoPath(0);
    ctx.fill();

    // White dress shirt V-front
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(19, 4);
    ctx.lineTo(13, 21);
    ctx.lineTo(8, 21);
    ctx.closePath();
    ctx.fill();

    // Satin lapels
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(1, 7);
    ctx.lineTo(8, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(19, 4);
    ctx.lineTo(22, 8);
    ctx.lineTo(13, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold studs & pocket square
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(11.5, 11.5, 1.35, 0, Math.PI * 2);
    ctx.arc(11.2, 16, 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-6, 9);
    ctx.lineTo(-2, 6);
    ctx.lineTo(1, 9);
    ctx.closePath();
    ctx.fill();
  } else if (suitShape === 'tony_montana') {
    // 80s Tony Montana Ivory/Cream Double-Breasted Boss Blazer
    const tonySuitGrad = ctx.createLinearGradient(-18, -5, 18, 24);
    tonySuitGrad.addColorStop(0, '#FFFFFF');
    tonySuitGrad.addColorStop(0.55, '#F1F5F9');
    tonySuitGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = tonySuitGrad;
    drawBaseTorsoPath(0);
    ctx.fill();

    // Subtle pinstripe tailored contour lines
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
    ctx.lineWidth = 0.85;
    for (let sx = -18; sx <= 16; sx += 6) {
      ctx.beginPath();
      ctx.moveTo(sx, 4);
      ctx.lineTo(sx - 2, 22);
      ctx.stroke();
    }

    // Deep Crimson / Burgundy Silk Dress Shirt V-Plunge
    const silkGrad = ctx.createLinearGradient(5, 2, 16, 22);
    silkGrad.addColorStop(0, '#DC2626');
    silkGrad.addColorStop(0.55, '#991B1B');
    silkGrad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = silkGrad;
    ctx.beginPath();
    ctx.moveTo(4, 1.5);
    ctx.lineTo(20, 4);
    ctx.lineTo(13.5, 22);
    ctx.lineTo(7, 22);
    ctx.closePath();
    ctx.fill();

    // 24K Heavy Gold Curb Chain + Coin Medallion across open silk shirt
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(7.5, 5.5);
    ctx.quadraticCurveTo(12.8, 12.2, 17.5, 6.2);
    ctx.stroke();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(8.5, 6.2);
    ctx.quadraticCurveTo(12.8, 11.4, 16.5, 6.8);
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(12.8, 10.6, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wide 80s Sharp Peak Lapels in crisp snowy white
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4.5, 2);
    ctx.lineTo(-1.8, 7.5);
    ctx.lineTo(1.5, 11);
    ctx.lineTo(8, 21.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(19.5, 4);
    ctx.lineTo(23.5, 8.2);
    ctx.lineTo(20.5, 11.5);
    ctx.lineTo(13.2, 21.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red Rose Boutonniere pinned on left lapel (leaf + layered ruby rose)
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.ellipse(2.5, 10.2, 2.2, 1.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(1.2, 8.8, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(1.0, 8.5, 1.0, 0, Math.PI * 2);
    ctx.fill();

    // Double-Breasted 24K Gold Buttons (2x2) + Cufflink gleam
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 0.75;
    for (const [bx, by] of [
      [8.2, 14.2],
      [14.0, 14.6],
      [8.0, 18.8],
      [13.8, 19.2],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 1.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Folded Crimson Silk Pocket Square
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-7.5, 10.5);
    ctx.lineTo(-4.2, 6.8);
    ctx.lineTo(-1.2, 9.2);
    ctx.lineTo(0.8, 7.6);
    ctx.lineTo(1.5, 10.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'police') {
    ctx.fillStyle = '#1E3A8A';
    drawBaseTorsoPath(0);
    ctx.fill();

    // Crisp sky-blue collar & dark tie
    ctx.fillStyle = '#93C5FD';
    ctx.beginPath();
    ctx.moveTo(5, 2);
    ctx.lineTo(18, 4);
    ctx.lineTo(12, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(11, 4);
    ctx.lineTo(14, 4);
    ctx.lineTo(13.5, 16);
    ctx.lineTo(11, 18);
    ctx.lineTo(9.5, 16);
    ctx.closePath();
    ctx.fill();

    // Gold shoulder epaulettes & brass buttons + commissar badge
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-16, 1, 9, 3);
    ctx.beginPath();
    ctx.arc(1, 10, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(5, 14, 1.3, 0, Math.PI * 2);
    ctx.arc(5, 18.5, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'pirate') {
    ctx.fillStyle = '#991B1B';
    drawBaseTorsoPath(0);
    ctx.fill();

    // Cream pirate shirt V & black leather sash with gold buckle
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.moveTo(5, 2);
    ctx.lineTo(18, 4);
    ctx.lineTo(12, 16);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-19, 1, 9, 3);

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(-26, 11);
    ctx.lineTo(24, 13);
    ctx.lineTo(24, 17);
    ctx.lineTo(-26, 15);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(2, 11.5, 5, 4);
  } else if (suitShape === 'doctor') {
    ctx.fillStyle = '#F8FAFC';
    drawBaseTorsoPath(0);
    ctx.fill();

    // Teal scrubs V-neck underneath
    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(18, 4);
    ctx.lineTo(12, 17);
    ctx.closePath();
    ctx.fill();

    // Lab coat lapels
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(5, 2);
    ctx.lineTo(11, 18);
    ctx.moveTo(18, 4);
    ctx.lineTo(12, 18);
    ctx.stroke();

    // Red medical cross pocket
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-4, 9, 6, 2.2);
    ctx.fillRect(-2.1, 7.1, 2.2, 6);

    // Silver stethoscope around neck
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(9, 4, 7.5, 0.25, Math.PI * 0.95);
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(3, 9.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'chef_suit') {
    ctx.fillStyle = '#FFFFFF';
    drawBaseTorsoPath(0);
    ctx.fill();

    // Double-breasted seam & dark buttons
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(5, 22);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    for (const [bx, by] of [
      [3, 9],
      [3, 14],
      [9, 9],
      [9, 14],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Red chef neckerchief
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.lineTo(18, 3);
    ctx.lineTo(12, 8);
    ctx.closePath();
    ctx.fill();
  } else if (suitShape === 'astronaut_suit') {
    ctx.fillStyle = '#E2E8F0';
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Orange NASA stripes & chest life-support module
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-24, 6, 46, 3.2);
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-2, 9, 13, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(0.5, 11, 4, 2.5);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(6, 11, 3, 2.5);
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(0.5, 14.5, 8.5, 1.8);
  } else if (suitShape === 'ninja') {
    ctx.fillStyle = '#0F172A';
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Diagonal crimson katana strap & belt
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-18, 2);
    ctx.lineTo(14, 20);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-26, 12, 50, 4);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-26, 13, 50, 2);

    // Metallic throwing star badge
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(5, 9, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'knight') {
    const steelGrad = ctx.createLinearGradient(-16, -2, 16, 20);
    steelGrad.addColorStop(0, '#E2E8F0');
    steelGrad.addColorStop(0.55, '#94A3B8');
    steelGrad.addColorStop(1, '#475569');
    ctx.fillStyle = steelGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Plate seams & golden crest
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-22, 9);
    ctx.quadraticCurveTo(0, 12, 22, 9);
    ctx.moveTo(-20, 15);
    ctx.quadraticCurveTo(0, 18, 22, 15);
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.lineTo(9, 8);
    ctx.lineTo(7, 13);
    ctx.lineTo(4, 15);
    ctx.lineTo(1, 13);
    ctx.lineTo(-1, 8);
    ctx.closePath();
    ctx.fill();
  } else if (suitShape === 'superhero') {
    ctx.fillStyle = '#2563EB';
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Gold belt
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-26, 13, 50, 3.5);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(2, 12.5, 5, 4.5);

    // Heroic shield crest on chest
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, 5.5);
    ctx.lineTo(10, 7.5);
    ctx.lineTo(4, 12.5);
    ctx.lineTo(-2, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'samurai') {
    const samuraiMain = suitItem?.previewColor || '#7F1D1D';
    const samuraiAccent = suitItem?.accentColor || '#FDE047';
    ctx.fillStyle = samuraiMain;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Gold-laced armor bands
    ctx.fillStyle = suitItem?.id === 'suit_red_crimson_samurai' ? '#991B1B' : '#DC2626';
    ctx.fillRect(-26, 5, 50, 4);
    ctx.fillRect(-26, 12, 50, 4);
    ctx.strokeStyle = samuraiAccent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-24, 5);
    ctx.lineTo(22, 5);
    ctx.moveTo(-24, 9);
    ctx.lineTo(22, 9);
    ctx.moveTo(-24, 12);
    ctx.lineTo(22, 12);
    ctx.moveTo(-24, 16);
    ctx.lineTo(22, 16);
    ctx.stroke();
  } else if (suitShape === 'cyber_suit') {
    ctx.fillStyle = '#111827';
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Neon cyan & magenta glowing seams
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-24, 3);
    ctx.lineTo(-4, 8);
    ctx.lineTo(18, 6);
    ctx.moveTo(-14, 12);
    ctx.lineTo(14, 12);
    ctx.stroke();

    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(6, 12, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'vampire') {
    ctx.fillStyle = '#1E1B4B';
    drawBaseTorsoPath(0);
    ctx.fill();

    // Crimson waistcoat & white cravat + ruby gem
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.lineTo(18, 4);
    ctx.lineTo(14, 20);
    ctx.lineTo(6, 20);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(7, 3);
    ctx.lineTo(15, 4);
    ctx.lineTo(11, 11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(11, 7, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'pharaoh') {
    const goldGrad = ctx.createLinearGradient(-16, -2, 16, 20);
    goldGrad.addColorStop(0, '#FDE047');
    goldGrad.addColorStop(0.5, '#F59E0B');
    goldGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = goldGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Lapis & turquoise concentric Usekh broad collar
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(4, 0, 9.5, 0.2, Math.PI - 0.15);
    ctx.stroke();
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(4, 0, 14, 0.25, Math.PI - 0.2);
    ctx.stroke();

    // Scarab gem
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.ellipse(5, 11, 3, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'king_robe') {
    const robeColor = suitItem?.previewColor || '#581C87';
    const robeAccent = suitItem?.accentColor || '#FACC15';
    ctx.fillStyle = robeColor;
    drawBaseTorsoPath(0);
    ctx.fill();

    // Heavy royal gold chain & ruby centerpiece
    ctx.strokeStyle = robeAccent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(3, 3, 9, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = suitItem?.id === 'suit_red_phoenix_king' ? '#FDE047' : '#EF4444';
    ctx.beginPath();
    ctx.arc(4, 12, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Ermine white bottom border trim
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-26, 15, 50, 7);
    ctx.fillStyle = '#0F172A';
    for (let sx = -18; sx <= 16; sx += 8) {
      ctx.beginPath();
      ctx.arc(sx, 18, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suitShape === 'surypap') {
    // Crisp white Battle Body chestplate with golden pauldrons & red sash/briefs
    ctx.fillStyle = '#F8FAFC';
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Bold crimson red belt/briefs band + golden waist trim
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-26, 13, 50, 9);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-26, 11.5, 50, 2);

    // Armored rib seam + dark arm sleeve cuff
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-24, 5, 11, 5);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(4, 3);
    ctx.lineTo(4, 11);
    ctx.stroke();

    // Red chest emblem & bold golden shoulder pauldrons
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(7, 5, 6, 3.2);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-13, 3, 7.5, 4.4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(16, 4.5, 5.5, 3.5, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'bass') {
    // Iconic royal-blue open zip hoodie over crisp white undershirt
    const hoodGrad = ctx.createLinearGradient(-16, -2, 16, 22);
    hoodGrad.addColorStop(0, '#3B82F6');
    hoodGrad.addColorStop(0.55, '#2563EB');
    hoodGrad.addColorStop(1, '#1D4ED8');
    ctx.fillStyle = hoodGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // White undershirt V-front
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(6, 1);
    ctx.lineTo(17, 4);
    ctx.lineTo(13, 22);
    ctx.lineTo(7, 22);
    ctx.closePath();
    ctx.fill();

    // Crisp black jacket zipper edges
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(6, 1);
    ctx.lineTo(7, 22);
    ctx.moveTo(17, 4);
    ctx.lineTo(13, 22);
    ctx.stroke();

    // Kangaroo pocket & side sleeve highlight
    ctx.fillStyle = '#1E40AF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-14, 11, 16, 8, 2);
    ctx.fill();
    ctx.stroke();

    // White hoodie drawstrings
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(5.5, 3);
    ctx.lineTo(4, 11);
    ctx.moveTo(15.5, 5);
    ctx.lineTo(15.5, 12);
    ctx.stroke();
  } else if (suitShape === 'swamp') {
    // Sharp black business suit over white shirt & bright red necktie
    ctx.fillStyle = '#0F172A';
    drawBaseTorsoPath(0);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(18, 4);
    ctx.lineTo(12, 19);
    ctx.lineTo(7, 19);
    ctx.closePath();
    ctx.fill();

    // Blazer lapels
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(1.5, 7);
    ctx.lineTo(7, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bold crimson necktie
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(10, 3.5);
    ctx.lineTo(14, 3.5);
    ctx.lineTo(12.6, 16);
    ctx.lineTo(11, 18.5);
    ctx.lineTo(9.4, 16);
    ctx.closePath();
    ctx.fill();
  } else if (suitShape === 'frind') {
    // Deep shadowy cloak with subtle static pink & gold specks
    ctx.fillStyle = '#0B0F19';
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-20, 7);
    ctx.quadraticCurveTo(0, 14, 20, 9);
    ctx.stroke();

    ctx.fillStyle = '#EC4899';
    ctx.fillRect(-10, 10, 3, 2);
    ctx.fillRect(6, 14, 2.5, 2);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-2, 13, 3, 2);
    ctx.fillRect(11, 8, 2.5, 2);
  } else if (suitShape === 'filyman') {
    // Vibrant stem-green leafy tunic with light-green vine trim
    ctx.fillStyle = '#15803D';
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.moveTo(-24, 3);
    ctx.quadraticCurveTo(-4, 13, 22, 6);
    ctx.lineTo(22, 12);
    ctx.quadraticCurveTo(-4, 18, -24, 9);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#86EFAC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-20, 6);
    ctx.quadraticCurveTo(0, 14, 19, 9);
    ctx.stroke();
  } else if (suitShape === 'golden_rings') {
    // Imperial Astral Armor: royal obsidian-violet plating, molten gold ribs, cyan-gold hex reactor & tiered wing pauldron
    const darkArmorGrad = ctx.createLinearGradient(-18, -4, 18, 22);
    darkArmorGrad.addColorStop(0, '#3B0764');
    darkArmorGrad.addColorStop(0.45, '#0F172A');
    darkArmorGrad.addColorStop(1, '#020617');
    ctx.fillStyle = darkArmorGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Molten gold celestial V-chevron chest ribs & glowing edge lines
    const goldGrad = ctx.createLinearGradient(-18, 0, 20, 18);
    goldGrad.addColorStop(0, '#FEF9C3');
    goldGrad.addColorStop(0.42, '#FACC15');
    goldGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    ctx.moveTo(-20, 1);
    ctx.quadraticCurveTo(2, 11, 21, 3);
    ctx.lineTo(19, 10.5);
    ctx.quadraticCurveTo(2, 16, -20, 7.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-19, 13.5);
    ctx.quadraticCurveTo(1, 18, 20, 13);
    ctx.stroke();

    // Heavy gilded emperor belt with cyan gem buckle
    ctx.fillStyle = goldGrad;
    ctx.fillRect(-26, 14.5, 50, 3.6);
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(4, 13);
    ctx.lineTo(7, 16.3);
    ctx.lineTo(4, 19.5);
    ctx.lineTo(1, 16.3);
    ctx.closePath();
    ctx.fill();

    // Astral Sun-Crest chest arc reactor (golden ring + cyan core + cross flare)
    const rx = 5;
    const ry = 9.5;
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(rx, ry, 2.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(rx, ry, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Tiered celestial wing shoulder pauldron with spiked fins & diamond jewel
    ctx.fillStyle = goldGrad;
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-21, 3);
    ctx.lineTo(-16, -3.5);
    ctx.lineTo(-6, -1);
    ctx.lineTo(-4, 4.5);
    ctx.lineTo(-15, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.moveTo(-18.5, 1.5);
    ctx.lineTo(-14, -1.5);
    ctx.lineTo(-8, 1);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();
  } else if (suitShape === 'shadow_monarch') {
    const isCrimsonMonarch = suitItem?.id === 'suit_red_blood_monarch';
    const ribColor = suitItem?.accentColor && isCrimsonMonarch ? suitItem.accentColor : '#A855F7';
    const coreGlow = isCrimsonMonarch ? '#EF4444' : '#F43F5E';
    const shadowGrad = ctx.createLinearGradient(-18, -4, 18, 22);
    shadowGrad.addColorStop(0, isCrimsonMonarch ? '#7F1D1D' : '#18181B');
    shadowGrad.addColorStop(0.5, isCrimsonMonarch ? '#450A0A' : '#09090B');
    shadowGrad.addColorStop(1, '#000000');
    ctx.fillStyle = shadowGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Obsidian / Crimson monarch armor ribs
    ctx.strokeStyle = ribColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, 3);
    ctx.quadraticCurveTo(0, 12, 20, 4);
    ctx.moveTo(-18, 11);
    ctx.quadraticCurveTo(0, 17, 20, 11);
    ctx.stroke();

    // Glowing Abyss Core
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = coreGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(5, 9, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(5, 9, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'fisherman_coat') {
    // Rich shaded yellow oilskin slicker + waterproof chest seams + embroidered fish badge
    const coatGrad = ctx.createLinearGradient(-22, -16, 18, 22);
    coatGrad.addColorStop(0, '#FEF08A');
    coatGrad.addColorStop(0.45, '#FACC15');
    coatGrad.addColorStop(1, '#CA8A04');
    ctx.fillStyle = coatGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Navy waterproof hem & storm flap
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(-26, 12.5, 50, 7);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-25, 12.5);
    ctx.lineTo(22, 12.5);
    ctx.stroke();

    // Vertical storm flap + brass snaps
    ctx.fillStyle = '#EAB308';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(4, -2, 6.5, 15.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    for (const by of [2.5, 7, 11]) {
      ctx.beginPath();
      ctx.arc(7.2, by, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stitched tackle pocket & cute silver-cyan fish emblem
    ctx.fillStyle = '#EAB308';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-14, 5, 13, 8.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(-7, 9.2, 3.6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 9.2);
    ctx.lineTo(-12.2, 7.6);
    ctx.lineTo(-12.2, 10.8);
    ctx.closePath();
    ctx.fill();
  } else if (suitShape === 'diver_pro') {
    const suitGrad = ctx.createLinearGradient(-22, -16, 18, 22);
    suitGrad.addColorStop(0, '#38BDF8');
    suitGrad.addColorStop(0.45, '#0284C7');
    suitGrad.addColorStop(1, '#0C4A6E');
    ctx.fillStyle = suitGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Tactical neoprene chest harness & oxygen hose
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-14, 2, 26, 15, 4);
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-24, 9);
    ctx.quadraticCurveTo(-8, 12, 16, 8);
    ctx.stroke();

    // Brass depth gauge with glowing cyan dial
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(5, 9, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.arc(5, 9, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(5, 9);
    ctx.lineTo(7, 7.2);
    ctx.stroke();
  } else if (suitShape === 'street_hoodie') {
    const hoodGrad = ctx.createLinearGradient(-22, -16, 18, 22);
    hoodGrad.addColorStop(0, '#4338CA');
    hoodGrad.addColorStop(0.55, '#312E81');
    hoodGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = hoodGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Neon cyan & magenta techwear chevrons
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-22, 5);
    ctx.lineTo(-4, 10);
    ctx.lineTo(18, 4);
    ctx.stroke();
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-20, 12.5);
    ctx.lineTo(16, 12.5);
    ctx.stroke();

    // Kangaroo pocket & hanging hoodie drawstrings
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-12, 7.5, 13, 8.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, 2);
    ctx.lineTo(7, 10);
    ctx.moveTo(12, 2);
    ctx.lineTo(12, 9);
    ctx.stroke();
  } else if (suitShape === 'park_manager') {
    // Crisp crisp cream shirt underneath + forest-green Park Ranger utility vest & gold badge
    const parkGrad = ctx.createLinearGradient(-22, -14, 18, 22);
    parkGrad.addColorStop(0, '#22C55E');
    parkGrad.addColorStop(0.5, '#15803D');
    parkGrad.addColorStop(1, '#14532D');
    ctx.fillStyle = parkGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Khaki utility belt & golden park shield badge
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-25, 12, 48, 4.5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-2, 11.5, 6, 5.5);

    // Shirt V-front + dark green tie
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(12, -1);
    ctx.lineTo(6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.lineTo(7.5, 1);
    ctx.lineTo(7, 10.5);
    ctx.lineTo(5.5, 12.2);
    ctx.lineTo(4, 10.5);
    ctx.closePath();
    ctx.fill();

    // Gold ranger shield crest
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-9, 7, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'gentleman_candy') {
    // Dapper pastel-rose vintage gentleman tailcoat & gold pocket-watch chain
    const roseGrad = ctx.createLinearGradient(-22, -14, 18, 22);
    roseGrad.addColorStop(0, '#FBCFE8');
    roseGrad.addColorStop(0.5, '#F472B6');
    roseGrad.addColorStop(1, '#BE185D');
    ctx.fillStyle = roseGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Cream waistcoat & vintage gold watch chain
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.roundRect(-2, 1, 14, 16, 3);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.quadraticCurveTo(-4, 13, 6, 8);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(6, 8, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'park_denim_vest') {
    // 80s Sleeveless Ripped Denim Vest over crisp white tee + Red Dojo Sash!
    ctx.fillStyle = '#F8FAFC';
    drawBaseTorsoPath(-1);
    ctx.fill();

    const denimGrad = ctx.createLinearGradient(-24, -10, 14, 20);
    denimGrad.addColorStop(0, '#3B82F6');
    denimGrad.addColorStop(0.55, '#1D4ED8');
    denimGrad.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = denimGrad;
    ctx.beginPath();
    ctx.ellipse(-7, 7, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Seam stitching & gold lightning rocker patch
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([2.5, 2]);
    ctx.beginPath();
    ctx.moveTo(-14, 1);
    ctx.lineTo(-14, 15);
    ctx.moveTo(4, 1);
    ctx.lineTo(4, 15);
    ctx.stroke();
    ctx.setLineDash([]);

    // Red martial arts belt sash!
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-24, 12.5, 46, 4.5);
    ctx.strokeRect(-24, 12.5, 46, 4.5);
  } else if (suitShape === 'cartoon_magician') {
    // Rich Starry Velvet Magician Coat + White Vest + Gold Watch Chain
    const magGrad = ctx.createLinearGradient(-22, -4, 20, 22);
    magGrad.addColorStop(0, '#A855F7');
    magGrad.addColorStop(0.55, '#6D28D9');
    magGrad.addColorStop(1, '#2E1065');
    ctx.fillStyle = magGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // White waistcoat V-insert & gold buttons
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.lineTo(18, 4);
    ctx.lineTo(12, 22);
    ctx.lineTo(5, 22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Satin crimson lapels
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.lineTo(-2, 7);
    ctx.lineTo(5, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold star sparkles & pocket watch chain
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, 13);
    ctx.quadraticCurveTo(-2, 19, 8, 13);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    for (const [sx, sy] of [
      [-15, 7],
      [-7, 13],
      [-18, 17],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suitShape === 'toon_dino') {
    // Vibrant Cartoon Dino Onesie + Ribbed Cream Belly + Polka Spots
    const dinoGrad = ctx.createLinearGradient(-22, -4, 20, 22);
    dinoGrad.addColorStop(0, '#4ADE80');
    dinoGrad.addColorStop(0.55, '#22C55E');
    dinoGrad.addColorStop(1, '#15803D');
    ctx.fillStyle = dinoGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Ribbed cream belly oval
    ctx.fillStyle = '#FEF9C3';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(9, 13, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    for (const ry of [8, 13, 18]) {
      ctx.beginPath();
      ctx.moveTo(1, ry);
      ctx.lineTo(17, ry);
      ctx.stroke();
    }

    // Playful dark-green cartoon dino spots
    ctx.fillStyle = '#166534';
    for (const [dx, dy, dr] of [
      [-15, 7, 3.3],
      [-9, 16, 2.7],
      [-21, 14, 2.5],
    ]) {
      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suitShape === 'candy_knight') {
    // Pastel Strawberry & Mint Candy Knight Armor + Peppermint Shield Crest
    const candyGrad = ctx.createLinearGradient(-22, -4, 20, 22);
    candyGrad.addColorStop(0, '#F472B6');
    candyGrad.addColorStop(0.5, '#EC4899');
    candyGrad.addColorStop(1, '#BE185D');
    ctx.fillStyle = candyGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Mint frosting chest plate
    ctx.fillStyle = '#A7F3D0';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-8, 3, 24, 15, 5);
    ctx.fill();
    ctx.stroke();

    // Golden candy-star heart medallion on chest
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(4, 10.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(4, 10.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Peppermint stripe pauldron accent
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-15, 8, 6.5, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-19, 6);
    ctx.lineTo(-11, 10);
    ctx.stroke();
  } else if (suitShape === 'mecha_titanium') {
    // High-Tech Titanium & Crimson Anime Mecha Chestplate + Arc Reactor Core
    const mechGrad = ctx.createLinearGradient(-22, -4, 20, 22);
    mechGrad.addColorStop(0, '#F1F5F9');
    mechGrad.addColorStop(0.55, '#94A3B8');
    mechGrad.addColorStop(1, '#334155');
    ctx.fillStyle = mechGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Crimson mecha chest V-plate
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(18, 4);
    ctx.lineTo(13, 15);
    ctx.lineTo(-4, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Cyan Arc-Reactor Core
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(6, 9.5, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(6, 9.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5.3, 8.8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Industrial shoulder bolt seam
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-20, 12, 12, 3.2);
    ctx.strokeRect(-20, 12, 12, 3.2);
  } else if (suitShape === 'cosmic_wiz') {
    // Deep Nebula Cosmic Wizard Robe + Golden Crescent Sash + Stardust
    const wizGrad = ctx.createLinearGradient(-22, -4, 20, 22);
    wizGrad.addColorStop(0, '#4338CA');
    wizGrad.addColorStop(0.55, '#312E81');
    wizGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = wizGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Magenta-cyan nebula diagonal sash
    const nebGrad = ctx.createLinearGradient(-16, 2, 16, 20);
    nebGrad.addColorStop(0, '#EC4899');
    nebGrad.addColorStop(0.5, '#A855F7');
    nebGrad.addColorStop(1, '#22D3EE');
    ctx.fillStyle = nebGrad;
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.lineTo(18, 14);
    ctx.lineTo(14, 21);
    ctx.lineTo(-22, 11);
    ctx.closePath();
    ctx.fill();

    // Golden celestial crescent moon emblem
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(6, 9, 4.2, 0.4, Math.PI * 1.75);
    ctx.fill();
    ctx.stroke();

    // Twinkling star dots
    ctx.fillStyle = '#FEF9C3';
    for (const [sx, sy] of [
      [-12, 16],
      [-5, 6],
      [14, 7],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suitShape === 'secret_aurora_cloak') {
    // Northern Lights shimmering teal-to-violet knight tunic + diamond crest
    const aurGrad = ctx.createLinearGradient(-22, -4, 22, 22);
    aurGrad.addColorStop(0, '#0D9488');
    aurGrad.addColorStop(0.5, '#0F766E');
    aurGrad.addColorStop(1, '#581C87');
    ctx.fillStyle = aurGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.strokeStyle = '#5EEAD4';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-16, 7);
    ctx.quadraticCurveTo(0, 14, 18, 8);
    ctx.stroke();

    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(8, 5);
    ctx.lineTo(13, 10);
    ctx.lineTo(8, 15);
    ctx.lineTo(3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'secret_shadow_assassin') {
    // Sleek obsidian ninja-assassin chestplate with crimson sash + kunai badge
    const shGrad = ctx.createLinearGradient(-20, -4, 20, 22);
    shGrad.addColorStop(0, '#27272A');
    shGrad.addColorStop(0.6, '#09090B');
    shGrad.addColorStop(1, '#020617');
    ctx.fillStyle = shGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.moveTo(-18, 6);
    ctx.lineTo(20, 14);
    ctx.lineTo(16, 19);
    ctx.lineTo(-22, 11);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-6, 5);
    ctx.lineTo(6, 15);
    ctx.moveTo(6, 5);
    ctx.lineTo(-6, 15);
    ctx.stroke();
  } else if (suitShape === 'secret_ancient_dragon') {
    // Crimson dragon-scale armor plates with molten gold chest core
    const drGrad = ctx.createLinearGradient(-22, -4, 20, 22);
    drGrad.addColorStop(0, '#B91C1C');
    drGrad.addColorStop(0.55, '#7F1D1D');
    drGrad.addColorStop(1, '#450A0A');
    ctx.fillStyle = drGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.5;
    for (const [sx, sy] of [
      [-10, 8],
      [-2, 12],
      [6, 9],
      [-14, 15],
    ]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 4.2, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(10, 10, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(9.4, 9.4, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'secret_solar_pharaoh') {
    // Royal Sun-Gold & Turquoise Lapiz Pharaoh collar-breastplate
    const phGrad = ctx.createLinearGradient(-20, -4, 20, 22);
    phGrad.addColorStop(0, '#FEF08A');
    phGrad.addColorStop(0.45, '#F59E0B');
    phGrad.addColorStop(1, '#92400E');
    ctx.fillStyle = phGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    // Turquoise & cobalt Egyptian pectoral stripes
    ctx.fillStyle = '#06B6D4';
    ctx.fillRect(-16, 6, 34, 3.5);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(-14, 11.5, 30, 3);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(8, 10, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'secret_star_guardian') {
    // Celestial Star-Guardian gold-trimmed royal indigo tunic + twinkling star
    const sgGrad = ctx.createLinearGradient(-20, -4, 20, 22);
    sgGrad.addColorStop(0, '#4F46E5');
    sgGrad.addColorStop(0.6, '#312E81');
    sgGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = sgGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 === 0 ? 5.6 : 2.3;
      const aa = (Math.PI * i) / 4;
      const px = 7 + Math.cos(aa) * rr;
      const py = 11 + Math.sin(aa) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 15);
    ctx.lineTo(18, 15);
    ctx.stroke();
  } else if (suitShape === 'secret_void_runes') {
    // Obsidian Void Emperor coat with glowing cyan-violet arcane runes
    const vrGrad = ctx.createLinearGradient(-20, -4, 20, 22);
    vrGrad.addColorStop(0, '#0F172A');
    vrGrad.addColorStop(0.5, '#020617');
    vrGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = vrGrad;
    drawBaseTorsoPath(-1);
    ctx.fill();

    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(4, 5);
    ctx.lineTo(11, 10);
    ctx.lineTo(4, 15);
    ctx.lineTo(11, 18);
    ctx.moveTo(-10, 7);
    ctx.lineTo(-5, 13);
    ctx.lineTo(-10, 17);
    ctx.stroke();

    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(8, 10, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // 2. Tailored Collar / Neckline Seam ON TOP of body+ear seam (unclipped so collars look crisp!)
  ctx.save();
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.1;

  if (suitShape === 'tuxedo') {
    // Upper collar rim over tucked ear + Crimson Bow Tie
    ctx.beginPath();
    ctx.moveTo(-21, 1);
    ctx.quadraticCurveTo(-5, -2, 8, 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(12, 5.5);
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-5.5, -3.5);
    ctx.lineTo(-5.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(5.5, -3.5);
    ctx.lineTo(5.5, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (suitShape === 'tony_montana') {
    // 80s Wide Open Crimson Silk Butterfly Collar framing the white lapels + gold tiepin gleam
    ctx.beginPath();
    ctx.moveTo(-21, 1);
    ctx.quadraticCurveTo(-5, -2, 8, 2);
    ctx.stroke();

    const collarSilk = '#B91C1C';
    ctx.fillStyle = collarSilk;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.65;
    // Left flared butterfly collar wing over white lapel
    ctx.beginPath();
    ctx.moveTo(4, 1.5);
    ctx.lineTo(-4.5, -1.5);
    ctx.lineTo(-2.5, 5.5);
    ctx.lineTo(6.5, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right flared butterfly collar wing
    ctx.beginPath();
    ctx.moveTo(19, 3.5);
    ctx.lineTo(24.5, 1.2);
    ctx.lineTo(23.5, 7.2);
    ctx.lineTo(16.5, 6.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Tiny shimmering diamond lapel spark
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-0.8, 3.4, 1.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'vampire') {
    // High spiked Dracula collar framing neck & ear
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-17, -9);
    ctx.lineTo(-3, 0);
    ctx.lineTo(13, 4);
    ctx.lineTo(5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'king_robe') {
    // Fluffy white ermine fur collar
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(-14, -2, 28, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    for (const sx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(sx, 1.5, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suitShape === 'astronaut_suit') {
    // Metallic EVA neck ring
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-12, -2, 27, 6, 3);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'cyber_suit') {
    // Glowing techwear high collar
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-15, -6);
    ctx.lineTo(13, 3);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'surypap') {
    // Knotted crimson hero scarf collar wrapping neck & chest
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-15, -2.5, 30, 7, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(10, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'bass') {
    // Fluffy light-grey winter hood fur rim collar
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.roundRect(-16, -2.5, 31, 7.2, 3.6);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'filyman') {
    // Pointed green flower sepal calyx leaves around neck
    ctx.fillStyle = '#22C55E';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 1.5;
    for (const sx of [-12, -4, 4, 12]) {
      ctx.beginPath();
      ctx.moveTo(sx - 4, -1);
      ctx.lineTo(sx, 6.5);
      ctx.lineTo(sx + 4, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (suitShape === 'golden_rings') {
    // Twin astral golden + cyan halo collar rings around neck
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 2.2, 18, 4.8, 0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 1.4, 14.5, 3.3, -0.08, 0, Math.PI * 2);
    ctx.stroke();
  } else if (suitShape === 'shadow_monarch') {
    const isCrimsonMonarch = suitItem?.id === 'suit_red_blood_monarch';
    // High spiked monarch collar with glowing violet/gold edge
    ctx.fillStyle = isCrimsonMonarch ? '#450A0A' : '#09090B';
    ctx.strokeStyle = isCrimsonMonarch ? (suitItem?.accentColor || '#FDE047') : '#A855F7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-18, -8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(14, 4);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'fisherman_coat') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-15, -2.5, 29, 7, 3.2);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'diver_pro') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-12, -2, 26, 5.5, 2.8);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'street_hoodie') {
    ctx.fillStyle = '#4338CA';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-15, -2.5, 29, 7, 3.4);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'park_manager') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-14, -2.5, 28, 6.2, 2.8);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'gentleman_candy') {
    ctx.fillStyle = '#FEF9C3';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-13, -2, 26, 6, 3);
    ctx.fill();
    ctx.stroke();
    // Cute cyan-magenta striped bow-tie
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(5, 1);
    ctx.lineTo(5, 7);
    ctx.closePath();
    ctx.moveTo(10, 4);
    ctx.lineTo(15, 1);
    ctx.lineTo(15, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'park_denim_vest') {
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-14, -2, 27, 6.5, 3);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'cartoon_magician') {
    // Plush crimson magician collar + big gold star bow-tie
    ctx.fillStyle = '#EC4899';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-14, -2.5, 28, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(10, 4);
    ctx.lineTo(4, 0.5);
    ctx.lineTo(4, 7.5);
    ctx.closePath();
    ctx.moveTo(10, 4);
    ctx.lineTo(16, 0.5);
    ctx.lineTo(16, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'toon_dino') {
    // Playful yellow serrated dino collar teeth
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-14, -2, 27, 6, 3);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'candy_knight') {
    // Whipped cream scalloped collar
    ctx.fillStyle = '#FFFBEB';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.roundRect(-14, -2.5, 28, 6.5, 3.2);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'mecha_titanium') {
    // Armored titanium-cyan mecha neck guard
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-16, -6.5);
    ctx.lineTo(13, 3);
    ctx.lineTo(7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'cosmic_wiz') {
    // Golden-trimmed high wizard collar with ruby clasp
    ctx.fillStyle = '#312E81';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-17, -7);
    ctx.lineTo(12, 3.5);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(10, 3.5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitShape === 'secret_aurora_cloak') {
    ctx.fillStyle = '#14B8A6';
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-15, -2.5, 29, 7, 3.5);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'secret_shadow_assassin') {
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-17, -7);
    ctx.lineTo(13, 3);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'secret_ancient_dragon') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-15, -2.5, 29, 6.8, 3);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'secret_solar_pharaoh') {
    ctx.fillStyle = '#06B6D4';
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-15, -2.5, 29, 7, 3.4);
    ctx.fill();
    ctx.stroke();
  } else if (suitShape === 'secret_star_guardian' || suitShape === 'secret_void_runes') {
    ctx.fillStyle = suitShape === 'secret_void_runes' ? '#020617' : '#312E81';
    ctx.strokeStyle = suitShape === 'secret_void_runes' ? '#22D3EE' : '#FDE047';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-15, 2);
    ctx.lineTo(-18, -8);
    ctx.lineTo(-3, 0);
    ctx.lineTo(13, 4);
    ctx.lineTo(6, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Clean tailored shoulder/collar seam for all other suits
    ctx.beginPath();
    ctx.moveTo(-21, 1);
    ctx.quadraticCurveTo(-5, -2, 13, 3.5);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawElephant(
  ctx: CanvasRenderingContext2D,
  elephant: ElephantState,
  bodyType: BodyType,
  equipped: EquippedCosmetics,
  hasShield: boolean,
  time: number,
  mobilePerf = false
) {
  const bodyCfg = BODY_TYPE_CONFIGS[bodyType];
  const skinItem = COSMETIC_BY_ID[equipped.skin] || COSMETIC_BY_ID['skin_classic'];
  const suitItem = COSMETIC_BY_ID[equipped.suit];
  const hatItem = COSMETIC_BY_ID[equipped.hat];
  const glassesItem = COSMETIC_BY_ID[equipped.glasses];

  const activeSuitShape =
    suitItem && suitItem.shape !== 'none'
      ? suitItem.shape
      : skinItem.shape === 'tuxedo'
        ? 'tuxedo'
        : null;
  const isWearingSuit = Boolean(activeSuitShape);

  const isRainbow = !activeSuitShape && skinItem.shape === 'rainbow';
  const isCharacterTransformSuit =
    activeSuitShape === 'bass' ||
    activeSuitShape === 'surypap' ||
    activeSuitShape === 'swamp' ||
    activeSuitShape === 'frind' ||
    activeSuitShape === 'filyman';

  const isPitchBlack = !activeSuitShape && skinItem.shape === 'pitch_black';

  let baseColor = isRainbow
    ? `hsl(${(time * 110) % 360}, 82%, 62%)`
    : isPitchBlack
      ? '#000000'
      : skinItem.shape === 'tuxedo'
        ? '#9CA3AF'
        : skinItem.previewColor;
  let lightColor = isRainbow
    ? `hsl(${(time * 110 + 30) % 360}, 90%, 78%)`
    : isPitchBlack
      ? '#09090B'
      : adjustHex(baseColor, 34);
  let darkColor = isRainbow
    ? `hsl(${(time * 110 - 20) % 360}, 75%, 44%)`
    : isPitchBlack
      ? '#000000'
      : adjustHex(baseColor, -42);
  const isClassicDeluxe = !activeSuitShape && skinItem.shape === 'classic_deluxe';
  let earInnerColor =
    isPitchBlack
      ? '#050507'
      : skinItem.id === 'skin_classic' || skinItem.shape === 'tuxedo'
        ? '#FDA4AF'
        : isClassicDeluxe
          ? '#FBCFE8'
          : lightColor;

  if (activeSuitShape === 'bass' || activeSuitShape === 'surypap' || activeSuitShape === 'swamp') {
    baseColor = '#F8FAFC';
    lightColor = '#FFFFFF';
    darkColor = '#CBD5E1';
    earInnerColor = '#E2E8F0';
  } else if (activeSuitShape === 'frind') {
    baseColor = '#0B0F19';
    lightColor = '#1E293B';
    darkColor = '#020617';
    earInnerColor = '#111827';
  } else if (activeSuitShape === 'filyman') {
    baseColor = '#16A34A';
    lightColor = '#4ADE80';
    darkColor = '#15803D';
    earInnerColor = '#86EFAC';
  }

  const scarfColor = isPitchBlack
    ? '#000000'
    : skinItem.accentColor || (skinItem.id === 'skin_classic' ? '#EF4444' : '#FACC15');
  const outlineColor = activeSuitShape === 'frind' ? '#312E81' : isPitchBlack ? '#1E293B' : '#0F172A';

  ctx.save();
  ctx.translate(elephant.x, elephant.y);

  // Flicker during post-shield invincibility
  if (elephant.invincibleTimer > 0 && Math.floor(time * 18) % 2 === 0) {
    ctx.globalAlpha = 0.52;
  }

  // Shield Aura Bubble
  if (hasShield) {
    ctx.save();
    const shieldPulse = 1 + Math.sin(time * 5) * 0.04;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(
      0,
      0,
      (ELEPHANT_RADIUS + 13) * Math.max(bodyCfg.scaleX, bodyCfg.scaleY) * shieldPulse,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.rotate(elephant.rotation);
  ctx.scale(bodyCfg.scaleX, bodyCfg.scaleY);

  const r = ELEPHANT_RADIUS;

  // Flowing Scarf, Coattails, Hood, Leaf Cape, or Petal Halo behind body
  const wave1 = Math.sin(time * 14 + elephant.scarfWave) * 5;
  const wave2 = Math.cos(time * 14 + elephant.scarfWave) * 7;
  if (activeSuitShape === 'tuxedo' || activeSuitShape === 'pirate' || activeSuitShape === 'tony_montana') {
    ctx.fillStyle =
      activeSuitShape === 'pirate'
        ? '#7F1D1D'
        : activeSuitShape === 'tony_montana'
          ? '#F8FAFC'
          : '#0F172A';
    ctx.strokeStyle = activeSuitShape === 'tony_montana' ? '#334155' : '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, 6);
    ctx.quadraticCurveTo(-24, 7 + wave1 * 0.55, -39, 11 + wave2 * 0.65);
    ctx.lineTo(-31, 14 + wave2 * 0.65);
    ctx.lineTo(-37, 19 + wave2 * 0.65);
    ctx.quadraticCurveTo(-20, 14 + wave1 * 0.55, -6, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (activeSuitShape === 'tony_montana') {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-12, 10.5);
      ctx.quadraticCurveTo(-24, 11.5 + wave1 * 0.45, -33, 14.5 + wave2 * 0.55);
      ctx.stroke();
    }
  } else if (
    activeSuitShape === 'superhero' ||
    activeSuitShape === 'vampire' ||
    activeSuitShape === 'king_robe' ||
    activeSuitShape === 'surypap'
  ) {
    ctx.fillStyle =
      activeSuitShape === 'superhero' || activeSuitShape === 'surypap'
        ? '#EF4444'
        : activeSuitShape === 'vampire'
          ? '#7F1D1D'
          : suitItem?.previewColor || '#581C87';
    ctx.strokeStyle = activeSuitShape === 'king_robe' ? (suitItem?.accentColor || '#FACC15') : '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, activeSuitShape === 'surypap' ? -1 : 2);
    ctx.quadraticCurveTo(-26, 2 + wave1 * 0.7, -45, 7 + wave2 * 0.85);
    ctx.lineTo(-40, 18 + wave2 * 0.8);
    ctx.quadraticCurveTo(-22, 12 + wave1 * 0.55, -6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'bass') {
    // Royal-blue winter hoodie hood tucked cleanly behind skull
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, -13);
    ctx.quadraticCurveTo(-27, -14, -27, -2);
    ctx.quadraticCurveTo(-25, 8, -12, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'filyman') {
    // Leafy emerald cape behind stem body + radiant golden petal crown behind head
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 3);
    ctx.quadraticCurveTo(-25, 4 + wave1 * 0.5, -39, 10 + wave2 * 0.65);
    ctx.lineTo(-33, 18 + wave2 * 0.65);
    ctx.quadraticCurveTo(-19, 13 + wave1 * 0.45, -6, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 7 radiating golden flower petals framing the head
    ctx.save();
    ctx.translate(4, -7);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.9;
    const petalCount = 7;
    for (let i = 0; i < petalCount; i++) {
      const ang = (Math.PI * 2 * i) / petalCount - Math.PI / 2;
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, -18.5, 6.2, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (activeSuitShape === 'golden_rings') {
    // Celestial Golden Wing-Blades + Dual Flowing Astral Ribbons + Back Half of 3D Orbital Gyro Rings
    // 1. Twin flowing royal-violet & gold astral ribbons
    ctx.fillStyle = '#3B0764';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-27, 1 + wave1 * 0.7, -46, 7 + wave2 * 0.85);
    ctx.lineTo(-39, 15 + wave2 * 0.75);
    ctx.quadraticCurveTo(-23, 10 + wave1 * 0.55, -7, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.quadraticCurveTo(-28, 12 + wave2 * 0.65, -42, 20 + wave1 * 0.8);
    ctx.lineTo(-34, 24 + wave1 * 0.75);
    ctx.quadraticCurveTo(-20, 17 + wave2 * 0.5, -8, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 2. Mechanical golden seraph wing-blades fanning out behind shoulder
    ctx.save();
    ctx.translate(-12, -2);
    for (let b = 0; b < 3; b++) {
      ctx.save();
      ctx.rotate(-0.58 + b * 0.34 + Math.sin(time * 8 + b) * 0.08);
      ctx.fillStyle = b === 1 ? '#FEF08A' : '#F59E0B';
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-20 + b * 2, -6);
      ctx.lineTo(-26 + b * 2.5, -1);
      ctx.lineTo(-6, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 3. Back halves (PI..2PI) of two big 3D orbital gyroscope rings + an upright radiant sun halo
    ctx.save();
    ctx.translate(-1, 1);

    // Upright sun-halo disc behind head/shoulders
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-2, -2, 27, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 8; k++) {
      const ka = time * 1.4 + (k * Math.PI) / 4;
      const sx1 = -2 + Math.cos(ka) * 27;
      const sy1 = -2 + Math.sin(ka) * 27;
      const sx2 = -2 + Math.cos(ka) * 31.5;
      const sy2 = -2 + Math.sin(ka) * 31.5;
      ctx.strokeStyle = k % 2 === 0 ? '#FEF9C3' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx1, sy1);
      ctx.lineTo(sx2, sy2);
      ctx.stroke();
    }

    // Back arc of 2 diagonal 3D orbital rings (front arc drawn after elephant for true 3D wrap!)
    for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
      const tilt = (ringIdx === 0 ? 0.44 : -0.48) + Math.sin(time * 2.4 + ringIdx * 1.7) * 0.14;
      const rx = ringIdx === 0 ? 35 : 30;
      const ry = ringIdx === 0 ? 11.5 : 9.5;
      ctx.save();
      ctx.rotate(tilt);
      ctx.strokeStyle = ringIdx === 0 ? '#D97706' : '#0284C7';
      ctx.lineWidth = ringIdx === 0 ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (activeSuitShape === 'shadow_monarch') {
    const isCrimsonMonarch = suitItem?.id === 'suit_red_blood_monarch';
    const cloakEdge = isCrimsonMonarch ? (suitItem?.accentColor || '#FDE047') : '#A855F7';
    // Shadow / Crimson Cloak + Eclipse Rings
    ctx.fillStyle = isCrimsonMonarch ? '#450A0A' : '#09090B';
    ctx.strokeStyle = cloakEdge;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-27, 2 + wave1 * 0.7, -45, 8 + wave2 * 0.85);
    ctx.lineTo(-37, 17 + wave2 * 0.8);
    ctx.quadraticCurveTo(-22, 11 + wave1 * 0.55, -7, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(-1, 1);
    ctx.rotate(0.4 + Math.sin(time * 2.5) * 0.14);
    ctx.strokeStyle = cloakEdge;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 10.5, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (activeSuitShape === 'cartoon_magician') {
    // Flowing starry magenta-violet magician cape
    ctx.fillStyle = '#581C87';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.quadraticCurveTo(-28, 1 + wave1 * 0.8, -46, 9 + wave2);
    ctx.lineTo(-37, 20 + wave2 * 0.85);
    ctx.quadraticCurveTo(-22, 12 + wave1 * 0.6, -5, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'toon_dino') {
    // Cute bouncy cartoon dino tail with yellow spikes!
    ctx.fillStyle = '#22C55E';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.quadraticCurveTo(-28, 9 + wave1 * 0.6, -42, 4 + wave2 * 0.7);
    ctx.quadraticCurveTo(-28, 18 + wave1 * 0.5, -10, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    for (const [tx, ty] of [
      [-23, 6 + wave1 * 0.4],
      [-32, 5 + wave2 * 0.5],
    ]) {
      ctx.beginPath();
      ctx.moveTo(tx - 3.5, ty + 2);
      ctx.lineTo(tx, ty - 5);
      ctx.lineTo(tx + 3.5, ty + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (activeSuitShape === 'candy_knight') {
    // Cotton-candy pink & mint billowing knight cape
    ctx.fillStyle = '#F472B6';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(-26, 2 + wave1 * 0.8, -43, 10 + wave2);
    ctx.lineTo(-34, 19 + wave2 * 0.8);
    ctx.quadraticCurveTo(-20, 11 + wave1 * 0.5, -6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'mecha_titanium') {
    // Dual anime mecha jetpack thrusters + cyan plasma flames!
    const flameLen = 12 + Math.sin(time * 28) * 4.5;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-27, -4, 13, 15, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan jet plume
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.moveTo(-27, 0);
    ctx.lineTo(-27 - flameLen, 3.5);
    ctx.lineTo(-27, 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-27, 2);
    ctx.lineTo(-27 - flameLen * 0.55, 4);
    ctx.lineTo(-27, 6.5);
    ctx.closePath();
    ctx.fill();
  } else if (activeSuitShape === 'cosmic_wiz') {
    // Flowing starry galaxy cloak + back astrolabe ring
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(-27, 1 + wave1 * 0.75, -45, 9 + wave2 * 0.9);
    ctx.lineTo(-36, 19 + wave2 * 0.8);
    ctx.quadraticCurveTo(-20, 12 + wave1 * 0.5, -6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(-1, 1);
    ctx.rotate(0.45 + Math.sin(time * 2) * 0.14);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 10, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (activeSuitShape === 'secret_aurora_cloak') {
    // Shimmering teal & violet aurora knight cape
    const capeGrad = ctx.createLinearGradient(-44, 0, -6, 16);
    capeGrad.addColorStop(0, '#A855F7');
    capeGrad.addColorStop(0.5, '#2DD4BF');
    capeGrad.addColorStop(1, '#0F766E');
    ctx.fillStyle = capeGrad;
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(-27, 2 + wave1 * 0.75, -45, 9 + wave2 * 0.9);
    ctx.lineTo(-36, 19 + wave2 * 0.85);
    ctx.quadraticCurveTo(-20, 12 + wave1 * 0.5, -6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'secret_shadow_assassin') {
    // Twin tattered crimson-edged ninja shadow scarves
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(-28, 3 + wave1 * 0.75, -47, 7 + wave2 * 0.9);
    ctx.lineTo(-39, 12 + wave2 * 0.8);
    ctx.lineTo(-45, 18 + wave1 * 0.85);
    ctx.quadraticCurveTo(-24, 12 + wave1 * 0.55, -7, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'secret_ancient_dragon') {
    // Fiery dragon wings fanning behind the elephant
    ctx.save();
    ctx.translate(-12, -1);
    for (let w = 0; w < 2; w++) {
      ctx.save();
      ctx.rotate(-0.45 + w * 0.42 + Math.sin(time * 9 + w) * 0.14);
      ctx.fillStyle = w === 0 ? '#DC2626' : '#991B1B';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-22, -10);
      ctx.lineTo(-28, -2);
      ctx.lineTo(-18, 4);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (activeSuitShape === 'secret_solar_pharaoh') {
    // Radiant golden sun-disc halo + royal cobalt ribbon cape
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-2, -1, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1E3A8A';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.quadraticCurveTo(-27, 4 + wave1 * 0.7, -43, 11 + wave2 * 0.8);
    ctx.lineTo(-34, 19 + wave2 * 0.75);
    ctx.quadraticCurveTo(-20, 12 + wave1 * 0.5, -6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (activeSuitShape === 'secret_star_guardian' || activeSuitShape === 'secret_void_runes') {
    ctx.fillStyle = activeSuitShape === 'secret_void_runes' ? '#020617' : '#312E81';
    ctx.strokeStyle = activeSuitShape === 'secret_void_runes' ? '#22D3EE' : '#FDE047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(-28, 2 + wave1 * 0.8, -46, 9 + wave2 * 0.9);
    ctx.lineTo(-37, 20 + wave2 * 0.85);
    ctx.quadraticCurveTo(-21, 12 + wave1 * 0.55, -6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(-1, 1);
    ctx.rotate((activeSuitShape === 'secret_void_runes' ? -0.42 : 0.42) + Math.sin(time * 2.3) * 0.14);
    ctx.strokeStyle = activeSuitShape === 'secret_void_runes' ? '#A855F7' : '#FDE047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 10.5, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (!isWearingSuit) {
    ctx.fillStyle = scarfColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.quadraticCurveTo(-22, 4 + wave1, -38, 10 + wave2);
    ctx.lineTo(-34, 18 + wave2);
    ctx.quadraticCurveTo(-18, 12 + wave1, -2, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isClassicDeluxe) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-6, 7.2);
      ctx.quadraticCurveTo(-22, 5.5 + wave1, -36, 11 + wave2);
      ctx.stroke();
    }
  }

  // Legs (Custom character shorts/boots/slippers for Seviyeli costumes)
  const legColors = activeSuitShape
    ? getSuitLegColors(activeSuitShape)
    : { fill: darkColor, stroke: outlineColor };
  if (activeSuitShape === 'bass') {
    // Black athletic shorts with white side stripe + iconic PINK SLIPPERS!
    for (const lx of [-15, 2]) {
      const ly = lx < 0 ? 12.5 : 13.5;
      // Black shorts upper leg
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.roundRect(lx, ly, 9.5, 7, 2.5);
      ctx.fill();
      ctx.stroke();
      // White vertical stripe on shorts
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(lx + 1.8, ly + 1.2, 2, 4.8);
      // Pink slipper foot!
      ctx.fillStyle = '#F472B6';
      ctx.strokeStyle = '#831843';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.roundRect(lx - 0.5, ly + 5.8, 11.5, 5.6, 2.8);
      ctx.fill();
      ctx.stroke();
      // Cozy light-pink slipper cuff
      ctx.fillStyle = '#FBCFE8';
      ctx.fillRect(lx + 1, ly + 6.4, 7.5, 1.8);
    }
  } else if (activeSuitShape === 'surypap') {
    // Tall bright crimson hero boots
    for (const lx of [-15, 2]) {
      const ly = lx < 0 ? 12.5 : 13.5;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(lx + 1, ly, 7.5, 3);
      ctx.fillStyle = '#EF4444';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.roundRect(lx - 0.5, ly + 2.5, 11, 8.5, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(lx + 0.5, ly + 3.2, 9, 2);
    }
  } else {
    ctx.fillStyle = legColors.fill;
    ctx.strokeStyle = legColors.stroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-15, 13, 9, 10, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(2, 14, 9, 10, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Tail
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-r + 2, 2);
  ctx.quadraticCurveTo(-r - 10, -2 + wave1 * 0.3, -r - 12, 6);
  ctx.stroke();

  // Plump Body + Pattern Clip
  ctx.save();
  if (mobilePerf) {
    ctx.fillStyle = baseColor;
  } else {
    const bodyGrad = ctx.createRadialGradient(-4, -6, 4, 0, 0, r + 6);
    bodyGrad.addColorStop(0, lightColor);
    bodyGrad.addColorStop(0.65, baseColor);
    bodyGrad.addColorStop(1, darkColor);
    ctx.fillStyle = bodyGrad;
  }
  ctx.beginPath();
  ctx.ellipse(-2, 1, r + 2, r - 2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.clip();

  // Special skin patterns (stripes, spots, galaxy, metallic) — suppressed during full-character suit transformation
  if (!isCharacterTransformSuit) {
    if (skinItem.shape === 'stripes') {
      ctx.fillStyle = skinItem.accentColor || '#0F172A';
      for (let sx = -20; sx <= 18; sx += 11) {
        ctx.beginPath();
        ctx.ellipse(sx, -8, 2.6, 14, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinItem.shape === 'spots') {
      ctx.fillStyle = skinItem.accentColor || '#1E293B';
      const spots = [
        [-12, -8, 4.5],
        [3, -11, 3.5],
        [-6, 8, 5],
        [10, 4, 3.8],
        [-15, 3, 3.2],
      ];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinItem.shape === 'galaxy') {
      ctx.fillStyle = '#FDE047';
      const stars = [
        [-14, -7, 1.5],
        [2, -10, 2],
        [-7, 7, 1.6],
        [9, 6, 1.4],
        [-3, -2, 1.2],
      ];
      for (const [sx, sy, sr] of stars) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinItem.shape === 'metallic') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-7, -9, 12, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (skinItem.shape === 'origami') {
      const facets: [number, number, number, number, number, number, string][] = [
        [-24, -14, -4, -18, -10, 2, '#E2E8F0'],
        [-4, -18, 18, -10, 2, 4, '#FFFFFF'],
        [-24, 14, -10, 2, 4, 18, '#CBD5E1'],
        [4, 18, 22, 6, 2, 4, '#E0F2FE'],
      ];
      for (const [x1, y1, x2, y2, x3, y3, col] of facets) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = skinItem.accentColor || '#38BDF8';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    } else if (skinItem.shape === 'blueprint') {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1;
      for (let gx = -24; gx <= 24; gx += 7) {
        ctx.beginPath();
        ctx.moveTo(gx, -22);
        ctx.lineTo(gx, 22);
        ctx.stroke();
      }
      for (let gy = -20; gy <= 20; gy += 7) {
        ctx.beginPath();
        ctx.moveTo(-26, gy);
        ctx.lineTo(24, gy);
        ctx.stroke();
      }
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-4, 2, 9, 0, Math.PI * 2);
      ctx.moveTo(-14, 2);
      ctx.lineTo(6, 2);
      ctx.stroke();
    } else if (skinItem.shape === 'mosaic') {
      const shards: [number, number, number, number, number, number, string][] = [
        [-25, -18, -2, -20, -9, -1, '#F43F5E'],
        [-2, -20, 22, -16, 4, 0, '#FACC15'],
        [-25, -18, -9, -1, -24, 16, '#38BDF8'],
        [-9, -1, 4, 0, -5, 19, '#A855F7'],
        [4, 0, 22, -16, 22, 16, '#22C55E'],
        [-24, 16, -5, 19, 22, 16, '#FB923C'],
      ];
      for (const [x1, y1, x2, y2, x3, y3, col] of shards) {
        ctx.fillStyle = col;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (skinItem.shape === 'void_prism') {
      const prismColors = ['#22D3EE', '#A855F7', '#F43F5E', '#FDE047'];
      const shards = [
        [-14, -9, 6, 4, 0.3],
        [4, -10, 5, 3, -0.5],
        [-7, 8, 7, 3.5, -0.2],
        [9, 5, 5, 3, 0.6],
      ];
      shards.forEach(([sx, sy, sw, sh, rot], idx) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.fillStyle = prismColors[idx % prismColors.length];
        ctx.beginPath();
        ctx.moveTo(0, -sh);
        ctx.lineTo(sw, 0);
        ctx.lineTo(0, sh);
        ctx.lineTo(-sw, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
    } else if (skinItem.shape === 'black_onyx') {
      // Deep obsidian armor plates with glowing violet energy fissures
      ctx.strokeStyle = skinItem.accentColor || '#A855F7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.lineTo(-4, -2);
      ctx.lineTo(8, -11);
      ctx.moveTo(-10, 10);
      ctx.lineTo(4, 5);
      ctx.lineTo(15, 11);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
      ctx.beginPath();
      ctx.arc(-4, -2, 2.2, 0, Math.PI * 2);
      ctx.arc(4, 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (skinItem.shape === 'koi_carp') {
      // Japanese Koi carp orange-vermilion & ink-black organic patches
      ctx.fillStyle = skinItem.accentColor || '#F97316';
      ctx.beginPath();
      ctx.ellipse(-10, -7, 8, 5, 0.3, 0, Math.PI * 2);
      ctx.ellipse(7, 6, 7.5, 4.5, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(4, -8, 4.2, 3, 0.2, 0, Math.PI * 2);
      ctx.ellipse(-11, 7, 4.5, 3.2, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (skinItem.shape === 'bluejay_plumage') {
      // Crisp sky-bluejay crown/wing plumage fading to clean snow-white chest + black wing bar
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(3, 8, 17, 11, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-20, -2, 22, 3.5);
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-20, 2, 16, 2.5);
    } else if (skinItem.shape === 'raccoon_striped') {
      // Cozy raccoon rings & cream face/belly patch
      ctx.fillStyle = '#FEF3C7';
      ctx.beginPath();
      ctx.ellipse(2, 9, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451A03';
      for (const sx of [-17, -9, -1]) {
        ctx.fillRect(sx, -18, 4.5, 16);
      }
    } else if (skinItem.shape === 'secret_moonlight_pearl') {
      // Iridescent moonlight crescent shimmer + pearl sparkles
      const mpGrad = ctx.createRadialGradient(-8, -8, 2, 0, 0, 24);
      mpGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      mpGrad.addColorStop(0.55, 'rgba(199, 210, 254, 0.25)');
      mpGrad.addColorStop(1, 'rgba(253, 230, 138, 0.35)');
      ctx.fillStyle = mpGrad;
      ctx.fillRect(-26, -22, 52, 44);
      ctx.fillStyle = '#FEF9C3';
      for (const [px, py, pr] of [
        [-11, -8, 1.8],
        [4, -10, 1.4],
        [-3, 9, 1.6],
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinItem.shape === 'secret_twilight_flame') {
      // Dusk violet upper gradient with fiery amber ember streaks
      const tfGrad = ctx.createLinearGradient(-22, -18, 20, 18);
      tfGrad.addColorStop(0, '#4C1D95');
      tfGrad.addColorStop(0.55, '#EA580C');
      tfGrad.addColorStop(1, '#FACC15');
      ctx.fillStyle = tfGrad;
      ctx.fillRect(-26, -22, 52, 44);
      ctx.fillStyle = '#FEF08A';
      for (const [fx, fy] of [
        [-14, -6],
        [2, 5],
        [-6, 11],
      ]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinItem.shape === 'secret_emerald_dragon') {
      // Imperial emerald dragon scales with golden rim glint
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 1.4;
      for (const [sx, sy] of [
        [-15, -7],
        [-5, -9],
        [5, -7],
        [-10, 3],
        [1, 5],
        [11, 2],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.4, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-5, -1, 1.7, 0, Math.PI * 2);
      ctx.arc(6, 7, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (skinItem.shape === 'secret_cosmic_sapphire') {
      // Deep sapphire star-nebula coat with cyan constellation lines
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(-3, -2);
      ctx.lineTo(9, -9);
      ctx.moveTo(-3, -2);
      ctx.lineTo(4, 10);
      ctx.stroke();
      ctx.fillStyle = '#E0F2FE';
      for (const [cx, cy] of [
        [-14, -8],
        [-3, -2],
        [9, -9],
        [4, 10],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinItem.shape === 'secret_platinum_lightning') {
      // Brushed platinum chrome with electric-cyan lightning fissures
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-6, -9, 13, 5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0EA5E9';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.lineTo(-6, -1);
      ctx.lineTo(-9, 5);
      ctx.lineTo(4, 11);
      ctx.moveTo(4, -10);
      ctx.lineTo(10, -2);
      ctx.stroke();
    } else if (skinItem.shape === 'secret_royal_marble') {
      // Dark obsidian marble inlaid with luxury 24k gold kintsugi veins
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-20, -10);
      ctx.quadraticCurveTo(-8, -2, 0, 5);
      ctx.quadraticCurveTo(9, 10, 17, 3);
      ctx.moveTo(-12, 12);
      ctx.quadraticCurveTo(-2, 4, 8, -11);
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, 5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (skinItem.shape === 'red_dragon_scales') {
      // Scarlet crimson dragon scales with blazing gold highlight gems
      ctx.strokeStyle = '#FCA5A5';
      ctx.lineWidth = 1.45;
      for (const [sx, sy] of [
        [-15, -7],
        [-5, -9],
        [5, -7],
        [-10, 3],
        [1, 5],
        [11, 2],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 4.4, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
      ctx.fillStyle = skinItem.accentColor || '#FACC15';
      ctx.beginPath();
      ctx.arc(-5, -1, 1.8, 0, Math.PI * 2);
      ctx.arc(6, 7, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Filyman warm cream blossom face patch on upper head
  if (activeSuitShape === 'filyman') {
    ctx.fillStyle = '#FEF9C3';
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(7, -6, 14, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (!isCharacterTransformSuit && isClassicDeluxe) {
    // Upgraded pearl-silver savanna elephant: warm cream underbelly & smooth forehead gloss
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.ellipse(2, 9.5, 16, 9, -0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(2, -12.5, 11, 4.2, 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  if (bodyType === 'chubby' && !isWearingSuit) {
    ctx.fillStyle = lightColor;
    ctx.globalAlpha = 0.38;
    ctx.beginPath();
    ctx.ellipse(-1, 9, r * 0.72, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // Body outline
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-2, 1, r + 2, r - 2, 0, 0, Math.PI * 2);
  ctx.stroke();

  const drawFlappingEar = () => {
    const flapAngle =
      elephant.earFlapTimer > 0
        ? Math.sin(elephant.earFlapTimer * 28) * 0.72 - 0.35
        : Math.sin(elephant.earPhase) * 0.14 + 0.12;

    ctx.save();
    ctx.translate(-3, -4);
    ctx.rotate(flapAngle);

    ctx.fillStyle = baseColor;
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-10, 4, 15, 19, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = earInnerColor;
    ctx.beginPath();
    ctx.ellipse(-10, 5, 9, 12.5, 0.25, 0, Math.PI * 2);
    ctx.fill();

    if (isClassicDeluxe) {
      ctx.fillStyle = '#FDA4AF';
      ctx.beginPath();
      ctx.ellipse(-9.5, 5.5, 5.2, 7.6, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  if (isWearingSuit && activeSuitShape) {
    // Draw Flapping Ear BEFORE suit overlay so bottom ear tucks cleanly INSIDE the suit/collar!
    drawFlappingEar();
    drawElephantSuitOverlay(ctx, activeSuitShape, r, suitItem);

    // Re-stroke body outline cleanly over suit clip seam
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-2, 1, r + 2, r - 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Classic Scarf Collar
    ctx.fillStyle = scarfColor;
    ctx.strokeStyle = outlineColor;
    ctx.beginPath();
    ctx.roundRect(-6, 5, 16, 7, 3.5);
    ctx.fill();
    ctx.stroke();

    if (isClassicDeluxe) {
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-5, 6, 14, 5, 2.5);
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(7, 8.5, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Character-specific head accessories BEFORE trunk/face details
  if (activeSuitShape === 'swamp') {
    // Slicked-back glossy black spiky puppet hair across crown
    ctx.save();
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(12, -16);
    ctx.lineTo(3, -24);
    ctx.lineTo(-2, -18);
    ctx.lineTo(-10, -25);
    ctx.lineTo(-12, -17);
    ctx.lineTo(-21, -21);
    ctx.quadraticCurveTo(-15, -12, -5, -13);
    ctx.quadraticCurveTo(5, -13, 12, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (activeSuitShape === 'frind') {
    // Subtle pointed feline shadow ear silhouettes at crown
    ctx.save();
    ctx.fillStyle = '#0B0F19';
    ctx.strokeStyle = '#312E81';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-11, -15);
    ctx.lineTo(-7, -27);
    ctx.lineTo(1, -18);
    ctx.lineTo(7, -26);
    ctx.lineTo(12, -15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (activeSuitShape === 'toon_dino') {
    // 3 Cute yellow cartoon dinosaur dorsal spikes across top/back of head
    ctx.save();
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 1.6;
    for (const [sx, sy, rot] of [
      [-13, -15, -0.55],
      [-4, -19, -0.15],
      [6, -18, 0.25],
    ]) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.lineTo(0, -7);
      ctx.lineTo(4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (activeSuitShape === 'mecha_titanium') {
    // Sleek titanium mecha ear-fin antenna on top of head
    ctx.save();
    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.lineTo(-14, -27);
    ctx.lineTo(1, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Trunk
  const trunkLift =
    elephant.earFlapTimer > 0 ? -7 : Math.min(8, Math.max(-6, elephant.vy * 0.014));
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(r - 4, 0);
  ctx.bezierCurveTo(r + 12, -1 + trunkLift, r + 19, -8 + trunkLift, r + 15, -14 + trunkLift);
  ctx.stroke();

  ctx.strokeStyle = baseColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(r - 4, 0);
  ctx.bezierCurveTo(r + 12, -1 + trunkLift, r + 19, -8 + trunkLift, r + 15, -14 + trunkLift);
  ctx.stroke();

  // Ivory Tusk (tucked lower for character masks; pure black silhouette for pitch_black)
  if (!isCharacterTransformSuit) {
    ctx.fillStyle = isPitchBlack ? '#000000' : '#FEF3C7';
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r - 6, 7);
    ctx.quadraticCurveTo(r + 5, 10, r + 8, 3);
    ctx.quadraticCurveTo(r + 1, 5, r - 5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Eye & Character Face Features
  const eyeX = 11;
  const eyeY = -7;

  if (activeSuitShape === 'bass') {
    // 1:1 Skeleton Eye Socket + Glowing Electric-Cyan Eye & Flame Wisp + Nasal Cavity + Wide Tooth Grin!
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 6.4, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Small dark second socket glint further forward on skull
    ctx.beginPath();
    ctx.ellipse(eyeX + 8, eyeY + 0.5, 2.3, 3.2, 0.15, 0, Math.PI * 2);
    ctx.fill();

    if (elephant.isHurt) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(eyeX - 3.5, eyeY - 3.5);
      ctx.lineTo(eyeX + 3.5, eyeY + 3.5);
      ctx.moveTo(eyeX + 3.5, eyeY - 3.5);
      ctx.lineTo(eyeX - 3.5, eyeY + 3.5);
      ctx.stroke();
    } else {
      // Glowing cyan flame wisp rising from eye socket
      const wispWave = Math.sin(time * 16) * 1.5;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.beginPath();
      ctx.moveTo(eyeX - 1, eyeY - 2);
      ctx.quadraticCurveTo(eyeX - 8, eyeY - 9 + wispWave, eyeX - 12, eyeY - 12 - wispWave);
      ctx.quadraticCurveTo(eyeX - 5, eyeY - 6, eyeX + 2, eyeY - 2);
      ctx.closePath();
      ctx.fill();

      // Glowing cyan iris + white core
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(eyeX + 0.8, eyeY, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(eyeX + 1.1, eyeY, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Black inverted-heart nasal socket near snout bridge
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(16.5, -2.5);
    ctx.lineTo(14.5, 0.5);
    ctx.lineTo(18.5, 0.5);
    ctx.closePath();
    ctx.fill();

    // Wide iconic skeleton tooth grin
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.quadraticCurveTo(8, 5, 16.5, 2.5);
    ctx.quadraticCurveTo(15.5, 8.2, 8, 8.6);
    ctx.quadraticCurveTo(1, 8.2, 0, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const tx of [3.5, 7, 10.5, 13.5]) {
      ctx.moveTo(tx, 3.2);
      ctx.lineTo(tx, 8.1);
    }
    ctx.stroke();
  } else if (activeSuitShape === 'surypap') {
    // Tall energetic skeleton: dark fierce eye socket, nasal cavity, wide confident tooth grin
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 5.2, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (elephant.isHurt) {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(eyeX - 3, eyeY - 3);
      ctx.lineTo(eyeX + 3, eyeY + 3);
      ctx.moveTo(eyeX + 3, eyeY - 3);
      ctx.lineTo(eyeX - 3, eyeY + 3);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(eyeX + 1, eyeY, 1.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Expressive fierce skeletal brow
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(eyeX - 6, eyeY - 6);
      ctx.lineTo(eyeX + 5, eyeY - 4);
      ctx.stroke();
    }

    // Nasal triangle
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.moveTo(16.5, -2.5);
    ctx.lineTo(14.5, 0.5);
    ctx.lineTo(18.5, 0.5);
    ctx.closePath();
    ctx.fill();

    // Confident toothy grin
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(1, 2.2);
    ctx.quadraticCurveTo(9, 4.5, 16.5, 1.8);
    ctx.quadraticCurveTo(15.5, 8.2, 8.5, 8.5);
    ctx.quadraticCurveTo(2, 8, 1, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const tx of [4.5, 8.2, 12]) {
      ctx.moveTo(tx, 3.2);
      ctx.lineTo(tx, 8);
    }
    ctx.stroke();
  } else if (activeSuitShape === 'swamp') {
    // Puppet salesman: rosy red cheek, segmented jaw teeth & signature pink/yellow round glasses
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(3.5, 1, 3, 0, Math.PI * 2);
    ctx.fill();

    // Puppet jaw hinge line & toothy mouth
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(4.5, 3, 12, 4.8, 1.8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(5, 3);
    ctx.lineTo(5, 11);
    ctx.moveTo(8.5, 3);
    ctx.lineTo(8.5, 7.8);
    ctx.moveTo(12.5, 3);
    ctx.lineTo(12.5, 7.8);
    ctx.stroke();

    if (elephant.isHurt) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(eyeX - 4, eyeY - 4);
      ctx.lineTo(eyeX + 4, eyeY + 4);
      ctx.moveTo(eyeX + 4, eyeY - 4);
      ctx.lineTo(eyeX - 4, eyeY + 4);
      ctx.stroke();
    } else if (!glassesItem || glassesItem.shape === 'none') {
      // Two-tone round lenses: vivid Pink (#EC4899) & Golden Yellow (#FACC15)
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(eyeX - 2.8, eyeY - 0.5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(eyeX + 4.5, eyeY + 0.3, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bridge & temple arm
      ctx.beginPath();
      ctx.moveTo(eyeX - 7.8, eyeY - 0.5);
      ctx.lineTo(eyeX - 15, eyeY - 1.5);
      ctx.stroke();
    }
  } else if (activeSuitShape === 'frind') {
    // Glowing heterochromatic pink & yellow eyes + huge jagged white grin!
    if (elephant.isHurt) {
      ctx.strokeStyle = '#EC4899';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(eyeX - 4, eyeY - 4);
      ctx.lineTo(eyeX + 4, eyeY + 4);
      ctx.moveTo(eyeX + 4, eyeY - 4);
      ctx.lineTo(eyeX - 4, eyeY + 4);
      ctx.stroke();
    } else {
      // Back eye (Pink) + Front eye (Yellow)
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.arc(eyeX - 4.5, eyeY - 1, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FDF2F8';
      ctx.beginPath();
      ctx.arc(eyeX - 4, eyeY - 1.2, 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(eyeX + 3.8, eyeY - 0.2, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF9C3';
      ctx.beginPath();
      ctx.arc(eyeX + 4.4, eyeY - 0.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wide glowing white serrated grin
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-2, 1.5);
    ctx.quadraticCurveTo(8, 5, 17, 1);
    ctx.quadraticCurveTo(15, 9.5, 7.5, 10);
    ctx.quadraticCurveTo(0, 9.5, -2, 1.5);
    ctx.closePath();
    ctx.fill();

    // Jagged tooth lines across the white smile
    ctx.strokeStyle = '#0B0F19';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(1.5, 3);
    ctx.lineTo(3.5, 7.8);
    ctx.lineTo(6, 3.8);
    ctx.lineTo(8.8, 8.2);
    ctx.lineTo(11.5, 3.5);
    ctx.lineTo(14.2, 7.5);
    ctx.stroke();
  } else {
    // Classic Elephant / Filyman / Zifiri Siyah eyes
    if (elephant.isHurt) {
      ctx.strokeStyle = isPitchBlack ? '#334155' : '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(eyeX - 4, eyeY - 4);
      ctx.lineTo(eyeX + 4, eyeY + 4);
      ctx.moveTo(eyeX + 4, eyeY - 4);
      ctx.lineTo(eyeX - 4, eyeY + 4);
      ctx.stroke();
    } else if (isPitchBlack) {
      // Pure pitch-black silhouette eye with subtle dark rim
      ctx.fillStyle = '#000000';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      const isBlinking = elephant.blinkTimer > 0 && elephant.blinkTimer < 0.12;
      if (isBlinking) {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(eyeX - 4, eyeY);
        ctx.lineTo(eyeX + 4, eyeY);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, isClassicDeluxe ? 5.9 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isClassicDeluxe ? '#1E293B' : '#0F172A';
        ctx.beginPath();
        ctx.arc(eyeX + 1.5, eyeY, isClassicDeluxe ? 3.1 : 2.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(eyeX + 2.3, eyeY - 1.1, isClassicDeluxe ? 1.25 : 1, 0, Math.PI * 2);
        ctx.fill();

        if (isClassicDeluxe) {
          ctx.beginPath();
          ctx.arc(eyeX + 0.3, eyeY + 1.4, 0.7, 0, Math.PI * 2);
          ctx.fill();

          // Soft rosy savanna cheek blush
          ctx.fillStyle = 'rgba(251, 113, 133, 0.42)';
          ctx.beginPath();
          ctx.ellipse(eyeX - 4.5, eyeY + 7.2, 3.4, 2.1, -0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (activeSuitShape === 'filyman') {
      // Rosy flower cheek + cheeky white blossom smile
      ctx.fillStyle = 'rgba(251, 113, 133, 0.7)';
      ctx.beginPath();
      ctx.arc(4, -0.5, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(7.5, 1);
      ctx.quadraticCurveTo(12, 2.5, 16, 0.5);
      ctx.quadraticCurveTo(13, 5.5, 7.5, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Glasses Cosmetic (optional player override on top)
  if (glassesItem && glassesItem.shape !== 'none') {
    drawElephantGlasses(ctx, glassesItem, eyeX, eyeY, time);
  }

  // Normal ear on top when not wearing an overlay suit
  if (!isWearingSuit) {
    drawFlappingEar();
  }

  // Hats Cosmetic
  if (hatItem && hatItem.shape !== 'none') {
    drawElephantHat(ctx, hatItem, time);
  }

  // Foreground 3D Wrap-Around Pass for Imperial Golden Rings Suit (front half 0..PI + orbiting diamond shards)
  if (activeSuitShape === 'golden_rings') {
    ctx.save();
    ctx.translate(-1, 1);
    for (let ringIdx = 0; ringIdx < 2; ringIdx++) {
      const tilt = (ringIdx === 0 ? 0.44 : -0.48) + Math.sin(time * 2.4 + ringIdx * 1.7) * 0.14;
      const rx = ringIdx === 0 ? 35 : 30;
      const ry = ringIdx === 0 ? 11.5 : 9.5;
      ctx.save();
      ctx.rotate(tilt);

      ctx.strokeStyle = ringIdx === 0 ? '#FACC15' : '#7DD3FC';
      ctx.lineWidth = ringIdx === 0 ? 3.4 : 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      ctx.stroke();

      ctx.strokeStyle = '#FEF9C3';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Orbiting 4-point diamond shard riding full 3D orbit
      const orbAngle = time * (ringIdx === 0 ? 3.2 : -3.8) + ringIdx * 2.1;
      const ox = Math.cos(orbAngle) * rx;
      const oy = Math.sin(orbAngle) * ry;
      ctx.fillStyle = ringIdx === 0 ? '#FFFFFF' : '#BAE6FD';
      ctx.strokeStyle = ringIdx === 0 ? '#F59E0B' : '#0284C7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 4);
      ctx.lineTo(ox + 3, oy);
      ctx.lineTo(ox, oy + 4);
      ctx.lineTo(ox - 3, oy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  } else if (activeSuitShape === 'shadow_monarch') {
    const isCrimsonMonarch = suitItem?.id === 'suit_red_blood_monarch';
    ctx.save();
    ctx.translate(-1, 1);
    ctx.rotate(0.4 + Math.sin(time * 2.5) * 0.14);
    ctx.strokeStyle = isCrimsonMonarch ? '#450A0A' : '#09090B';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 10.5, 0, 0, Math.PI);
    ctx.stroke();
    ctx.strokeStyle = isCrimsonMonarch ? '#EF4444' : '#F43F5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 10.5, 0, 0.1, Math.PI - 0.1);
    ctx.stroke();
    const oa = time * 3.2;
    ctx.fillStyle = isCrimsonMonarch ? (suitItem?.accentColor || '#FDE047') : '#A855F7';
    ctx.beginPath();
    ctx.arc(Math.cos(oa) * 33, Math.sin(oa) * 10.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (activeSuitShape === 'cartoon_magician') {
    // Floating animated magic cards & gold sparkles around elephant
    ctx.save();
    for (let c = 0; c < 2; c++) {
      const ca = time * 2.5 + c * Math.PI;
      const cx = Math.cos(ca) * 28;
      const cy = Math.sin(ca) * 11;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(time * 3 + c) * 0.28);
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-4.5, -6.5, 9, 13, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = c === 0 ? '#EF4444' : '#7C3AED';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (activeSuitShape === 'cosmic_wiz') {
    // Front arc of spinning golden astrolabe ring + glowing cyan star crystal
    ctx.save();
    ctx.translate(-1, 1);
    ctx.rotate(0.45 + Math.sin(time * 2) * 0.14);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 10, 0, 0, Math.PI);
    ctx.stroke();
    const oa = time * 2.8;
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(Math.cos(oa) * 32, Math.sin(oa) * 10, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (activeSuitShape === 'secret_star_guardian' || activeSuitShape === 'secret_void_runes') {
    ctx.save();
    ctx.translate(-1, 1);
    ctx.rotate((activeSuitShape === 'secret_void_runes' ? -0.42 : 0.42) + Math.sin(time * 2.3) * 0.14);
    ctx.strokeStyle = activeSuitShape === 'secret_void_runes' ? '#22D3EE' : '#FDE047';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 33, 10.5, 0, 0, Math.PI);
    ctx.stroke();
    const oa = time * 3.1;
    ctx.fillStyle = activeSuitShape === 'secret_void_runes' ? '#A855F7' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(Math.cos(oa) * 33, Math.sin(oa) * 10.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawElephantGlasses(
  ctx: CanvasRenderingContext2D,
  item: CosmeticItem,
  eyeX: number,
  eyeY: number,
  time = 1.2
) {
  const main = item.previewColor;
  const accent = item.accentColor || '#FFFFFF';

  ctx.save();
  if (item.shape === 'sunglasses') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(eyeX - 7, eyeY - 5, 14, 9, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX - 7, eyeY - 2);
    ctx.lineTo(eyeX - 15, eyeY - 1);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3, eyeY - 3);
    ctx.lineTo(eyeX + 1, eyeY + 1);
    ctx.stroke();
  } else if (item.shape === 'monocle') {
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.26)';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY + 5);
    ctx.quadraticCurveTo(eyeX - 7, eyeY + 14, eyeX - 3, eyeY + 20);
    ctx.stroke();
  } else if (item.shape === 'visor') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(eyeX - 10, eyeY - 4.5, 20, 7.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(eyeX - 6, eyeY - 2, 12, 2);
  } else if (item.shape === 'round') {
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX - 6.5, eyeY);
    ctx.lineTo(eyeX - 14, eyeY);
    ctx.stroke();
  } else if (item.shape === 'star') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 8.5 : 4;
      const angle = (Math.PI * i) / 5 - Math.PI / 2;
      const sx = eyeX + Math.cos(angle) * rad;
      const sy = eyeY + Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'heart') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eyeX, eyeY + 6);
    ctx.bezierCurveTo(eyeX - 9, eyeY, eyeX - 8, eyeY - 7, eyeX, eyeY - 3);
    ctx.bezierCurveTo(eyeX + 8, eyeY - 7, eyeX + 9, eyeY, eyeX, eyeY + 6);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'pixel') {
    ctx.fillStyle = '#020617';
    ctx.fillRect(eyeX - 8, eyeY - 4, 16, 6);
    ctx.fillRect(eyeX - 6, eyeY + 2, 12, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(eyeX - 4, eyeY - 2, 3, 2);
    ctx.fillRect(eyeX + 2, eyeY - 2, 3, 2);
  } else if (item.shape === '3d') {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(eyeX - 7, eyeY - 5, 14, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(eyeX - 5, eyeY - 3, 5, 5);
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(eyeX + 1, eyeY - 3, 5, 5);
  } else if (item.shape === 'eyepatch') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY - 6);
    ctx.lineTo(eyeX + 8, eyeY + 4);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'phantom') {
    // Sleek angular obsidian frame + glowing cyan-to-fuchsia prism visor + swept cyber wing tip
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;

    // Swept aerodynamic side wing temple
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.moveTo(eyeX - 6, eyeY - 2);
    ctx.lineTo(eyeX - 17, eyeY - 7);
    ctx.lineTo(eyeX - 13, eyeY + 1);
    ctx.lineTo(eyeX - 6, eyeY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Angular crystal-prism shield lens
    const lensGrad = ctx.createLinearGradient(eyeX - 8, eyeY - 6, eyeX + 10, eyeY + 5);
    lensGrad.addColorStop(0, accent);
    lensGrad.addColorStop(0.55, '#8B5CF6');
    lensGrad.addColorStop(1, '#F43F5E');
    ctx.fillStyle = lensGrad;
    ctx.beginPath();
    ctx.moveTo(eyeX - 8, eyeY - 4);
    ctx.lineTo(eyeX + 10, eyeY - 6);
    ctx.lineTo(eyeX + 7, eyeY + 4);
    ctx.lineTo(eyeX - 5, eyeY + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan rim highlight & specular slash
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3, eyeY - 3.5);
    ctx.lineTo(eyeX + 2, eyeY + 2.5);
    ctx.moveTo(eyeX + 2.5, eyeY - 4);
    ctx.lineTo(eyeX + 6, eyeY + 1);
    ctx.stroke();
  } else if (item.shape === 'steampunk') {
    // Brass riveted goggles + cyan crystal lens + miniature gear cog
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1);
    ctx.lineTo(eyeX - 6, eyeY - 1);
    ctx.stroke();

    ctx.fillStyle = main;
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(eyeX - 6.5, eyeY - 5);
    ctx.rotate(time * 2.5);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (item.shape === 'scouter') {
    // Tactical transparent green scouter screen + cyber ear module
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(eyeX - 14, eyeY - 3.5, 6, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(eyeX - 8, eyeY - 5.5);
    ctx.lineTo(eyeX + 10, eyeY - 4);
    ctx.lineTo(eyeX + 7, eyeY + 4.5);
    ctx.lineTo(eyeX - 8, eyeY + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#DCFCE7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(eyeX + 1, eyeY, 2.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.shape === 'hypno') {
    // Purple frame with spinning hypnotic spiral lens
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(eyeX, eyeY);
    ctx.rotate(time * 7);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.5; a += 0.35) {
      const rr = (a / (Math.PI * 3.5)) * 5.8;
      const sx = Math.cos(a) * rr;
      const sy = Math.sin(a) * rr;
      if (a === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    ctx.restore();
  } else if (item.shape === 'eclipse') {
    // Blazing solar corona ring around obsidian core
    ctx.save();
    ctx.translate(eyeX, eyeY);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
    ctx.fill();

    const flareA = time * 4;
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(Math.cos(flareA) * 7.2, Math.sin(flareA) * 7.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (item.shape === 'golden_rings') {
    // Imperial Infinite Golden Rings Cyber-Visor: swept gold/obsidian wing frame + trailing energy ribbon + counter-spinning rings
    ctx.save();
    ctx.translate(eyeX, eyeY);

    // Glowing gold & cyan temple energy ribbon sweeping back
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -1);
    ctx.lineTo(-17, -4.5);
    ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-8, 1);
    ctx.lineTo(-19, -1);
    ctx.stroke();

    // Swept angular gold wing-visor frame
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8.5, -2.5);
    ctx.lineTo(-1, -5.8);
    ctx.lineTo(8.5, -3.5);
    ctx.lineTo(6.2, 3.8);
    ctx.lineTo(-5.5, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing golden-cyan eye core + 4-point star glint
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0.8, -0.5, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0.8, -4.5);
    ctx.lineTo(2, -0.5);
    ctx.lineTo(5, -0.5);
    ctx.lineTo(2, 0.8);
    ctx.lineTo(0.8, 3.5);
    ctx.lineTo(-0.4, 0.8);
    ctx.lineTo(-3.4, -0.5);
    ctx.lineTo(-0.4, -0.5);
    ctx.closePath();
    ctx.fill();

    // Dual counter-spinning gyroscopic gold & cyan rings around visor
    for (let rIdx = 0; rIdx < 2; rIdx++) {
      ctx.save();
      ctx.rotate(time * (rIdx === 0 ? 2.8 : -3.6) + rIdx * 1.15);
      ctx.strokeStyle = rIdx === 0 ? '#FEF08A' : '#38BDF8';
      ctx.lineWidth = rIdx === 0 ? 2 : 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rIdx === 0 ? 11.2 : 9.2, rIdx === 0 ? 4.4 : 3.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(rIdx === 0 ? 11.2 : -9.2, 0, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (item.shape === 'abyss_visor') {
    // Sleek faceted obsidian visor with glowing neon crimson scanner slit & temple arm
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1.5);
    ctx.lineTo(eyeX - 8, eyeY - 2.5);
    ctx.stroke();

    const vGrad = ctx.createLinearGradient(eyeX - 9, eyeY - 6, eyeX + 9, eyeY + 5);
    vGrad.addColorStop(0, '#1E1B4B');
    vGrad.addColorStop(0.5, '#050507');
    vGrad.addColorStop(1, '#2E1065');
    ctx.fillStyle = vGrad;
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(eyeX - 9.5, eyeY - 3.5);
    ctx.lineTo(eyeX + 9.5, eyeY - 5.5);
    ctx.lineTo(eyeX + 8, eyeY + 3.5);
    ctx.lineTo(eyeX - 7, eyeY + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pulsing neon red visor beam + gloss streak
    ctx.fillStyle = accent;
    ctx.fillRect(eyeX - 5.5, eyeY - 1.4, 12, 2.3);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(eyeX - 6, eyeY - 3.6);
    ctx.lineTo(eyeX - 1, eyeY - 4.2);
    ctx.lineTo(eyeX - 3.5, eyeY + 2.5);
    ctx.lineTo(eyeX - 6.8, eyeY + 2.5);
    ctx.closePath();
    ctx.fill();
  } else if (item.shape === 'snorkel_mask') {
    // Glossy dive mask with curved snorkel tube, yellow splash guard & glass glare
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(eyeX - 10, eyeY + 2);
    ctx.quadraticCurveTo(eyeX - 14.5, eyeY + 1, eyeX - 13.5, eyeY - 14);
    ctx.stroke();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 10, eyeY + 2);
    ctx.quadraticCurveTo(eyeX - 14.5, eyeY + 1, eyeX - 13.5, eyeY - 14);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(eyeX - 15.6, eyeY - 16.5, 4.4, 4.2, 1.5);
    ctx.fill();
    ctx.stroke();

    // Mask silicone skirt & tempered lens
    const lensGrad = ctx.createLinearGradient(eyeX - 8, eyeY - 6, eyeX + 8, eyeY + 6);
    lensGrad.addColorStop(0, 'rgba(186, 230, 253, 0.85)');
    lensGrad.addColorStop(1, 'rgba(14, 165, 233, 0.55)');
    ctx.fillStyle = lensGrad;
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(eyeX - 8, eyeY - 5.5, 16, 10.5, 4.2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4.5, eyeY - 3.2);
    ctx.lineTo(eyeX + 1.5, eyeY + 2.2);
    ctx.stroke();
  } else if (item.shape === 'polarized_angler') {
    // Wraparound sport shades with cyan/emerald polarized gradient & temple arm
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1.5);
    ctx.lineTo(eyeX - 7, eyeY - 2);
    ctx.stroke();

    const pGrad = ctx.createLinearGradient(eyeX - 8, eyeY - 5, eyeX + 8, eyeY + 4);
    pGrad.addColorStop(0, '#0EA5E9');
    pGrad.addColorStop(0.5, '#0F172A');
    pGrad.addColorStop(1, '#14B8A6');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(eyeX - 8.5, eyeY - 4);
    ctx.lineTo(eyeX + 8.5, eyeY - 5);
    ctx.quadraticCurveTo(eyeX + 9, eyeY + 3.5, eyeX + 3, eyeY + 4.2);
    ctx.lineTo(eyeX - 6.5, eyeY + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY - 2.5);
    ctx.lineTo(eyeX + 1.5, eyeY + 2);
    ctx.stroke();
  } else if (item.shape === 'fishbowl') {
    // Glass bubble lens with swimming goldfish, water line & specular arc
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14.5, eyeY - 1);
    ctx.lineTo(eyeX - 7.5, eyeY - 1);
    ctx.stroke();

    const bGrad = ctx.createRadialGradient(eyeX - 2, eyeY - 2, 1, eyeX, eyeY, 8.2);
    bGrad.addColorStop(0, 'rgba(224, 242, 254, 0.72)');
    bGrad.addColorStop(1, 'rgba(56, 189, 248, 0.45)');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(eyeX + 1, eyeY + 1, 3.2, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX - 2, eyeY + 1);
    ctx.lineTo(eyeX - 4.8, eyeY - 1.2);
    ctx.lineTo(eyeX - 4.8, eyeY + 3);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 5.5, -2.5, -1.3);
    ctx.stroke();
  } else if (item.shape === 'fishbone') {
    // Stylized chrome fishbone frame with glowing cyan lens tint
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.beginPath();
    ctx.ellipse(eyeX, eyeY, 8.5, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY);
    ctx.lineTo(eyeX + 7.5, eyeY);
    for (const rx of [-5, -1, 3]) {
      ctx.moveTo(eyeX + rx, eyeY - 4.5);
      ctx.lineTo(eyeX + rx, eyeY + 4.5);
    }
    ctx.stroke();

    ctx.strokeStyle = main;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tail fin at temple + skull head at front
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(eyeX - 11, eyeY);
    ctx.lineTo(eyeX - 15.5, eyeY - 3.5);
    ctx.lineTo(eyeX - 15.5, eyeY + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(eyeX + 6.5, eyeY, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'starfish') {
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY - 1);
    ctx.lineTo(eyeX - 6, eyeY - 1);
    ctx.stroke();

    const sfGrad = ctx.createRadialGradient(eyeX - 2, eyeY - 2, 1, eyeX, eyeY, 8.5);
    sfGrad.addColorStop(0, '#FDA4AF');
    sfGrad.addColorStop(1, main);
    ctx.fillStyle = sfGrad;
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? 8.5 : 3.9;
      const ang = (Math.PI * i) / 5 - Math.PI / 2;
      const sx = eyeX + Math.cos(ang) * rad;
      const sy = eyeY + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'sonar') {
    // Deep-sea sonar monocle with animated sweep beam, crosshairs & brass strap
    ctx.strokeStyle = '#064E3B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY);
    ctx.lineTo(eyeX - 7, eyeY);
    ctx.stroke();

    ctx.fillStyle = '#022C22';
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 4.2, 0, Math.PI * 2);
    ctx.moveTo(eyeX - 5.5, eyeY);
    ctx.lineTo(eyeX + 5.5, eyeY);
    ctx.stroke();

    const sweep = time * 4;
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeX, eyeY);
    ctx.lineTo(eyeX + Math.cos(sweep) * 5.8, eyeY + Math.sin(sweep) * 5.8);
    ctx.stroke();
  } else if (item.shape === 'nvg') {
    // Tactical quad/dual Night Vision Goggles with glowing emerald lenses & head strap
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1);
    ctx.lineTo(eyeX - 9, eyeY - 1);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(eyeX - 10, eyeY - 4.5, 9, 8, 2.2);
    ctx.roundRect(eyeX + 1, eyeY - 4.5, 10, 8, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(eyeX - 5.2, eyeY - 0.5, 2.5, 0, Math.PI * 2);
    ctx.arc(eyeX + 6.2, eyeY - 0.5, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DCFCE7';
    ctx.beginPath();
    ctx.arc(eyeX + 7, eyeY - 1.4, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'flame_racer') {
    // Aerodynamic swept flame-wing speed shades with molten mirror tint
    const fGrad = ctx.createLinearGradient(eyeX - 12, eyeY - 5, eyeX + 9, eyeY + 5);
    fGrad.addColorStop(0, '#EF4444');
    fGrad.addColorStop(0.5, main);
    fGrad.addColorStop(1, '#FDE047');
    ctx.fillStyle = fGrad;
    ctx.strokeStyle = '#431407';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 5.5);
    ctx.lineTo(eyeX + 9, eyeY - 5);
    ctx.quadraticCurveTo(eyeX + 10, eyeY + 2, eyeX + 5, eyeY + 4);
    ctx.lineTo(eyeX - 8, eyeY + 3.2);
    ctx.lineTo(eyeX - 13, eyeY + 1);
    ctx.lineTo(eyeX - 10, eyeY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(eyeX - 3, eyeY - 3, 9, 1.8);
  } else if (item.shape === 'ski_goggles') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15.5, eyeY);
    ctx.lineTo(eyeX - 7, eyeY);
    ctx.stroke();
    const sGrad = ctx.createLinearGradient(eyeX - 8, eyeY - 5, eyeX + 8, eyeY + 5);
    sGrad.addColorStop(0, '#7DD3FC');
    sGrad.addColorStop(0.55, accent);
    sGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(eyeX - 8, eyeY - 5.5, 16, 10, 4.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY - 3);
    ctx.lineTo(eyeX + 2, eyeY + 2);
    ctx.stroke();
  } else if (item.shape === 'shutter_shades') {
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1);
    ctx.lineTo(eyeX - 8, eyeY - 1);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(eyeX - 8.5, eyeY - 5.2, 17, 10, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    for (const sy of [-3.2, -0.6, 2]) {
      ctx.fillRect(eyeX - 6.5, eyeY + sy, 13, 1.4);
    }
  } else if (item.shape === 'deal_with_it') {
    ctx.fillStyle = '#020617';
    ctx.fillRect(eyeX - 15, eyeY - 2.5, 6.5, 2.2);
    ctx.fillRect(eyeX - 9, eyeY - 4.5, 18.5, 4.5);
    ctx.fillRect(eyeX - 7, eyeY, 14.5, 3.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(eyeX - 6.5, eyeY - 3, 2.5, 2);
    ctx.fillRect(eyeX - 3, eyeY - 1.5, 2, 1.5);
    ctx.fillRect(eyeX + 2.5, eyeY - 3, 2.5, 2);
    ctx.fillRect(eyeX + 5.5, eyeY - 1.5, 2, 1.5);
  } else if (item.shape === 'kaleidoscope') {
    ctx.strokeStyle = '#4C1D95';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY);
    ctx.lineTo(eyeX - 7, eyeY);
    ctx.stroke();

    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 7.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(eyeX, eyeY - 5.2);
    ctx.lineTo(eyeX + 5, eyeY);
    ctx.lineTo(eyeX, eyeY + 5.2);
    ctx.lineTo(eyeX - 5, eyeY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'aviator_gold') {
    ctx.strokeStyle = main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 2);
    ctx.lineTo(eyeX - 7, eyeY - 2.5);
    ctx.stroke();

    const aGrad = ctx.createLinearGradient(eyeX, eyeY - 4, eyeX, eyeY + 6);
    aGrad.addColorStop(0, 'rgba(69, 26, 3, 0.9)');
    aGrad.addColorStop(1, 'rgba(217, 119, 6, 0.72)');
    ctx.fillStyle = aGrad;
    ctx.strokeStyle = main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 7.5, eyeY - 4);
    ctx.lineTo(eyeX + 7.5, eyeY - 4);
    ctx.quadraticCurveTo(eyeX + 6.5, eyeY + 6, eyeX, eyeY + 5.6);
    ctx.quadraticCurveTo(eyeX - 6.5, eyeY + 5.6, eyeX - 7.5, eyeY - 4);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 249, 195, 0.8)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY - 2);
    ctx.lineTo(eyeX + 1, eyeY + 3);
    ctx.stroke();
  } else if (item.shape === 'cateye') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14.5, eyeY - 1);
    ctx.lineTo(eyeX - 7.5, eyeY - 1.5);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(eyeX - 8, eyeY - 2);
    ctx.lineTo(eyeX + 9.5, eyeY - 6.2);
    ctx.quadraticCurveTo(eyeX + 7.5, eyeY + 4.5, eyeX + 3, eyeY + 4);
    ctx.lineTo(eyeX - 5.5, eyeY + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 3, eyeY - 1.5);
    ctx.lineTo(eyeX + 2, eyeY + 1.5);
    ctx.stroke();
  } else if (item.shape === 'rainbow_prism') {
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1);
    ctx.lineTo(eyeX - 8, eyeY - 1);
    ctx.stroke();
    const rGrad = ctx.createLinearGradient(eyeX - 8, eyeY - 5, eyeX + 8, eyeY + 5);
    rGrad.addColorStop(0, '#F43F5E');
    rGrad.addColorStop(0.5, '#FACC15');
    rGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = rGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(eyeX - 8, eyeY - 5, 16, 9.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(eyeX - 4, eyeY - 3, 8, 1.6);
  } else if (item.shape === 'target_lock') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = main;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 6.8, 0, Math.PI * 2);
    ctx.moveTo(eyeX - 9.5, eyeY);
    ctx.lineTo(eyeX + 9.5, eyeY);
    ctx.moveTo(eyeX, eyeY - 9.5);
    ctx.lineTo(eyeX, eyeY + 9.5);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'lightning') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14.5, eyeY - 1.5);
    ctx.lineTo(eyeX - 6, eyeY - 1.5);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(eyeX - 7, eyeY - 5);
    ctx.lineTo(eyeX + 8, eyeY - 5);
    ctx.lineTo(eyeX + 2.2, eyeY + 0.8);
    ctx.lineTo(eyeX + 7.2, eyeY + 0.8);
    ctx.lineTo(eyeX - 3.2, eyeY + 7.2);
    ctx.lineTo(eyeX - 1, eyeY + 0.8);
    ctx.lineTo(eyeX - 7, eyeY + 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'nerd') {
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.8;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
    ctx.beginPath();
    ctx.roundRect(eyeX - 7, eyeY - 5, 14, 9.5, 2.4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(eyeX - 7, eyeY - 1.2);
    ctx.lineTo(eyeX - 14.5, eyeY - 1.2);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY - 2.5);
    ctx.lineTo(eyeX + 1, eyeY + 2);
    ctx.stroke();
  } else if (item.shape === 'x_neon') {
    ctx.strokeStyle = main;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1);
    ctx.lineTo(eyeX - 8, eyeY - 1);
    ctx.stroke();
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = main;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(eyeX - 8, eyeY - 5, 16, 9.5, 2.8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(eyeX - 4, eyeY - 2.6);
    ctx.lineTo(eyeX + 4, eyeY + 2.6);
    ctx.moveTo(eyeX + 4, eyeY - 2.6);
    ctx.lineTo(eyeX - 4, eyeY + 2.6);
    ctx.stroke();
  } else if (item.shape === 'bandit_mask') {
    // Raccoon furry eye-bandit mask with sleek dark fur spikes & glowing amber eye rim
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 2.5);
    ctx.quadraticCurveTo(eyeX - 8, eyeY - 7.5, eyeX + 7, eyeY - 6);
    ctx.lineTo(eyeX + 10, eyeY - 1.5);
    ctx.lineTo(eyeX + 7, eyeY + 5);
    ctx.quadraticCurveTo(eyeX - 4, eyeY + 6.5, eyeX - 11, eyeY + 3);
    ctx.lineTo(eyeX - 15, eyeY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(eyeX + 0.5, eyeY, 3.6, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.shape === 'rad_80s') {
    // 80s Retro Synthwave Cassette Shades with neon horizon laser stripe!
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1.5);
    ctx.lineTo(eyeX - 8, eyeY - 1.5);
    ctx.stroke();

    const rGrad = ctx.createLinearGradient(eyeX - 9, eyeY - 5, eyeX + 9, eyeY + 5);
    rGrad.addColorStop(0, '#0284C7');
    rGrad.addColorStop(0.5, '#0F172A');
    rGrad.addColorStop(1, '#EC4899');
    ctx.fillStyle = rGrad;
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 9, eyeY - 5);
    ctx.lineTo(eyeX + 10, eyeY - 5);
    ctx.lineTo(eyeX + 7.5, eyeY + 4.2);
    ctx.lineTo(eyeX - 7.5, eyeY + 4.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.fillRect(eyeX - 6, eyeY - 1.5, 13, 1.8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(eyeX - 4, eyeY - 3.6, 8, 1.2);
  } else if (item.shape === 'secret_emerald_cyber') {
    // Sleek angled emerald cyberpunk combat visor
    ctx.strokeStyle = '#064E3B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15.5, eyeY - 1);
    ctx.lineTo(eyeX - 8, eyeY - 1);
    ctx.stroke();
    const eGrad = ctx.createLinearGradient(eyeX - 8, eyeY - 5, eyeX + 10, eyeY + 4);
    eGrad.addColorStop(0, '#059669');
    eGrad.addColorStop(0.55, '#34D399');
    eGrad.addColorStop(1, '#A7F3D0');
    ctx.fillStyle = eGrad;
    ctx.strokeStyle = '#022C22';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(eyeX - 9, eyeY - 5.2);
    ctx.lineTo(eyeX + 11, eyeY - 6.5);
    ctx.lineTo(eyeX + 7, eyeY + 3.8);
    ctx.lineTo(eyeX - 7, eyeY + 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ECFDF5';
    ctx.fillRect(eyeX - 4, eyeY - 2.6, 9, 1.5);
  } else if (item.shape === 'secret_chrono_monocle') {
    // Steampunk brass clockwork monocle with cyan lens + tiny gold chain
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeX - 6, eyeY + 5);
    ctx.quadraticCurveTo(eyeX - 11, eyeY + 10, eyeX - 14, eyeY + 5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(eyeX, eyeY);
    ctx.lineTo(eyeX, eyeY - 4.2);
    ctx.moveTo(eyeX, eyeY);
    ctx.lineTo(eyeX + 3.4, eyeY + 1.4);
    ctx.stroke();
  } else if (item.shape === 'secret_galaxy_mirror') {
    // Deep violet cosmic mirror shades with twin twinkling nebula stars
    ctx.strokeStyle = '#F472B6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(eyeX - 15, eyeY - 1);
    ctx.lineTo(eyeX - 8, eyeY - 1);
    ctx.stroke();
    const gGrad = ctx.createLinearGradient(eyeX - 9, eyeY - 5, eyeX + 9, eyeY + 5);
    gGrad.addColorStop(0, '#312E81');
    gGrad.addColorStop(0.5, '#7C3AED');
    gGrad.addColorStop(1, '#EC4899');
    ctx.fillStyle = gGrad;
    ctx.strokeStyle = '#E9D5FF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(eyeX - 9, eyeY - 5.2, 18, 9.8, 4.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(eyeX - 3, eyeY - 1, 1.4, 0, Math.PI * 2);
    ctx.arc(eyeX + 4, eyeY + 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'secret_dragon_visor') {
    // Fierce horned dragon eye-visor glowing gold & scarlet
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY - 2);
    ctx.lineTo(eyeX - 5, eyeY - 6.5);
    ctx.lineTo(eyeX + 10, eyeY - 3.5);
    ctx.lineTo(eyeX + 6, eyeY + 4.2);
    ctx.lineTo(eyeX - 7, eyeY + 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.ellipse(eyeX + 1.5, eyeY - 0.5, 4.2, 1.9, -0.15, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'secret_plasma_holo') {
    // Floating holographic cyan-magenta ring lens with HUD tick marks
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.1;
    ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
    ctx.beginPath();
    ctx.roundRect(eyeX - 8, eyeY - 5, 17, 9.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(eyeX - 5, eyeY);
    ctx.lineTo(eyeX + 5, eyeY);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(eyeX + 5, eyeY - 2.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'secret_sun_mask') {
    // Golden solar-eclipse masquerade eye mask with radiant flare tip
    const smGrad = ctx.createLinearGradient(eyeX - 10, eyeY - 6, eyeX + 10, eyeY + 6);
    smGrad.addColorStop(0, '#FACC15');
    smGrad.addColorStop(1, '#FB7185');
    ctx.fillStyle = smGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(eyeX - 14, eyeY - 1);
    ctx.lineTo(eyeX - 4, eyeY - 7);
    ctx.lineTo(eyeX + 10, eyeY - 5);
    ctx.lineTo(eyeX + 6, eyeY + 4.5);
    ctx.lineTo(eyeX - 6, eyeY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(eyeX + 1, eyeY - 0.5, 4.2, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawElephantHat(ctx: CanvasRenderingContext2D, item: CosmeticItem, time: number) {
  const main = item.previewColor;
  const accent = item.accentColor || '#FACC15';

  ctx.save();
  ctx.translate(2, -19);

  if (item.shape === 'crown') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-11, 3);
    ctx.lineTo(-13, -10);
    ctx.lineTo(-5, -3);
    ctx.lineTo(0, -13);
    ctx.lineTo(5, -3);
    ctx.lineTo(13, -10);
    ctx.lineTo(11, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -2, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'aviator') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-1, 3, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(1, -5, 11, 6, 2.5);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'party') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.lineTo(0, -18);
    ctx.lineTo(9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -19, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'propeller') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 3, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.arc(0, 3, 11, -Math.PI * 0.45, 0);
    ctx.closePath();
    ctx.fill();

    const spinWidth = Math.max(2, Math.abs(Math.cos(time * 22)) * 15);
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-spinWidth, -13, spinWidth * 2, 4, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -11, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'wizard') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    // Brim
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cone bent slightly back
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.quadraticCurveTo(-4, -14, -12, -22);
    ctx.quadraticCurveTo(2, -14, 10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Star badge
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -6, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'tophat') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-14, 0, 28, 4, 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(-10, -16, 20, 17, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.fillRect(-9, -4, 18, 3.5);
  } else if (item.shape === 'viking') {
    // Horns
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.quadraticCurveTo(-20, -8, -16, -18);
    ctx.quadraticCurveTo(-12, -10, -6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.quadraticCurveTo(20, -8, 16, -18);
    ctx.quadraticCurveTo(12, -10, 6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dome
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(0, 3, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'chef') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(-6, -10, 8, 0, Math.PI * 2);
    ctx.arc(6, -10, 8, 0, Math.PI * 2);
    ctx.arc(0, -14, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-10, -6, 20, 9);
    ctx.strokeRect(-10, -6, 20, 9);
  } else if (item.shape === 'halo') {
    const hover = Math.sin(time * 5) * 2;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -9 + hover, 13, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = main;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -9 + hover, 13, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.shape === 'devil') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.quadraticCurveTo(-13, -10, -7, -15);
    ctx.quadraticCurveTo(-4, -8, -2, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, 2);
    ctx.quadraticCurveTo(10, -10, 14, -14);
    ctx.quadraticCurveTo(12, -5, 10, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'beanie') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 3, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Brim cuff
    ctx.fillStyle = adjustHex(main, -25);
    ctx.beginPath();
    ctx.roundRect(-13, -1, 26, 5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Pom
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, -11, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'astronaut') {
    ctx.restore(); // Reset top-of-head translation so helmet wraps head
    ctx.save();
    ctx.strokeStyle = main;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(2, -1, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glass shine
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(2, -1, 22, -Math.PI * 0.75, -Math.PI * 0.45);
    ctx.stroke();
  } else if (item.shape === 'kabuto') {
    // Layered Samurai Kabuto dome + neck flaps + wide golden kuwagata crest
    ctx.fillStyle = main;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-15, 4);
    ctx.lineTo(-12, -2);
    ctx.lineTo(11, 0);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 2, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.quadraticCurveTo(-7, -15, -11, -21);
    ctx.quadraticCurveTo(-1, -13, 6, -9);
    ctx.quadraticCurveTo(13, -15, 16, -21);
    ctx.quadraticCurveTo(11, -10, 8, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'witch_cat') {
    // Crooked violet witch hat with pink cat ears peeking out
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-10, 1);
    ctx.quadraticCurveTo(-3, -15, -13, -23);
    ctx.quadraticCurveTo(3, -13, 10, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing pink cat ears
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-9, -12);
    ctx.lineTo(-2, -6);
    ctx.closePath();
    ctx.moveTo(3, -5);
    ctx.lineTo(7, -12);
    ctx.lineTo(8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'ufo') {
    // Floating mini UFO saucer hovering above the head + glowing emerald beam
    const hover = Math.sin(time * 5.5) * 2.5;
    ctx.fillStyle = 'rgba(74, 222, 128, 0.25)';
    ctx.beginPath();
    ctx.moveTo(-4, -10 + hover);
    ctx.lineTo(-10, 4);
    ctx.lineTo(10, 4);
    ctx.lineTo(4, -10 + hover);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, -14 + hover, 7.5, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(0, -13 + hover, 14, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accent;
    for (const lx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(lx, -13 + hover, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.shape === 'phoenix_plume') {
    // Blazing multi-feather mythic phoenix crest
    const sway = Math.sin(time * 7) * 1.5;
    const plumes = [
      { ang: -0.45, len: 18, col: '#F97316' },
      { ang: -0.1, len: 23, col: main },
      { ang: 0.25, len: 19, col: accent },
    ];
    for (const p of plumes) {
      ctx.save();
      ctx.rotate(p.ang + sway * 0.04);
      ctx.fillStyle = p.col;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, -p.len * 0.55, 4.2, p.len * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'obsidian_crown') {
    // Siyah Koleksiyon: Jagged obsidian spikes + levitating violet-crimson shadow orb
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 3);
    ctx.lineTo(-14, -11);
    ctx.lineTo(-6, -3);
    ctx.lineTo(0, -16);
    ctx.lineTo(6, -3);
    ctx.lineTo(14, -11);
    ctx.lineTo(12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const orbY = -18 + Math.sin(time * 5) * 1.5;
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(0, orbY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE4E6';
    ctx.beginPath();
    ctx.arc(-0.9, orbY - 0.9, 1, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'fisher_bucket') {
    // Tapered shaded bucket hat with stitched brim, lure badge & swinging brass hook
    const bGrad = ctx.createLinearGradient(-12, -12, 12, 4);
    bGrad.addColorStop(0, '#84CC16');
    bGrad.addColorStop(0.6, main);
    bGrad.addColorStop(1, '#3F6212');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -11);
    ctx.lineTo(10, -11);
    ctx.lineTo(12.5, 0);
    ctx.lineTo(-12.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Ribbon band & stitched angled brim
    ctx.fillStyle = '#365314';
    ctx.fillRect(-11.8, -3.2, 23.6, 3);
    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 16.5, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Gold spinning lure dangling cleanly on right brim
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(12.5, 1.8);
    ctx.lineTo(14.5, 7.5);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(14.5, 8.5, 2.2, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'bobber_cap') {
    // Two-tone curved baseball cap with crisp visor bill & spring bobber top
    const cGrad = ctx.createRadialGradient(-3, -5, 1, 0, 2, 13);
    cGrad.addColorStop(0, '#FCA5A5');
    cGrad.addColorStop(0.55, main);
    cGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = cGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, 3, 12.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Front white panel seam
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.quadraticCurveTo(6, -3, 5, 2.5);
    ctx.stroke();
    // Curved cap bill
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.quadraticCurveTo(14, -1, 17, 2.5);
    ctx.quadraticCurveTo(10, 4.5, 2, 3.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glossy fishing bobber antenna
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, -9);
    ctx.lineTo(-1, -11.5);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-1, -13.5, 4.2, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-1, -13.5, 4.2, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'mariner_cap') {
    const mGrad = ctx.createLinearGradient(0, -11, 0, 2);
    mGrad.addColorStop(0, '#FFFFFF');
    mGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = mGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -9.5);
    ctx.quadraticCurveTo(0, -13, 14, -9.5);
    ctx.lineTo(11.5, 0.5);
    ctx.lineTo(-11.5, 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-11.5, -2.5, 23, 3.8);
    // Shiny navy visor bill + gold anchor emblem
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(0, 0.5, 14.5, 3.5, 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(1, -5.5, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (item.shape === 'shark_fin') {
    // Sleek sweeping dorsal shark fin + leather head-strap & gleam
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-12, 0.5, 24, 3.8, 2);
    ctx.fill();
    ctx.stroke();
    const sGrad = ctx.createLinearGradient(-10, -18, 8, 2);
    sGrad.addColorStop(0, '#94A3B8');
    sGrad.addColorStop(0.6, main);
    sGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.quadraticCurveTo(-5, -14, -13, -18);
    ctx.quadraticCurveTo(5, -11, 9, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.moveTo(-5, -2);
    ctx.quadraticCurveTo(-4, -11, -9.5, -14.5);
    ctx.quadraticCurveTo(-1, -10, 2, -2);
    ctx.closePath();
    ctx.fill();
  } else if (item.shape === 'straw_angler') {
    const stGrad = ctx.createLinearGradient(-14, -12, 14, 4);
    stGrad.addColorStop(0, '#FEF08A');
    stGrad.addColorStop(0.55, main);
    stGrad.addColorStop(1, '#A16207');
    ctx.fillStyle = stGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(0, 2, 17.5, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-9.5, -10, 19, 12, 4.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-9.5, -2.5, 19, 3.2);
    // Woven straw hatch texture
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)';
    ctx.lineWidth = 1.1;
    for (let wx = -6; wx <= 6; wx += 4) {
      ctx.beginPath();
      ctx.moveTo(wx, -9);
      ctx.lineTo(wx + 1.5, -3);
      ctx.stroke();
    }
  } else if (item.shape === 'octopus_hat') {
    const oGrad = ctx.createRadialGradient(-3, -9, 1, 0, -6, 11);
    oGrad.addColorStop(0, '#F9A8D4');
    oGrad.addColorStop(0.6, main);
    oGrad.addColorStop(1, '#9D174D');
    ctx.fillStyle = oGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, -6.5, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Wiggling curled tentacles around crown edge
    for (const [idx, tx] of ([-11, -5.5, 0, 5.5, 11] as const).entries()) {
      const curlY = 2.5 + Math.sin(time * 6 + idx) * 1.1;
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.arc(tx, curlY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FBCFE8';
      ctx.beginPath();
      ctx.arc(tx, curlY + 1, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-3.2, -6.5, 2, 0, Math.PI * 2);
    ctx.arc(4, -6.5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-2.8, -6.5, 0.9, 0, Math.PI * 2);
    ctx.arc(4.4, -6.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'crab_hat') {
    const crGrad = ctx.createRadialGradient(-2, -3, 1, 0, 1, 12);
    crGrad.addColorStop(0, '#FCA5A5');
    crGrad.addColorStop(0.6, main);
    crGrad.addColorStop(1, '#991B1B');
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillStyle = crGrad;
    ctx.beginPath();
    ctx.arc(0, 3, 11.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Raised snapping crab claws
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 10.5, -8.5);
      ctx.rotate(side * Math.sin(time * 7) * 0.12);
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.arc(0, 0, 4.6, 0.45, Math.PI * 1.72);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Cute stalk eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-3.5, -9, 2.3, 0, Math.PI * 2);
    ctx.arc(3.5, -9, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-3.2, -9, 1.1, 0, Math.PI * 2);
    ctx.arc(3.8, -9, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'anchor_beret' || item.shape === 'artist_beret' || item.shape === 'commando_beret') {
    const beGrad = ctx.createRadialGradient(-4, -5, 1, -1, -3, 15);
    beGrad.addColorStop(0, '#FFFFFF');
    beGrad.addColorStop(0.25, main);
    beGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-1.5, -3.5, 14.5, 7.8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Top rim band + beret fold highlight
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(-4, -6.5, 7, 2.4, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Little top stem or golden front badge
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-2.5, -13, 2, 3);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(item.shape === 'artist_beret' ? -2 : 4.5, item.shape === 'artist_beret' ? -13 : -3, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (item.shape === 'dj_headphones') {
    // Padded headband + metallic ear yokes + glowing neon EQ earcups
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 5.5, 13.5, Math.PI * 1.05, -0.05);
    ctx.stroke();
    ctx.strokeStyle = main;
    ctx.lineWidth = 3;
    ctx.stroke();

    for (const [cx, xPos] of ([[-15.5, -13], [9.5, 12.5]] as const)) {
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.roundRect(cx, 0.5, 6.2, 11.5, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(xPos, 6.2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.shape === 'frog_hood') {
    const fGrad = ctx.createRadialGradient(0, -4, 2, 0, 2, 13);
    fGrad.addColorStop(0, '#86EFAC');
    fGrad.addColorStop(0.6, main);
    fGrad.addColorStop(1, '#15803D');
    ctx.fillStyle = fGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 2.5, 12.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    for (const fx of [-6.2, 6.2]) {
      ctx.fillStyle = main;
      ctx.beginPath();
      ctx.arc(fx, -9.8, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(fx, -9.8, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(fx + 0.7, -9.8, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.shape === 'cat_ears') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 5, 11.5, Math.PI * 1.1, -0.1);
    ctx.stroke();
    ctx.fillStyle = main;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * 11, 2);
      ctx.lineTo(sx * 8.5, -13);
      ctx.lineTo(sx * 1, -1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(sx * 8.8, 0);
      ctx.lineTo(sx * 7.5, -8.5);
      ctx.lineTo(sx * 3, -1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = main;
    }
  } else if (item.shape === 'ninja_band') {
    // Trailing ninja ribbon tails behind head + wrapped cloth + metallic plate
    ctx.strokeStyle = main;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.quadraticCurveTo(-18, -4 + Math.sin(time * 9) * 2, -21, 1);
    ctx.stroke();

    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-13, -3.5, 26, 7, 2.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-5, -2.2, 11.5, 4.6, 1.4);
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'cardboard_box') {
    // Stylized 3D shaded kraft box with top flaps, packing tape & doodle star
    const cbGrad = ctx.createLinearGradient(-13, -15, 13, 3);
    cbGrad.addColorStop(0, '#F59E0B');
    cbGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = cbGrad;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12.5, -14.5, 25, 17, 2);
    ctx.fill();
    ctx.stroke();
    // Top packing tape + flap seam
    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(-12.5, -14.5, 25, 3.4);
    ctx.fillRect(-3.5, -14.5, 7, 17);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-12.5, -11);
    ctx.lineTo(12.5, -11);
    ctx.stroke();
  } else if (item.shape === 'mushroom') {
    // Plump toadstool cap with cream gill rim & shaded white spots
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 2.5, 12.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const mGrad = ctx.createRadialGradient(-4, -5, 1, 0, 0, 15);
    mGrad.addColorStop(0, '#FCA5A5');
    mGrad.addColorStop(0.55, main);
    mGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(0, 2.5, 14.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-6, -3.5, 2.7, 0, Math.PI * 2);
    ctx.arc(3.5, -6, 3.2, 0, Math.PI * 2);
    ctx.arc(8.5, -1.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'crystal_tiara') {
    const tiGrad = ctx.createLinearGradient(0, -16, 0, 3);
    tiGrad.addColorStop(0, '#FFFFFF');
    tiGrad.addColorStop(0.5, main);
    tiGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = tiGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-11.5, 2);
    ctx.lineTo(-8.5, -9.5);
    ctx.lineTo(-3.5, -3);
    ctx.lineTo(0, -16);
    ctx.lineTo(3.5, -3);
    ctx.lineTo(8.5, -9.5);
    ctx.lineTo(11.5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -6.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'graduation') {
    ctx.fillStyle = main;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-8.5, -4, 17, 6.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-16.5, -6.5);
    ctx.lineTo(0, -12.5);
    ctx.lineTo(16.5, -6.5);
    ctx.lineTo(0, -0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(12, -5);
    ctx.lineTo(14.5, 4.5);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(14.5, 5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'sombrero') {
    const soGrad = ctx.createLinearGradient(-16, -8, 16, 4);
    soGrad.addColorStop(0, '#FDE047');
    soGrad.addColorStop(0.6, main);
    soGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = soGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18.5, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 1, 9.2, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-8.5, -2.5, 17, 2.8);
    ctx.fillStyle = '#F8FAFC';
    for (const px of [-12, -6, 0, 6, 12]) {
      ctx.beginPath();
      ctx.arc(px, 4.6, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.shape === 'knight_helm') {
    // Sweeping horsehair plume + brushed steel knight helmet with brass visor rivets
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-2, -9);
    ctx.quadraticCurveTo(-13, -18, -16, -6);
    ctx.quadraticCurveTo(-8, -7, -2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const kGrad = ctx.createLinearGradient(-10, -10, 10, 4);
    kGrad.addColorStop(0, '#F1F5F9');
    kGrad.addColorStop(0.5, main);
    kGrad.addColorStop(1, '#475569');
    ctx.fillStyle = kGrad;
    ctx.beginPath();
    ctx.arc(0, 3, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(1.5, -4.5, 9.5, 2.6, 1.2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(1, 0.2, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'park_trucker') {
    // Retro forest-green & snow-white mesh trucker cap with gold pine emblem
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, 2.5, 11.8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = main;
    ctx.beginPath();
    ctx.arc(-1, 2.5, 11.8, Math.PI, Math.PI * 1.45);
    ctx.lineTo(-1, 2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(0, 0, 15.5, 3.6, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(4.5, -4, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'sweatband_turbo') {
    // 80s dojo/park sweatband with twin striped band & fluttering martial tails
    ctx.strokeStyle = main;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.quadraticCurveTo(-18, -5 + Math.sin(time * 10) * 2.5, -22, 1);
    ctx.moveTo(-12, 1);
    ctx.quadraticCurveTo(-17, 4 + Math.cos(time * 10) * 2, -20, 7);
    ctx.stroke();

    ctx.fillStyle = main;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.roundRect(-13.5, -3.5, 27, 6.8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-12, -0.8, 24, 1.8);
  } else if (item.shape === 'bluejay_crest') {
    // Swept electric-blue jay head crest feathers + white tip bar
    const bjGrad = ctx.createLinearGradient(-15, -14, 10, 4);
    bjGrad.addColorStop(0, '#1D4ED8');
    bjGrad.addColorStop(0.55, '#3B82F6');
    bjGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = bjGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 3);
    ctx.lineTo(-17, -9);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-12, -15.5);
    ctx.lineTo(-1, -7);
    ctx.lineTo(4, -13);
    ctx.quadraticCurveTo(10, -4, 9, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-11, 0, 20, 3.2, 1.5);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-8, 0.7, 14, 1.4);
  } else if (item.shape === 'giant_tophat') {
    // Tall vintage gentleman silhouette top-hat with pink candy band & swirling lollipop
    const thGrad = ctx.createLinearGradient(-10, -18, 10, 2);
    thGrad.addColorStop(0, '#334155');
    thGrad.addColorStop(1, '#0F172A');
    ctx.fillStyle = thGrad;
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-10.5, -17, 21, 18.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.fillRect(-10.5, -3.5, 21, 3.8);
    // Cute rainbow lollipop tucked in band
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(9, -3);
    ctx.lineTo(13, -12);
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(13, -13.5, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(13, -13.5, 1.8, 0, Math.PI * 1.5);
    ctx.stroke();
  } else if (item.shape === 'gumball_dome') {
    // Iconic clear glass candy-dispenser dome filled with colorful bouncing gumballs!
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13, -1, 26, 4.5, 2.2);
    ctx.fill();
    ctx.stroke();

    const domeGrad = ctx.createRadialGradient(-4, -10, 2, 0, -6, 13);
    domeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    domeGrad.addColorStop(1, 'rgba(186, 230, 253, 0.34)');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 12.2, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const gumballs: [number, number, string][] = [
      [-6.5, -4, '#EF4444'],
      [-1.5, -4.5, '#FACC15'],
      [4, -4, '#22C55E'],
      [7.5, -3.5, '#A855F7'],
      [-4, -8.5, '#38BDF8'],
      [1.8, -9, '#EC4899'],
      [-0.5, -11.8, '#FB923C'],
    ];
    for (const [gx, gy, gcol] of gumballs) {
      ctx.fillStyle = gcol;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(gx, gy + Math.sin(time * 5 + gx) * 0.4, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Top chrome knob + glass reflection arc
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(0, -14, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -2, 9.2, -2.55, -1.65);
    ctx.stroke();
  } else if (item.shape === 'secret_solar_valkyrie') {
    // Winged golden valkyrie battle helm with radiant sun gem
    const vGrad = ctx.createLinearGradient(-12, -14, 12, 4);
    vGrad.addColorStop(0, '#FEF08A');
    vGrad.addColorStop(0.55, '#F59E0B');
    vGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = vGrad;
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Side Angelic Wings
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.moveTo(-9, -1);
    ctx.lineTo(-20, -12);
    ctx.lineTo(-15, -3);
    ctx.lineTo(-18, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(2, -4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'secret_shadow_samurai') {
    // Indigo-black Shogun kabuto helmet with sweeping golden crescent crest
    ctx.fillStyle = '#1E1B4B';
    ctx.strokeStyle = '#F43F5E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, 12.5, Math.PI, 0);
    ctx.lineTo(14.5, 5);
    ctx.lineTo(-14.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.lineTo(-8, -16);
    ctx.lineTo(0, -9);
    ctx.lineTo(8, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'secret_dragon_helm') {
    // Crimson horned ancient dragon war-helm with amber center scale
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, 12, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Swept dragon horns
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-5, -6);
    ctx.quadraticCurveTo(-15, -18, -19, -10);
    ctx.quadraticCurveTo(-11, -9, -3, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(3, -7);
    ctx.quadraticCurveTo(10, -17, 15, -11);
    ctx.quadraticCurveTo(9, -8, 6, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (item.shape === 'secret_frost_phoenix') {
    // Crystalline sapphire-ice crown with soaring frost feathers
    const fGrad = ctx.createLinearGradient(0, -18, 0, 4);
    fGrad.addColorStop(0, '#FFFFFF');
    fGrad.addColorStop(0.5, '#7DD3FC');
    fGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = fGrad;
    ctx.strokeStyle = '#0C4A6E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, 3);
    ctx.lineTo(-10, -11);
    ctx.lineTo(-4, -3);
    ctx.lineTo(0, -18);
    ctx.lineTo(4, -3);
    ctx.lineTo(10, -11);
    ctx.lineTo(12, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -7, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'secret_aurora_crown') {
    // Shimmering teal & amethyst aurora tiara with floating crystal orb
    const aGrad = ctx.createLinearGradient(-12, -14, 12, 4);
    aGrad.addColorStop(0, '#2DD4BF');
    aGrad.addColorStop(0.5, '#38BDF8');
    aGrad.addColorStop(1, '#A855F7');
    ctx.fillStyle = aGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.lineTo(-8, -10);
    ctx.lineTo(-3, -4);
    ctx.lineTo(0, -14);
    ctx.lineTo(3, -4);
    ctx.lineTo(8, -10);
    ctx.lineTo(12, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const bob = Math.sin(time * 4) * 1.4;
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(0, -18 + bob, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'secret_void_emperor') {
    // Dark void obsidian crown with floating cyan-violet diamond core
    ctx.fillStyle = '#020617';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, 3);
    ctx.lineTo(-12, -12);
    ctx.lineTo(-5, -3);
    ctx.lineTo(0, -16);
    ctx.lineTo(5, -3);
    ctx.lineTo(12, -12);
    ctx.lineTo(13, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const bob = Math.sin(time * 4.5) * 1.5;
    ctx.fillStyle = '#A855F7';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -21 + bob);
    ctx.lineTo(3.2, -17 + bob);
    ctx.lineTo(0, -13 + bob);
    ctx.lineTo(-3.2, -17 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function bodyTypeScaleX(bt: BodyType): number {
  return BODY_TYPE_CONFIGS[bt]?.scaleX ?? 1;
}

export function drawPetSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  item: CosmeticItem,
  time: number,
  scale = 1
) {
  if (!item || item.shape === 'none') return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (item.shape === 'peanut_fairy') {
    const wingFlap = Math.sin(time * 22) * 0.42;
    // Soft ambient fairy glow
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 17);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.38)');
    glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent dual upper & lower fairy wings with golden veins
    for (const [wx, wy, rx, ry, rot, dir] of [
      [-6, -4.5, 9, 4.4, -0.55, 1],
      [-7, 2.5, 6.5, 3.2, 0.42, -1],
    ] as const) {
      ctx.save();
      ctx.rotate(wingFlap * dir);
      const wGrad = ctx.createLinearGradient(wx - rx, wy, wx + rx, wy);
      wGrad.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
      wGrad.addColorStop(1, 'rgba(253, 224, 71, 0.72)');
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(wx, wy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Floating golden halo
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0.5, -11.5, 6.8, 2.3, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rich shaded roasted peanut body
    const pGrad = ctx.createRadialGradient(-2, -2, 1, 1, 1, 11);
    pGrad.addColorStop(0, '#FDE68A');
    pGrad.addColorStop(0.5, '#F59E0B');
    pGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(-3, 0.5, 6.4, 5.8, 0, 0, Math.PI * 2);
    ctx.ellipse(3.6, 0.2, 6, 5.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cute rosy cheeks & sparkling anime eyes
    ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.beginPath();
    ctx.ellipse(1.2, 2.3, 1.8, 1.1, 0, 0, Math.PI * 2);
    ctx.ellipse(7.2, 2.1, 1.6, 1, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(2.4, -0.8, 1.45, 0, Math.PI * 2);
    ctx.arc(6.2, -0.8, 1.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(2.8, -1.3, 0.6, 0, Math.PI * 2);
    ctx.arc(6.6, -1.3, 0.6, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting fairy sparkle dust
    const spAng = time * 4;
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(Math.cos(spAng) * 12, Math.sin(spAng) * 6 - 3, 1.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'pixel_soul') {
    const wingFlap = Math.sin(time * 18) * 0.28;
    const auraCol = item.accentColor || '#38BDF8';
    // Stepped 3-tier pixel angel wings with dark outlines
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * wingFlap);
      ctx.fillStyle = auraCol;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      const sx = side < 0 ? -16.5 : 8.5;
      ctx.fillRect(sx, -6, 8, 3.6);
      ctx.strokeRect(sx, -6, 8, 3.6);
      ctx.fillRect(sx - side * 1.5, -2.5, 7, 3.4);
      ctx.strokeRect(sx - side * 1.5, -2.5, 7, 3.4);
      ctx.fillRect(sx - side * 0.5, 1, 5, 3);
      ctx.strokeRect(sx - side * 0.5, 1, 5, 3);
      ctx.restore();
    }

    // Layered beveled 8-bit soul heart
    const hGrad = ctx.createLinearGradient(-8, -9, 8, 9);
    hGrad.addColorStop(0, '#FB7185');
    hGrad.addColorStop(0.5, item.previewColor);
    hGrad.addColorStop(1, '#9F1239');
    ctx.fillStyle = hGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 9.5);
    ctx.lineTo(-9.5, 0);
    ctx.lineTo(-9.5, -6.2);
    ctx.lineTo(-3.5, -9.5);
    ctx.lineTo(0, -5.2);
    ctx.lineTo(3.5, -9.5);
    ctx.lineTo(9.5, -6.2);
    ctx.lineTo(9.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute pixel eyes + glossy specular block
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-4.5, -2.2, 2.2, 3);
    ctx.fillRect(2.3, -2.2, 2.2, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-6.2, -5.8, 2.6, 2.2);
    ctx.fillRect(-4.2, -2, 1, 1);
    ctx.fillRect(2.6, -2, 1, 1);
  } else if (item.shape === 'cyber_drone') {
    // Rotating twin neon gyro rings
    ctx.save();
    ctx.rotate(time * 3.5);
    ctx.strokeStyle = item.accentColor || '#EC4899';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 5.5, 0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 4.8, -0.75, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Brushed titanium spherical core with metallic highlight
    const dGrad = ctx.createRadialGradient(-3, -3, 1, 0, 0, 9);
    dGrad.addColorStop(0, '#475569');
    dGrad.addColorStop(0.55, '#0F172A');
    dGrad.addColorStop(1, '#020617');
    ctx.fillStyle = dGrad;
    ctx.strokeStyle = item.previewColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan visor + pulsing eye dot + antenna
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.roundRect(-1, -3.2, 7.8, 4.6, 2.2);
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.roundRect(-0.2, -2.4, 6.4, 3, 1.5);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.2, -1.2, 0.9, 0, Math.PI * 2);
    ctx.fill();

    // Plasma jet thruster
    const jetLen = 5 + Math.sin(time * 32) * 2.5;
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(-3.5, 8.6);
    ctx.lineTo(0, 8.6 + jetLen);
    ctx.lineTo(3.5, 8.6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(-1.8, 8.6);
    ctx.lineTo(0, 8.6 + jetLen * 0.65);
    ctx.lineTo(1.8, 8.6);
    ctx.closePath();
    ctx.fill();
  } else if (item.shape === 'mini_dragon') {
    const flap = Math.sin(time * 18) * 4.5;
    // Ribbed membranous bat wing
    ctx.fillStyle = '#991B1B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.quadraticCurveTo(-11, -13 + flap, -16, -9 + flap);
    ctx.quadraticCurveTo(-12, -3 + flap * 0.7, -14, 1 + flap * 0.5);
    ctx.quadraticCurveTo(-8, 1, -2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Whipping spade tail
    ctx.strokeStyle = item.previewColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 3);
    ctx.quadraticCurveTo(-15, 7 + Math.sin(time * 10) * 2, -17, 1);
    ctx.stroke();

    // Shaded crimson dragon body + plated golden belly
    const drGrad = ctx.createRadialGradient(-2, -2, 1, 0, 2, 11);
    drGrad.addColorStop(0, '#F87171');
    drGrad.addColorStop(0.55, item.previewColor);
    drGrad.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = drGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-0.5, 2, 9.6, 7.6, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = item.accentColor || '#FACC15';
    ctx.beginPath();
    ctx.ellipse(1.5, 5.2, 6, 3.3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Dual curved horns
    ctx.beginPath();
    ctx.moveTo(-1, -5);
    ctx.lineTo(-3, -12.5);
    ctx.lineTo(2, -5.5);
    ctx.closePath();
    ctx.moveTo(2.5, -5);
    ctx.lineTo(6.5, -13.5);
    ctx.lineTo(7, -3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Expressive fierce eye & flickering fireball breath
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(4.8, -1.2, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(5.3, -1.2, 0.9, 0, Math.PI * 2);
    ctx.fill();

    const fPulse = 2.6 + Math.sin(time * 22) * 0.9;
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(12.2, 0.2, fPulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(12.2, 0.2, fPulse * 0.52, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'celestial_phoenix') {
    const wingSweep = Math.sin(time * 16) * 4.5;
    // Soft radiant solar halo glow
    const phGlow = ctx.createRadialGradient(0, 0, 3, 0, 0, 17);
    phGlow.addColorStop(0, 'rgba(253, 224, 71, 0.45)');
    phGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = phGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, 14.2, 0, Math.PI * 2);
    ctx.stroke();

    // Flowing triple flame tail ribbons
    for (const [ty, col] of [[2, '#F43F5E'], [5, '#F97316'], [8, '#FACC15']] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.quadraticCurveTo(-13, ty + Math.sin(time * 12 + ty) * 2.8, -17, ty + 4);
      ctx.stroke();
    }

    // Layered rose-to-gold sweeping phoenix wings
    const wGrad = ctx.createLinearGradient(-17, -10, -2, 4);
    wGrad.addColorStop(0, '#FEF08A');
    wGrad.addColorStop(0.5, '#FB923C');
    wGrad.addColorStop(1, '#E11D48');
    ctx.fillStyle = wGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.quadraticCurveTo(-15, -13 + wingSweep, -17.5, -1 + wingSweep * 0.6);
    ctx.quadraticCurveTo(-10, 5, -1, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Radiant phoenix body, gold crown crest & glowing celestial eye
    const bGrad = ctx.createRadialGradient(0, -1, 1, 1, 0, 8);
    bGrad.addColorStop(0, '#FDE047');
    bGrad.addColorStop(0.55, item.previewColor);
    bGrad.addColorStop(1, '#9F1239');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.ellipse(1.2, 0, 7.8, 6.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(3, -5.5);
    ctx.lineTo(10.5, -12.5);
    ctx.lineTo(7, -2.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.8, -1.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'shadow_raven') {
    const flap = Math.sin(time * 19) * 4.5;
    // Violet eclipse rune halo
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.72)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();

    // Swept obsidian wings with glowing purple tips
    const srGrad = ctx.createLinearGradient(-16, -10, 0, 2);
    srGrad.addColorStop(0, '#A855F7');
    srGrad.addColorStop(0.45, '#18181B');
    srGrad.addColorStop(1, '#09090B');
    ctx.fillStyle = srGrad;
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-1, -1);
    ctx.quadraticCurveTo(-12, -13 + flap, -17, -6 + flap);
    ctx.quadraticCurveTo(-11, 2 + flap * 0.5, -2, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.ellipse(1.5, 0, 8.5, 6.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sharp steel beak & glowing crimson eye
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(8, -2.2);
    ctx.lineTo(14.5, 0);
    ctx.lineTo(8, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(5, -1.4, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE4E6';
    ctx.beginPath();
    ctx.arc(5.4, -1.8, 0.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'goldfish_bubble') {
    // Shaded koi-goldfish swimming inside iridescent refractive soap bubble!
    const bubGrad = ctx.createRadialGradient(-4, -4, 1, 0, 0, 13.5);
    bubGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    bubGrad.addColorStop(0.7, 'rgba(125, 211, 252, 0.25)');
    bubGrad.addColorStop(1, 'rgba(56, 189, 248, 0.55)');
    ctx.fillStyle = bubGrad;
    ctx.strokeStyle = '#BAE6FD';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 13.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const tailWag = Math.sin(time * 16) * 2.5;
    const fGrad = ctx.createLinearGradient(-6, -4, 7, 4);
    fGrad.addColorStop(0, '#FACC15');
    fGrad.addColorStop(0.6, '#FB923C');
    fGrad.addColorStop(1, '#EA580C');
    ctx.fillStyle = fGrad;
    ctx.strokeStyle = '#7C2D12';
    ctx.lineWidth = 1.4;
    // Veiled tail fin + dorsal fin
    ctx.beginPath();
    ctx.moveTo(-3.5, 0);
    ctx.quadraticCurveTo(-9, -6 + tailWag * 0.4, -10.5, -2.5 + tailWag * 0.3);
    ctx.quadraticCurveTo(-8, 0, -10.5, 3 + tailWag * 0.3);
    ctx.quadraticCurveTo(-9, 6 + tailWag * 0.4, -3.5, 0);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(1.2, 0.2, 6.6, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4.2, -1.1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(4.6, -1.1, 1, 0, Math.PI * 2);
    ctx.fill();

    // Glossy bubble crescent reflection
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 10.2, -2.6, -1.5);
    ctx.stroke();
  } else if (item.shape === 'spectral_palm') {
    // Glowing ectoplasmic High-Five Ghost Palm pet with cute expressive eyes & floating tail!
    const bob = Math.sin(time * 10) * 1.2;
    const ghGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 15);
    ghGrad.addColorStop(0, '#FFFFFF');
    ghGrad.addColorStop(0.65, '#E0F2FE');
    ghGrad.addColorStop(1, '#7DD3FC');
    ctx.fillStyle = ghGrad;
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.9;

    // Ghostly wispy lower tail
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.quadraticCurveTo(-9, 10, -3 + bob * 0.5, 13.5);
    ctx.quadraticCurveTo(2, 10, 6, 11.5);
    ctx.quadraticCurveTo(9, 6, 7.5, 0);
    // Raised top hand extending out
    ctx.lineTo(8, -6);
    ctx.quadraticCurveTo(8, -11, 5.2, -11);
    ctx.quadraticCurveTo(3.5, -11, 3.5, -5.5);
    ctx.lineTo(2, -12.5);
    ctx.quadraticCurveTo(0, -12.5, 0, -5.5);
    ctx.lineTo(-2.5, -12);
    ctx.quadraticCurveTo(-4.8, -11.8, -4.5, -5);
    ctx.lineTo(-7, -8.5);
    ctx.quadraticCurveTo(-9, -7.5, -7, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cheerful cartoon face on palm
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-1.8, 0.5, 1.5, 0, Math.PI * 2);
    ctx.arc(3.2, 0.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0.7, 2.2, 2.4, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (item.shape === 'cosmic_duck') {
    // Mythic Cosmic Baby Duckling wearing cool 80s shades & golden belt + star aura!
    const wingFlap = Math.sin(time * 20) * 0.35;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 14.2, 0, Math.PI * 2);
    ctx.stroke();

    // Fluffy golden duckling head & body
    const dGrad = ctx.createRadialGradient(-2, -3, 1, 0, 0, 11);
    dGrad.addColorStop(0, '#FEF9C3');
    dGrad.addColorStop(0.55, '#FDE047');
    dGrad.addColorStop(1, '#EAB308');
    ctx.fillStyle = dGrad;
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-1, 3, 8.2, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -4, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Flapping wing + orange beak
    ctx.save();
    ctx.translate(-3, 2);
    ctx.rotate(wingFlap);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 4.5, 2.8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.ellipse(8.2, -3.2, 3.6, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cool dark retro sunglasses on baby duck!
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.roundRect(0.5, -6.5, 6.8, 3.4, 1);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2, -5.8, 2.2, 1.2);
  } else if (item.shape === 'slime_king') {
    // Bouncy cartoon lime-green Jelly Slime King wearing golden crown + mini slime bubbles!
    const squish = 1 + Math.sin(time * 9) * 0.09;
    const sGrad = ctx.createRadialGradient(-2, -3, 1, 0, 1, 13);
    sGrad.addColorStop(0, '#BEF264');
    sGrad.addColorStop(0.6, '#4ADE80');
    sGrad.addColorStop(1, '#16A34A');
    ctx.fillStyle = sGrad;
    ctx.strokeStyle = '#052E16';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 3.5, 11.2 * squish, 8.2 / squish, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy jelly highlight + floating tiny slime bubble
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 2.8, 1.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#86EFAC';
    ctx.beginPath();
    ctx.arc(-11, -3 + Math.sin(time * 8) * 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tilted Golden King Crown
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-5, -4);
    ctx.lineTo(-6, -11);
    ctx.lineTo(-2, -7.5);
    ctx.lineTo(1, -12);
    ctx.lineTo(4, -7.5);
    ctx.lineTo(7, -10.5);
    ctx.lineTo(5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute cartoon eyes & rosy smile
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-1.5, 3, 1.6, 0, Math.PI * 2);
    ctx.arc(4.2, 3, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'astro_cat') {
    // Space-Helmet Pastel Cat inside glossy glass bubble + glowing cyan jet aura!
    ctx.fillStyle = '#F472B6';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    // Cat head + pointy ears
    ctx.beginPath();
    ctx.arc(0, 0, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-7.5, -11);
    ctx.lineTo(-1, -7);
    ctx.closePath();
    ctx.moveTo(1, -7);
    ctx.lineTo(6.5, -11);
    ctx.lineTo(6.5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cute cat eyes & whiskers
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-2.2, -0.5, 1.4, 0, Math.PI * 2);
    ctx.arc(3.2, -0.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0.5, 1.5, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Translucent glass astronaut helmet bubble
    ctx.fillStyle = 'rgba(186, 230, 253, 0.34)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 11.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-5, -6, 3.2, 1.4, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'boba_bear') {
    // Adorable Boba Tea Bear peeking out of caramel bubble-tea cup with straw!
    // Bear head peeking out top
    ctx.fillStyle = '#D97706';
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-5, -7, 3, 0, Math.PI * 2);
    ctx.arc(5, -7, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -3.5, 6.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pink straw sticking out
    ctx.strokeStyle = '#EC4899';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(7.5, -13);
    ctx.stroke();

    // Cup body with cream foam + dark boba pearls
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(7.5, 0);
    ctx.lineTo(5.6, 11);
    ctx.lineTo(-5.6, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#292524';
    for (const [bx, by] of [
      [-2.5, 8],
      [0.5, 8.5],
      [3, 7.5],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bear cute snout & eyes
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.ellipse(0.5, -2.5, 2.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-2.2, -4.5, 1.2, 0, Math.PI * 2);
    ctx.arc(2.8, -4.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'thunder_fox') {
    // Stylized Cartoon Fox using item previewColor & accentColor!
    const tailWag = Math.sin(time * 18) * 2.5;
    const foxMain = item.previewColor || '#F59E0B';
    const foxAccent = item.accentColor || '#22D3EE';
    // Lightning zigzag tail
    ctx.fillStyle = foxAccent;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-4, 3);
    ctx.lineTo(-12, -2 + tailWag * 0.5);
    ctx.lineTo(-9, 3 + tailWag * 0.5);
    ctx.lineTo(-15, 6 + tailWag);
    ctx.lineTo(-6, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fox body & head
    ctx.fillStyle = foxMain;
    ctx.beginPath();
    ctx.ellipse(0, 2.5, 7.8, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2.5, -3.5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pointed ears
    ctx.beginPath();
    ctx.moveTo(-2, -7);
    ctx.lineTo(-3.5, -13.5);
    ctx.lineTo(1.5, -8.5);
    ctx.closePath();
    ctx.moveTo(3, -8.5);
    ctx.lineTo(7, -14);
    ctx.lineTo(7.5, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = foxAccent;
    ctx.beginPath();
    ctx.arc(4.5, -3.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.shape === 'cosmic_octo') {
    // Iridescent Galaxy Baby Octopus with undulating tentacles & golden star halo!
    const octGrad = ctx.createRadialGradient(-2, -4, 1, 0, 0, 12);
    octGrad.addColorStop(0, '#E879F9');
    octGrad.addColorStop(0.55, '#8B5CF6');
    octGrad.addColorStop(1, '#4C1D95');
    ctx.fillStyle = octGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;

    // 4 cute wriggling tentacles
    for (let t = 0; t < 4; t++) {
      const tx = -6 + t * 4;
      const ty = 9 + Math.sin(time * 12 + t * 1.4) * 2.2;
      ctx.beginPath();
      ctx.moveTo(tx - 1.5, 3);
      ctx.quadraticCurveTo(tx, ty + 2, tx + 1.5, 3);
      ctx.fill();
      ctx.stroke();
    }

    // Big bulbous octo dome
    ctx.beginPath();
    ctx.arc(0, -1, 8.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Big glossy anime cartoon eyes
    for (const ex of [-2.8, 3.2]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -0.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex + 0.5, -0.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden cosmic star halo above head
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.ellipse(0, -11.5, 6.2, 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawElephantPortrait(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bodyType: BodyType,
  equipped: EquippedCosmetics,
  options?: {
    background?: 'none' | 'savanna' | 'dark';
    showShield?: boolean;
    time?: number;
    scale?: number;
  }
) {
  const bg = options?.background ?? 'none';
  const time = options?.time ?? 1.2;
  const userScale = options?.scale ?? 1;

  ctx.clearRect(0, 0, width, height);

  if (bg === 'savanna') {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#0284C7');
    sky.addColorStop(0.65, '#7DD3FC');
    sky.addColorStop(1, '#FEF3C7');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
    ctx.beginPath();
    ctx.arc(width * 0.78, height * 0.24, width * 0.16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(width * 0.78, height * 0.24, width * 0.095, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(width * 0.5, height * 1.03, width * 0.75, height * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (bg === 'dark') {
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      width * 0.08,
      width * 0.5,
      height * 0.5,
      width * 0.6
    );
    grad.addColorStop(0, '#1E293B');
    grad.addColorStop(1, '#0F172A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  const unitScale = (Math.min(width, height) / 96) * userScale;
  const dummyElephant: ElephantState = {
    x: 0,
    y: 0,
    vy: -60,
    rotation: -0.05,
    earPhase: 0.5,
    earFlapTimer: 0,
    trunkPhase: 0,
    scarfWave: 0.4,
    blinkTimer: 2,
    isHurt: false,
    invincibleTimer: 0,
  };

  ctx.save();
  ctx.translate(width * 0.47, height * 0.57);
  ctx.scale(unitScale, unitScale);
  const portraitPet = COSMETIC_BY_ID[equipped.pet || 'pet_none'];
  if (portraitPet && portraitPet.shape !== 'none') {
    drawPetSprite(ctx, -31, -22 + Math.sin(time * 4) * 2.5, portraitPet, time, 0.85);
  }
  drawElephant(ctx, dummyElephant, bodyType, equipped, Boolean(options?.showShield), time);
  ctx.restore();
}

export function drawCosmeticItemIcon(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  item: CosmeticItem,
  time = 1.2
) {
  ctx.clearRect(0, 0, width, height);
  const minDim = Math.min(width, height);

  if (item.category === 'pet') {
    if (item.shape === 'none') {
      ctx.save();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1.8, minDim * 0.05);
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, minDim * 0.24, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(width * 0.26, height * 0.74);
      ctx.lineTo(width * 0.74, height * 0.26);
      ctx.stroke();
      ctx.restore();
      return;
    }
    const s = minDim / 41;
    drawPetSprite(ctx, width * 0.52, height * 0.52, item, time, s);
    return;
  }

  if (item.category === 'skin' || item.category === 'suit') {
    drawElephantPortrait(
      ctx,
      width,
      height,
      'normal',
      {
        hat: 'hat_none',
        glasses: 'glasses_none',
        skin: item.category === 'skin' ? item.id : 'skin_classic',
        trail: 'trail_none',
        suit: item.category === 'suit' ? item.id : 'suit_none',
        pet: 'pet_none',
      },
      { background: 'none', time, scale: 1.06 }
    );
    return;
  }

  if (item.category === 'hat') {
    if (item.shape === 'none') {
      ctx.save();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1.8, minDim * 0.05);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.52, minDim * 0.28, Math.PI, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(width * 0.25, height * 0.72);
      ctx.lineTo(width * 0.75, height * 0.28);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    if (item.shape === 'astronaut') {
      const s = minDim / 64;
      ctx.translate(width * 0.5 - 2 * s, height * 0.52 + 1 * s);
      ctx.scale(s, s);
      drawElephantHat(ctx, item, time);
    } else {
      const s = minDim / 48;
      ctx.translate(width * 0.5 - 1.5 * s, height * 0.7 + 12.5 * s);
      ctx.scale(s, s);
      drawElephantHat(ctx, item, time);
    }
    ctx.restore();
    return;
  }

  if (item.category === 'glasses') {
    if (item.shape === 'none') {
      ctx.save();
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = Math.max(1.8, minDim * 0.05);
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, minDim * 0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(width * 0.26, height * 0.74);
      ctx.lineTo(width * 0.74, height * 0.26);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const s = minDim / 31;
    ctx.save();
    ctx.translate(width * 0.56, height * 0.52);
    ctx.scale(s, s);
    drawElephantGlasses(ctx, item, 0, 0, time);
    ctx.restore();
    return;
  }

  // Trail preview: diagonal burst of styled trail particles
  const rainbowPalette = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];
  const points = [
    { x: 0.22, y: 0.76, r: 0.085, a: 0.45 },
    { x: 0.37, y: 0.62, r: 0.105, a: 0.62 },
    { x: 0.54, y: 0.46, r: 0.125, a: 0.8 },
    { x: 0.74, y: 0.28, r: 0.15, a: 0.98 },
  ];

  points.forEach((pt, idx) => {
    let color = item.previewColor;
    let mode:
      | 'puff'
      | 'ring'
      | 'spark'
      | 'music'
      | 'binary'
      | 'butterflies'
      | 'orbit_moons'
      | 'golden_rings'
      | 'black_eclipse'
      | 'bubble_fish'
      | 'retro_synth'
      | 'cosmic_coffee' = 'puff';

    if (item.shape === 'rainbow' || item.shape === 'confetti') {
      color = rainbowPalette[(idx + 1) % rainbowPalette.length];
      mode = 'spark';
    } else if (item.shape === 'aurora') {
      color = idx % 2 === 0 ? '#2DD4BF' : '#A855F7';
      mode = 'puff';
    } else if (item.shape === 'royal') {
      color = idx % 2 === 0 ? '#9333EA' : '#FACC15';
      mode = 'spark';
    } else if (
      item.shape === 'music' ||
      item.shape === 'binary' ||
      item.shape === 'butterflies' ||
      item.shape === 'orbit_moons' ||
      item.shape === 'golden_rings' ||
      item.shape === 'black_eclipse' ||
      item.shape === 'bubble_fish' ||
      item.shape === 'retro_synth' ||
      item.shape === 'cosmic_coffee'
    ) {
      color = idx % 2 === 0 ? item.previewColor : item.accentColor || item.previewColor;
      mode = item.shape;
    } else if (item.shape === 'ring') {
      mode = 'ring';
    } else if (item.shape === 'spark') {
      mode = 'spark';
    }

    const px = width * pt.x;
    const py = height * pt.y;
    const pr = minDim * pt.r;

    ctx.save();
    ctx.globalAlpha = pt.a;
    if (mode === 'music') {
      ctx.fillStyle = color;
      ctx.font = `800 ${Math.round(pr * 2.5)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(idx % 2 === 0 ? '♪' : '♫', px, py);
    } else if (mode === 'binary') {
      ctx.fillStyle = color;
      ctx.font = `800 ${Math.round(pr * 2.4)}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(idx % 2 === 0 ? '1' : '0', px, py);
    } else if (mode === 'butterflies') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(px - pr * 0.45, py, pr * 0.6, pr * 0.45, -0.4, 0, Math.PI * 2);
      ctx.ellipse(px + pr * 0.45, py, pr * 0.6, pr * 0.45, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'orbit_moons') {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, pr * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = item.accentColor || '#A855F7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.45, pr * 0.55, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mode === 'golden_rings') {
      const isCustom = item.id !== 'trail_golden_rings';
      ctx.translate(px, py);
      ctx.rotate(-0.38 + idx * 0.16);
      ctx.strokeStyle = isCustom ? item.previewColor : '#FACC15';
      ctx.lineWidth = Math.max(2.1, minDim * 0.052);
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.55, pr * 0.72, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = isCustom ? (item.accentColor || '#FDE047') : '#7DD3FC';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.0, pr * 0.48, 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(pr * 1.45, -2.5);
      ctx.lineTo(pr * 1.65, 0);
      ctx.lineTo(pr * 1.45, 2.5);
      ctx.lineTo(pr * 1.25, 0);
      ctx.closePath();
      ctx.fill();
    } else if (mode === 'black_eclipse') {
      const isCustom = item.id !== 'trail_black_eclipse';
      ctx.translate(px, py);
      ctx.rotate(0.32 - idx * 0.15);
      ctx.strokeStyle = isCustom ? item.previewColor : '#09090B';
      ctx.lineWidth = Math.max(2.4, minDim * 0.06);
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.5, pr * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = isCustom ? (item.accentColor || '#F97316') : '#A855F7';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * 1.2, pr * 0.52, 0.4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = isCustom ? '#FDE047' : '#F43F5E';
      ctx.beginPath();
      ctx.arc(pr * 1.4, 0, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'bubble_fish') {
      if (idx % 2 === 0) {
        ctx.strokeStyle = '#7DD3FC';
        ctx.fillStyle = 'rgba(125, 211, 252, 0.3)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = item.accentColor || '#FB923C';
        ctx.beginPath();
        ctx.ellipse(px, py, pr * 1.1, pr * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === 'retro_synth') {
      ctx.translate(px, py);
      ctx.rotate(-0.2);
      ctx.fillStyle = idx % 2 === 0 ? '#22D3EE' : '#EC4899';
      ctx.fillRect(-pr * 1.25, -pr * 0.6, pr * 2.5, pr * 1.2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-pr * 1.25, -pr * 0.6, pr * 2.5, pr * 1.2);
    } else if (mode === 'cosmic_coffee') {
      ctx.fillStyle = '#FDE047';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px + pr * 0.25, py - pr * 1.2);
      ctx.lineTo(px - pr * 0.6, py + pr * 0.1);
      ctx.lineTo(px, py + pr * 0.1);
      ctx.lineTo(px - pr * 0.25, py + pr * 1.2);
      ctx.lineTo(px + pr * 0.6, py - pr * 0.1);
      ctx.lineTo(px, py - pr * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (mode === 'ring') {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.8, minDim * 0.045);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.stroke();
    } else if (mode === 'spark') {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? pr * 1.25 : pr * 0.5;
        const ang = (Math.PI * i) / 4;
        const sx = px + Math.cos(ang) * rad;
        const sy = py + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
}

export function exportElephantAvatarDataUrl(
  bodyType: BodyType,
  equipped: EquippedCosmetics,
  background: 'none' | 'savanna' = 'none',
  size = 512
): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawElephantPortrait(ctx, size, size, bodyType, equipped, {
    background,
    time: 1.2,
    scale: 1.08,
  });
  return canvas.toDataURL('image/png');
}

