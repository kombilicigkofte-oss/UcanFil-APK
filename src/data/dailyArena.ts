import { BossArchetype, CrateTier, DailyArenaState } from '../types/game';
import { getTodayDateKey } from './dailyQuests';

export interface DailyBossConfig {
  dateKey: string;
  archetype: BossArchetype;
  name: string;
  subtitle: string;
  maxHp: number;
  accentColor: string;
  rewardPeanuts: number;
  rewardCrateTier: CrateTier;
  rewardTrophies: number;
  rewardLp: number;
}

export interface TimeAttackTierReward {
  targetScore: number;
  label: string;
  rewardPeanuts: number;
  rewardCrateTier?: CrateTier;
}

export const TIME_ATTACK_DURATION_SEC = 60;

export const TIME_ATTACK_REWARD_TIERS: TimeAttackTierReward[] = [
  {
    targetScore: 15,
    label: 'Bronz Sprint (15+ Skor)',
    rewardPeanuts: 120,
    rewardCrateTier: 'standard',
  },
  {
    targetScore: 30,
    label: 'Altın Sprint (30+ Skor)',
    rewardPeanuts: 280,
    rewardCrateTier: 'epic',
  },
  {
    targetScore: 50,
    label: 'Mitik Sprint (50+ Skor)',
    rewardPeanuts: 550,
    rewardCrateTier: 'mythic',
  },
];

const DAILY_BOSS_TEMPLATES: Array<{
  archetype: BossArchetype;
  name: string;
  subtitle: string;
  maxHp: number;
  accentColor: string;
  rewardPeanuts: number;
  rewardCrateTier: CrateTier;
}> = [
  {
    archetype: 'iron_golem',
    name: 'Günün Demir İmparatoru',
    subtitle: 'Ağır zırhlı, yüksek cana sahip savan devi',
    maxHp: 78,
    accentColor: '#F59E0B',
    rewardPeanuts: 380,
    rewardCrateTier: 'toon_costume',
  },
  {
    archetype: 'cyber_drone',
    name: 'Siber Fırtına İHA-X',
    subtitle: 'Hızlı plazma mermileri ve keskin lazer ışınları',
    maxHp: 72,
    accentColor: '#22D3EE',
    rewardPeanuts: 400,
    rewardCrateTier: 'toon_chaos',
  },
  {
    archetype: 'lava_wyrm',
    name: 'Kızıl Volkan Ejderi',
    subtitle: 'Ateş topları fırlatan öfkeli magmatik ejderha',
    maxHp: 84,
    accentColor: '#F97316',
    rewardPeanuts: 440,
    rewardCrateTier: 'special',
  },
  {
    archetype: 'cosmic_titan',
    name: 'Kozmik Kâbus Titanı',
    subtitle: 'Galaktik enerji dalgaları yayan efsanevi boss',
    maxHp: 90,
    accentColor: '#C084FC',
    rewardPeanuts: 520,
    rewardCrateTier: 'mythic',
  },
];

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getTodayDailyBossConfig(dateKey = getTodayDateKey()): DailyBossConfig {
  const idx = hashDateKey(dateKey) % DAILY_BOSS_TEMPLATES.length;
  const tpl = DAILY_BOSS_TEMPLATES[idx];
  return {
    dateKey,
    archetype: tpl.archetype,
    name: tpl.name,
    subtitle: tpl.subtitle,
    maxHp: tpl.maxHp,
    accentColor: tpl.accentColor,
    rewardPeanuts: tpl.rewardPeanuts,
    rewardCrateTier: tpl.rewardCrateTier,
    rewardTrophies: 35,
    rewardLp: 40,
  };
}

export function createDefaultDailyArenaState(dateKey = getTodayDateKey()): DailyArenaState {
  return {
    dateKey,
    bestTimeAttackScore: 0,
    claimedTimeAttackTiers: [],
    dailyBossDefeated: false,
    bestBossClearMs: 0,
    totalBossWins: 0,
    totalTimeAttackRuns: 0,
  };
}

export function sanitizeDailyArenaState(
  raw: unknown,
  todayKey = getTodayDateKey()
): DailyArenaState {
  const def = createDefaultDailyArenaState(todayKey);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const storedDate = typeof r.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.dateKey)
    ? r.dateKey
    : todayKey;
  const isSameDay = storedDate === todayKey;

  const totalBossWins = Math.max(0, Math.min(99999, Math.floor(Number(r.totalBossWins) || 0)));
  const totalTimeAttackRuns = Math.max(
    0,
    Math.min(99999, Math.floor(Number(r.totalTimeAttackRuns) || 0))
  );

  if (!isSameDay) {
    return {
      ...def,
      totalBossWins,
      totalTimeAttackRuns,
    };
  }

  return {
    dateKey: todayKey,
    bestTimeAttackScore: Math.max(
      0,
      Math.min(99999, Math.floor(Number(r.bestTimeAttackScore) || 0))
    ),
    claimedTimeAttackTiers: Array.isArray(r.claimedTimeAttackTiers)
      ? Array.from(
          new Set(
            r.claimedTimeAttackTiers
              .map((n) => Math.floor(Number(n) || 0))
              .filter((n) => n === 15 || n === 30 || n === 50)
          )
        )
      : [],
    dailyBossDefeated: Boolean(r.dailyBossDefeated),
    bestBossClearMs: Math.max(
      0,
      Math.min(3600000, Math.floor(Number(r.bestBossClearMs) || 0))
    ),
    totalBossWins,
    totalTimeAttackRuns,
  };
}
