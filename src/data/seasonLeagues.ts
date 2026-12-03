import {
  CrateTier,
  Difficulty,
  GameMode,
  LeagueTierId,
  Rarity,
  SeasonLeagueState,
} from '../types/game';
import { getSeasonTheme } from './battlePass';

export type LeagueRewardType =
  | 'peanuts'
  | 'crate'
  | 'cosmetic'
  | 'profile_item'
  | 'name_color';

export interface LeagueRewardGrant {
  type: LeagueRewardType;
  label: string;
  amount?: number;
  crateTier?: CrateTier;
  itemId?: string;
  rarity: Rarity;
}

export interface LeagueTierDefinition {
  id: LeagueTierId;
  order: number;
  name: string;
  shortName: string;
  minPoints: number;
  maxPoints: number | null; // null for Legend (unlimited)
  color: string;
  accentColor: string;
  glowColor: string;
  gradient: string;
  description: string;
  rewards: LeagueRewardGrant[];
}

export const LEAGUE_TIERS: LeagueTierDefinition[] = [
  {
    id: 'bronze',
    order: 0,
    name: 'Bronz Ligi',
    shortName: 'Bronz',
    minPoints: 0,
    maxPoints: 299,
    color: '#D97706',
    accentColor: '#FDE68A',
    glowColor: 'rgba(217, 119, 6, 0.45)',
    gradient: 'from-amber-700/40 via-orange-900/30 to-slate-900',
    description: 'Rekabetçi uçuşun ilk basamağı. Bronzda LP kaybı yaşanmaz!',
    rewards: [
      { type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'rare' },
      { type: 'crate', crateTier: 'standard', amount: 1, label: '1x Standart Kasa', rarity: 'common' },
      { type: 'profile_item', itemId: 'frame_league_bronze', label: 'Çerçeve: Bronz Kalkan', rarity: 'common' },
      { type: 'profile_item', itemId: 'badge_league_bronze', label: 'Rozet: Bronz Savaşçı', rarity: 'common' },
      { type: 'profile_item', itemId: 'bg_league_bronze', label: 'Arka Plan: Bronz Arena', rarity: 'rare' },
      { type: 'profile_item', itemId: 'title_league_bronze', label: 'Unvan: Bronz Savaşçı', rarity: 'common' },
    ],
  },
  {
    id: 'silver',
    order: 1,
    name: 'Gümüş Ligi',
    shortName: 'Gümüş',
    minPoints: 300,
    maxPoints: 799,
    color: '#CBD5E1',
    accentColor: '#F8FAFC',
    glowColor: 'rgba(203, 213, 225, 0.45)',
    gradient: 'from-slate-400/30 via-slate-700/30 to-slate-900',
    description: 'Dengeli uçuşların karşılığını al, Gümüş kanatlarını kuşan.',
    rewards: [
      { type: 'peanuts', amount: 1000, label: '1.000 Fıstık', rarity: 'rare' },
      { type: 'crate', crateTier: 'epic', amount: 2, label: '2x Destansı Kasa', rarity: 'epic' },
      { type: 'profile_item', itemId: 'frame_league_silver', label: 'Çerçeve: Gümüş Kanat', rarity: 'rare' },
      { type: 'profile_item', itemId: 'badge_league_silver', label: 'Rozet: Gümüş Kanat', rarity: 'rare' },
      { type: 'profile_item', itemId: 'bg_league_silver', label: 'Arka Plan: Gümüş Gök Kubbe', rarity: 'rare' },
      { type: 'profile_item', itemId: 'title_league_silver', label: 'Unvan: Gümüş Pilot', rarity: 'rare' },
    ],
  },
  {
    id: 'gold',
    order: 2,
    name: 'Altın Ligi',
    shortName: 'Altın',
    minPoints: 800,
    maxPoints: 1499,
    color: '#FACC15',
    accentColor: '#FEF9C3',
    glowColor: 'rgba(250, 204, 21, 0.52)',
    gradient: 'from-yellow-500/35 via-amber-700/25 to-slate-900',
    description: 'Usta reflekslerin altın çağı. Özel taç, altın set ve lig rengi açılır.',
    rewards: [
      { type: 'peanuts', amount: 2000, label: '2.000 Fıstık', rarity: 'epic' },
      { type: 'crate', crateTier: 'toon_chaos', amount: 2, label: '2x Çılgın Çizgi Kasa', rarity: 'epic' },
      { type: 'cosmetic', itemId: 'hat_league_gold', label: 'Şapka: Altın Lig Tacı', rarity: 'epic' },
      { type: 'profile_item', itemId: 'frame_league_gold', label: 'Çerçeve: Altın Zafer Halkası', rarity: 'epic' },
      { type: 'profile_item', itemId: 'badge_league_gold', label: 'Rozet: Altın Taç', rarity: 'epic' },
      { type: 'profile_item', itemId: 'bg_league_gold', label: 'Arka Plan: Altın Şampiyon Salonu', rarity: 'epic' },
      { type: 'profile_item', itemId: 'title_league_gold', label: 'Unvan: Altın Şampiyon', rarity: 'epic' },
      { type: 'name_color', itemId: 'nc_league_gold', label: 'İsim Rengi: Altın Lig Parıltısı', rarity: 'legendary' },
    ],
  },
  {
    id: 'platinum',
    order: 3,
    name: 'Platin Ligi',
    shortName: 'Platin',
    minPoints: 1500,
    maxPoints: 2499,
    color: '#2DD4BF',
    accentColor: '#CCFBF1',
    glowColor: 'rgba(45, 212, 191, 0.52)',
    gradient: 'from-teal-500/35 via-cyan-800/25 to-slate-900',
    description: 'Keskin manevralar seni Platin elitlerine, Platin Tilki ve Özel İmparator kasalarına taşır.',
    rewards: [
      { type: 'peanuts', amount: 3500, label: '3.500 Fıstık', rarity: 'epic' },
      { type: 'crate', crateTier: 'special', amount: 2, label: '2x Özel İmparator Kasası', rarity: 'legendary' },
      { type: 'cosmetic', itemId: 'glasses_league_platinum', label: 'Gözlük: Platin Şimşek Vizörü', rarity: 'epic' },
      { type: 'cosmetic', itemId: 'pet_league_platinum_fox', label: 'Pet: Platin Yıldırım Tilkisi', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'frame_league_platinum', label: 'Çerçeve: Platin Işık Halkası', rarity: 'epic' },
      { type: 'profile_item', itemId: 'badge_league_platinum', label: 'Rozet: Platin Şimşek', rarity: 'epic' },
      { type: 'profile_item', itemId: 'bg_league_platinum', label: 'Arka Plan: Platin Turkuaz Kule', rarity: 'epic' },
      { type: 'profile_item', itemId: 'title_league_platinum', label: 'Unvan: Platin Şövalye', rarity: 'epic' },
      { type: 'profile_item', itemId: 'se_league_platinum', label: 'Skor Efekti: Platin Kristal', rarity: 'epic' },
      { type: 'name_color', itemId: 'nc_league_platinum', label: 'İsim Rengi: Platin Lig Aurası', rarity: 'epic' },
    ],
  },
  {
    id: 'diamond',
    order: 4,
    name: 'Elmas Ligi',
    shortName: 'Elmas',
    minPoints: 2500,
    maxPoints: 3999,
    color: '#38BDF8',
    accentColor: '#E0F2FE',
    glowColor: 'rgba(56, 189, 248, 0.58)',
    gradient: 'from-sky-500/35 via-indigo-800/30 to-slate-900',
    description: 'Kristal hassasiyet! Elmas Zırhı, Kırmızı Mitik Kasalar ve tam Elmas Profil Seti senin.',
    rewards: [
      { type: 'peanuts', amount: 6000, label: '6.000 Fıstık', rarity: 'legendary' },
      { type: 'crate', crateTier: 'mythic', amount: 2, label: '2x Kırmızı Mitik Kasa', rarity: 'mythic' },
      { type: 'cosmetic', itemId: 'skin_league_diamond', label: 'Cilt: Elmas Kristal Zırhı', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'frame_league_diamond', label: 'Çerçeve: Elmas Kristal Tacı', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'badge_league_diamond', label: 'Rozet: Elmas Kristal', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'bg_league_diamond', label: 'Arka Plan: Elmas Gök Sarayı', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'title_league_diamond', label: 'Unvan: Elmas Fatih', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'ne_league_diamond', label: 'İsim Efekti: Elmas Kristal Aurası', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'se_league_diamond', label: 'Skor Efekti: Elmas Prizma', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'ea_league_diamond', label: 'Giriş: Elmas Fırtına Girişi', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'wa_league_diamond', label: 'Kazanma: Elmas Zafer Yağmuru', rarity: 'legendary' },
      { type: 'name_color', itemId: 'nc_league_diamond', label: 'İsim Rengi: Elmas Buzul Parıltısı', rarity: 'legendary' },
    ],
  },
  {
    id: 'master',
    order: 5,
    name: 'Usta Ligi',
    shortName: 'Usta',
    minPoints: 4000,
    maxPoints: 5999,
    color: '#A855F7',
    accentColor: '#F3E8FF',
    glowColor: 'rgba(168, 85, 247, 0.62)',
    gradient: 'from-purple-500/40 via-fuchsia-900/30 to-slate-900',
    description: 'Gökyüzünün seçkin ustaları. Kozmik Usta Zırhı, yıldız izi ve 3 Kırmızı Mitik Kasa açılır!',
    rewards: [
      { type: 'peanuts', amount: 10000, label: '10.000 Fıstık', rarity: 'mythic' },
      { type: 'crate', crateTier: 'mythic', amount: 3, label: '3x Kırmızı Mitik Kasa', rarity: 'mythic' },
      { type: 'cosmetic', itemId: 'trail_league_master', label: 'Efekt: Usta Kozmik Yıldız İzi', rarity: 'legendary' },
      { type: 'cosmetic', itemId: 'suit_league_master_cosmic', label: 'Kostüm: Usta Kozmik Zırh', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'frame_league_master', label: 'Çerçeve: Usta Kozmik Çember', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'badge_league_master', label: 'Rozet: Usta Yıldız', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'bg_league_master', label: 'Arka Plan: Usta Mor Galaksisi', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'title_league_master', label: 'Unvan: Usta Gök Hakimi', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'ne_league_master', label: 'İsim Efekti: Usta Şampiyon Halesi', rarity: 'legendary' },
      { type: 'profile_item', itemId: 'ea_league_master', label: 'Giriş: Usta Kozmik Çıkışı', rarity: 'legendary' },
      { type: 'name_color', itemId: 'nc_league_master', label: 'İsim Rengi: Usta Kozmik Alev', rarity: 'mythic' },
    ],
  },
  {
    id: 'legend',
    order: 6,
    name: 'Efsane Ligi',
    shortName: 'Efsane',
    minPoints: 6000,
    maxPoints: null,
    color: '#F43F5E',
    accentColor: '#FDE047',
    glowColor: 'rgba(244, 63, 94, 0.68)',
    gradient: 'from-rose-500/40 via-amber-500/20 to-slate-900',
    description: 'Zirvenin zirvesi! Efsane Şampiyon Zırhı, Efsane Ejderha Peti, 5 Kırmızı Mitik Kasa ve tam Efsane Seti!',
    rewards: [
      { type: 'peanuts', amount: 20000, label: '20.000 Fıstık', rarity: 'mythic' },
      { type: 'crate', crateTier: 'mythic', amount: 5, label: '5x Kırmızı Mitik Kasa', rarity: 'mythic' },
      { type: 'cosmetic', itemId: 'suit_league_legend', label: 'Kostüm: Efsane Şampiyon Zırhı', rarity: 'mythic' },
      { type: 'cosmetic', itemId: 'pet_league_legend_dragon', label: 'Pet: Efsane Lig Ejderhası', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'frame_league_legend', label: 'Çerçeve: Efsane Taç Halkası', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'badge_league_legend', label: 'Rozet: Efsane Zirve', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'bg_league_legend', label: 'Arka Plan: Efsane Kızıl Taht', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'title_league_legend', label: 'Unvan: Efsane Şampiyon', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'ne_league_legend', label: 'İsim Efekti: Efsanevi Yakut Alevi', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'se_league_legend', label: 'Skor Efekti: Efsane Yakut', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'ea_league_legend', label: 'Giriş: Efsane Yakut Portalı', rarity: 'mythic' },
      { type: 'profile_item', itemId: 'wa_league_legend', label: 'Kazanma: Efsane Şampiyon Zaferi', rarity: 'mythic' },
      { type: 'name_color', itemId: 'nc_league_legend', label: 'İsim Rengi: Efsanevi Lig Ateşi', rarity: 'mythic' },
    ],
  },
];

