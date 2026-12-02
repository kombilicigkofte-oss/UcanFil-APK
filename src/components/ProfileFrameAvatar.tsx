import React from 'react';
import {
  Compass,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  Medal,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Zap,
} from 'lucide-react';
import { PROFILE_ITEM_BY_ID } from '../data/profileCustomization';
import { BodyType } from '../types/game';
import { ElephantAvatarCanvas } from './CosmeticPreviewCanvas';

interface ProfileFrameAvatarProps {
  bodyType: BodyType;
  skinId?: string;
  hatId?: string;
  glassesId?: string;
  suitId?: string;
  petId?: string;
  frameId?: string;
  size?: number;
  playerLevel?: number;
  showLevelBadge?: boolean;
  className?: string;
}

const FRAME_RING_STYLE_MAP: Record<
  string,
  {
    conic: string;
    spinClass: string;
    glow: string;
    cornerGem?: 'gold' | 'cyan' | 'rose' | 'emerald' | 'purple';
  }
> = {
  frame_default: {
    conic: 'linear-gradient(135deg, #475569, #334155)',
    spinClass: '',
    glow: 'none',
  },
  frame_bp_free_3: {
    conic: 'linear-gradient(135deg, #d97706, #fde68a, #b45309)',
    spinClass: '',
    glow: '0 0 10px rgba(217, 119, 6, 0.35)',
  },
  frame_bp_free_27: {
    conic: 'conic-gradient(from 0deg, #10b981, #facc15, #34d399, #fbbf24, #10b981)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 14px rgba(16, 185, 129, 0.48)',
    cornerGem: 'emerald',
  },
  frame_bp_free_43: {
    conic: 'conic-gradient(from 0deg, #38bdf8, #e0f2fe, #818cf8, #bae6fd, #38bdf8)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 15px rgba(56, 189, 248, 0.55)',
    cornerGem: 'cyan',
  },
  frame_bp_prem_1: {
    conic: 'conic-gradient(from 0deg, #22d3ee, #ec4899, #a855f7, #22d3ee)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 16px rgba(34, 211, 238, 0.58)',
    cornerGem: 'cyan',
  },
  frame_bp_prem_22: {
    conic: 'conic-gradient(from 0deg, #ffffff, #67e8f9, #e879f9, #a5f3fc, #ffffff)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 18px rgba(103, 232, 249, 0.65)',
    cornerGem: 'purple',
  },
  frame_bp_prem_33: {
    conic: 'conic-gradient(from 0deg, #ef4444, #f97316, #facc15, #dc2626, #fde047, #ef4444)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 18px rgba(249, 115, 22, 0.68)',
    cornerGem: 'gold',
  },
  frame_bp_prem_49: {
    conic: 'conic-gradient(from 0deg, #facc15, #f43f5e, #38bdf8, #ffffff, #f59e0b, #facc15)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 22px rgba(250, 204, 21, 0.78)',
    cornerGem: 'gold',
  },
  frame_lvl_5: {
    conic: 'conic-gradient(from 0deg, #f59e0b, #fef08a, #ea580c, #f59e0b)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 12px rgba(245, 158, 11, 0.45)',
    cornerGem: 'gold',
  },
  frame_lvl_15: {
    conic: 'conic-gradient(from 0deg, #06b6d4, #a855f7, #22d3ee, #c084fc, #06b6d4)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 16px rgba(168, 85, 247, 0.6)',
    cornerGem: 'purple',
  },
  frame_lvl_30: {
    conic: 'conic-gradient(from 0deg, #ef4444, #fde047, #f43f5e, #fb923c, #ef4444)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 20px rgba(239, 68, 68, 0.72)',
    cornerGem: 'rose',
  },
  frame_steam_sakura: {
    conic: 'conic-gradient(from 0deg, #f472b6, #fff1f2, #fbcfe8, #ec4899, #f472b6)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 16px rgba(244, 114, 182, 0.6)',
    cornerGem: 'rose',
  },
  frame_steam_glitch: {
    conic: 'conic-gradient(from 0deg, #22c55e, #22d3ee, #0f172a, #4ade80, #06b6d4, #22c55e)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 18px rgba(34, 197, 94, 0.62)',
    cornerGem: 'emerald',
  },
  frame_steam_void: {
    conic: 'conic-gradient(from 0deg, #a855f7, #09090b, #f43f5e, #6b21a8, #a855f7)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 20px rgba(168, 85, 247, 0.72)',
    cornerGem: 'purple',
  },
  frame_league_silver: {
    conic: 'linear-gradient(135deg, #e2e8f0, #94a3b8, #cbd5e1)',
    spinClass: '',
    glow: '0 0 12px rgba(203, 213, 225, 0.45)',
    cornerGem: 'cyan',
  },
  frame_league_platinum: {
    conic: 'conic-gradient(from 0deg, #22d3ee, #e0f2fe, #0ea5e9, #a5f3fc, #22d3ee)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 17px rgba(34, 211, 238, 0.62)',
    cornerGem: 'cyan',
  },
  frame_league_legend: {
    conic: 'conic-gradient(from 0deg, #f43f5e, #facc15, #ffffff, #e11d48, #fde047, #f43f5e)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 22px rgba(244, 63, 94, 0.78)',
    cornerGem: 'gold',
  },
  frame_streak_50: {
    conic: 'conic-gradient(from 0deg, #f97316, #fde047, #ef4444, #fb923c, #f97316)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 20px rgba(249, 115, 22, 0.75)',
    cornerGem: 'rose',
  },
  frame_trophy_bronze: {
    conic: 'linear-gradient(135deg, #ea580c, #fdba74, #9a3412)',
    spinClass: '',
    glow: '0 0 11px rgba(234, 88, 12, 0.42)',
    cornerGem: 'gold',
  },
  frame_trophy_gold: {
    conic: 'conic-gradient(from 0deg, #facc15, #fef08a, #f59e0b, #38bdf8, #facc15)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 19px rgba(250, 204, 21, 0.68)',
    cornerGem: 'gold',
  },
  frame_shop_inferno: {
    conic: 'conic-gradient(from 0deg, #ef4444, #fde047, #f97316, #991b1b, #ef4444)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 20px rgba(239, 68, 68, 0.72)',
    cornerGem: 'rose',
  },
  frame_shop_cyber_crown: {
    conic: 'conic-gradient(from 0deg, #22d3ee, #facc15, #a855f7, #06b6d4, #22d3ee)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 22px rgba(34, 211, 238, 0.75)',
    cornerGem: 'cyan',
  },
  frame_shop_prism_king: {
    conic: 'conic-gradient(from 0deg, #ec4899, #fde047, #38bdf8, #a855f7, #f43f5e, #ec4899)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 24px rgba(236, 72, 153, 0.78)',
    cornerGem: 'gold',
  },
  frame_league_bronze: {
    conic: 'linear-gradient(135deg, #d97706, #fde68a, #92400e)',
    spinClass: '',
    glow: '0 0 11px rgba(217, 119, 6, 0.48)',
    cornerGem: 'gold',
  },
  frame_league_gold: {
    conic: 'conic-gradient(from 0deg, #facc15, #fef08a, #d97706, #fde047, #facc15)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 17px rgba(250, 204, 21, 0.65)',
    cornerGem: 'gold',
  },
  frame_league_diamond: {
    conic: 'conic-gradient(from 0deg, #e0f2fe, #38bdf8, #818cf8, #ffffff, #38bdf8, #e0f2fe)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 21px rgba(56, 189, 248, 0.75)',
    cornerGem: 'cyan',
  },
  frame_league_master: {
    conic: 'conic-gradient(from 0deg, #a855f7, #facc15, #ec4899, #c084fc, #a855f7)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 22px rgba(168, 85, 247, 0.78)',
    cornerGem: 'purple',
  },
  frame_trophy_emerald: {
    conic: 'conic-gradient(from 0deg, #10b981, #facc15, #34d399, #059669, #10b981)',
    spinClass: 'avatar-frame-spin',
    glow: '0 0 18px rgba(16, 185, 129, 0.65)',
    cornerGem: 'emerald',
  },
  frame_trophy_platinum: {
    conic: 'conic-gradient(from 0deg, #22d3ee, #a855f7, #e0f2fe, #38bdf8, #22d3ee)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 21px rgba(34, 211, 238, 0.72)',
    cornerGem: 'cyan',
  },
  frame_trophy_eternal: {
    conic: 'conic-gradient(from 0deg, #facc15, #f43f5e, #22d3ee, #a855f7, #ffffff, #facc15)',
    spinClass: 'avatar-frame-spin-fast',
    glow: '0 0 25px rgba(250, 204, 21, 0.85)',
    cornerGem: 'gold',
  },
};

