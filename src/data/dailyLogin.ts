import { CrateTier, DailyLoginState } from '../types/game';

export interface DailyLoginRewardDefinition {
  day: number; // 1..7
  title: string;
  subtitle: string;
  peanuts: number;
  passXp: number;
  crateTier?: CrateTier;
  crateQty?: number;
  isGrandPrize?: boolean;
}

export const DAILY_LOGIN_REWARDS: DailyLoginRewardDefinition[] = [
  {
    day: 1,
    title: '1. Gün · Hoş Geldin',
    subtitle: 'Uçuşa taze başlangıç bonusu',
    peanuts: 75,
    passXp: 80,
  },
  {
    day: 2,
    title: '2. Gün · Sürpriz Kutulu',
    subtitle: 'Fıstık + Sürpriz Kutu',
    peanuts: 110,
    passXp: 110,
    crateTier: 'standard',
    crateQty: 1,
  },
  {
    day: 3,
    title: '3. Gün · Seri Hızlanıyor',
    subtitle: 'Bol Fıstık + Çizgi Kasa',
    peanuts: 160,
    passXp: 140,
    crateTier: 'toon_chaos',
    crateQty: 1,
  },
  {
    day: 4,
    title: '4. Gün · Efsanevi Destek',
    subtitle: 'Efsanevi Kutu + 220 Fıstık',
    peanuts: 220,
    passXp: 180,
    crateTier: 'epic',
    crateQty: 1,
  },
  {
    day: 5,
    title: '5. Gün · Pet Dostu',
    subtitle: 'Çizgi Pet Sandığı + 290 Fıstık',
    peanuts: 290,
    passXp: 230,
    crateTier: 'toon_pet',
    crateQty: 1,
  },
  {
    day: 6,
    title: '6. Gün · İmparator Hazırlığı',
    subtitle: 'Özel İmparator Kasası + 380 Fıstık',
    peanuts: 380,
    passXp: 300,
    crateTier: 'special',
    crateQty: 1,
  },
  {
    day: 7,
    title: '7. Gün · BÜYÜK ÖDÜL!',
    subtitle: 'Mitik Kasa + 650 Fıstık + 450 Pass XP!',
    peanuts: 650,
    passXp: 450,
    crateTier: 'mythic',
    crateQty: 1,
    isGrandPrize: true,
  },
];

export const DEFAULT_DAILY_LOGIN_STATE: DailyLoginState = {
  lastClaimDateKey: '',
  streak: 0,
  totalDaysClaimed: 0,
  cycleDay: 0,
};

export function createDefaultDailyLoginState(): DailyLoginState {
  return { ...DEFAULT_DAILY_LOGIN_STATE };
}

export function sanitizeDailyLoginState(raw: unknown): DailyLoginState {
  if (!raw || typeof raw !== 'object') return createDefaultDailyLoginState();
  const obj = raw as Record<string, unknown>;
  const lastClaimDateKey =
    typeof obj.lastClaimDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.lastClaimDateKey)
      ? obj.lastClaimDateKey
      : '';
  const streak =
    typeof obj.streak === 'number' && Number.isFinite(obj.streak)
      ? Math.max(0, Math.min(9999, Math.floor(obj.streak)))
      : 0;
  const totalDaysClaimed =
    typeof obj.totalDaysClaimed === 'number' && Number.isFinite(obj.totalDaysClaimed)
      ? Math.max(0, Math.min(9999, Math.floor(obj.totalDaysClaimed)))
      : 0;
  const cycleDay =
    typeof obj.cycleDay === 'number' && Number.isFinite(obj.cycleDay)
      ? Math.max(0, Math.min(7, Math.floor(obj.cycleDay)))
      : 0;
  return { lastClaimDateKey, streak, totalDaysClaimed, cycleDay };
}

function parseDateKeyUtcMs(dateKey: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return null;
  return Date.UTC(y, m - 1, d);
}

export function isYesterdayDateKey(prevKey: string, todayKey: string): boolean {
  const prevMs = parseDateKeyUtcMs(prevKey);
  const todayMs = parseDateKeyUtcMs(todayKey);
  if (prevMs === null || todayMs === null) return false;
  return Math.round((todayMs - prevMs) / 86400000) === 1;
}

export function canClaimDailyLoginToday(state: DailyLoginState, todayKey: string): boolean {
  return state.lastClaimDateKey !== todayKey;
}

export function getNextDailyLoginDayNumber(state: DailyLoginState, todayKey: string): number {
  if (!canClaimDailyLoginToday(state, todayKey)) {
    return Math.max(1, Math.min(7, state.cycleDay || 1));
  }
  if (!state.lastClaimDateKey) return 1;
  // Continue 7-day cycle if yesterday was claimed, otherwise keep clean cycle rollover
  if (isYesterdayDateKey(state.lastClaimDateKey, todayKey)) {
    return state.cycleDay >= 7 ? 1 : Math.max(1, state.cycleDay + 1);
  }
  // Missed a day -> streak resets to 1, restart at day 1 cleanly
  return 1;
}

export function claimDailyLoginReward(
  state: DailyLoginState,
  todayKey: string
): {
  nextState: DailyLoginState;
  reward: DailyLoginRewardDefinition | null;
} {
  if (!canClaimDailyLoginToday(state, todayKey)) {
    return { nextState: state, reward: null };
  }
  const dayNum = getNextDailyLoginDayNumber(state, todayKey);
  const reward =
    DAILY_LOGIN_REWARDS.find((r) => r.day === dayNum) || DAILY_LOGIN_REWARDS[0];
  const consecutive =
    Boolean(state.lastClaimDateKey) && isYesterdayDateKey(state.lastClaimDateKey, todayKey);
  const nextStreak = consecutive ? Math.min(9999, state.streak + 1) : 1;

  return {
    nextState: {
      lastClaimDateKey: todayKey,
      streak: nextStreak,
      totalDaysClaimed: Math.min(9999, state.totalDaysClaimed + 1),
      cycleDay: dayNum,
    },
    reward,
  };
}
