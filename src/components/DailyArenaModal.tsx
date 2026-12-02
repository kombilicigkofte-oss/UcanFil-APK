import React, { useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  Flame,
  Gift,
  Play,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { CRATE_TIER_CONFIGS } from '../data/crates';
import {
  TIME_ATTACK_DURATION_SEC,
  TIME_ATTACK_REWARD_TIERS,
  getTodayDailyBossConfig,
} from '../data/dailyArena';
import { DailyArenaState } from '../types/game';
import { CartoonCrateVisual } from './CartoonCrateVisual';

interface DailyArenaModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyArena: DailyArenaState;
  onStartTimeAttack: () => void;
  onStartDailyBoss: () => void;
  onClaimTimeAttackTier: (targetScore: number) => void;
}

export default function DailyArenaModal({
  isOpen,
  onClose,
  dailyArena,
  onStartTimeAttack,
  onStartDailyBoss,
  onClaimTimeAttackTier,
}: DailyArenaModalProps) {
  const [activeTab, setActiveTab] = useState<'time_attack' | 'daily_boss'>('time_attack');

  if (!isOpen) return null;

  const bossCfg = getTodayDailyBossConfig(dailyArena.dateKey);
  const bossCrateCfg = CRATE_TIER_CONFIGS[bossCfg.rewardCrateTier];
  const claimableSprintCount = TIME_ATTACK_REWARD_TIERS.filter(
    (t) =>
      dailyArena.bestTimeAttackScore >= t.targetScore &&
      !dailyArena.claimedTimeAttackTiers.includes(t.targetScore)
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] landscape:max-w-[min(94vw,640px)] max-h-[90dvh] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-800/40 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-800/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-300 shrink-0">
              <Swords className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white truncate">
                Günlük Arena: Boss & Zaman Yarışı
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                60 sn sprint hedeflerini geç ve günün dev Boss&apos;unu devir!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer touch-manipulation"
            aria-label="Günlük Arenayı kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-800/80 grid grid-cols-2 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('time_attack')}
            className={`relative min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
              activeTab === 'time_attack'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" />
            <span>60s Zaman Yarışı</span>
            {claimableSprintCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[9px] font-black">
                {claimableSprintCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('daily_boss')}
            className={`relative min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
              activeTab === 'daily_boss'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700'
            }`}
          >
            <Skull className="w-4 h-4 shrink-0" />
            <span>Günlük Boss Arenası</span>
            {!dailyArena.dailyBossDefeated && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
            )}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-4">
          {activeTab === 'time_attack' ? (
            <>
              <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-orange-500/10 border border-amber-400/40 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-400/20 text-amber-300 text-[10px] font-black mb-1">
                      <Clock className="w-3 h-3" />
                      <span>{TIME_ATTACK_DURATION_SEC} SANİYE SPRINT</span>
                    </div>
                    <h3 className="text-base font-black text-white">Zamana Karşı Boru Yarışı</h3>
                    <p className="text-xs text-slate-300 mt-0.5">
                      60 saniye içinde ne kadar çok boru geçersen o kadar ekstra fıstık, Kupa ve Lig puanı kazanırsın! Süre bitince zafer sayılır.
                    </p>
                  </div>
                  <div className="text-right shrink-0 bg-slate-950/80 border border-amber-400/30 rounded-xl px-3 py-2">
                    <div className="text-[10px] font-bold text-slate-400">Bugünkü Rekor</div>
                    <div className="text-xl font-black font-mono-num text-amber-300">
                      {dailyArena.bestTimeAttackScore}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartTimeAttack();
                  }}
                  className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 border-b-4 border-amber-600 active:translate-y-0.5 active:border-b-2 text-slate-950 font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>60s Zaman Yarışına Başla</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Gift className="w-4 h-4 text-emerald-300" />
                    <span>Günlük Sprint Hedef Ödülleri</span>
                  </span>
                  <span className="text-[11px] font-mono-num text-slate-400">
                    Toplam Koşu: {dailyArena.totalTimeAttackRuns}
                  </span>
                </div>

                {TIME_ATTACK_REWARD_TIERS.map((tier) => {
                  const unlocked = dailyArena.bestTimeAttackScore >= tier.targetScore;
                  const claimed = dailyArena.claimedTimeAttackTiers.includes(tier.targetScore);
                  const crateCfg = tier.rewardCrateTier
                    ? CRATE_TIER_CONFIGS[tier.rewardCrateTier]
                    : null;

                  return (
                    <div
                      key={tier.targetScore}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        claimed
                          ? 'bg-slate-800/40 border-slate-700/60 opacity-75'
                          : unlocked
                            ? 'bg-emerald-500/15 border-emerald-400/60'
                            : 'bg-slate-800/70 border-slate-700/80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {tier.rewardCrateTier ? (
                          <CartoonCrateVisual tier={tier.rewardCrateTier} size={36} />
                        ) : (
                          <Trophy className="w-7 h-7 text-amber-300 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {tier.label}
                          </div>
                          <div className="text-[11px] text-slate-300 flex flex-wrap items-center gap-1.5">
                            <span className="font-mono-num font-bold text-yellow-300">
                              +{tier.rewardPeanuts} Fıstık
                            </span>
                            {crateCfg && (
                              <span className="text-cyan-300 font-semibold">+ {crateCfg.name}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {claimed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-emerald-300 text-[11px] font-bold shrink-0">
                          <Check className="w-3.5 h-3.5" /> Alındı
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => onClaimTimeAttackTier(tier.targetScore)}
                          className="px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer shrink-0 animate-pulse"
                        >
                          Ödülü Al!
                        </button>
                      ) : (
                        <span className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono-num font-bold text-slate-400 shrink-0">
                          {dailyArena.bestTimeAttackScore}/{tier.targetScore}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div
                className="p-4 rounded-2xl bg-gradient-to-br from-rose-500/15 via-slate-900 to-purple-500/15 border flex flex-col gap-3"
                style={{ borderColor: `${bossCfg.accentColor}77` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 text-[10px] font-black mb-1">
                      <Flame className="w-3 h-3" />
                      <span>BUGÜNÜN ÖZEL BOSS&apos;U</span>
                    </div>
                    <h3 className="text-base font-black text-white truncate">{bossCfg.name}</h3>
                    <p className="text-xs text-slate-300 mt-0.5">{bossCfg.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0 bg-slate-950/80 border border-slate-700 rounded-xl px-3 py-2">
                    <div className="text-[10px] font-bold text-slate-400">Can (HP)</div>
                    <div className="text-lg font-black font-mono-num text-rose-300">
                      {bossCfg.maxHp}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="text-slate-200 font-semibold">Ücretsiz Arena Kalkanı</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950/75 border border-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="text-slate-200 font-semibold">Otomatik + Zıplama Ateşi</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CartoonCrateVisual tier={bossCfg.rewardCrateTier} size={38} />
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-400">
                        {dailyArena.dailyBossDefeated
                          ? 'Bugün Yenildi! (Tekrar yenince +120F & hız rekoru)'
                          : 'İlk Günlük Zafer Ödülü:'}
                      </div>
                      <div className="text-xs font-extrabold text-white truncate">
                        +{bossCfg.rewardPeanuts} Fıstık · {bossCrateCfg.name} · +{bossCfg.rewardTrophies} 🏆
                      </div>
                    </div>
                  </div>
                  {dailyArena.dailyBossDefeated && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-black shrink-0">
                      <Crown className="w-3.5 h-3.5" /> Zafer!
                    </span>
                  )}
                </div>

                {dailyArena.bestBossClearMs > 0 && (
                  <div className="text-[11px] font-semibold text-cyan-300 text-center font-mono-num">
                    En Hızlı Boss Bitirme Süren: {(dailyArena.bestBossClearMs / 1000).toFixed(1)} sn · Toplam Zafer: {dailyArena.totalBossWins}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartDailyBoss();
                  }}
                  className="w-full min-h-[48px] py-3 px-5 rounded-xl bg-gradient-to-b from-rose-400 to-rose-500 hover:from-rose-300 hover:to-rose-400 border-b-4 border-rose-700 active:translate-y-0.5 active:border-b-2 text-white font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                >
                  <Swords className="w-4 h-4" />
                  <span>
                    {dailyArena.dailyBossDefeated
                      ? 'Tekrar Boss Arena Oyna'
                      : 'Günlük Boss Savaşına Gir'}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
