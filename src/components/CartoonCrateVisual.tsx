import React from 'react';
import { CrateTier } from '../types/game';

interface CartoonCrateVisualProps {
  tier: CrateTier;
  size?: number;
  className?: string;
}

export function CartoonCrateVisual({
  tier,
  size = 52,
  className = '',
}: CartoonCrateVisualProps) {
  const isToonPet = tier === 'toon_pet';
  const isToonChaos = tier === 'toon_chaos';
  const isToonCostume = tier === 'toon_costume';

  const palette: Record<
    CrateTier,
    {
      boxTop: string;
      boxBottom: string;
      lidTop: string;
      lidBottom: string;
      trim: string;
      badgeBg: string;
      badgeGlow: string;
    }
  > = {
    standard: {
      boxTop: '#A855F7',
      boxBottom: '#6B21A8',
      lidTop: '#C084FC',
      lidBottom: '#7E22CE',
      trim: '#FACC15',
      badgeBg: '#38BDF8',
      badgeGlow: '#E0F2FE',
    },
    epic: {
      boxTop: '#F59E0B',
      boxBottom: '#B45309',
      lidTop: '#FDE047',
      lidBottom: '#D97706',
      trim: '#FEF9C3',
      badgeBg: '#EC4899',
      badgeGlow: '#FBCFE8',
    },
    toon_chaos: {
      boxTop: '#22D3EE',
      boxBottom: '#0284C7',
      lidTop: '#F43F5E',
      lidBottom: '#BE123C',
      trim: '#FACC15',
      badgeBg: '#FDE047',
      badgeGlow: '#FFFFFF',
    },
    toon_pet: {
      boxTop: '#FB7185',
      boxBottom: '#E11D48',
      lidTop: '#FBCFE8',
      lidBottom: '#F472B6',
      trim: '#FEF08A',
      badgeBg: '#FDE047',
      badgeGlow: '#FFFFFF',
    },
    toon_costume: {
      boxTop: '#6366F1',
      boxBottom: '#312E81',
      lidTop: '#38BDF8',
      lidBottom: '#0284C7',
      trim: '#FACC15',
      badgeBg: '#F43F5E',
      badgeGlow: '#FEF08A',
    },
    outfit: {
      boxTop: '#14B8A6',
      boxBottom: '#0F766E',
      lidTop: '#5EEAD4',
      lidBottom: '#0D9488',
      trim: '#FEF08A',
      badgeBg: '#F43F5E',
      badgeGlow: '#FFE4E6',
    },
    leveled_outfit: {
      boxTop: '#22C55E',
      boxBottom: '#15803D',
      lidTop: '#86EFAC',
      lidBottom: '#16A34A',
      trim: '#FACC15',
      badgeBg: '#FEF08A',
      badgeGlow: '#FFFFFF',
    },
    special: {
      boxTop: '#7C3AED',
      boxBottom: '#4C1D95',
      lidTop: '#FACC15',
      lidBottom: '#D97706',
      trim: '#FEF9C3',
      badgeBg: '#38BDF8',
      badgeGlow: '#FFFFFF',
    },
    mythic: {
      boxTop: '#F43F5E',
      boxBottom: '#881337',
      lidTop: '#FB7185',
      lidBottom: '#BE123C',
      trim: '#FDE047',
      badgeBg: '#22D3EE',
      badgeGlow: '#FFFFFF',
    },
  };

  const p = palette[tier];
  const uid = `crate_${tier}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-[0_3px_0_rgba(2,6,23,0.85)] ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_box`} x1="12" y1="26" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.boxTop} />
          <stop offset="100%" stopColor={p.boxBottom} />
        </linearGradient>
        <linearGradient id={`${uid}_lid`} x1="10" y1="12" x2="54" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={p.lidTop} />
          <stop offset="100%" stopColor={p.lidBottom} />
        </linearGradient>
      </defs>

      {/* Cute Cartoon Bunny Ears for Çizgi Pet Sandığı */}
      {isToonPet && (
        <g>
          <ellipse
            cx="21"
            cy="12"
            rx="5.5"
            ry="10"
            transform="rotate(-14 21 12)"
            fill="#FBCFE8"
            stroke="#0F172A"
            strokeWidth="2.8"
          />
          <ellipse
            cx="21"
            cy="12.5"
            rx="2.6"
            ry="5.8"
            transform="rotate(-14 21 12.5)"
            fill="#FB7185"
          />
          <ellipse
            cx="43"
            cy="12"
            rx="5.5"
            ry="10"
            transform="rotate(14 43 12)"
            fill="#FBCFE8"
            stroke="#0F172A"
            strokeWidth="2.8"
          />
          <ellipse
            cx="43"
            cy="12.5"
            rx="2.6"
            ry="5.8"
            transform="rotate(14 43 12.5)"
            fill="#FB7185"
          />
        </g>
      )}

      {/* Playful Antenna / Comic Spikes for Çılgın Çizgi Kasa */}
      {isToonChaos && (
        <g>
          <path
            d="M14 22 L8 11 L20 15 Z"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M50 22 L56 11 L44 15 Z"
            fill="#22D3EE"
            stroke="#0F172A"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M32 4 L35 12 L43 11 L37 17 L27 17 L21 11 L29 12 Z"
            fill="#FDE047"
            stroke="#0F172A"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Hero Crown Crest for Süper Kostüm Sandığı */}
      {isToonCostume && (
        <g>
          <path
            d="M18 19 L14 8 L25 14 L32 6 L39 14 L50 8 L46 19 Z"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="12" r="2.2" fill="#F43F5E" />
        </g>
      )}

      {/* Main Crate Body with thick cartoon outline */}
      <rect
        x="10"
        y="27"
        width="44"
        height="27"
        rx="7"
        fill={`url(#${uid}_box)`}
        stroke="#0F172A"
        strokeWidth="3"
      />

      {/* Side Cartoon Straps */}
      <rect x="16" y="27" width="6" height="27" fill={p.trim} stroke="#0F172A" strokeWidth="2.4" />
      <rect x="42" y="27" width="6" height="27" fill={p.trim} stroke="#0F172A" strokeWidth="2.4" />

      {/* Crate Lid (Domed Cartoon Treasure Chest) */}
      <path
        d="M8 29 C8 18, 17 14, 32 14 C47 14, 56 18, 56 29 L55 32 L9 32 Z"
        fill={`url(#${uid}_lid)`}
        stroke="#0F172A"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Lid Straps */}
      <path
        d="M16 18 L22 16 L22 32 L16 32 Z"
        fill={p.trim}
        stroke="#0F172A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M48 18 L42 16 L42 32 L48 32 Z"
        fill={p.trim}
        stroke="#0F172A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Glossy Comic Cel Highlight Bubble on Lid */}
      <ellipse cx="26" cy="21" rx="6" ry="2.2" transform="rotate(-12 26 21)" fill="rgba(255,255,255,0.65)" />
      <circle cx="35" cy="19.5" r="1.5" fill="rgba(255,255,255,0.75)" />

      {/* Center Lock / Emblem */}
      {isToonPet ? (
        <g>
          <circle cx="32" cy="34" r="9.5" fill={p.trim} stroke="#0F172A" strokeWidth="2.6" />
          {/* Cute Cartoon Paw Print */}
          <ellipse cx="32" cy="36.2" rx="3.8" ry="2.8" fill="#E11D48" />
          <circle cx="28" cy="31.5" r="1.5" fill="#E11D48" />
          <circle cx="32" cy="30.2" r="1.6" fill="#E11D48" />
          <circle cx="36" cy="31.5" r="1.5" fill="#E11D48" />
        </g>
      ) : isToonChaos ? (
        <g>
          <rect
            x="23.5"
            y="25.5"
            width="17"
            height="17"
            rx="5"
            fill="#FACC15"
            stroke="#0F172A"
            strokeWidth="2.6"
          />
          {/* Electric Comic Lightning Bolt */}
          <path
            d="M33.5 28 L28 34.5 L32 34.5 L30.5 40 L36.5 33 L32.2 33 Z"
            fill="#E11D48"
            stroke="#0F172A"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      ) : isToonCostume ? (
        <g>
          <circle cx="32" cy="34" r="9.5" fill="#F43F5E" stroke="#0F172A" strokeWidth="2.6" />
          {/* Bold Comic Superhero Star */}
          <path
            d="M32 27.5 L34 31.8 L38.6 32.3 L35.2 35.4 L36.1 40 L32 37.7 L27.9 40 L28.8 35.4 L25.4 32.3 L30 31.8 Z"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      ) : (
        <g>
          <rect
            x="25"
            y="27"
            width="14"
            height="14"
            rx="4"
            fill={p.trim}
            stroke="#0F172A"
            strokeWidth="2.5"
          />
          <polygon
            points="32,29 36.5,34 32,39 27.5,34"
            fill={p.badgeBg}
            stroke="#0F172A"
            strokeWidth="1.6"
          />
          <circle cx="30.8" cy="32.8" r="1.1" fill={p.badgeGlow} />
        </g>
      )}

      {/* Corner Sparkle Stars on Cartoon Crates */}
      {(isToonPet || isToonChaos || isToonCostume) && (
        <g>
          <path d="M55 43 L56.5 46 L59.5 47.5 L56.5 49 L55 52 L53.5 49 L50.5 47.5 L53.5 46 Z" fill="#FEF08A" stroke="#0F172A" strokeWidth="1.1" />
          <circle cx="7" cy="37" r="2.2" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  );
}
