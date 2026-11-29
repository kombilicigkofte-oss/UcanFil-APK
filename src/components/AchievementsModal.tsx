import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Lock, Medal, ShieldCheck, Sparkles, Trophy, X } from 'lucide-react';
import { LEVELED_ACHIEVEMENTS, MEDAL_TIER_STYLES } from '../data/achievements';
import { CRATE_TIER_CONFIGS } from '../data/crates';
import { AchievementCategory } from '../types/game';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedAchievementIds: string[];
  unlockedLevel: number;
  bestLeveledScore: number;
  bestLeveledCleanFlightSec: number;
}

export default function AchievementsModal({
  isOpen,
  onClose,
  unlockedAchievementIds,
  unlockedLevel,
  bestLeveledScore,
  bestLeveledCleanFlightSec,
}: AchievementsModalProps) {
  const [filter, setFilter] = useState<'all' | AchievementCategory>('all');

  const unlockedSet = useMemo(() => new Set(unlockedAchievementIds), [unlockedAchievementIds]);
  const completedLevels = Math.max(0, unlockedLevel - 1);

  const visibleAchievements = useMemo(() => {
    if (filter === 'all') return LEVELED_ACHIEVEMENTS;
    return LEVELED_ACHIEVEMENTS.filter((a) => a.category === filter);
  }, [filter]);

  if (!isOpen) return null;

  const getCurrentProgress = (category: AchievementCategory): number => {
    if (category === 'score') return bestLeveledScore;
    if (category === 'flight') return Math.floor(bestLeveledCleanFlightSec);
    if (category === 'secret') return 0;
    return completedLevels;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[500px] landscape:max-w-[min(94vw,680px)] max-h-[91dvh] landscape:max-h-[92dvh] bg-slate-900 border-t border-x landscape:border border-emerald-500/40 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-emerald-950/40 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between gap-2.5 px-4 py-3 border-b border-slate-800 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white leading-tight truncate">
                Başarımlar, Madalyalar & Sırlar
              </h2>
              <p className="text-[11px] text-emerald-300/85 truncate">
                Madalyalar, gizli başarımlar, özel kasalar ve profil ödülleri
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0 touch-manipulation"
            aria-label="Başarımlar panelini kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary Stats */}
        <div className="px-5 pt-4 pb-3 border-b border-slate-800/80 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 font-semibold">Madalyalar</div>
            <div className="text-base font-extrabold font-mono-num text-emerald-300">
              {unlockedSet.size} / {LEVELED_ACHIEVEMENTS.length}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 font-semibold">Geçilen Bölüm</div>
            <div className="text-base font-extrabold font-mono-num text-sky-300">
              {completedLevels}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 font-semibold">En İyi Puan</div>
            <div className="text-base font-extrabold font-mono-num text-amber-300">
              {bestLeveledScore}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/70">
            <div className="text-[11px] text-slate-400 font-semibold">Hasarsız Uçuş</div>
            <div className="text-base font-extrabold font-mono-num text-purple-300">
              {Math.floor(bestLeveledCleanFlightSec)} sn
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="px-4 sm:px-5 pt-3 pb-2 border-b border-slate-800/70">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 bg-slate-800 rounded-xl">
            {(
              [
                { key: 'all', label: 'Tümü' },
                { key: 'score', label: 'Skor' },
                { key: 'flight', label: 'Uçuş' },
                { key: 'level', label: 'Bölüm' },
                { key: 'secret', label: 'Gizli ???' },
              ] as { key: 'all' | AchievementCategory; label: string }[]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`min-h-[36px] py-1.5 px-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer truncate touch-manipulation ${
                  filter === tab.key
                    ? tab.key === 'secret'
                      ? 'bg-purple-500 text-white'
                      : 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Achievements List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
          {visibleAchievements.map((ach) => {
            const isUnlocked = unlockedSet.has(ach.id);
            const isMaskedSecret = Boolean(ach.isSecret) && !isUnlocked;
            const currentVal = getCurrentProgress(ach.category);
            const pct = isUnlocked
              ? 100
              : isMaskedSecret
                ? 0
                : Math.max(0, Math.min(100, Math.round((currentVal / ach.target) * 100)));
            const style = MEDAL_TIER_STYLES[ach.medalTier];
            const crateCfg = ach.rewardCrateTier ? CRATE_TIER_CONFIGS[ach.rewardCrateTier] : null;

            return (
              <div
                key={ach.id}
                className={`p-3.5 rounded-xl border transition-colors flex flex-col gap-2.5 ${
                  isUnlocked
                    ? `bg-gradient-to-r ${style.badgeBg} ${style.border} ring-1 ${style.ring}`
                    : isMaskedSecret
                      ? 'bg-purple-950/25 border-purple-500/40'
                      : 'bg-slate-800/60 border-slate-700/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                        isUnlocked
                          ? `bg-slate-900/75 ${style.border} ${style.text}`
                          : isMaskedSecret
                            ? 'bg-purple-950/70 border-purple-500/50 text-purple-300'
                            : 'bg-slate-900/80 border-slate-700 text-slate-500'
                      }`}
                    >
                      {isMaskedSecret ? (
                        <span className="font-black text-sm">???</span>
                      ) : ach.category === 'score' ? (
                        <Trophy className="w-5 h-5" />
                      ) : ach.category === 'flight' ? (
                        <ShieldCheck className="w-5 h-5" />
                      ) : (
                        <Medal className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-sm text-white">
                          {isMaskedSecret ? '??? Gizli Başarım' : ach.title}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-950/60 border ${style.border} ${style.text}`}
                        >
                          {ach.isSecret ? `Gizli · ${style.label}` : style.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5">
                        {isMaskedSecret
                          ? ach.secretHint || 'Bu başarımın kilidini açmak için gizli koşulu keşfet...'
                          : ach.description}
                      </p>
                    </div>
                  </div>

                  {isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-300 bg-emerald-500/20 border border-emerald-400/50 px-2 py-1 rounded-lg shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Kazanıldı</span>
                    </span>
                  ) : isMaskedSecret ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-300 bg-purple-950/70 border border-purple-500/40 px-2 py-1 rounded-lg shrink-0">
                      <Lock className="w-3 h-3" />
                      <span>Gizli</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 bg-slate-900/80 border border-slate-700 px-2 py-1 rounded-lg shrink-0">
                      <Lock className="w-3 h-3" />
                      <span className="font-mono-num">
                        {Math.min(currentVal, ach.target)}/{ach.target} {ach.unitLabel}
                      </span>
                    </span>
                  )}
                </div>

                {/* Progress Bar + Rewards */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[140px] h-2 rounded-full bg-slate-950/75 border border-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isUnlocked
                          ? 'bg-emerald-400'
                          : 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold shrink-0">
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono-num">
                      +{ach.rewardPeanuts} Fıstık
                    </span>
                    {crateCfg && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
                        <Sparkles className="w-3 h-3" />
                        <span>+1 {crateCfg.name}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
