import React, { useEffect, useMemo, useState } from 'react';
import {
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
  Lock,
  Medal,
  Package,
  Play,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Sun,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { COSMETIC_BY_ID } from '../data/cosmetics';
import { CRATE_BY_TIER } from '../data/crates';
import { NAME_COLOR_BY_ID } from '../data/nameColors';
import { PROFILE_ITEM_BY_ID } from '../data/profileCustomization';
import { getSeasonTheme } from '../data/battlePass';
import {
  LEAGUE_TIERS,
  LEAGUE_TIER_BY_ID,
  LeagueRewardGrant,
  getLeagueProgressDetails,
} from '../data/seasonLeagues';
import {
  STREAK_BONUS_TIERS,
  STREAK_CLASSIC_MIN_SCORE,
  STREAK_MILESTONES,
  getActiveStreakBonusTier,
} from '../data/winStreak';
import {
  TROPHY_ROAD_NODES,
  TROPHY_ROAD_TOTAL_NODES,
  TrophyRoadNode,
  getTrophyRoadSummary,
} from '../data/trophyRoad';
import {
  BattlePassServerSeason,
  BodyType,
  CrateTier,
  EquippedCosmetics,
  LeagueTierId,
  Rarity,
  SeasonLeagueState,
  TrophyRoadState,
  WinStreakState,
} from '../types/game';
import CompetitiveRewardPreviewModal, { PreviewRewardTarget } from './CompetitiveRewardPreviewModal';
import { CosmeticItemCanvas } from './CosmeticPreviewCanvas';
import EntryAnimationPreview from './EntryAnimationPreview';
import ProfileFrameAvatar from './ProfileFrameAvatar';

export type CompetitiveHubTab = 'league' | 'streak' | 'trophy';

interface CompetitiveHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: CompetitiveHubTab;
  seasonLeague: SeasonLeagueState;
  winStreak: WinStreakState;
  trophyRoad: TrophyRoadState;
  serverSeason: BattlePassServerSeason;
  serverOffsetMs: number;
  onClaimLeagueTier: (tierId: LeagueTierId) => void;
  onClaimAllLeagueTiers: () => void;
  onClaimStreakMilestone: (targetStreak: number) => void;
  onClaimAllStreakMilestones: () => void;
  onClaimTrophyNode: (nodeNumber: number) => void;
  onClaimAllTrophyNodes: () => void;
  bodyType?: BodyType;
  equipped?: EquippedCosmetics;
  displayName?: string;
  unlockedIds?: string[];
  unlockedProfileIds?: string[];
  unlockedNameColors?: string[];
  onPlayLeagueMode?: () => void;
}

const RARITY_BORDER: Record<Rarity, string> = {
  common: 'border-slate-700/80 bg-slate-800/75',
  rare: 'border-sky-500/50 bg-sky-950/35',
  epic: 'border-purple-500/55 bg-purple-950/35',
  legendary: 'border-amber-400/65 bg-amber-950/30',
  mythic: 'border-rose-400/75 bg-rose-950/35',
};

const RARITY_TEXT: Record<Rarity, string> = {
  common: 'text-slate-300',
  rare: 'text-sky-300',
  epic: 'text-purple-300',
  legendary: 'text-amber-300',
  mythic: 'text-rose-300',
};

const TROPHY_ERAS: Array<{ key: number; label: string; min: number; max: number }> = [
  { key: 0, label: '1 - 200', min: 1, max: 200 },
  { key: 1, label: '201 - 400', min: 201, max: 400 },
  { key: 2, label: '401 - 600', min: 401, max: 600 },
  { key: 3, label: '601 - 800', min: 601, max: 800 },
  { key: 4, label: '801 - 1000', min: 801, max: 1000 },
];

