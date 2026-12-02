import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  Lock,
  Medal,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { COSMETIC_BY_ID, COSMETIC_CATALOG, RARITY_LABELS } from '../data/cosmetics';
import { CRATE_BY_TIER } from '../data/crates';
import { NAME_COLOR_BY_ID } from '../data/nameColors';
import { PROFILE_CATEGORY_LABELS, PROFILE_ITEM_BY_ID } from '../data/profileCustomization';
import {
  BODY_TYPE_CONFIGS,
  BodyType,
  CrateTier,
  ElephantState,
  EquippedCosmetics,
  Rarity,
} from '../types/game';
import { drawElephant, drawPetSprite } from '../utils/renderer';
import { soundEngine } from '../utils/sound';
import { CartoonCrateVisual } from './CartoonCrateVisual';
import { CosmeticItemCanvas } from './CosmeticPreviewCanvas';
import EntryAnimationPreview from './EntryAnimationPreview';
import ProfileFrameAvatar, { ProfileBadgePill, ProfileTitlePill } from './ProfileFrameAvatar';
import StyledPlayerName from './StyledPlayerName';

export interface PreviewRewardTarget {
  kind: 'peanuts' | 'crate' | 'shield' | 'player_xp' | 'cosmetic' | 'profile_item' | 'name_color';
  label: string;
  sourceLabel: string;
  rarity: Rarity;
  itemId?: string;
  crateTier?: CrateTier;
  amount?: number;
  canClaim?: boolean;
  isClaimed?: boolean;
  onClaim?: () => void;
}

interface CompetitiveRewardPreviewModalProps {
  target: PreviewRewardTarget | null;
  onClose: () => void;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
  displayName: string;
  unlockedIds: string[];
  unlockedProfileIds: string[];
  unlockedNameColors: string[];
}

const COSMETIC_CATEGORY_TR: Record<string, string> = {
  hat: 'Şapka',
  glasses: 'Gözlük',
  skin: 'Cilt / Zırh',
  trail: 'Uçuş İzi',
  suit: 'Özel Kostüm',
  pet: 'Yoldaş Pet',
};

