import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Award,
  Check,
  Clock,
  Compass,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  Gift,
  History,
  Lock,
  Medal,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import {
  BATTLE_PASS_MAX_LEVEL,
  BATTLE_PASS_PREMIUM_COST,
  FREE_PASS_REWARDS,
  PREMIUM_PASS_REWARDS,
  getAllActivePassQuests,
  getBattlePassLevelProgress,
  getSeasonTheme,
} from '../data/battlePass';
import { COSMETIC_BY_ID } from '../data/cosmetics';
import { NAME_COLOR_BY_ID } from '../data/nameColors';
import { PROFILE_ITEM_BY_ID } from '../data/profileCustomization';
import {
  canClaimDailyLoginToday,
  getNextDailyLoginDayNumber,
} from '../data/dailyLogin';
import { getTodayDateKey } from '../data/dailyQuests';
import { BattlePassQuestCategory,
  BattlePassQuestDefinition,
  BattlePassReward,
  BattlePassServerSeason,
  BattlePassState,
  DailyLoginState,
  Rarity,
} from '../types/game';
import { CosmeticItemCanvas, ElephantAvatarCanvas } from './CosmeticPreviewCanvas';
import ProfileFrameAvatar from './ProfileFrameAvatar';
import StyledPlayerName from './StyledPlayerName';
import EntryAnimationPreview from './EntryAnimationPreview';

interface BattlePassModalProps {
  isOpen: boolean;
  onClose: () => void;
  battlePass: BattlePassState;
  serverSeason: BattlePassServerSeason;
  serverOffsetMs: number;
  peanutBank: number;
  dailyLogin?: DailyLoginState;
  onOpenDailyLogin?: () => void;
  onBuyPremium: () => Promise<{ ok: boolean; message: string }>;
  onClaimReward: (level: number, track: 'free' | 'premium') => Promise<{ ok: boolean; message: string }>;
  onClaimAllAvailable: () => Promise<{ ok: boolean; message: string; count: number }>;
  onClaimQuest: (quest: BattlePassQuestDefinition) => Promise<{ ok: boolean; message: string }>;
}

const RARITY_CARD_STYLE: Record<Rarity, string> = {
  common: 'border-slate-700 bg-slate-800/75',
  rare: 'border-sky-500/50 bg-sky-950/35',
  epic: 'border-purple-500/60 bg-purple-950/40',
  legendary: 'border-amber-400/70 bg-amber-950/35',
  mythic: 'border-rose-400/80 bg-gradient-to-b from-rose-950/55 via-purple-950/45 to-slate-900',
};

function formatCountdown(ms: number): string {
  const safe = Math.max(0, ms);
  const totalSec = Math.floor(safe / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}g ${hours}sa ${mins}dk`;
  const secs = totalSec % 60;
  return `${hours}sa ${mins}dk ${secs}sn`;
}

function PeanutVisualSvg({ amount }: { amount?: number }) {
  const isBig = (amount || 0) >= 1000;
  return (
    <div
      className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center shrink-0 relative overflow-hidden border ${
        isBig
          ? 'bg-gradient-to-br from-amber-500/35 via-yellow-500/20 to-orange-950/70 border-amber-400/80 shadow-[0_0_12px_rgba(250,204,21,0.35)]'
          : 'bg-gradient-to-br from-amber-500/25 to-slate-900 border-amber-400/55'
      }`}
    >
      <svg viewBox="0 0 36 36" className="w-7 h-7 drop-shadow" aria-hidden="true">
        <defs>
          <linearGradient id="bpPeanutGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="55%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path
          d="M12.5 9.5C9.5 11.5 9 15.8 11.2 18.2c1.1 1.2 1.1 2.2 0 3.6-2 2.6-1.2 6.8 2 8.4 3.4 1.7 7.6.2 9.4-3.1.9-1.6 1.7-2.6 3.1-3.6 3.2-2.4 3.8-7 1.2-10-2.5-2.8-6.6-2.8-9.3-.8-1.4 1-2.7.9-4.1-3.2Z"
          fill="url(#bpPeanutGrad)"
          stroke="#fef08a"
          strokeWidth="1.4"
        />
        <circle cx="15.5" cy="14" r="1.4" fill="#fef9c3" opacity="0.8" />
        <circle cx="20.5" cy="22" r="1.6" fill="#fef9c3" opacity="0.7" />
      </svg>
      {typeof amount === 'number' && (
        <span className="text-[9px] leading-none font-black font-mono-num text-amber-200 -mt-0.5">
          {amount >= 1000 ? `${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}K` : amount}
        </span>
      )}
    </div>
  );
}