function formatCountdown(ms: number): string {
  const safe = Math.max(0, ms);
  const days = Math.floor(safe / (24 * 60 * 60 * 1000));
  const hours = Math.floor((safe % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const mins = Math.floor((safe % (60 * 60 * 1000)) / (60 * 1000));
  if (days > 0) return `${days}g ${hours}s`;
  return `${hours}s ${mins}dk`;
}

function getCrateColor(tier?: CrateTier): string {
  if (!tier) return '#FACC15';
  return CRATE_BY_TIER[tier]?.accentColor || '#FACC15';
}

function RewardMiniPreview({
  kind,
  itemId,
  crateTier,
  rarity,
}: {
  kind: 'peanuts' | 'crate' | 'shield' | 'player_xp' | 'cosmetic' | 'profile_item' | 'name_color';
  itemId?: string;
  crateTier?: CrateTier;
  rarity: Rarity;
}) {
  if (kind === 'cosmetic' && itemId) {
    const cos = COSMETIC_BY_ID[itemId];
    if (cos) {
      return (
        <div className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-700/80 flex items-center justify-center shrink-0 overflow-hidden">
          <CosmeticItemCanvas item={cos} size={38} />
        </div>
      );
    }
  }

  if (kind === 'name_color' && itemId) {
    const nc = NAME_COLOR_BY_ID[itemId];
    return (
      <div className="w-11 h-11 rounded-xl bg-slate-950 border border-slate-700/80 flex flex-col items-center justify-center shrink-0">
        <span
          className="text-base font-black bg-clip-text text-transparent"
          style={{
            backgroundImage:
              nc?.swatchGradient || 'linear-gradient(90deg, #facc15, #f43f5e)',
          }}
        >
          Aa
        </span>
        <span className="text-[7px] font-bold text-slate-400">RENK</span>
      </div>
    );
  }

  if (kind === 'profile_item' && itemId) {
    const prof = PROFILE_ITEM_BY_ID[itemId];
    if (prof?.category === 'profile_frame') {
      return (
        <div className="w-11 h-11 flex items-center justify-center shrink-0">
          <ProfileFrameAvatar bodyType="normal" frameId={prof.id} size={34} />
        </div>
      );
    }
    if (prof?.category === 'profile_bg') {
      return (
        <div
          className={`w-11 h-11 rounded-xl border border-white/30 shrink-0 relative overflow-hidden ${
            prof.animated ? 'profile-bg-animated' : ''
          }`}
          style={{ background: prof.gradient || prof.previewColor }}
        >
          <div className="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-slate-950/70 to-transparent" />
        </div>
      );
    }
    if (prof?.category === 'entry_anim') {
      return (
        <div className="w-11 h-11 rounded-xl bg-slate-950 border border-sky-400/50 overflow-hidden shrink-0">
          <EntryAnimationPreview entryId={prof.id} size="sm" />
        </div>
      );
    }
    if (prof?.category === 'profile_badge') {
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
        <div
          className="w-11 h-11 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0"
          style={{ borderColor: `${prof.previewColor}99` }}
        >
          <IconComp className="w-4 h-4" style={{ color: prof.previewColor }} />
          <span className="text-[7px] font-black text-slate-300 mt-0.5">ROZET</span>
        </div>
      );
    }
    if (prof?.category === 'title') {
      return (
        <div
          className="w-11 h-11 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0 px-1"
          style={{ borderColor: `${prof.previewColor}99` }}
        >
          <Crown className="w-4 h-4" style={{ color: prof.previewColor }} />
          <span className="text-[7px] font-black text-slate-300 mt-0.5">UNVAN</span>
        </div>
      );
    }
    return (
      <div
        className="w-11 h-11 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0"
        style={{ borderColor: `${prof?.previewColor || '#FACC15'}99` }}
      >
        <Sparkles
          className="w-4 h-4"
          style={{ color: prof?.previewColor || '#FACC15' }}
        />
        <span className="text-[7px] font-black text-slate-300 mt-0.5">EFEKT</span>
      </div>
    );
  }

  if (kind === 'crate') {
    const color = getCrateColor(crateTier);
    return (
      <div
        className="w-11 h-11 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0"
        style={{ borderColor: `${color}99` }}
      >
        <Package className="w-4 h-4" style={{ color }} />
        <span className="text-[7px] font-black text-slate-300 mt-0.5">KASA</span>
      </div>
    );
  }

  if (kind === 'shield') {
    return (
      <div className="w-11 h-11 rounded-xl bg-slate-950 border border-sky-400/60 flex flex-col items-center justify-center shrink-0">
        <Shield className="w-4 h-4 text-sky-300" />
        <span className="text-[7px] font-black text-sky-200 mt-0.5">KALKAN</span>
      </div>
    );
  }

  if (kind === 'player_xp') {
    return (
      <div className="w-11 h-11 rounded-xl bg-slate-950 border border-emerald-400/60 flex flex-col items-center justify-center shrink-0">
        <Zap className="w-4 h-4 text-emerald-300" />
        <span className="text-[7px] font-black text-emerald-200 mt-0.5">XP</span>
      </div>
    );
  }

  return (
    <div
      className={`w-11 h-11 rounded-xl bg-slate-950 border flex flex-col items-center justify-center shrink-0 ${RARITY_BORDER[rarity]}`}
    >
      <span className="text-base leading-none" aria-hidden="true">
        🥜
      </span>
      <span className="text-[7px] font-black text-amber-300 mt-0.5">FISTIK</span>
    </div>
  );
}

export default function CompetitiveHubModal({
  isOpen,
  onClose,
  initialTab = 'league',
  seasonLeague,
  winStreak,
  trophyRoad,
  serverSeason,
  serverOffsetMs,
  onClaimLeagueTier,
  onClaimAllLeagueTiers,
  onClaimStreakMilestone,
  onClaimAllStreakMilestones,
  onClaimTrophyNode,
  onClaimAllTrophyNodes,
  bodyType = 'normal',
  equipped = {
    hat: 'hat_none',
    glasses: 'glasses_none',
    skin: 'skin_classic',
    trail: 'trail_none',
    suit: 'suit_none',
    pet: 'pet_none',
  },
  displayName = 'Oyuncu',
  unlockedIds = [],
  unlockedProfileIds = [],
  unlockedNameColors = [],
  onPlayLeagueMode,
}: CompetitiveHubModalProps) {
  const [activeTab, setActiveTab] = useState<CompetitiveHubTab>(initialTab);
  const [trophyEra, setTrophyEra] = useState<number>(0);
  const [trophySub, setTrophySub] = useState<number>(0);
  const [onlyClaimableTrophies, setOnlyClaimableTrophies] = useState(false);
  const [previewTarget, setPreviewTarget] = useState<PreviewRewardTarget | null>(null);

  useEffect(() => {
    if (!isOpen) setPreviewTarget(null);
  }, [isOpen]);

  const trophySummary = useMemo(() => getTrophyRoadSummary(trophyRoad), [trophyRoad]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const focusNode = trophySummary.nextNode?.node ?? TROPHY_ROAD_TOTAL_NODES;
    const eraIdx = Math.min(TROPHY_ERAS.length - 1, Math.max(0, Math.floor((focusNode - 1) / 200)));
    const subIdx = Math.min(3, Math.max(0, Math.floor(((focusNode - 1) % 200) / 50)));
    setTrophyEra(eraIdx);
    setTrophySub(subIdx);
  }, [isOpen, trophySummary.nextNode]);

  const seasonTheme = useMemo(
    () => getSeasonTheme(seasonLeague.seasonNumber),
    [seasonLeague.seasonNumber]
  );

  const countdownStr = useMemo(() => {
    const now = Date.now() + serverOffsetMs;
    return formatCountdown(serverSeason.endsAtMs - now);
  }, [serverSeason.endsAtMs, serverOffsetMs]);

  const leagueProgress = useMemo(
    () => getLeagueProgressDetails(seasonLeague.leaguePoints),
    [seasonLeague.leaguePoints]
  );

  const peakTierOrder = LEAGUE_TIER_BY_ID[seasonLeague.highestLeagueReached]?.order ?? 0;

  const claimableLeagueTiers = useMemo(() => {
    const claimedSet = new Set(seasonLeague.claimedTiers);
    return LEAGUE_TIERS.filter(
      (t) =>
        (leagueProgress.tier.order >= t.order || peakTierOrder >= t.order) &&
        !claimedSet.has(t.id)
    );
  }, [leagueProgress.tier.order, peakTierOrder, seasonLeague.claimedTiers]);

  const activeStreakTier = useMemo(
    () => getActiveStreakBonusTier(winStreak.currentStreak),
    [winStreak.currentStreak]
  );

  const claimableStreakMilestones = useMemo(() => {
    const claimedSet = new Set(winStreak.claimedMilestones);
    return STREAK_MILESTONES.filter(
      (m) => winStreak.bestStreak >= m.targetStreak && !claimedSet.has(m.targetStreak)
    );
  }, [winStreak.bestStreak, winStreak.claimedMilestones]);

  const claimedTrophySet = useMemo(
    () => new Set(trophyRoad.claimedNodes),
    [trophyRoad.claimedNodes]
  );

  const eraReadyCounts = useMemo(() => {
    const counts = TROPHY_ERAS.map(() => 0);
    for (const node of TROPHY_ROAD_NODES) {
      if (trophyRoad.trophies >= node.requiredTrophies && !claimedTrophySet.has(node.node)) {
        const idx = Math.min(TROPHY_ERAS.length - 1, Math.floor((node.node - 1) / 200));
        counts[idx] += 1;
      }
    }
    return counts;
  }, [trophyRoad.trophies, claimedTrophySet]);

  const subReadyCounts = useMemo(() => {
    const counts = [0, 0, 0, 0];
    const era = TROPHY_ERAS[trophyEra] || TROPHY_ERAS[0];
    for (const node of TROPHY_ROAD_NODES) {
      if (
        node.node >= era.min &&
        node.node <= era.max &&
        trophyRoad.trophies >= node.requiredTrophies &&
        !claimedTrophySet.has(node.node)
      ) {
        const subIdx = Math.min(3, Math.max(0, Math.floor((node.node - era.min) / 50)));
        counts[subIdx] += 1;
      }
    }
    return counts;
  }, [trophyEra, trophyRoad.trophies, claimedTrophySet]);

  const visibleTrophyNodes = useMemo<TrophyRoadNode[]>(() => {
    if (onlyClaimableTrophies) {
      return TROPHY_ROAD_NODES.filter(
        (n) => trophyRoad.trophies >= n.requiredTrophies && !claimedTrophySet.has(n.node)
      );
    }
    const era = TROPHY_ERAS[trophyEra] || TROPHY_ERAS[0];
    const min = era.min + trophySub * 50;
    const max = Math.min(era.max, min + 49);
    return TROPHY_ROAD_NODES.filter((n) => n.node >= min && n.node <= max);
  }, [onlyClaimableTrophies, trophyEra, trophySub, trophyRoad.trophies, claimedTrophySet]);

  if (!isOpen) return null;

  const renderLeagueRewardChip = (
    reward: LeagueRewardGrant,
    idx: number,
    tierMeta: {
      tierName: string;
      tierId: LeagueTierId;
      unlocked: boolean;
      claimed: boolean;
    }
  ) => (
    <button
      key={`${reward.label}_${idx}`}
      type="button"
      onClick={() =>
        setPreviewTarget({
          kind: reward.type,
          label: reward.label,
          sourceLabel: tierMeta.tierName,
          rarity: reward.rarity,
          itemId: reward.itemId,
          crateTier: reward.crateTier,
          amount: reward.amount,
          canClaim: tierMeta.unlocked,
          isClaimed: tierMeta.claimed,
          onClaim: () => onClaimLeagueTier(tierMeta.tierId),
        })
      }
      className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-xl border transition-all hover:brightness-110 hover:border-sky-400/70 cursor-pointer group ${RARITY_BORDER[reward.rarity]}`}
    >
      <RewardMiniPreview
        kind={reward.type}
        itemId={reward.itemId}
        crateTier={reward.crateTier}
        rarity={reward.rarity}
      />
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-extrabold text-white truncate">{reward.label}</div>
        <div className={`text-[9px] font-bold uppercase ${RARITY_TEXT[reward.rarity]}`}>
          {reward.rarity === 'mythic'
            ? 'Mitik'
            : reward.rarity === 'legendary'
              ? 'Efsanevi'
              : reward.rarity === 'epic'
                ? 'Destansı'
                : reward.rarity === 'rare'
                  ? 'Nadir'
                  : 'Standart'}
        </div>
      </div>
      <Eye className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-300 shrink-0 transition-colors" />
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92dvh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-modal-settle"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="shrink-0 px-4 py-3 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Swords className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-white truncate">
                Rekabetçi Arenası
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                Sezon Ligleri · Seri Rekor · {TROPHY_ROAD_TOTAL_NODES} Basamaklı Kupa Yolu
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Tab Switcher */}
        <div className="shrink-0 px-3 sm:px-4 py-2 bg-slate-900/95 border-b border-slate-800 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('league')}
            className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
              activeTab === 'league'
                ? 'bg-sky-500 text-slate-950 shadow'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/70'
            }`}
          >
            <Crown className="w-3.5 h-3.5 shrink-0" />
            <span>Sezon Ligleri</span>
            {claimableLeagueTiers.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-mono-num">
                {claimableLeagueTiers.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('streak')}
            className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
              activeTab === 'streak'
                ? 'bg-orange-400 text-slate-950 shadow'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/70'
            }`}
          >
            <Flame className="w-3.5 h-3.5 shrink-0" />
            <span>Seri Rekor</span>
            {claimableStreakMilestones.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-mono-num">
                {claimableStreakMilestones.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('trophy')}
            className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
              activeTab === 'trophy'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700/70'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Kupa Yolu</span>
            {trophySummary.claimableCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-mono-num">
                {trophySummary.claimableCount}
              </span>
            )}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3.5">
          {activeTab === 'league' && (
            <>
              {/* Current League Hero Card */}
              <div
                className={`p-4 rounded-2xl border border-slate-700/80 bg-gradient-to-br ${leagueProgress.tier.gradient} flex flex-col gap-3`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-14 h-14 rounded-2xl bg-slate-950/90 border-2 flex items-center justify-center shrink-0"
                      style={{
                        borderColor: leagueProgress.tier.color,
                        boxShadow: `0 0 18px ${leagueProgress.tier.glowColor}`,
                      }}
                    >
                      <Crown
                        className="w-7 h-7"
                        style={{ color: leagueProgress.tier.color }}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
                        <span>Sezon {seasonLeague.seasonNumber}</span>
                        <span>·</span>
                        <span>{seasonTheme.seasonName}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <Clock className="w-3 h-3" /> {countdownStr}
                        </span>
                      </div>
                      <div
                        className="text-xl font-black tracking-tight truncate"
                        style={{ color: leagueProgress.tier.accentColor }}
                      >
                        {leagueProgress.tier.name} · {leagueProgress.divisionLabel}
                      </div>
                      <div className="text-xs text-slate-200 font-mono-num">
                        {seasonLeague.leaguePoints.toLocaleString('tr-TR')} LP · Zirve:{' '}
                        {seasonLeague.peakPoints.toLocaleString('tr-TR')} LP ·{' '}
                        {seasonLeague.matchesPlayed} Maç
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onPlayLeagueMode && (
                      <button
                        type="button"
                        onClick={onPlayLeagueMode}
                        className="px-3.5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black cursor-pointer shadow inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Lig Modunda Oyna</span>
                      </button>
                    )}
                    {claimableLeagueTiers.length > 0 && (
                      <button
                        type="button"
                        onClick={onClaimAllLeagueTiers}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow whitespace-nowrap shrink-0"
                      >
                        Tüm Lig Ödüllerini Al ({claimableLeagueTiers.length})
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar to next tier */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-200">{leagueProgress.tier.description}</span>
                    <span className="font-mono-num text-amber-200 shrink-0 ml-2">
                      {leagueProgress.nextTier
                        ? `${leagueProgress.nextTier.shortName} için ${leagueProgress.pointsToNext} LP`
                        : 'Maksimum Lig!'}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-950/85 border border-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${leagueProgress.progressPercent}%`,
                        backgroundColor: leagueProgress.tier.color,
                      }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-300/90 bg-slate-950/55 border border-white/10 rounded-xl px-3 py-2">
                  Klasik modda en az <span className="font-bold text-white">{STREAK_CLASSIC_MIN_SCORE} skor</span> veya Seviyeli modda bölüm geçmek galibiyet sayılır ve LP kazandırır. Bronzda LP kaybı olmaz; aktif seri bonusun LP kazancını artırır!
                </div>
              </div>

              {/* 7 Competitive Leagues List */}
              <div className="flex flex-col gap-2.5">
                {LEAGUE_TIERS.map((tier) => {
                  const unlocked =
                    leagueProgress.tier.order >= tier.order || peakTierOrder >= tier.order;
                  const claimed = seasonLeague.claimedTiers.includes(tier.id);
                  const isCurrent = leagueProgress.tier.id === tier.id;

                  return (
                    <div
                      key={tier.id}
                      className={`p-3.5 rounded-2xl border transition-colors ${
                        isCurrent
                          ? 'bg-slate-800/90 border-sky-400/75 shadow-md'
                          : unlocked
                            ? 'bg-slate-800/60 border-slate-700'
                            : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className="w-9 h-9 rounded-xl bg-slate-950 border flex items-center justify-center shrink-0"
                            style={{ borderColor: tier.color }}
                          >
                            <Crown className="w-4 h-4" style={{ color: tier.color }} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="text-sm font-black"
                                style={{ color: tier.accentColor }}
                              >
                                {tier.name}
                              </span>
                              {isCurrent && (
                                <span className="text-[10px] font-extrabold text-sky-300">
                                  · Aktif Ligin
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-num">
                              {tier.maxPoints === null
                                ? `${tier.minPoints.toLocaleString('tr-TR')}+ LP`
                                : `${tier.minPoints.toLocaleString('tr-TR')} - ${tier.maxPoints.toLocaleString('tr-TR')} LP`}
                            </div>
                          </div>
                        </div>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-xs font-extrabold whitespace-nowrap">
                            <Check className="w-3.5 h-3.5" /> Alındı
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => onClaimLeagueTier(tier.id)}
                            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer transition-colors whitespace-nowrap"
                          >
                            Ödülleri Al
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 text-xs font-bold whitespace-nowrap">
                            <Lock className="w-3 h-3" /> {tier.minPoints.toLocaleString('tr-TR')} LP
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {tier.rewards.map((rw, idx) =>
                          renderLeagueRewardChip(rw, idx, {
                            tierName: tier.name,
                            tierId: tier.id,
                            unlocked,
                            claimed,
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Season League Archives */}
              {seasonLeague.archives.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-slate-950/75 border border-slate-800">
                  <div className="text-xs font-black text-slate-200 mb-2">
                    Geçmiş Sezon Lig Arşivi
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {seasonLeague.archives.map((arc) => {
                      const arcTier = LEAGUE_TIER_BY_ID[arc.highestLeague] || LEAGUE_TIERS[0];
                      return (
                        <div
                          key={arc.seasonNumber}
                          className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white truncate">
                              Sezon {arc.seasonNumber} · {arc.seasonName}
                            </div>
                            <div className="text-[11px] font-bold" style={{ color: arcTier.color }}>
                              Zirve: {arcTier.name}
                            </div>
                          </div>
                          <span className="text-xs font-mono-num font-black text-amber-300 shrink-0">
                            {arc.peakPoints.toLocaleString('tr-TR')} LP
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {activeTab === 'streak' && (
            <>
              {/* Active Win Streak Hero */}
              <div className="p-4 rounded-2xl border border-orange-500/45 bg-gradient-to-br from-orange-600/25 via-rose-900/25 to-slate-950 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-2xl bg-slate-950 border-2 border-orange-400 flex items-center justify-center shrink-0 shadow-lg shadow-orange-500/25">
                      <Flame className="w-7 h-7 text-orange-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-orange-200">
                        Aktif Galibiyet Serisi
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black font-mono-num text-white">
                          {winStreak.currentStreak}
                        </span>
                        <span className="text-sm font-extrabold text-orange-300">
                          {activeStreakTier ? activeStreakTier.title : 'Seriyi Başlat!'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 font-mono-num">
                        En İyi Rekor: {winStreak.bestStreak} · Kazanma: {winStreak.totalWins} · Kayıp: {winStreak.totalLosses}
                      </div>
                    </div>
                  </div>

                  {claimableStreakMilestones.length > 0 && (
                    <button
                      type="button"
                      onClick={onClaimAllStreakMilestones}
                      className="px-3.5 py-2 rounded-xl bg-orange-400 hover:bg-orange-300 text-slate-950 text-xs font-black cursor-pointer shadow whitespace-nowrap shrink-0"
                    >
                      Tüm Seri Ödüllerini Al ({claimableStreakMilestones.length})
                    </button>
                  )}
                </div>

                {/* Streak Bonus Ladder */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  {[...STREAK_BONUS_TIERS].reverse().map((tier) => {
                    const active = winStreak.currentStreak >= tier.minStreak;
                    return (
                      <div
                        key={tier.minStreak}
                        className={`p-2 rounded-xl border text-center ${
                          active
                            ? 'bg-orange-500/20 border-orange-400/75 text-white'
                            : 'bg-slate-950/70 border-slate-800 text-slate-400'
                        }`}
                      >
                        <div className="text-[10px] font-black font-mono-num" style={{ color: tier.color }}>
                          {tier.minStreak}+ Seri
                        </div>
                        <div className="text-[10px] font-bold truncate">{tier.title}</div>
                        <div className="text-[10px] font-mono-num text-emerald-300 font-extrabold">
                          +{tier.lpBonusPercent}% LP
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-slate-200 bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2">
                  Klasik modda en az <span className="font-bold text-amber-300">{STREAK_CLASSIC_MIN_SCORE} puan</span> yaparak veya Seviyeli modda bölümü geçerek seri puanı eklersin. Kaybettiğin an aktif seri <span className="font-bold text-rose-300">0&apos;a düşer</span>, ancak ulaştığın <span className="font-bold text-emerald-300">En İyi Rekor</span> kalıcı olarak ödül açar!
                </div>
              </div>

              {/* Streak Milestone Rewards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STREAK_MILESTONES.map((ms) => {
                  const unlocked = winStreak.bestStreak >= ms.targetStreak;
                  const claimed = winStreak.claimedMilestones.includes(ms.targetStreak);
                  const previewKind = ms.cosmeticId
                    ? 'cosmetic'
                    : ms.profileItemId
                      ? 'profile_item'
                      : ms.crateTier
                        ? 'crate'
                        : 'peanuts';
                  const previewId = ms.cosmeticId || ms.profileItemId;

                  return (
                    <div
                      key={ms.targetStreak}
                      className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                        claimed
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : unlocked
                            ? 'bg-orange-500/15 border-orange-400/75'
                            : 'bg-slate-900/80 border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTarget({
                            kind: previewKind,
                            label: ms.label,
                            sourceLabel: `Seri Rekor (${ms.targetStreak} Seri)`,
                            rarity: ms.rarity,
                            itemId: previewId,
                            crateTier: ms.crateTier,
                            canClaim: unlocked,
                            isClaimed: claimed,
                            onClaim: () => onClaimStreakMilestone(ms.targetStreak),
                          })
                        }
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                      >
                        <RewardMiniPreview
                          kind={previewKind}
                          itemId={previewId}
                          crateTier={ms.crateTier}
                          rarity={ms.rarity}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black font-mono-num text-orange-300">
                              {ms.targetStreak} Seri
                            </span>
                            <span className="text-slate-500">·</span>
                            <span className="text-xs font-extrabold text-white truncate">
                              {ms.title}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 truncate">{ms.label}</div>
                        </div>
                        <Eye className="w-3.5 h-3.5 text-slate-500 group-hover:text-orange-300 shrink-0" />
                      </button>

                      {claimed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[11px] font-extrabold shrink-0">
                          <Check className="w-3 h-3" /> Alındı
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onClaimStreakMilestone(ms.targetStreak)}
                          className="px-3 py-1.5 rounded-xl bg-orange-400 hover:bg-orange-300 text-slate-950 text-xs font-black cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          Al
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono-num font-bold text-slate-500 shrink-0">
                          {winStreak.bestStreak}/{ms.targetStreak}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'trophy' && (
            <>
              {/* Trophy Road Header */}
              <div className="p-4 rounded-2xl border border-amber-400/45 bg-gradient-to-br from-amber-500/20 via-yellow-900/20 to-slate-950 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-14 h-14 rounded-2xl bg-slate-950 border-2 border-amber-400 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
                      <Trophy className="w-7 h-7 text-amber-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-amber-200">
                        Kupa Yolu İlerlemesi ({trophySummary.unlockedCount}/{TROPHY_ROAD_TOTAL_NODES} Basamak)
                      </div>
                      <div className="text-2xl font-black font-mono-num text-white">
                        {trophyRoad.trophies.toLocaleString('tr-TR')} Kupa
                      </div>
                      <div className="text-[11px] text-slate-300 font-mono-num">
                        En Yüksek Oyun Skoru: {trophyRoad.highestRunScore.toLocaleString('tr-TR')} · 1 Skor = 1 Kupa
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {trophySummary.claimableCount > 0 && (
                      <button
                        type="button"
                        onClick={onClaimAllTrophyNodes}
                        className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow whitespace-nowrap"
                      >
                        Tüm Hazırları Al ({trophySummary.claimableCount})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setOnlyClaimableTrophies(false);
                        const focusNode = trophySummary.nextNode?.node ?? TROPHY_ROAD_TOTAL_NODES;
                        const eraIdx = Math.min(
                          TROPHY_ERAS.length - 1,
                          Math.max(0, Math.floor((focusNode - 1) / 200))
                        );
                        const subIdx = Math.min(
                          3,
                          Math.max(0, Math.floor(((focusNode - 1) % 200) / 50))
                        );
                        setTrophyEra(eraIdx);
                        setTrophySub(subIdx);
                      }}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Konuma Git
                    </button>
                  </div>
                </div>

                {/* Next Milestone Progress */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-slate-200">
                      {trophySummary.nextNode
                        ? `Sonraki Ödül #${trophySummary.nextNode.node}: ${trophySummary.nextNode.label}`
                        : `${TROPHY_ROAD_TOTAL_NODES} Basamağın Tamamı Açıldı!`}
                    </span>
                    <span className="font-mono-num text-amber-300 shrink-0 ml-2">
                      {trophySummary.nextNode
                        ? `${trophyRoad.trophies.toLocaleString('tr-TR')} / ${trophySummary.nextNode.requiredTrophies.toLocaleString('tr-TR')}`
                        : `${TROPHY_ROAD_TOTAL_NODES} / ${TROPHY_ROAD_TOTAL_NODES}`}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-950/85 border border-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                      style={{ width: `${trophySummary.progressToNextPercent}%` }}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-slate-200 bg-slate-950/55 border border-white/10 rounded-xl px-3 py-2">
                  Sadece skorla ilerlersin! Her oyunda geçtiğin skor doğrudan kupa sayına eklenir ve {TROPHY_ROAD_TOTAL_NODES} ödüllü dev yolu açar.
                </div>
              </div>

              {/* 5 Era + 50-Node Sub-Chapter Filters */}
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {TROPHY_ERAS.map((era, idx) => {
                    const readyInEra = eraReadyCounts[idx] || 0;
                    const active = !onlyClaimableTrophies && trophyEra === idx;
                    return (
                      <button
                        key={era.key}
                        type="button"
                        onClick={() => {
                          setOnlyClaimableTrophies(false);
                          setTrophyEra(idx);
                          setTrophySub(0);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/70'
                        }`}
                      >
                        <span className="font-mono-num">{era.label}</span>
                        {readyInEra > 0 && (
                          <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-mono-num">
                            {readyInEra}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setOnlyClaimableTrophies((prev) => !prev)}
                    className={`ml-auto px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap border ${
                      onlyClaimableTrophies
                        ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                        : 'bg-slate-800 text-emerald-300 border-emerald-500/40 hover:bg-slate-700'
                    }`}
                  >
                    Hazır Ödüller ({trophySummary.claimableCount})
                  </button>
                </div>

                {!onlyClaimableTrophies && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[0, 1, 2, 3].map((subIdx) => {
                      const era = TROPHY_ERAS[trophyEra] || TROPHY_ERAS[0];
                      const min = era.min + subIdx * 50;
                      const max = Math.min(era.max, min + 49);
                      const readyInSub = subReadyCounts[subIdx] || 0;
                      const active = trophySub === subIdx;
                      return (
                        <button
                          key={`${era.key}-sub-${subIdx}`}
                          type="button"
                          onClick={() => setTrophySub(subIdx)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-sky-400 text-slate-950'
                              : 'bg-slate-800/75 text-slate-300 hover:text-white border border-slate-700/70'
                          }`}
                        >
                          <span className="font-mono-num">
                            {min} - {max}
                          </span>
                          {readyInSub > 0 && (
                            <span className="px-1 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-mono-num">
                              {readyInSub}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* 1000-Node Grid */}
              {visibleTrophyNodes.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">
                  Şu an alınmayı bekleyen hazır kupa ödülü yok. Oyna ve skor topla!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {visibleTrophyNodes.map((node) => {
                    const unlocked = trophyRoad.trophies >= node.requiredTrophies;
                    const claimed = claimedTrophySet.has(node.node);

                    return (
                      <div
                        key={node.node}
                        className={`p-3 rounded-2xl border flex items-center justify-between gap-2.5 ${
                          claimed
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : unlocked
                              ? 'bg-amber-500/15 border-amber-400/75'
                              : node.isMilestone
                                ? `${RARITY_BORDER[node.rarity]} opacity-90`
                                : 'bg-slate-900/80 border-slate-800'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewTarget({
                              kind: node.kind,
                              label: node.label,
                              sourceLabel: `Kupa Yolu #${node.node} (${node.requiredTrophies.toLocaleString('tr-TR')} Kupa)`,
                              rarity: node.rarity,
                              itemId: node.itemId,
                              crateTier: node.crateTier,
                              amount: node.amount,
                              canClaim: unlocked,
                              isClaimed: claimed,
                              onClaim: () => onClaimTrophyNode(node.node),
                            })
                          }
                          className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer group"
                        >
                          <RewardMiniPreview
                            kind={node.kind}
                            itemId={node.itemId}
                            crateTier={node.crateTier}
                            rarity={node.rarity}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 text-[11px]">
                              <span className="font-mono-num font-black text-amber-300">
                                #{node.node}
                              </span>
                              <span className="text-slate-500">·</span>
                              <span className="font-mono-num font-bold text-slate-300">
                                {node.requiredTrophies.toLocaleString('tr-TR')} Kupa
                              </span>
                              {node.isMilestone && (
                                <span className="text-rose-300 font-extrabold">· Özel</span>
                              )}
                            </div>
                            <div className="text-xs font-extrabold text-white truncate">
                              {node.label}
                            </div>
                          </div>
                          {(node.kind === 'cosmetic' ||
                            node.kind === 'profile_item' ||
                            node.kind === 'name_color' ||
                            node.kind === 'crate') && (
                            <Eye className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-300 shrink-0 transition-colors" />
                          )}
                        </button>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/45 text-emerald-300 text-[11px] font-extrabold shrink-0">
                            <Check className="w-3 h-3" /> Alındı
                          </span>
                        ) : unlocked ? (
                          <button
                            type="button"
                            onClick={() => onClaimTrophyNode(node.node)}
                            className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            Al
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-bold text-slate-500 shrink-0">
                            <Lock className="w-3 h-3" />
                            {node.requiredTrophies.toLocaleString('tr-TR')}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <CompetitiveRewardPreviewModal
          target={previewTarget}
          onClose={() => setPreviewTarget(null)}
          bodyType={bodyType}
          equipped={equipped}
          displayName={displayName}
          unlockedIds={unlockedIds}
          unlockedProfileIds={unlockedProfileIds}
          unlockedNameColors={unlockedNameColors}
        />
      </div>
    </div>
  );
}
