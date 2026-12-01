import { CrateTier, Rarity, WinStreakState } from '../types/game';

export const STREAK_CLASSIC_MIN_SCORE = 5;

export interface StreakBonusTier {
  minStreak: number;
  title: string;
  lpBonusPercent: number;
  color: string;
}

export const STREAK_BONUS_TIERS: StreakBonusTier[] = [
  { minStreak: 35, title: 'Efsane Seri', lpBonusPercent: 75, color: '#F43F5E' },
  { minStreak: 20, title: 'Savan Kasırgası', lpBonusPercent: 50, color: '#A855F7' },
  { minStreak: 10, title: 'Durdurulamaz', lpBonusPercent: 35, color: '#38BDF8' },
  { minStreak: 5, title: 'Ateşli Uçuş', lpBonusPercent: 20, color: '#FACC15' },
  { minStreak: 3, title: 'Alev Başlangıcı', lpBonusPercent: 10, color: '#FB923C' },
];

export interface StreakMilestoneReward {
  targetStreak: number;
  title: string;
  peanuts: number;
  crateTier?: CrateTier;
  crateCount?: number;
  cosmeticId?: string;
  profileItemId?: string;
  rarity: Rarity;
  label: string;
}

export const STREAK_MILESTONES: StreakMilestoneReward[] = [
  {
    targetStreak: 3,
    title: 'Üçlü Kıvılcım',
    peanuts: 150,
    rarity: 'common',
    label: '150 Fıstık',
  },
  {
    targetStreak: 5,
    title: 'Beşlik Seri',
    peanuts: 300,
    crateTier: 'standard',
    crateCount: 1,
    rarity: 'rare',
    label: '300 Fıstık + Standart Kasa',
  },
  {
    targetStreak: 10,
    title: 'Ateşli Pilot',
    peanuts: 550,
    profileItemId: 'badge_streak_10',
    rarity: 'epic',
    label: '550 Fıstık + Rozet: Alev Seri',
  },
  {
    targetStreak: 15,
    title: 'Kuyruklu Alev',
    peanuts: 900,
    cosmeticId: 'trail_streak_fire',
    rarity: 'epic',
    label: '900 Fıstık + Efekt: Seri Alev İzi',
  },
  {
    targetStreak: 25,
    title: 'Seri Avcısı',
    peanuts: 1500,
    crateTier: 'epic',
    crateCount: 1,
    profileItemId: 'title_streak_25',
    rarity: 'legendary',
    label: '1.500 Fıstık + Destansı Kasa + Unvan: Seri Avcısı',
  },
  {
    targetStreak: 35,
    title: 'Savan Kasırgası',
    peanuts: 2400,
    crateTier: 'special',
    crateCount: 1,
    rarity: 'legendary',
    label: '2.400 Fıstık + Özel Kasa',
  },
  {
    targetStreak: 50,
    title: 'Durdurulamaz Seri',
    peanuts: 3500,
    crateTier: 'mythic',
    crateCount: 1,
    profileItemId: 'frame_streak_50',
    rarity: 'mythic',
    label: '3.500 Fıstık + Mitik Kasa + Çerçeve: Durdurulamaz Seri',
  },
  {
    targetStreak: 75,
    title: 'Gökyüzü Hakimi',
    peanuts: 5000,
    crateTier: 'mythic',
    crateCount: 1,
    rarity: 'mythic',
    label: '5.000 Fıstık + Mitik Kasa',
  },
  {
    targetStreak: 100,
    title: 'Yüzlü Efsane Seri',
    peanuts: 8000,
    crateTier: 'mythic',
    crateCount: 2,
    rarity: 'mythic',
    label: '8.000 Fıstık + 2x Mitik Kasa',
  },
];

export function createInitialWinStreakState(): WinStreakState {
  return {
    currentStreak: 0,
    bestStreak: 0,
    totalWins: 0,
    totalLosses: 0,
    lastRunOutcome: 'none',
    lastRunAtMs: 0,
    claimedMilestones: [],
  };
}

export function sanitizeWinStreakState(raw: unknown): WinStreakState {
  const def = createInitialWinStreakState();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const currentStreak = Math.max(0, Math.min(99999, Math.floor(Number(r.currentStreak) || 0)));
  const bestStreak = Math.max(
    currentStreak,
    Math.min(99999, Math.floor(Number(r.bestStreak) || 0))
  );
  return {
    currentStreak,
    bestStreak,
    totalWins: Math.max(0, Math.min(9999999, Math.floor(Number(r.totalWins) || 0))),
    totalLosses: Math.max(0, Math.min(9999999, Math.floor(Number(r.totalLosses) || 0))),
    lastRunOutcome:
      r.lastRunOutcome === 'win' || r.lastRunOutcome === 'loss' ? r.lastRunOutcome : 'none',
    lastRunAtMs: Math.max(0, Math.floor(Number(r.lastRunAtMs) || 0)),
    claimedMilestones: Array.isArray(r.claimedMilestones)
      ? Array.from(
          new Set(
            r.claimedMilestones
              .map((n) => Math.floor(Number(n) || 0))
              .filter((n) => n > 0 && n <= 9999)
          )
        ).sort((a, b) => a - b)
      : [],
  };
}

export function getActiveStreakBonusTier(streak: number): StreakBonusTier | null {
  for (const tier of STREAK_BONUS_TIERS) {
    if (streak >= tier.minStreak) return tier;
  }
  return null;
}

export function applyRunToWinStreak(
  current: WinStreakState,
  didWin: boolean,
  nowMs = Date.now()
): {
  nextState: WinStreakState;
  previousStreak: number;
  brokeStreak: boolean;
  newRecordSet: boolean;
} {
  const previousStreak = current.currentStreak;
  if (didWin) {
    const nextCurrent = previousStreak + 1;
    const newRecordSet = nextCurrent > current.bestStreak;
    return {
      nextState: {
        ...current,
        currentStreak: nextCurrent,
        bestStreak: Math.max(current.bestStreak, nextCurrent),
        totalWins: current.totalWins + 1,
        lastRunOutcome: 'win',
        lastRunAtMs: nowMs,
      },
      previousStreak,
      brokeStreak: false,
      newRecordSet,
    };
  }

  return {
    nextState: {
      ...current,
      currentStreak: 0,
      totalLosses: current.totalLosses + 1,
      lastRunOutcome: 'loss',
      lastRunAtMs: nowMs,
    },
    previousStreak,
    brokeStreak: previousStreak > 0,
    newRecordSet: false,
  };
}