function RewardThumbnail({ reward }: { reward: BattlePassReward }) {
  if (reward.type === 'peanuts') {
    return <PeanutVisualSvg amount={reward.amount} />;
  }

  if (reward.type === 'pass_xp') {
    return (
      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-500/30 via-sky-500/20 to-slate-900 border border-cyan-400/70 flex flex-col items-center justify-center shrink-0 shadow-[0_0_10px_rgba(34,211,238,0.28)]">
        <Star className="w-5 h-5 text-cyan-300 fill-cyan-300/30" />
        <span className="text-[9px] font-black font-mono-num text-cyan-200 leading-none mt-0.5">
          +{reward.amount || 100} XP
        </span>
      </div>
    );
  }

  if (reward.type === 'skin' && reward.itemId) {
    return (
      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-amber-400/45 flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
        <ElephantAvatarCanvas
          bodyType="normal"
          skinId={reward.itemId}
          size={44}
          background="savanna"
          scale={1.06}
        />
      </div>
    );
  }

  if (reward.type === 'trail' && reward.itemId) {
    const cos = COSMETIC_BY_ID[reward.itemId];
    if (cos) {
      return (
        <div className="w-12 h-12 rounded-xl bg-slate-950 border border-cyan-400/45 flex items-center justify-center shrink-0 overflow-hidden">
          <CosmeticItemCanvas item={cos} size={44} />
        </div>
      );
    }
  }

  if (reward.type === 'name_color' && reward.itemId) {
    const nc = NAME_COLOR_BY_ID[reward.itemId];
    return (
      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-purple-400/60 flex flex-col items-center justify-center shrink-0 px-1 shadow-inner">
        <span className={`text-sm font-black leading-none ${nc ? `nc-animated ${nc.id}` : 'text-white'}`}>
          Aa
        </span>
        <span className="text-[8px] font-bold text-slate-400 mt-1">RENK</span>
      </div>
    );
  }

  const prof = reward.itemId ? PROFILE_ITEM_BY_ID[reward.itemId] : undefined;

  if (reward.type === 'profile_frame' && reward.itemId) {
    return (
      <div className="w-12 h-12 flex items-center justify-center shrink-0">
        <ProfileFrameAvatar
          bodyType="normal"
          frameId={reward.itemId}
          size={38}
        />
      </div>
    );
  }

  if (reward.type === 'profile_bg' && prof) {
    return (
      <div
        className={`w-12 h-12 rounded-xl border border-white/35 shrink-0 relative overflow-hidden shadow-md ${
          prof.animated ? 'profile-bg-animated' : ''
        }`}
        style={{ background: prof.gradient || prof.previewColor }}
      >
        <div className="absolute inset-x-0 bottom-0 h-3.5 bg-gradient-to-t from-slate-950/75 to-transparent" />
        <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-white/80 border border-slate-950/50" />
          <span className="h-1 flex-1 rounded-full bg-white/60" />
        </div>
      </div>
    );
  }

  if (reward.type === 'profile_badge' && prof) {
    const BadgeIcon = (() => {
      switch (prof.badgeIcon) {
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
        default:
          return Award;
      }
    })();
    return (
      <div
        className="w-12 h-12 rounded-xl bg-slate-950 border-2 flex flex-col items-center justify-center shrink-0 shadow-md"
        style={{
          borderColor: prof.previewColor,
          boxShadow: `0 0 12px ${prof.previewColor}44`,
        }}
      >
        <BadgeIcon className="w-5 h-5" style={{ color: prof.previewColor }} />
        <span className="text-[7px] font-black tracking-wide uppercase mt-0.5 text-slate-300">
          ROZET
        </span>
      </div>
    );
  }

  if (reward.type === 'title' && prof) {
    return (
      <div
        className="w-12 h-12 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0 px-1 text-center"
        style={{
          borderColor: `${prof.previewColor}99`,
          boxShadow: `0 0 10px ${prof.previewColor}33`,
        }}
      >
        <Crown className="w-4 h-4 shrink-0" style={{ color: prof.previewColor }} />
        <span
          className="text-[8px] font-extrabold leading-tight line-clamp-1 mt-0.5"
          style={{ color: prof.previewColor }}
        >
          {prof.name}
        </span>
      </div>
    );
  }

  if (reward.type === 'name_effect' && prof) {
    return (
      <div
        className="w-12 h-12 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0"
        style={{
          borderColor: `${prof.previewColor}99`,
          boxShadow: `0 0 12px ${prof.previewColor}44`,
        }}
      >
        <StyledPlayerName
          name="FİL"
          colorId="name_default"
          effectId={prof.id}
          className="text-xs font-black text-white"
        />
        <span className="text-[7px] font-bold text-slate-400 mt-0.5">EFEKT</span>
      </div>
    );
  }

  if (reward.type === 'score_effect' && prof) {
    return (
      <div
        className="w-12 h-12 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0 relative overflow-hidden"
        style={{
          borderColor: `${prof.previewColor}99`,
          boxShadow: `0 0 12px ${prof.previewColor}40`,
        }}
      >
        <span
          className="text-sm font-black font-mono-num leading-none"
          style={{ color: prof.previewColor, textShadow: `0 0 8px ${prof.previewColor}` }}
        >
          +1
        </span>
        <span className="text-[7px] font-bold text-slate-300 mt-0.5">SKOR FX</span>
      </div>
    );
  }

  if (reward.type === 'entry_anim' && prof) {
    return (
      <div
        className="w-12 h-12 rounded-xl bg-slate-950 border shrink-0 relative overflow-hidden"
        style={{
          borderColor: `${prof.previewColor}aa`,
          boxShadow: `0 0 12px ${prof.previewColor}40`,
        }}
      >
        <EntryAnimationPreview entryId={prof.id} size="sm" />
        <span className="absolute bottom-0.5 inset-x-0 text-center text-[7px] font-black text-white drop-shadow pointer-events-none">
          GİRİŞ
        </span>
      </div>
    );
  }

  if (reward.type === 'win_anim' && prof) {
    return (
      <div
        className="w-12 h-12 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0 relative overflow-hidden"
        style={{
          borderColor: `${prof.previewColor}aa`,
          background: `radial-gradient(circle at center, ${prof.previewColor}33 0%, #020617 75%)`,
        }}
      >
        <Trophy className="w-5 h-5" style={{ color: prof.previewColor }} />
        <span className="text-[7px] font-black text-slate-200 mt-0.5">ZAFER</span>
      </div>
    );
  }

  return (
    <div
      className="w-12 h-12 rounded-xl bg-slate-950 border flex items-center justify-center shrink-0"
      style={{ borderColor: prof ? `${prof.previewColor}88` : '#475569' }}
    >
      <Sparkles className="w-5 h-5" style={{ color: prof?.previewColor || '#fde047' }} />
    </div>
  );
}

