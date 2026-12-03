import React from 'react';
import { ArrowRight, Crown, Gift, Sparkles, Star, Trophy } from 'lucide-react';

export type ProgressionCelebrationKind = 'league_up' | 'trophy_road_up' | 'player_level_up';

export interface ProgressionCelebrationItem {
  id: string;
  kind: ProgressionCelebrationKind;
  title: string;
  subtitle: string;
  fromLabel: string;
  toLabel: string;
  accentColor: string;
  rewardText?: string | null;
  detailText?: string | null;
  isMajorTier?: boolean;
}

interface ProgressionCelebrationOverlayProps {
  item: ProgressionCelebrationItem | null;
  remainingCount: number;
  variant: 'modal' | 'toast';
  onDismiss: () => void;
}

const SPARK_OFFSETS: Array<{ left: string; top: string; tx: string; ty: string; delay: string }> = [
  { left: '14%', top: '24%', tx: '-28px', ty: '-44px', delay: '0s' },
  { left: '84%', top: '22%', tx: '30px', ty: '-42px', delay: '0.25s' },
  { left: '22%', top: '76%', tx: '-24px', ty: '-36px', delay: '0.5s' },
  { left: '78%', top: '74%', tx: '26px', ty: '-38px', delay: '0.15s' },
  { left: '50%', top: '14%', tx: '6px', ty: '-48px', delay: '0.4s' },
  { left: '8%', top: '52%', tx: '-34px', ty: '-22px', delay: '0.65s' },
  { left: '91%', top: '50%', tx: '34px', ty: '-24px', delay: '0.35s' },
];