export const LEAGUE_TIER_BY_ID: Record<LeagueTierId, LeagueTierDefinition> = Object.fromEntries(
  LEAGUE_TIERS.map((tier) => [tier.id, tier])
) as Record<LeagueTierId, LeagueTierDefinition>;

export function createInitialSeasonLeagueState(seasonNumber = 1): SeasonLeagueState {
  return {
    seasonNumber: Math.max(1, Math.floor(seasonNumber || 1)),
    leaguePoints: 0,
    highestLeagueReached: 'bronze',
    peakPoints: 0,
    claimedTiers: [],
    matchesPlayed: 0,
    archives: [],
  };
}

export function getLeagueTierForPoints(points: number): LeagueTierDefinition {
  const safe = Math.max(0, Math.floor(points || 0));
  let matched = LEAGUE_TIERS[0];
  for (const tier of LEAGUE_TIERS) {
    if (safe >= tier.minPoints) {
      matched = tier;
    }
  }
  return matched;
}

export function getLeagueDivisionLabel(points: number): string {
  const tier = getLeagueTierForPoints(points);
  if (tier.maxPoints === null) {
    const excess = Math.max(0, Math.floor(points - tier.minPoints));
    return `Efsane +${excess}`;
  }
  const span = Math.max(1, tier.maxPoints - tier.minPoints + 1);
  const ratio = (points - tier.minPoints) / span;
  const sub = ratio >= 0.66 ? 'I' : ratio >= 0.33 ? 'II' : 'III';
  return `${tier.shortName} ${sub}`;
}