export default function ProfileFrameAvatar({
  bodyType,
  skinId = 'skin_classic',
  hatId = 'hat_none',
  glassesId = 'glasses_none',
  suitId = 'suit_none',
  petId = 'pet_none',
  frameId = 'frame_default',
  size = 44,
  playerLevel,
  showLevelBadge = false,
  className = '',
}: ProfileFrameAvatarProps) {
  const frameStyle = FRAME_RING_STYLE_MAP[frameId] || FRAME_RING_STYLE_MAP.frame_default;
  const pad = size >= 64 ? 4 : 3;
  const outerSize = size + pad * 2;
  const isAnimated = Boolean(PROFILE_ITEM_BY_ID[frameId]?.animated);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: outerSize, height: outerSize }}
    >
      {/* Rotating Avatar Frame Border */}
      <div
        className={`absolute inset-0 rounded-2xl overflow-hidden ${isAnimated ? 'avatar-frame-pulse' : ''}`}
        style={{ boxShadow: frameStyle.glow }}
      >
        <div
          className={`absolute -inset-3 ${frameStyle.spinClass}`}
          style={{ background: frameStyle.conic }}
        />
      </div>

      {/* Inner Dark Bezel + Avatar */}
      <div
        className="relative z-10 rounded-xl bg-slate-950 flex items-center justify-center overflow-hidden border border-slate-900"
        style={{ width: size, height: size }}
      >
        <ElephantAvatarCanvas
          bodyType={bodyType}
          skinId={skinId}
          hatId={hatId}
          glassesId={glassesId}
          suitId={suitId}
          petId={petId}
          size={size}
          background="dark"
          scale={1.06}
        />
      </div>

      {/* Frame Corner Accent Gem */}
      {frameStyle.cornerGem && (
        <span
          className={`pointer-events-none absolute -top-1 -right-1 z-20 w-3 h-3 rounded-full border border-white/80 shadow-md ${
            frameStyle.cornerGem === 'gold'
              ? 'bg-amber-400'
              : frameStyle.cornerGem === 'cyan'
                ? 'bg-cyan-400'
                : frameStyle.cornerGem === 'emerald'
                  ? 'bg-emerald-400'
                  : frameStyle.cornerGem === 'rose'
                    ? 'bg-rose-400'
                    : 'bg-purple-400'
          }`}
        />
      )}

      {/* Player Account Level Corner Badge */}
      {showLevelBadge && typeof playerLevel === 'number' && (
        <span className="absolute -bottom-1.5 -right-1.5 z-20 px-1.5 py-0.5 rounded-md bg-slate-950 border border-amber-400/70 text-[9px] font-black font-mono-num text-amber-300 shadow">
          {playerLevel}
        </span>
      )}
    </div>
  );
}