function LiveElephantCosmeticCanvas({
  cosmeticId,
  bodyType,
  equipped,
}: {
  cosmeticId: string;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cos = COSMETIC_BY_ID[cosmeticId];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cos) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 168;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const previewEquipped: EquippedCosmetics = {
      ...equipped,
      [cos.category]: cos.id,
    };

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    let rafId = 0;
    const startMs = performance.now();

    const drawFrame = (nowMs: number) => {
      const t = reducedMotion ? 1.2 : (nowMs - startMs) / 1000;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Rich radial studio sky themed to the cosmetic rarity color
      const bg = ctx.createRadialGradient(w * 0.54, h * 0.5, 6, w * 0.54, h * 0.5, w * 0.65);
      bg.addColorStop(0, `${cos.previewColor}33`);
      bg.addColorStop(0.55, '#0F172A');
      bg.addColorStop(1, '#020617');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Floor horizon glow
      ctx.fillStyle = `${cos.previewColor}18`;
      ctx.beginPath();
      ctx.ellipse(w * 0.52, h * 0.87, 108, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Animated flying trail behind elephant (extra dense when previewing a trail!)
      const elX = cos.category === 'trail' ? w * 0.62 : w * 0.53;
      const elY = h * 0.52 + Math.sin(t * 3.4) * 5;
      const activeTrail = cos.category === 'trail' ? cos : COSMETIC_BY_ID[previewEquipped.trail];
      if (activeTrail && activeTrail.shape !== 'none') {
        const count = cos.category === 'trail' ? 14 : 7;
        for (let i = 0; i < count; i++) {
          const frac = ((t * 1.45 + i / count) % 1);
          const px = elX - 24 - frac * (cos.category === 'trail' ? 145 : 85);
          const py = elY + Math.sin(frac * 9 + i) * 11 + (i % 3 - 1) * 5;
          const alpha = Math.max(0, 1 - frac);
          const rad = (cos.category === 'trail' ? 6.5 : 4) * (1 - frac * 0.55);
          ctx.save();
          ctx.globalAlpha = alpha * 0.88;
          ctx.fillStyle = i % 2 === 0 ? activeTrail.previewColor : activeTrail.accentColor || activeTrail.previewColor;
          if (activeTrail.shape === 'golden_rings' || activeTrail.shape === 'black_eclipse') {
            ctx.strokeStyle = i % 2 === 0 ? activeTrail.previewColor : activeTrail.accentColor || '#FACC15';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(px, py, Math.max(2, rad), 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(px, py, Math.max(1.5, rad), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // Draw Elephant + Pet scaled crisply
      const elephant: ElephantState = {
        x: 0,
        y: 0,
        vy: -55,
        rotation: -0.06 + Math.sin(t * 2.8) * 0.035,
        earPhase: t * 6.5,
        earFlapTimer: 0.15,
        trunkPhase: t * 2.5,
        scarfWave: t * 5.2,
        blinkTimer: (t % 3.8) < 0.12 ? 0.05 : 2,
        isHurt: false,
        invincibleTimer: 0,
      };

      ctx.save();
      ctx.translate(elX, elY);
      const scale = cos.category === 'hat' ? 1.25 : 1.32;
      ctx.scale(scale, scale);
      const petItem = COSMETIC_BY_ID[previewEquipped.pet || 'pet_none'];
      if (petItem && petItem.shape !== 'none') {
        drawPetSprite(
          ctx,
          -38,
          -20 + Math.sin(t * 4.5) * 4,
          petItem,
          t,
          cos.category === 'pet' ? 1.15 : 0.9
        );
      }
      drawElephant(ctx, elephant, bodyType, previewEquipped, false, t, false);
      ctx.restore();

      ctx.restore();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame(startMs);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [cos, bodyType, equipped]);

  if (!cos) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: 168 }}
      className="block w-full rounded-xl border border-white/10"
      aria-label={`${cos.name} canlı önizleme`}
    />
  );
}

export default function CompetitiveRewardPreviewModal({
  target,
  onClose,
  bodyType,
  equipped,
  displayName,
  unlockedIds,
  unlockedProfileIds,
  unlockedNameColors,
}: CompetitiveRewardPreviewModalProps) {
  const [previewBody, setPreviewBody] = useState<BodyType>(bodyType);
  const [replaySeed, setReplaySeed] = useState(0);

  useEffect(() => {
    setPreviewBody(bodyType);
  }, [bodyType, target?.itemId]);

  const owned = useMemo(() => {
    if (!target || !target.itemId) return false;
    if (target.kind === 'cosmetic') return unlockedIds.includes(target.itemId);
    if (target.kind === 'profile_item') return unlockedProfileIds.includes(target.itemId);
    if (target.kind === 'name_color') return unlockedNameColors.includes(target.itemId);
    return false;
  }, [target, unlockedIds, unlockedProfileIds, unlockedNameColors]);

  const redCrateSamples = useMemo(
    () => COSMETIC_CATALOG.filter((c) => c.redCrateOnly).slice(0, 6),
    []
  );

  if (!target) return null;

  const rarityMeta = RARITY_LABELS[target.rarity];
  const cos = target.kind === 'cosmetic' && target.itemId ? COSMETIC_BY_ID[target.itemId] : null;
  const prof =
    target.kind === 'profile_item' && target.itemId ? PROFILE_ITEM_BY_ID[target.itemId] : null;
  const nc =
    target.kind === 'name_color' && target.itemId ? NAME_COLOR_BY_ID[target.itemId] : null;
  const crateCfg = target.crateTier ? CRATE_BY_TIER[target.crateTier] : null;

  const equippedWithTarget: EquippedCosmetics = cos
    ? { ...equipped, [cos.category]: cos.id }
    : equipped;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-3"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl overflow-hidden flex flex-col animate-modal-settle"
      >
        {/* Header */}
        <div className="px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase">
              <span className={rarityMeta.textClass}>{rarityMeta.label}</span>
              <span className="text-slate-600">·</span>
              <span className="text-amber-300 truncate">{target.sourceLabel}</span>
            </div>
            <h3 className="text-sm sm:text-base font-black text-white truncate">{target.label}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Önizlemeyi kapat"
            className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visual Showcase */}
        <div className="p-4 flex flex-col gap-3">
          {cos && (
            <div className="relative">
              <LiveElephantCosmeticCanvas
                cosmeticId={cos.id}
                bodyType={previewBody}
                equipped={equipped}
              />
              <div className="absolute top-2 right-2 w-12 h-12 rounded-xl bg-slate-950/90 border border-white/15 flex items-center justify-center shadow-lg">
                <CosmeticItemCanvas item={cos} size={42} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-800 border border-slate-700">
                  {(['slim', 'normal', 'chubby'] as BodyType[]).map((bt) => (
                    <button
                      key={bt}
                      type="button"
                      onClick={() => setPreviewBody(bt)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                        previewBody === bt
                          ? 'bg-amber-400 text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {BODY_TYPE_CONFIGS[bt].label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-bold text-slate-300">
                  {COSMETIC_CATEGORY_TR[cos.category] || cos.category}
                </span>
              </div>
            </div>
          )}

          {prof && (
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 flex flex-col items-center justify-center gap-3">
              {prof.category === 'profile_frame' && (
                <ProfileFrameAvatar
                  bodyType={bodyType}
                  skinId={equipped.skin}
                  hatId={equipped.hat}
                  glassesId={equipped.glasses}
                  suitId={equipped.suit}
                  petId={equipped.pet}
                  frameId={prof.id}
                  size={88}
                />
              )}

              {prof.category === 'profile_bg' && (
                <div
                  className={`w-full rounded-xl border border-white/25 p-3.5 flex items-center gap-3 ${
                    prof.animated ? 'profile-bg-animated' : ''
                  }`}
                  style={{ background: prof.gradient || prof.previewColor }}
                >
                  <ProfileFrameAvatar
                    bodyType={bodyType}
                    skinId={equipped.skin}
                    hatId={equipped.hat}
                    glassesId={equipped.glasses}
                    suitId={equipped.suit}
                    petId={equipped.pet}
                    size={54}
                  />
                  <div className="min-w-0">
                    <StyledPlayerName
                      name={displayName}
                      colorId="name_default"
                      className="text-base font-black text-white drop-shadow"
                    />
                    <div className="text-[11px] text-white/80 font-semibold">Profil Arka Planı</div>
                  </div>
                </div>
              )}

              {prof.category === 'profile_badge' && (() => {
                const IconComp =
                  prof.badgeIcon === 'compass'
                    ? Compass
                    : prof.badgeIcon === 'star'
                      ? Star
                      : prof.badgeIcon === 'feather'
                        ? Feather
                        : prof.badgeIcon === 'shield'
                          ? Shield
                          : prof.badgeIcon === 'gem'
                            ? Gem
                            : prof.badgeIcon === 'medal'
                              ? Medal
                              : prof.badgeIcon === 'eye'
                                ? Eye
                                : prof.badgeIcon === 'flame'
                                  ? Flame
                                  : prof.badgeIcon === 'rocket'
                                    ? Rocket
                                    : prof.badgeIcon === 'sun'
                                      ? Sun
                                      : prof.badgeIcon === 'trophy'
                                        ? Trophy
                                        : prof.badgeIcon === 'zap'
                                          ? Zap
                                          : prof.badgeIcon === 'crown'
                                            ? Crown
                                            : Award;
                return (
                  <div className="flex flex-col items-center gap-2.5">
                    <div
                      className="w-20 h-20 rounded-2xl bg-slate-900 border-2 flex items-center justify-center shadow-lg"
                      style={{
                        borderColor: prof.previewColor,
                        boxShadow: `0 0 22px ${prof.previewColor}66`,
                      }}
                    >
                      <IconComp className="w-10 h-10" style={{ color: prof.previewColor }} />
                    </div>
                    <ProfileBadgePill badgeId={prof.id} />
                  </div>
                );
              })()}

              {prof.category === 'title' && (
                <div className="py-3 flex flex-col items-center gap-2">
                  <ProfileTitlePill titleId={prof.id} />
                  <div className="text-xs text-slate-400">Profil ve Sıralama Unvanı</div>
                </div>
              )}

              {prof.category === 'name_effect' && (
                <div className="py-4 px-5 rounded-xl bg-slate-900 border border-slate-700/80 flex flex-col items-center gap-2">
                  <StyledPlayerName
                    name={displayName}
                    colorId="name_default"
                    effectId={prof.id}
                    className="text-2xl font-black text-white"
                  />
                  <span className="text-[11px] text-slate-400">Canlı İsim Efekti</span>
                </div>
              )}

              {prof.category === 'entry_anim' && (
                <div className="w-full flex flex-col items-center gap-2">
                  <div className="w-full h-36 rounded-xl overflow-hidden border border-white/15">
                    <EntryAnimationPreview
                      entryId={prof.id}
                      bodyType={bodyType}
                      equipped={equippedWithTarget}
                      size="hero"
                      replaySeed={replaySeed}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplaySeed((s) => s + 1);
                      soundEngine.playEntryAnimation(prof.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-xs font-extrabold text-cyan-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Giriş Sesini &amp; Efekti Tekrar Oynat</span>
                  </button>
                </div>
              )}

              {prof.category === 'score_effect' && (
                <div className="w-full py-4 rounded-xl flex flex-col items-center gap-2 relative overflow-hidden"
                  style={{
                    background: `radial-gradient(circle, ${prof.previewColor}33 0%, transparent 72%)`,
                  }}
                >
                  <div className="relative flex items-center justify-center w-20 h-20">
                    <span
                      className="absolute inset-0 rounded-full border-2 border-dashed animate-spin opacity-60"
                      style={{ borderColor: prof.accentColor || prof.previewColor, animationDuration: '4s' }}
                    />
                    <span
                      className="text-3xl font-black font-mono-num"
                      style={{
                        color: prof.previewColor,
                        textShadow: `0 0 18px ${prof.previewColor}`,
                      }}
                    >
                      +1
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => soundEngine.playScore()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-xs font-extrabold text-amber-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Skor Sesi Çal</span>
                  </button>
                </div>
              )}

              {prof.category === 'win_anim' && (
                <div
                  className="w-full py-4 rounded-xl flex flex-col items-center gap-2.5"
                  style={{
                    background: `radial-gradient(circle, ${prof.previewColor}38 0%, transparent 75%)`,
                  }}
                >
                  <div
                    className="w-20 h-20 rounded-2xl border-2 flex items-center justify-center avatar-frame-pulse"
                    style={{
                      borderColor: prof.previewColor,
                      backgroundColor: `${prof.previewColor}22`,
                      boxShadow: `0 0 24px ${prof.previewColor}66`,
                    }}
                  >
                    <Trophy className="w-10 h-10" style={{ color: prof.previewColor }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => soundEngine.playLevelComplete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-extrabold text-emerald-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Zafer Sesi Çal</span>
                  </button>
                </div>
              )}

              <div className="text-[11px] font-bold text-slate-400">
                {PROFILE_CATEGORY_LABELS[prof.category]}
              </div>
            </div>
          )}

          {nc && (
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-5 flex flex-col items-center gap-3">
              <StyledPlayerName
                name={displayName}
                colorId={nc.id}
                className="text-2xl sm:text-3xl font-black"
              />
              <div
                className="w-full h-3 rounded-full border border-white/15"
                style={{ backgroundImage: nc.swatchGradient }}
              />
              <span className="text-xs text-slate-300 font-semibold">{nc.colorsLabel}</span>
            </div>
          )}

          {target.kind === 'crate' && target.crateTier && crateCfg && (
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-4 flex flex-col items-center gap-3">
              <CartoonCrateVisual tier={target.crateTier} size={88} />
              <div className="text-center">
                <div className="text-sm font-black text-white">{crateCfg.name}</div>
                <div className="text-xs text-slate-300 mt-0.5">{crateCfg.description}</div>
              </div>
              {target.crateTier === 'mythic' && redCrateSamples.length > 0 && (
                <div className="w-full pt-2 border-t border-slate-800">
                  <div className="text-[10px] font-extrabold text-rose-300 text-center mb-1.5">
                    Bu Kasadan Çıkan 15 Özel Eşyadan Bazıları:
                  </div>
                  <div className="grid grid-cols-6 gap-1.5 justify-items-center">
                    {redCrateSamples.map((item) => (
                      <div
                        key={item.id}
                        title={item.name}
                        className="w-10 h-10 rounded-lg bg-slate-900 border border-rose-500/45 flex items-center justify-center"
                      >
                        <CosmeticItemCanvas item={item} size={32} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(target.kind === 'peanuts' || target.kind === 'shield' || target.kind === 'player_xp') && (
            <div className="rounded-xl bg-slate-950/90 border border-slate-800 p-5 flex flex-col items-center gap-2 text-center">
              <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-amber-400/40 flex items-center justify-center text-3xl">
                {target.kind === 'peanuts' ? (
                  '🥜'
                ) : target.kind === 'shield' ? (
                  <Shield className="w-8 h-8 text-sky-300" />
                ) : (
                  <Zap className="w-8 h-8 text-emerald-300" />
                )}
              </div>
              <div className="text-base font-black text-white">{target.label}</div>
              <div className="text-xs text-slate-400">
                {target.kind === 'peanuts'
                  ? 'Doğrudan Fıstık Bankana eklenir.'
                  : target.kind === 'shield'
                    ? 'Oyun içi aktif koruma kalkanı hakkı verir.'
                    : 'Hesap seviyeni yükseltir ve seviye ödüllerini yaklaştırır.'}
              </div>
            </div>
          )}

          {/* Description + Ownership Status */}
          <div className="px-3 py-2.5 rounded-xl bg-slate-800/75 border border-slate-700/80 flex items-center justify-between gap-2">
            <div className="min-w-0 text-xs text-slate-300">
              {prof?.description || cos?.dropRateLabel || nc?.colorsLabel || target.sourceLabel}
            </div>
            {(target.kind === 'cosmetic' ||
              target.kind === 'profile_item' ||
              target.kind === 'name_color') && (
              <span
                className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-extrabold ${
                  owned
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                    : 'bg-slate-900 border border-slate-700 text-slate-300'
                }`}
              >
                {owned ? (
                  <>
                    <Check className="w-3 h-3" /> Envanterde
                  </>
                ) : (
                  <>
                    <Lock className="w-3 h-3" /> Kilitli
                  </>
                )}
              </span>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-950/75 border-t border-slate-800 flex items-center justify-end gap-2">
          {target.canClaim && !target.isClaimed && target.onClaim && (
            <button
              type="button"
              onClick={() => {
                target.onClaim?.();
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer inline-flex items-center gap-1.5 shadow"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ödülü Hemen Al</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