export function getLeagueProgressDetails(points: number): {
  tier: LeagueTierDefinition;
  nextTier: LeagueTierDefinition | null;
  divisionLabel: string;
  progressPercent: number;
  pointsToNext: number;
} {
  const safe = Math.max(0, Math.floor(points || 0));
  const tier = getLeagueTierForPoints(safe);
  const nextTier = LEAGUE_TIERS[tier.order + 1] || null;
  const divisionLabel = getLeagueDivisionLabel(safe);
  if (!nextTier) {
    return {
      tier,
      nextTier: null,
      divisionLabel,
      progressPercent: 100,
      pointsToNext: 0,
    };
  }
  const span = Math.max(1, nextTier.minPoints - tier.minPoints);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((safe - tier.minPoints) / span) * 100))
  );
  const pointsToNext = Math.max(0, nextTier.minPoints - safe);
  return {
    tier,
    nextTier,
    divisionLabel,
    progressPercent,
    pointsToNext,
  };
}

export function getHigherLeagueTier(a: LeagueTierId, b: LeagueTierId): LeagueTierId {
  const orderA = LEAGUE_TIER_BY_ID[a]?.order ?? 0;
  const orderB = LEAGUE_TIER_BY_ID[b]?.order ?? 0;
  return orderA >= orderB ? a : b;
}