export default function ProgressionCelebrationOverlay({
  item,
  remainingCount,
  variant,
  onDismiss,
}: ProgressionCelebrationOverlayProps) {
  if (!item) return null;

  const isLeague = item.kind === 'league_up';
  const isTrophy = item.kind === 'trophy_road_up';

  const Icon = isLeague ? Crown : isTrophy ? Trophy : Star;

  if (variant === 'toast') {
    return (
      <div className="pointer-events-none fixed top-14 inset-x-0 z-[70] flex justify-center px-3">
        <div
          key={item.id}
          className="relative max-w-sm w-full rounded-2xl bg-slate-950/95 border px-3.5 py-2.5 shadow-2xl overflow-hidden animate-celeb-toast"
          style={{
            borderColor: `${item.accentColor}99`,
            boxShadow: `0 12px 36px -6px ${item.accentColor}55`,
          }}
        >
          <div
            aria-hidden="true"
            className="absolute -left-6 -top-6 w-24 h-24 rounded-full blur-xl opacity-35"
            style={{ backgroundColor: item.accentColor }}
          />
          <div className="relative flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 animate-celeb-crest"
              style={{
                backgroundColor: `${item.accentColor}22`,
                borderColor: `${item.accentColor}88`,
                color: item.accentColor,
              }}
            >
              <Icon className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div
                className="text-[10px] font-black uppercase tracking-wider"
                style={{ color: item.accentColor }}
              >
                {item.subtitle}
              </div>
              <div className="text-sm font-black text-white truncate">{item.title}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-extrabold text-slate-200">
                <span className="text-slate-400">{item.fromLabel}</span>
                <ArrowRight className="w-3 h-3 shrink-0" style={{ color: item.accentColor }} />
                <span style={{ color: item.accentColor }}>{item.toLabel}</span>
              </div>
              {item.rewardText && (
                <div className="mt-0.5 text-[10px] font-bold text-amber-200 truncate">
                  {item.rewardText}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onDismiss}
      className="fixed inset-0 z-[80] bg-slate-950/82 backdrop-blur-[2px] flex items-center justify-center p-4 animate-celeb-backdrop"
    >
      <div
        key={item.id}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-3xl bg-slate-900/98 border-2 p-5 text-center shadow-2xl overflow-hidden animate-celeb-card"
        style={{
          borderColor: item.accentColor,
          boxShadow: `0 0 48px -8px ${item.accentColor}77`,
        }}
      >
        {/* Radiant Conic Sunburst */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full opacity-25 blur-sm animate-cs-sunburst"
          style={{
            background: `conic-gradient(from 0deg, transparent 0deg, ${item.accentColor} 22deg, transparent 48deg, ${item.accentColor} 92deg, transparent 122deg, ${item.accentColor} 180deg, transparent 215deg, ${item.accentColor} 275deg, transparent 315deg)`,
          }}
        />

        {/* Expanding Shockwave Rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full border-2 animate-cs-shockwave"
          style={{ borderColor: item.accentColor }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full border-2 animate-cs-shockwave-delay"
          style={{ borderColor: item.accentColor }}
        />

        {/* Floating Confetti Sparks */}
        {SPARK_OFFSETS.map((sp, idx) => (
          <span
            key={idx}
            aria-hidden="true"
            className="pointer-events-none absolute w-2 h-2 rounded-full animate-celeb-spark"
            style={
              {
                left: sp.left,
                top: sp.top,
                backgroundColor: idx % 2 === 0 ? item.accentColor : '#FDE047',
                animationDelay: sp.delay,
                '--tx': sp.tx,
                '--ty': sp.ty,
              } as React.CSSProperties
            }
          />
        ))}

        {/* Crest */}
        <div className="relative mx-auto mt-1 mb-3 w-20 h-20 flex items-center justify-center animate-celeb-crest">
          <div
            className="absolute inset-0 rounded-2xl rotate-6 opacity-35 blur-md"
            style={{ backgroundColor: item.accentColor }}
          />
          <div
            className="relative w-20 h-20 rounded-2xl border-2 flex items-center justify-center shadow-xl bg-slate-950/90 animate-level-float"
            style={{
              borderColor: item.accentColor,
              color: item.accentColor,
            }}
          >
            <Icon className="w-10 h-10" />
            <Sparkles
              className="w-4 h-4 absolute -top-1.5 -right-1.5 text-yellow-300"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Subtitle & Title */}
        <div
          className="relative text-[11px] font-black uppercase tracking-widest"
          style={{ color: item.accentColor }}
        >
          {item.subtitle}
        </div>
        <h2 className="relative mt-0.5 text-2xl font-display font-black text-white leading-tight">
          {item.title}
        </h2>

        {/* Rank / Level Transition Pill */}
        <div className="relative mt-3 inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-950/90 border border-slate-700/90 animate-level-badge">
          <span className="text-xs font-bold text-slate-400">{item.fromLabel}</span>
          <ArrowRight className="w-4 h-4 shrink-0" style={{ color: item.accentColor }} />
          <span className="text-sm font-black" style={{ color: item.accentColor }}>
            {item.toLabel}
          </span>
        </div>

        {/* Optional Reward / Detail Pill */}
        {(item.rewardText || item.detailText) && (
          <div className="relative mt-3 flex flex-col gap-1.5 animate-level-badge-delayed">
            {item.rewardText && (
              <div
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold mx-auto"
                style={{
                  backgroundColor: `${item.accentColor}1A`,
                  borderColor: `${item.accentColor}55`,
                  color: '#FEF3C7',
                }}
              >
                <Gift className="w-3.5 h-3.5 shrink-0" style={{ color: item.accentColor }} />
                <span>{item.rewardText}</span>
              </div>
            )}
            {item.detailText && (
              <p className="text-xs text-slate-300 font-medium px-2">{item.detailText}</p>
            )}
          </div>
        )}

        {/* Action Button */}
        <button
          type="button"
          onClick={onDismiss}
          className="relative mt-4 w-full min-h-[46px] rounded-xl font-display font-black text-sm text-slate-950 transition-transform active:scale-[0.98] cursor-pointer touch-manipulation shadow-lg"
          style={{
            backgroundColor: item.accentColor,
          }}
        >
          {remainingCount > 1 ? `Sıradaki (${remainingCount - 1} daha)` : 'Harika!'}
        </button>
      </div>
    </div>
  );
}