export function ProfileBadgePill({ badgeId }: { badgeId?: string }) {
  if (!badgeId || badgeId === 'badge_none') return null;
  const def = PROFILE_ITEM_BY_ID[badgeId];
  if (!def) return null;

  const IconComp = (() => {
    switch (def.badgeIcon) {
      case 'compass':
        return Compass;
      case 'star':
        return Star;
      case 'feather':
        return Feather;
      case 'shield':
        return Shield;
      case 'gem':
        return Gem;
      case 'medal':
        return Medal;
      case 'eye':
        return Eye;
      case 'flame':
        return Flame;
      case 'rocket':
        return Rocket;
      case 'sun':
        return Sun;
      case 'trophy':
        return Trophy;
      case 'zap':
        return Zap;
      case 'crown':
        return Crown;
      default:
        return Sparkles;
    }
  })();

  return (
    <span
      title={def.name}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-900/85 border text-[10px] font-bold shrink-0"
      style={{
        borderColor: `${def.previewColor}88`,
        color: def.previewColor,
      }}
    >
      <IconComp className="w-3 h-3 shrink-0" />
      <span className="hidden sm:inline truncate max-w-[110px]">{def.name.replace(' Rozeti', '')}</span>
    </span>
  );
}

export function ProfileTitlePill({ titleId }: { titleId?: string }) {
  if (!titleId || titleId === 'title_none') return null;
  const def = PROFILE_ITEM_BY_ID[titleId];
  if (!def) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
        def.animated ? 'avatar-frame-pulse' : ''
      }`}
      style={{
        borderColor: `${def.previewColor}88`,
        backgroundColor: 'rgba(15, 23, 42, 0.85)',
        color: def.previewColor,
      }}
    >
      <Crown className="w-2.5 h-2.5 shrink-0" />
      <span>{def.name}</span>
    </span>
  );
}