export interface LeagueArenaRules {
  tier: LeagueTierDefinition;
  speedMultiplier: number;
  gapReduction: number;
  movingPipeChance: number;
  movingPipeAmp: number;
  movingPipeSpeed: number;
  winTargetScore: number;
  lpMultiplier: number;
  peanutWinBonus: number;
}

export function getLeagueArenaRules(points: number): LeagueArenaRules {
  const tier = getLeagueTierForPoints(points);
  const o = tier.order;
  return {
    tier,
    speedMultiplier: 1.04 + o * 0.045,
    gapReduction: o * 5,
    movingPipeChance: o === 0 ? 0.14 : Math.min(0.62, 0.2 + o * 0.07),
    movingPipeAmp: 14 + o * 4.5,
    movingPipeSpeed: 1.55 + o * 0.22,
    winTargetScore: 8 + o * 2,
    lpMultiplier: 1.6,
    peanutWinBonus: 12 + o * 6,
  };
}

export function calculateRunLeaguePointsDelta(params: {
  currentPoints: number;
  score: number;
  difficulty: Difficulty;
  gameMode: GameMode;
  didWin: boolean;
  currentStreak: number;
  leveledLevel?: number;
}): {
  delta: number;
  nextPoints: number;
  promotedTo: LeagueTierDefinition | null;
  demotedTo: LeagueTierDefinition | null;
} {
  const { currentPoints, score, difficulty, gameMode, didWin, currentStreak, leveledLevel = 1 } = params;
  const prevTier = getLeagueTierForPoints(currentPoints);

  let rawDelta = 0;
  if (gameMode === 'league') {
    if (didWin) {
      const baseGain = 26 + Math.min(110, Math.floor(score * 2.5));
      const streakBoost = Math.min(40, Math.max(0, currentStreak) * 4);
      rawDelta = Math.round(baseGain * 1.6 + streakBoost);
    } else if (prevTier.id === 'bronze') {
      rawDelta = score >= 3 ? 8 : 0;
    } else {
      const basePenalty = prevTier.order >= 5 ? 28 : prevTier.order >= 3 ? 19 : 12;
      const scoreMitigation = Math.min(basePenalty - 2, Math.floor(score * 1.5));
      rawDelta = -(basePenalty - scoreMitigation);
    }
  } else if (didWin) {
    const baseGain =
      gameMode === 'leveled'
        ? 18 + Math.min(34, Math.floor(leveledLevel * 1.1)) + Math.min(24, Math.floor(score * 0.65))
        : 12 + Math.min(60, Math.floor(score * 1.4));
    const diffMult = difficulty === 'turbo' ? 1.25 : difficulty === 'classic' ? 1.05 : 0.9;
    const streakBoost = Math.min(20, Math.max(0, currentStreak) * 2);
    rawDelta = Math.round(baseGain * diffMult + streakBoost);
  } else {
    // Casual classic/leveled modes still track gentle LP without harsh ranked drop in bronze/silver
    if (prevTier.order <= 1) {
      rawDelta = score >= 3 ? 4 : 0;
    } else {
      const basePenalty = prevTier.order >= 5 ? 16 : prevTier.order >= 3 ? 11 : 7;
      const scoreMitigation = Math.min(basePenalty - 1, Math.floor(score * 1.5));
      rawDelta = -(basePenalty - scoreMitigation);
    }
  }

  const nextPoints = Math.max(0, Math.min(999999, Math.floor(currentPoints + rawDelta)));
  const nextTier = getLeagueTierForPoints(nextPoints);

  return {
    delta: nextPoints - currentPoints,
    nextPoints,
    promotedTo: nextTier.order > prevTier.order ? nextTier : null,
    demotedTo: nextTier.order < prevTier.order ? nextTier : null,
  };
}

