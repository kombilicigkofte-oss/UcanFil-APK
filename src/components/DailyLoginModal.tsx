import React from 'react';
import { Calendar, Check, Crown, Flame, Gift, Lock, Package, Sparkles, Star, X } from 'lucide-react';
import { CRATE_TIER_CONFIGS } from '../data/crates';
import {
  DAILY_LOGIN_REWARDS,
  canClaimDailyLoginToday,
  getNextDailyLoginDayNumber,
} from '../data/dailyLogin';
import { DailyLoginState } from '../types/game';

interface DailyLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyLogin: DailyLoginState;
  todayKey: string;
  onClaimToday: () => void;
}

export default function DailyLoginModal({
  isOpen,
  onClose,
  dailyLogin,
  todayKey,
  onClaimToday,
}: DailyLoginModalProps) {
  if (!isOpen) return null;

  const canClaim = canClaimDailyLoginToday(dailyLogin, todayKey);
  const nextDayNum = getNextDailyLoginDayNumber(dailyLogin, todayKey);
  const activeReward = DAILY_LOGIN_REWARDS.find((r) => r.day === nextDayNum) || DAILY_LOGIN_REWARDS[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] landscape:max-w-[min(95vw,760px)] max-h-[92dvh] bg-gradient-to-b from-slate-900 via-slate-900 to-[#0a0f1d] border-t border-x landscape:border border-amber-400/55 rounded-t-3xl landscape:rounded-2xl shadow-[0_24px_64px_-12px_rgba(245,158,11,0.4)] flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-amber-500/10 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-amber-300/40" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 pt-3 pb-3.5 border-b border-slate-800 bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-emerald-500/15">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                  <Calendar className="w-3 h-3" />
                  7 Günlük Takvim
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-500/20 border border-orange-400/50 text-orange-200 text-[10px] font-extrabold font-mono-num">
                  <Flame className="w-3 h-3 text-orange-300" />
                  Seri: {dailyLogin.streak} Gün
                </span>
                <span className="text-[10px] font-bold text-slate-300 font-mono-num">
                  Toplam: {dailyLogin.totalDaysClaimed} Giriş
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1 truncate">
                Günlük Giriş Ödülleri
              </h2>
              <p className="text-[11px] text-amber-100/85 truncate">
                Her gün oyuna gir · 7. günde Mitik Kasa & 650 Fıstık kap!
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-colors cursor-pointer shrink-0"
              aria-label="Günlük ödülleri kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 7-Day Grid */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {DAILY_LOGIN_REWARDS.filter((r) => !r.isGrandPrize).map((reward) => {
              const isClaimedInCycle = canClaim
                ? reward.day < nextDayNum
                : reward.day <= dailyLogin.cycleDay;
              const isToday = canClaim && reward.day === nextDayNum;
              const crateCfg = reward.crateTier ? CRATE_TIER_CONFIGS[reward.crateTier] : null;

              return (
                <div
                  key={reward.day}
                  className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 transition-all ${
                    isToday
                      ? 'border-amber-400 bg-gradient-to-b from-amber-500/25 to-slate-900 ring-2 ring-amber-400/60 shadow-lg'
                      : isClaimedInCycle
                        ? 'border-emerald-500/45 bg-emerald-950/25 opacity-90'
                        : 'border-slate-700/80 bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                        isToday
                          ? 'bg-amber-400 text-slate-950'
                          : isClaimedInCycle
                            ? 'bg-emerald-500/25 text-emerald-300'
                            : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {reward.day}. GÜN
                    </span>
                    {isClaimedInCycle ? (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : isToday ? (
                      <Sparkles className="w-4 h-4 text-amber-300 animate-pulse shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                  </div>

                  <div className="flex flex-col gap-1 my-1">
                    <div className="text-sm font-black font-mono-num text-amber-300">
                      +{reward.peanuts} Fıstık
                    </div>
                    <div className="text-[11px] font-bold font-mono-num text-cyan-300 inline-flex items-center gap-1">
                      <Star className="w-3 h-3 shrink-0" />+{reward.passXp} Pass XP
                    </div>
                    {crateCfg && (
                      <div className="mt-0.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-[10px] font-extrabold text-white">
                        <Package className="w-3 h-3 shrink-0 text-cyan-300" />
                        <span className="truncate">+{reward.crateQty || 1} {crateCfg.name}</span>
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] font-bold text-slate-400 truncate">
                    {isToday ? 'Bugün Alınabilir!' : isClaimedInCycle ? 'Alındı ✓' : reward.subtitle}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Day 7 Grand Prize Spotlight */}
          {(() => {
            const grand = DAILY_LOGIN_REWARDS.find((r) => r.isGrandPrize)!;
            const isTodayGrand = canClaim && nextDayNum === 7;
            const isGrandClaimed = !canClaim && dailyLogin.cycleDay >= 7;
            const grandCrate = grand.crateTier ? CRATE_TIER_CONFIGS[grand.crateTier] : null;
            return (
              <div
                className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isTodayGrand
                    ? 'border-rose-400 bg-gradient-to-r from-rose-950/70 via-amber-950/45 to-purple-950/60 ring-2 ring-amber-400/70 shadow-xl'
                    : isGrandClaimed
                      ? 'border-emerald-400/55 bg-emerald-950/25'
                      : 'border-amber-400/40 bg-gradient-to-r from-amber-950/35 via-slate-900 to-purple-950/35'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-rose-400 text-slate-950 text-[10px] font-black uppercase">
                      <Crown className="w-3 h-3" />
                      7. GÜN BÜYÜK ÖDÜL
                    </span>
                    {isGrandClaimed && (
                      <span className="text-xs font-extrabold text-emerald-300 inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Alındı!
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-sm font-black font-mono-num">
                    <span className="text-amber-300">+{grand.peanuts} Fıstık</span>
                    <span className="text-cyan-300">+{grand.passXp} Pass XP</span>
                    {grandCrate && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-950/80 border border-amber-400/45 text-xs text-rose-200">
                        <Package className="w-3.5 h-3.5 text-rose-400" />
                        +1 {grandCrate.name}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-1">{grand.subtitle}</div>
                </div>
              </div>
            );
          })()}

          {/* Bottom Claim CTA */}
          <div className="pt-1">
            {canClaim ? (
              <button
                type="button"
                onClick={onClaimToday}
                className="w-full min-h-[48px] py-3 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 text-slate-950 font-black text-sm sm:text-base shadow-xl cursor-pointer inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.99]"
              >
                <Gift className="w-5 h-5 shrink-0" />
                <span>
                  {activeReward.day}. Gün Ödülünü Al (+{activeReward.peanuts}F & +{activeReward.passXp} XP
                  {activeReward.crateTier ? ' + Kutu' : ''})
                </span>
              </button>
            ) : (
              <div className="w-full py-3 px-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs sm:text-sm font-bold text-center">
                Bugünkü ödülünü aldın! Yarın {dailyLogin.cycleDay >= 7 ? '1.' : `${dailyLogin.cycleDay + 1}.`} gün ödülü için tekrar uğra.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