export default function BattlePassModal({
  isOpen,
  onClose,
  battlePass,
  serverSeason,
  serverOffsetMs,
  peanutBank,
  dailyLogin,
  onOpenDailyLogin,
  onBuyPremium,
  onClaimReward,
  onClaimAllAvailable,
  onClaimQuest,
}: BattlePassModalProps) {
  const [mainTab, setMainTab] = useState<'track' | 'quests' | 'archive'>('track');
  const [questFilter, setQuestFilter] = useState<'daily' | 'weekly' | 'seasonal' | 'special'>('daily');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<number>(() => Date.now() + serverOffsetMs);

  useEffect(() => {
    if (!isOpen) return;
    setNowTick(Date.now() + serverOffsetMs);
    const id = window.setInterval(() => {
      setNowTick(Date.now() + serverOffsetMs);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, serverOffsetMs]);

  const progress = useMemo(
    () => getBattlePassLevelProgress(battlePass.passXp),
    [battlePass.passXp]
  );

  const seasonTheme = useMemo(
    () => getSeasonTheme(serverSeason.seasonNumber),
    [serverSeason.seasonNumber]
  );

  const claimedFreeSet = useMemo(
    () => new Set(battlePass.claimedFreeLevels),
    [battlePass.claimedFreeLevels]
  );
  const claimedPremSet = useMemo(
    () => new Set(battlePass.claimedPremiumLevels),
    [battlePass.claimedPremiumLevels]
  );

  const claimableCount = useMemo(() => {
    let count = 0;
    for (let lv = 1; lv <= progress.level; lv++) {
      if (!claimedFreeSet.has(lv)) count++;
      if (battlePass.isPremium && !claimedPremSet.has(lv)) count++;
    }
    return count;
  }, [progress.level, claimedFreeSet, claimedPremSet, battlePass.isPremium]);

  const activeQuests = useMemo(
    () => getAllActivePassQuests(battlePass.dailyKey, battlePass.weeklyKey),
    [battlePass.dailyKey, battlePass.weeklyKey]
  );

  const filteredQuests = useMemo(() => {
    if (questFilter === 'daily') return activeQuests.filter((q) => q.category === 'daily');
    if (questFilter === 'weekly') return activeQuests.filter((q) => q.category === 'weekly');
    if (questFilter === 'seasonal') return activeQuests.filter((q) => q.category === 'seasonal');
    return activeQuests.filter(
      (q) => q.category === 'record' || q.category === 'games' || q.category === 'secret'
    );
  }, [activeQuests, questFilter]);

  const claimableQuestsCount = useMemo(() => {
    const claimedSet = new Set(battlePass.questClaimedIds || []);
    return activeQuests.filter((q) => {
      const val = battlePass.questProgress?.[q.id] || 0;
      return val >= q.target && !claimedSet.has(q.id);
    }).length;
  }, [activeQuests, battlePass.questProgress, battlePass.questClaimedIds]);

  const premiumCost = serverSeason.premiumCost || BATTLE_PASS_PREMIUM_COST;
  const remainingMs = Math.max(0, serverSeason.endsAtMs - nowTick);

  if (!isOpen) return null;

  const renderRewardCell = (reward: BattlePassReward) => {
    const isPremiumCell = reward.track === 'premium';
    const levelReached = progress.level >= reward.level;
    const isClaimed = isPremiumCell
      ? claimedPremSet.has(reward.level)
      : claimedFreeSet.has(reward.level);
    const isTrackUnlocked = !isPremiumCell || battlePass.isPremium;
    const canClaim = levelReached && isTrackUnlocked && !isClaimed;

    const itemDetailName = (() => {
      if (!reward.itemId) return reward.label;
      if (reward.type === 'skin' || reward.type === 'trail') {
        return COSMETIC_BY_ID[reward.itemId]?.name || reward.label;
      }
      if (reward.type === 'name_color') {
        return NAME_COLOR_BY_ID[reward.itemId]?.name || reward.label;
      }
      return PROFILE_ITEM_BY_ID[reward.itemId]?.name || reward.label;
    })();

    return (
      <div
        className={`relative p-2.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${
          canClaim
            ? 'border-amber-400 bg-gradient-to-b from-amber-500/25 to-slate-900 ring-2 ring-amber-400/55 shadow-lg'
            : isClaimed
              ? 'border-emerald-500/45 bg-emerald-950/20'
              : RARITY_CARD_STYLE[reward.rarity]
        } ${!isTrackUnlocked ? 'opacity-80' : ''}`}
      >
        <div className="flex items-start gap-2 min-w-0">
          <RewardThumbnail reward={reward} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span
                className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                  isPremiumCell
                    ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                    : 'bg-sky-400/15 text-sky-300 border border-sky-400/35'
                }`}
              >
                {isPremiumCell ? 'Premium' : 'Ücretsiz'}
              </span>
              {isClaimed && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
              {!isClaimed && !canClaim && <Lock className="w-3 h-3 text-slate-500 shrink-0" />}
            </div>
            <div className="text-[11px] sm:text-xs font-extrabold text-white leading-snug mt-1 line-clamp-2">
              {reward.label}
            </div>
            {reward.itemId && (
              <div className="text-[10px] text-slate-400 line-clamp-1">{itemDetailName}</div>
            )}
          </div>
        </div>

        {canClaim ? (
          <button
            type="button"
            onClick={async () => {
              const res = await onClaimReward(reward.level, reward.track);
              setStatusBanner(res.message);
            }}
            className="w-full min-h-[36px] py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer transition-colors touch-manipulation"
          >
            Ödülü Al
          </button>
        ) : isClaimed ? (
          <div className="w-full py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold text-center">
            Alındı
          </div>
        ) : !isTrackUnlocked ? (
          <div className="w-full py-1.5 rounded-lg bg-slate-950/75 border border-slate-800 text-amber-300/80 text-[10px] font-bold text-center">
            Premium Kilitli
          </div>
        ) : (
          <div className="w-full py-1.5 rounded-lg bg-slate-950/75 border border-slate-800 text-slate-400 text-[10px] font-bold text-center">
            Sv.{reward.level} Gerekli
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/88 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[620px] landscape:max-w-[min(96vw,840px)] h-[92dvh] landscape:max-h-[93dvh] bg-slate-900 border-t border-x landscape:border border-amber-400/50 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-900 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        {/* Season Header + Progress */}
        <div
          className={`px-4 sm:px-5 pt-3.5 pb-4 border-b border-slate-800 bg-gradient-to-r ${seasonTheme.accentGradient}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                  <Crown className="w-3 h-3" />
                  Sezon {serverSeason.seasonNumber}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950/75 border border-slate-700 text-[11px] font-bold text-slate-200 font-mono-num">
                  <Clock className="w-3 h-3 text-amber-300" />
                  Kalan: {formatCountdown(remainingMs)}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1 truncate">
                Uçan Fil Battle Pass · {serverSeason.seasonName}
              </h2>
              <p className="text-[11px] text-slate-300 truncate">{serverSeason.themeSubtitle}</p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-950/75 hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer shrink-0"
              aria-label="Battle Pass kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Level & XP Bar + Premium Button */}
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
            <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800">
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-400/60 font-mono-num font-black text-amber-300">
                    Pass Sv. {progress.level} / {BATTLE_PASS_MAX_LEVEL}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono-num">
                    Toplam {battlePass.passXp} XP
                  </span>
                </div>
                <span className="text-[11px] font-bold text-emerald-300 font-mono-num">
                  {progress.isMax
                    ? 'MAX SEVİYE!'
                    : `${progress.xpIntoLevel} / ${progress.xpNeededForNext} XP`}
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {claimableCount > 0 && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await onClaimAllAvailable();
                    setStatusBanner(res.message);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer shadow-lg"
                >
                  <Gift className="w-4 h-4" />
                  <span>Tümünü Al ({claimableCount})</span>
                </button>
              )}

              {battlePass.isPremium ? (
                <div className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/25 to-rose-500/25 border border-amber-400/70 text-amber-200 text-xs font-black">
                  <Crown className="w-4 h-4 text-amber-300" />
                  <span>Premium Pass Aktif</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await onBuyPremium();
                    setStatusBanner(res.message);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black cursor-pointer transition-colors shadow-lg ${
                    peanutBank >= premiumCost
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-slate-950'
                      : 'bg-slate-800 border border-amber-400/40 text-amber-200 hover:bg-slate-700'
                  }`}
                >
                  <Crown className="w-4 h-4" />
                  <span>Premium Al · {premiumCost.toLocaleString('tr-TR')} F</span>
                </button>
              )}
            </div>
          </div>

          {statusBanner && (
            <div className="mt-2.5 px-3 py-2 rounded-xl bg-slate-950/85 border border-emerald-400/50 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2">
              <span>{statusBanner}</span>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                className="text-emerald-300 hover:text-white cursor-pointer shrink-0"
              >
                Kapat
              </button>
            </div>
          )}

          {dailyLogin && onOpenDailyLogin && (() => {
            const todayKey = getTodayDateKey();
            const claimable = canClaimDailyLoginToday(dailyLogin, todayKey);
            const nextDay = getNextDailyLoginDayNumber(dailyLogin, todayKey);
            return (
              <button
                type="button"
                onClick={onOpenDailyLogin}
                className={`mt-2.5 w-full px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                  claimable
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/60'
                    : 'bg-slate-950/75 hover:bg-slate-900 border-slate-700/80'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Gift className={`w-4 h-4 shrink-0 ${claimable ? 'text-emerald-300' : 'text-amber-300'}`} />
                  <span className="text-xs font-extrabold text-white truncate">
                    Günlük Giriş Ödülleri · Gün {nextDay}/7
                  </span>
                  <span className="text-[11px] font-mono-num font-bold text-orange-300 shrink-0">
                    ({dailyLogin.streak} gün seri)
                  </span>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    claimable
                      ? 'bg-emerald-400 text-slate-950 animate-pulse'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {claimable ? 'Ödülünü Al!' : 'Bugün Alındı'}
                </span>
              </button>
            );
          })()}
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-slate-800 bg-slate-900">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setMainTab('track')}
              className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mainTab === 'track'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>50 Seviye Yol</span>
              {claimableCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[9px] font-black">
                  {claimableCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMainTab('quests')}
              className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mainTab === 'quests'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>Görevler</span>
              {claimableQuestsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black">
                  {claimableQuestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMainTab('archive')}
              className={`py-2 px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mainTab === 'archive'
                  ? 'bg-purple-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Arşiv & Geçmiş</span>
            </button>
          </div>
        </div>

        {/* Tab Body */}
        {mainTab === 'track' && (
          <div className="flex-1 overflow-y-auto p-3 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-2.5 sm:gap-3">
            <div className="hidden sm:grid sm:grid-cols-[54px_1fr_1fr] gap-2.5 text-[11px] font-black uppercase tracking-wider text-slate-400 px-1">
              <div className="text-center">Seviye</div>
              <div className="text-sky-300">Ücretsiz Ödül Yolu</div>
              <div className="text-amber-300 flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" />
                <span>Premium Ödül Yolu</span>
              </div>
            </div>

            {FREE_PASS_REWARDS.map((freeReward, idx) => {
              const premReward = PREMIUM_PASS_REWARDS[idx];
              const levelNum = freeReward.level;
              const isReached = progress.level >= levelNum;
              const isCurrent = progress.level === levelNum;

              return (
                <div
                  key={levelNum}
                  className={`flex flex-col sm:grid sm:grid-cols-[54px_1fr_1fr] gap-2 sm:gap-2.5 items-stretch p-2 rounded-2xl border ${
                    isCurrent
                      ? 'border-amber-400/80 bg-amber-500/10'
                      : isReached
                        ? 'border-slate-700/80 bg-slate-800/35'
                        : 'border-slate-800/80 bg-slate-950/40'
                  }`}
                >
                  <div className="flex sm:flex-col items-center justify-between sm:justify-center rounded-xl bg-slate-950/80 border border-slate-800 px-2.5 sm:px-1 py-1.5 sm:py-2">
                    <div className="flex sm:flex-col items-center gap-1.5 sm:gap-0">
                      <span className="text-[10px] sm:text-[9px] text-slate-400 font-bold">
                        SEVİYE
                      </span>
                      <span
                        className={`text-sm sm:text-base font-black font-mono-num ${
                          isReached ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        {levelNum}
                      </span>
                    </div>
                    <span className="sm:hidden text-[10px] font-bold text-slate-400">
                      {isReached ? 'Seviye Açık' : `${levelNum}. Seviye`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:contents">
                    {renderRewardCell(freeReward)}
                    {renderRewardCell(premReward)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mainTab === 'quests' && (
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-800 rounded-xl">
              {(
                [
                  { id: 'daily', label: 'Günlük (3)' },
                  { id: 'weekly', label: 'Haftalık (5)' },
                  { id: 'seasonal', label: 'Sezonluk (10)' },
                  { id: 'special', label: 'Rekor / Gizli' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setQuestFilter(sub.id)}
                  className={`min-h-[36px] py-1.5 px-2 rounded-lg text-[11px] font-extrabold cursor-pointer truncate touch-manipulation ${
                    questFilter === sub.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2.5">
              {filteredQuests.map((quest) => {
                const cur = Math.min(quest.target, battlePass.questProgress?.[quest.id] || 0);
                const claimed = (battlePass.questClaimedIds || []).includes(quest.id);
                const ready = cur >= quest.target && !claimed;
                const pct = Math.min(100, Math.round((cur / quest.target) * 100));
                const hideDetails = Boolean(quest.isSecret) && cur < quest.target && !claimed;

                const catBadge: Record<BattlePassQuestCategory, string> = {
                  daily: 'Günlük',
                  weekly: 'Haftalık',
                  seasonal: 'Sezonluk',
                  record: 'Rekor',
                  games: 'Oyun',
                  secret: 'Gizli',
                };

                return (
                  <div
                    key={quest.id}
                    className={`p-3.5 rounded-xl border flex flex-col gap-2 ${
                      ready
                        ? 'bg-emerald-500/15 border-emerald-400/75'
                        : claimed
                          ? 'bg-slate-800/40 border-slate-800'
                          : 'bg-slate-800/70 border-slate-700/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-950/70 border border-slate-700 text-cyan-300">
                            {catBadge[quest.category]}
                          </span>
                          <span className="text-sm font-extrabold text-white">
                            {hideDetails ? '??? Gizli Görev' : quest.title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {hideDetails
                            ? 'Oyun içinde gizli bir koşulu keşfet!'
                            : quest.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-300 font-mono-num text-xs font-extrabold">
                          +{quest.rewardXp} XP
                        </span>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                            <Check className="w-3.5 h-3.5" />
                            Alındı
                          </span>
                        ) : ready ? (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await onClaimQuest(quest);
                              setStatusBanner(res.message);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                          >
                            <Flame className="w-3.5 h-3.5" />
                            XP Al
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            claimed ? 'bg-emerald-400' : 'bg-gradient-to-r from-cyan-400 to-amber-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono-num font-bold text-slate-300 shrink-0">
                        {cur} / {quest.target}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {mainTab === 'archive' && (
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-5">
            {/* Old Seasons Archive */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-purple-300">
                <Award className="w-4 h-4" />
                <span>Eski Sezon Arşivi ({(battlePass.archives || []).length})</span>
              </div>

              {(battlePass.archives || []).length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-800 text-xs text-slate-400">
                  Henüz tamamlanmış eski sezon yok. 30 günlük sezon tamamlandığında eski sezon ilerlemen ve ödüllerin burada saklanır!
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {(battlePass.archives || []).map((arch) => (
                    <div
                      key={arch.seasonId}
                      className="p-3.5 rounded-xl bg-slate-800/75 border border-slate-700 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-extrabold text-white">
                          Sezon {arch.seasonNumber}: {arch.seasonName}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          Ulaşılan Seviye: <span className="text-amber-300 font-bold">Sv.{arch.reachedLevel}</span> ·{' '}
                          Ücretsiz: {arch.claimedFreeLevels.length}/50 · Premium:{' '}
                          {arch.isPremium ? `${arch.claimedPremiumLevels.length}/50` : 'Yok'}
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-purple-300 bg-purple-500/15 border border-purple-400/40 px-2.5 py-1 rounded-lg">
                        {arch.passXp} XP
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Claim History */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                <History className="w-4 h-4" />
                <span>Ödül Geçmişi ({(battlePass.claimHistory || []).length})</span>
              </div>

              {(battlePass.claimHistory || []).length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-800/50 border border-slate-800 text-xs text-slate-400">
                  Henüz alınan Battle Pass ödülü yok. İlk ödülünü aldığında burada listelenir!
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {(battlePass.claimHistory || []).slice(0, 40).map((rec, i) => (
                    <div
                      key={`${rec.seasonNumber}-${rec.track}-${rec.level}-${i}`}
                      className="px-3 py-2 rounded-lg bg-slate-800/60 border border-slate-700/70 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                            rec.track === 'premium'
                              ? 'bg-amber-400/20 text-amber-300'
                              : 'bg-sky-400/20 text-sky-300'
                          }`}
                        >
                          S{rec.seasonNumber} · Sv.{rec.level}
                        </span>
                        <span className="font-bold text-white truncate">{rec.label}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono-num shrink-0">
                        {new Date(rec.claimedAtMs).toLocaleDateString('tr-TR')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