export function rolloverSeasonLeagueState(
  current: SeasonLeagueState,
  targetSeasonNumber: number,
  nowMs = Date.now()
): SeasonLeagueState {
  const safeTarget = Math.max(1, Math.floor(targetSeasonNumber || 1));
  if (current.seasonNumber === safeTarget) return current;

  const prevTheme = getSeasonTheme(current.seasonNumber);
  const prevArchive = {
    seasonNumber: current.seasonNumber,
    seasonName: prevTheme.seasonName,
    highestLeague: current.highestLeagueReached,
    peakPoints: current.peakPoints,
    endedAtMs: nowMs,
  };
  const existingArchives = current.archives || [];
  const nextArchives = existingArchives.some((a) => a.seasonNumber === prevArchive.seasonNumber)
    ? existingArchives
    : [prevArchive, ...existingArchives].slice(0, 24);

  return {
    seasonNumber: safeTarget,
    leaguePoints: 0,
    highestLeagueReached: 'bronze',
    peakPoints: 0,
    claimedTiers: [],
    matchesPlayed: 0,
    archives: nextArchives,
  };
}

export function sanitizeSeasonLeagueState(raw: unknown, fallbackSeasonNumber = 1): SeasonLeagueState {
  const def = createInitialSeasonLeagueState(fallbackSeasonNumber);
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  const validIds = new Set<LeagueTierId>(LEAGUE_TIERS.map((t) => t.id));
  const leaguePoints = Math.max(0, Math.min(999999, Math.floor(Number(r.leaguePoints) || 0)));
  const tierFromPoints = getLeagueTierForPoints(leaguePoints).id;
  const rawHighest = validIds.has(r.highestLeagueReached as LeagueTierId)
    ? (r.highestLeagueReached as LeagueTierId)
    : 'bronze';
  const highestLeagueReached = getHigherLeagueTier(rawHighest, tierFromPoints);

  return {
    seasonNumber: Math.max(1, Math.min(999, Math.floor(Number(r.seasonNumber) || def.seasonNumber))),
    leaguePoints,
    highestLeagueReached,
    peakPoints: Math.max(leaguePoints, Math.min(999999, Math.floor(Number(r.peakPoints) || 0))),
    claimedTiers: Array.isArray(r.claimedTiers)
      ? Array.from(
          new Set(
            r.claimedTiers
              .map((t) => String(t) as LeagueTierId)
              .filter((t) => validIds.has(t))
          )
        )
      : [],
    matchesPlayed: Math.max(0, Math.min(999999, Math.floor(Number(r.matchesPlayed) || 0))),
    archives: Array.isArray(r.archives)
      ? (r.archives as unknown[]).slice(0, 24).map((item) => {
          const arc = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            seasonNumber: Math.max(1, Math.floor(Number(arc.seasonNumber) || 1)),
            seasonName: String(arc.seasonName || 'Sezon').slice(0, 60),
            highestLeague: validIds.has(arc.highestLeague as LeagueTierId)
              ? (arc.highestLeague as LeagueTierId)
              : 'bronze',
            peakPoints: Math.max(0, Math.min(999999, Math.floor(Number(arc.peakPoints) || 0))),
            endedAtMs: Math.max(0, Math.floor(Number(arc.endedAtMs) || 0)),
          };
        })
      : [],
  };
}
