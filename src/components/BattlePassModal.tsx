import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  Award,
  Check,
  Clock,
  Crown,
  Flame,
  Gift,
  History,
  Lock,
  Sparkles,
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
  BattlePassQuestCategory,
  BattlePassQuestDefinition,
  BattlePassReward,
  BattlePassServerSeason,
  BattlePassState,
  Rarity,
} from '../types/game';
import { CosmeticItemCanvas } from './CosmeticPreviewCanvas';

interface BattlePassModalProps {
  isOpen: boolean;
  onClose: () => void;
  battlePass: BattlePassState;
  serverSeason: BattlePassServerSeason;
  serverOffsetMs: number;
  peanutBank: number;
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

function RewardThumbnail({ reward }: { reward: BattlePassReward }) {
  if (reward.type === 'peanuts') {
    return (
      <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-center shrink-0 text-base font-black text-amber-300">
        🥜
      </div>
    );
  }
  if (reward.type === 'pass_xp') {
    return (
      <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center shrink-0 text-[11px] font-black text-cyan-200">
        +XP
      </div>
    );
  }
  if ((reward.type === 'skin' || reward.type === 'trail') && reward.itemId) {
    const cos = COSMETIC_BY_ID[reward.itemId];
    if (cos) {
      return (
        <div className="w-10 h-10 rounded-xl bg-slate-950 border border-white/25 flex items-center justify-center shrink-0 overflow-hidden">
          <CosmeticItemCanvas item={cos} size={36} />
        </div>
      );
    }
  }
  if (reward.type === 'name_color' && reward.itemId) {
    const nc = NAME_COLOR_BY_ID[reward.itemId];
    return (
      <div className="w-10 h-10 rounded-xl bg-slate-950 border border-purple-400/50 flex items-center justify-center shrink-0">
        <span className={`text-xs font-black ${nc ? `nc-animated ${nc.id}` : 'text-white'}`}>
          Aa
        </span>
      </div>
    );
  }
  const prof = reward.itemId ? PROFILE_ITEM_BY_ID[reward.itemId] : undefined;
  return (
    <div
      className="w-10 h-10 rounded-xl bg-slate-950 border flex items-center justify-center shrink-0"
      style={{ borderColor: prof ? `${prof.previewColor}88` : '#475569' }}
    >
      <Sparkles className="w-4 h-4" style={{ color: prof?.previewColor || '#fde047' }} />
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
            <div className="text-xs font-extrabold text-white leading-tight mt-1 truncate">
              {reward.label}
            </div>
            {reward.itemId && (
              <div className="text-[10px] text-slate-400 truncate">{itemDetailName}</div>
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
            className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer transition-colors"
          >
            Ödülü Al
          </button>
        ) : isClaimed ? (
          <div className="w-full py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold text-center">
            Alındı
          </div>
        ) : !isTrackUnlocked ? (
          <div className="w-full py-1 rounded-lg bg-slate-950/75 border border-slate-800 text-amber-300/80 text-[10px] font-bold text-center">
            Premium Kilitli
          </div>
        ) : (
          <div className="w-full py-1 rounded-lg bg-slate-950/75 border border-slate-800 text-slate-400 text-[10px] font-bold text-center">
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
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3">
            <div className="grid grid-cols-[54px_1fr_1fr] gap-2.5 text-[11px] font-black uppercase tracking-wider text-slate-400 px-1">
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
                  className={`grid grid-cols-[54px_1fr_1fr] gap-2.5 items-stretch p-2 rounded-2xl border ${
                    isCurrent
                      ? 'border-amber-400/80 bg-amber-500/10'
                      : isReached
                        ? 'border-slate-700/80 bg-slate-800/35'
                        : 'border-slate-800/80 bg-slate-950/40'
                  }`}
                >
                  <div className="flex flex-col items-center justify-center rounded-xl bg-slate-950/80 border border-slate-800 px-1 py-2">
                    <span className="text-[9px] text-slate-400 font-bold">SV</span>
                    <span
                      className={`text-base font-black font-mono-num ${
                        isReached ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {levelNum}
                    </span>
                  </div>

                  {renderRewardCell(freeReward)}
                  {renderRewardCell(premReward)}
                </div>
              );
            })}
          </div>
        )}

        {mainTab === 'quests' && (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-3">
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-800 rounded-xl">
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
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold cursor-pointer truncate ${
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
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-5">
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
