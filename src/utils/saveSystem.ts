import { COSMETIC_BY_ID } from '../data/cosmetics';
import { rolloverBattlePassToSeason, createInitialBattlePassState } from '../data/battlePass';
import {
  DEFAULT_PROFILE_CUSTOMIZATION,
  DEFAULT_UNLOCKED_PROFILE_IDS,
} from '../data/profileCustomization';
import {
  DailyQuestsState,
  createEmptyDailyQuestsState,
  getTodayDateKey,
} from '../data/dailyQuests';
import {
  createEmptySecretQuestState,
  sanitizeSecretQuestState,
} from '../data/secretQuests';
import {
  createDefaultDailyLoginState,
  sanitizeDailyLoginState,
} from '../data/dailyLogin';
import { DEFAULT_CRATE_INVENTORY } from '../data/crates';
import {
  createInitialSeasonLeagueState,
  rolloverSeasonLeagueState,
  sanitizeSeasonLeagueState,
} from '../data/seasonLeagues';
import {
  createInitialWinStreakState,
  sanitizeWinStreakState,
} from '../data/winStreak';
import {
  createInitialTrophyRoadState,
  sanitizeTrophyRoadState,
} from '../data/trophyRoad';
import {
  createDefaultDailyArenaState,
  sanitizeDailyArenaState,
} from '../data/dailyArena';
import {
  BattlePassServerSeason,
  BattlePassState,
  BodyType,
  CrateInventoryState,
  DailyArenaState,
  DailyLoginState,
  Difficulty,
  EquippedCosmetics,
  FriendRecord,
  GameMode,
  LeaderboardEntry,
  LeveledLeaderboardEntry,
  ProfileCustomizationState,
  SavedCharacterPreset,
  SeasonLeagueState,
  SecretQuestProgressState,
  TrophyRoadState,
  UpgradesState,
  WinStreakState,
} from '../types/game';
import type { CloudUserProgress } from '../firebase';

export const HIGH_SCORE_STORAGE_KEY = 'ucan_fil_high_scores_v1';
export const HIGH_SCORE_BACKUP_KEY = 'ucan_fil_high_scores_backup_v2';
export const PROFILE_STORAGE_KEY = 'ucan_fil_profile_v2';
export const PROFILE_BACKUP_KEY = 'ucan_fil_profile_backup_v2';
export const PROFILE_OWNER_UID_KEY = 'ucan_fil_profile_owner_uid_v1';
export const PROFILE_DIRTY_UID_KEY = 'ucan_fil_profile_dirty_uid_v1';
export const DAILY_QUESTS_STORAGE_KEY = 'ucan_fil_daily_quests_v1';
export const DAILY_QUESTS_BACKUP_KEY = 'ucan_fil_daily_quests_backup_v2';
export const SAVED_CHARACTERS_STORAGE_KEY = 'ucan_fil_saved_characters_v1';
export const SAVED_CHARACTERS_BACKUP_KEY = 'ucan_fil_saved_characters_backup_v2';
export const GRAPHICS_QUALITY_KEY = 'ucan_fil_graphics_quality_v1';
export const UI_THEME_STORAGE_KEY = 'ucan_fil_ui_theme_v1';
export const GUEST_NAME_CHOSEN_KEY = 'ucan_fil_guest_name_chosen_v1';

export type HighScoreMap = Record<Difficulty, number>;

export const DEFAULT_UNLOCKED_IDS = [
  'hat_none',
  'glasses_none',
  'skin_classic',
  'skin_savanna_deluxe',
  'trail_none',
  'pet_none',
];
export const DEFAULT_NAME_COLORS = ['name_default'];
export const DEFAULT_EQUIPPED: EquippedCosmetics = {
  hat: 'hat_none',
  glasses: 'glasses_none',
  skin: 'skin_classic',
  trail: 'trail_none',
  suit: 'suit_none',
  pet: 'pet_none',
};
export const DEFAULT_UPGRADES: UpgradesState = {
  magnetLevel: 0,
  doublePeanutLevel: 0,
  shieldCount: 0,
};

export interface SavedProfile {
  gameMode: GameMode;
  difficulty: Difficulty;
  bodyType: BodyType;
  peanutBank: number;
  unlockedIds: string[];
  equipped: EquippedCosmetics;
  unlockedNameColors: string[];
  equippedNameColor: string;
  leveledBodyType: BodyType;
  leveledEquipped: EquippedCosmetics;
  leveledEquippedNameColor: string;
  unlockedAchievements: string[];
  bestLeveledCleanFlightSec: number;
  upgrades: UpgradesState;
  crateInventory: CrateInventoryState;
  unlockedLevel: number;
  completedLevels: number;
  bestLevelScore: number;
  playerXp: number;
  totalGamesPlayed: number;
  totalPipesPassed: number;
  totalBossesDefeated: number;
  claimedPlayerLevelRewards: number[];
  profileCustomization: ProfileCustomizationState;
  unlockedProfileIds: string[];
  battlePass: BattlePassState;
  friends: FriendRecord[];
  secretQuests: SecretQuestProgressState;
  dailyLogin: DailyLoginState;
  seasonLeague: SeasonLeagueState;
  winStreak: WinStreakState;
  trophyRoad: TrophyRoadState;
  dailyArena: DailyArenaState;
  dynamicWeatherEnabled: boolean;
  updatedAtMs: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    // Ignore restricted environments
  }
  return null;
}

export function computeIntegritySig(payload: string): string {
  let h = 2166136261;
  const salted = `ucan_fil_savanna_guard_v1:${payload}`;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function canonicalizeHighScores(raw: Partial<Record<Difficulty, unknown>>): HighScoreMap {
  return {
    easy: Math.max(0, Math.min(999999, Math.floor(Number(raw.easy) || 0))),
    classic: Math.max(0, Math.min(999999, Math.floor(Number(raw.classic) || 0))),
    turbo: Math.max(0, Math.min(999999, Math.floor(Number(raw.turbo) || 0))),
  };
}

export function loadHighScores(storage: StorageLike | null = getDefaultStorage()): HighScoreMap {
  if (!storage) return { easy: 0, classic: 0, turbo: 0 };
  let unsignedFallback: HighScoreMap | null = null;
  let recoveredFromBackup = false;

  for (let idx = 0; idx < 2; idx++) {
    const key = idx === 0 ? HIGH_SCORE_STORAGE_KEY : HIGH_SCORE_BACKUP_KEY;
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') continue;
      const scores = canonicalizeHighScores(parsed);
      const expected = computeIntegritySig(JSON.stringify(scores));
      if (parsed.sig) {
        if (parsed.sig === expected) {
          if (idx === 1) recoveredFromBackup = true;
          if (recoveredFromBackup) {
            saveHighScores(scores, storage);
          }
          return scores;
        }
        // Check backup if primary signature fails instead of wiping scores
        continue;
      }
      if (!unsignedFallback) unsignedFallback = scores;
    } catch {
      // Try backup key if primary storage JSON is corrupt
    }
  }

  if (unsignedFallback) {
    saveHighScores(unsignedFallback, storage);
    return unsignedFallback;
  }
  return { easy: 0, classic: 0, turbo: 0 };
}

export function saveHighScores(
  scores: HighScoreMap,
  storage: StorageLike | null = getDefaultStorage()
) {
  if (!storage) return;
  try {
    const canonical = canonicalizeHighScores(scores);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    const serialized = JSON.stringify({ ...canonical, sig });
    storage.setItem(HIGH_SCORE_STORAGE_KEY, serialized);
    storage.setItem(HIGH_SCORE_BACKUP_KEY, serialized);
  } catch {
    // Ignore storage errors
  }
}

export function canonicalizeProfile(raw: Partial<SavedProfile>): SavedProfile {
  const rawUnlocked = Array.isArray(raw.unlockedIds) ? raw.unlockedIds.map(String) : [];
  const normalizedUnlocked = rawUnlocked.map((id) => (id === 'skin_tuxedo' ? 'suit_tuxedo' : id));
  const unlockedSet = new Set<string>([...DEFAULT_UNLOCKED_IDS, ...normalizedUnlocked]);
  const sortedUnlocked = Array.from(unlockedSet).sort();
  const unlockedNameColorSet = new Set<string>([
    ...DEFAULT_NAME_COLORS,
    ...(Array.isArray(raw.unlockedNameColors) ? raw.unlockedNameColors.map(String) : []),
  ]);
  const sortedNameColors = Array.from(unlockedNameColorSet).sort();
  const rawSkin = String(raw.equipped?.skin || 'skin_classic');
  const rawSuit = rawSkin === 'skin_tuxedo' ? 'suit_tuxedo' : String(raw.equipped?.suit || 'suit_none');
  // Never allow Seviyeli-only costumes to carry onto the Klasik character
  const migratedSuit = COSMETIC_BY_ID[rawSuit]?.leveledOnly ? 'suit_none' : rawSuit;
  const migratedSkin = rawSkin === 'skin_tuxedo' ? 'skin_classic' : rawSkin;
  const baseBodyType: BodyType =
    raw.bodyType === 'slim' || raw.bodyType === 'chubby' ? raw.bodyType : 'normal';
  const baseEquipped: EquippedCosmetics = {
    hat: String(raw.equipped?.hat || 'hat_none'),
    glasses: String(raw.equipped?.glasses || 'glasses_none'),
    skin: migratedSkin,
    trail: String(raw.equipped?.trail || 'trail_none'),
    suit: migratedSuit,
    pet: String(raw.equipped?.pet || 'pet_none'),
  };
  const baseNameColor = String(raw.equippedNameColor || 'name_default');
  const leveledBodyType: BodyType =
    raw.leveledBodyType === 'slim' || raw.leveledBodyType === 'chubby'
      ? raw.leveledBodyType
      : raw.leveledBodyType === 'normal'
        ? 'normal'
        : baseBodyType;
  const leveledEquipped: EquippedCosmetics = raw.leveledEquipped
    ? {
        hat: String(raw.leveledEquipped.hat || baseEquipped.hat),
        glasses: String(raw.leveledEquipped.glasses || baseEquipped.glasses),
        skin: String(raw.leveledEquipped.skin || baseEquipped.skin),
        trail: String(raw.leveledEquipped.trail || baseEquipped.trail),
        suit: String(raw.leveledEquipped.suit || 'suit_none'),
        pet: String(raw.leveledEquipped.pet || baseEquipped.pet || 'pet_none'),
      }
    : { ...baseEquipped, suit: 'suit_none' };
  const leveledEquippedNameColor = String(raw.leveledEquippedNameColor || baseNameColor);
  const unlockedAchievements = Array.from(
    new Set(Array.isArray(raw.unlockedAchievements) ? raw.unlockedAchievements.map(String) : [])
  )
    .slice(0, 120)
    .sort();

  const rawProfileCust = (raw.profileCustomization || {}) as Partial<ProfileCustomizationState>;
  const profileCustomization: ProfileCustomizationState = {
    frameId: String(rawProfileCust.frameId || DEFAULT_PROFILE_CUSTOMIZATION.frameId),
    bgId: String(rawProfileCust.bgId || DEFAULT_PROFILE_CUSTOMIZATION.bgId),
    badgeId: String(rawProfileCust.badgeId || DEFAULT_PROFILE_CUSTOMIZATION.badgeId),
    titleId: String(rawProfileCust.titleId || DEFAULT_PROFILE_CUSTOMIZATION.titleId),
    nameEffectId: String(rawProfileCust.nameEffectId || DEFAULT_PROFILE_CUSTOMIZATION.nameEffectId),
    scoreEffectId: String(rawProfileCust.scoreEffectId || DEFAULT_PROFILE_CUSTOMIZATION.scoreEffectId),
    entryAnimId: String(rawProfileCust.entryAnimId || DEFAULT_PROFILE_CUSTOMIZATION.entryAnimId),
    winAnimId: String(rawProfileCust.winAnimId || DEFAULT_PROFILE_CUSTOMIZATION.winAnimId),
  };

  const unlockedProfileIds = Array.from(
    new Set([
      ...DEFAULT_UNLOCKED_PROFILE_IDS,
      ...(Array.isArray(raw.unlockedProfileIds) ? raw.unlockedProfileIds.map(String) : []),
    ])
  ).sort();

  const claimedPlayerLevelRewards = Array.from(
    new Set(
      Array.isArray(raw.claimedPlayerLevelRewards)
        ? raw.claimedPlayerLevelRewards.map((n) => Math.max(1, Math.floor(Number(n) || 0)))
        : []
    )
  ).sort((a, b) => a - b);

  const defaultBp = createInitialBattlePassState();
  const rawBp = (raw.battlePass || {}) as Partial<BattlePassState>;
  const rawQp =
    rawBp.questProgress && typeof rawBp.questProgress === 'object' ? rawBp.questProgress : {};
  const cleanQp: Record<string, number> = {};
  Object.keys(rawQp)
    .sort()
    .slice(0, 80)
    .forEach((k) => {
      cleanQp[k] = Math.max(0, Math.min(999999, Math.floor(Number(rawQp[k]) || 0)));
    });
  const battlePass: BattlePassState = {
    seasonId: String(rawBp.seasonId || defaultBp.seasonId),
    seasonNumber: Math.max(1, Math.floor(Number(rawBp.seasonNumber) || defaultBp.seasonNumber)),
    passXp: Math.max(0, Math.min(9999999, Math.floor(Number(rawBp.passXp) || 0))),
    isPremium: Boolean(rawBp.isPremium),
    claimedFreeLevels: Array.from(
      new Set(Array.isArray(rawBp.claimedFreeLevels) ? rawBp.claimedFreeLevels.map(Number) : [])
    )
      .filter((n) => n >= 1 && n <= 50)
      .sort((a, b) => a - b),
    claimedPremiumLevels: Array.from(
      new Set(Array.isArray(rawBp.claimedPremiumLevels) ? rawBp.claimedPremiumLevels.map(Number) : [])
    )
      .filter((n) => n >= 1 && n <= 50)
      .sort((a, b) => a - b),
    dailyKey: String(rawBp.dailyKey || defaultBp.dailyKey),
    weeklyKey: String(rawBp.weeklyKey || defaultBp.weeklyKey),
    questProgress: cleanQp,
    questClaimedIds: Array.from(
      new Set(Array.isArray(rawBp.questClaimedIds) ? rawBp.questClaimedIds.map(String) : [])
    ).sort(),
    claimHistory: Array.isArray(rawBp.claimHistory) ? rawBp.claimHistory.slice(0, 150) : [],
    archives: Array.isArray(rawBp.archives) ? rawBp.archives.slice(0, 24) : [],
  };

  const friends: FriendRecord[] = Array.isArray(raw.friends)
    ? raw.friends
        .filter((f): f is FriendRecord => Boolean(f && typeof f === 'object' && f.uid))
        .slice(0, 50)
        .map((f) => ({
          uid: String(f.uid),
          displayName: String(f.displayName || 'Oyuncu'),
          addedAtMs: Math.max(0, Math.floor(Number(f.addedAtMs) || 0)),
        }))
    : [];

  const rawSecretQuests = sanitizeSecretQuestState(raw.secretQuests);
  const sortedSecretProgress: Record<string, number> = {};
  Object.keys(rawSecretQuests.progress)
    .sort()
    .forEach((k) => {
      sortedSecretProgress[k] = rawSecretQuests.progress[k];
    });
  const secretQuests: SecretQuestProgressState = {
    progress: sortedSecretProgress,
    claimedIds: [...rawSecretQuests.claimedIds].sort(),
  };
  const dailyLogin = sanitizeDailyLoginState(raw.dailyLogin);
  const seasonLeague = sanitizeSeasonLeagueState(raw.seasonLeague, battlePass.seasonNumber);
  const winStreak = sanitizeWinStreakState(raw.winStreak);
  const trophyRoad = sanitizeTrophyRoadState(raw.trophyRoad);
  const dailyArena = sanitizeDailyArenaState(raw.dailyArena);
  const dynamicWeatherEnabled = raw.dynamicWeatherEnabled !== false;

  return {
    gameMode: raw.gameMode === 'leveled' || raw.gameMode === 'league' ? raw.gameMode : 'classic',
    difficulty:
      raw.difficulty === 'easy' || raw.difficulty === 'turbo' ? raw.difficulty : 'classic',
    bodyType: baseBodyType,
    peanutBank: Math.max(0, Math.min(9999999, Math.floor(Number(raw.peanutBank) || 0))),
    unlockedIds: sortedUnlocked,
    equipped: baseEquipped,
    unlockedNameColors: sortedNameColors,
    equippedNameColor: baseNameColor,
    leveledBodyType,
    leveledEquipped,
    leveledEquippedNameColor,
    unlockedAchievements,
    bestLeveledCleanFlightSec: Math.max(
      0,
      Math.min(999999, Math.floor(Number(raw.bestLeveledCleanFlightSec) || 0))
    ),
    upgrades: {
      magnetLevel: Math.min(5, Math.max(0, Math.floor(Number(raw.upgrades?.magnetLevel) || 0))),
      doublePeanutLevel: Math.min(
        5,
        Math.max(0, Math.floor(Number(raw.upgrades?.doublePeanutLevel) || 0))
      ),
      shieldCount: Math.min(99, Math.max(0, Math.floor(Number(raw.upgrades?.shieldCount) || 0))),
    },
    crateInventory: {
      standard: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.standard) || 0))),
      epic: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.epic) || 0))),
      mythic: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.mythic) || 0))),
      outfit: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.outfit) || 0))),
      leveled_outfit: Math.min(
        9999,
        Math.max(0, Math.floor(Number(raw.crateInventory?.leveled_outfit) || 0))
      ),
      special: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.special) || 0))),
      toon_chaos: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.toon_chaos) || 0))),
      toon_pet: Math.min(9999, Math.max(0, Math.floor(Number(raw.crateInventory?.toon_pet) || 0))),
      toon_costume: Math.min(
        9999,
        Math.max(0, Math.floor(Number(raw.crateInventory?.toon_costume) || 0))
      ),
    },
    unlockedLevel: Math.max(1, Math.min(9999, Math.floor(Number(raw.unlockedLevel) || 1))),
    completedLevels: Math.max(0, Math.min(9999, Math.floor(Number(raw.completedLevels) || 0))),
    bestLevelScore: Math.max(0, Math.min(999999, Math.floor(Number(raw.bestLevelScore) || 0))),
    playerXp: Math.max(0, Math.min(99999999, Math.floor(Number(raw.playerXp) || 0))),
    totalGamesPlayed: Math.max(0, Math.min(9999999, Math.floor(Number(raw.totalGamesPlayed) || 0))),
    totalPipesPassed: Math.max(0, Math.min(9999999, Math.floor(Number(raw.totalPipesPassed) || 0))),
    totalBossesDefeated: Math.max(0, Math.min(9999999, Math.floor(Number(raw.totalBossesDefeated) || 0))),
    claimedPlayerLevelRewards,
    profileCustomization,
    unlockedProfileIds,
    battlePass,
    friends,
    secretQuests,
    dailyLogin,
    seasonLeague,
    winStreak,
    trophyRoad,
    dailyArena,
    dynamicWeatherEnabled,
    updatedAtMs: Math.max(0, Math.floor(Number(raw.updatedAtMs) || 0)),
  };
}

export function createDefaultProfile(): SavedProfile {
  return canonicalizeProfile({
    gameMode: 'classic',
    difficulty: 'classic',
    bodyType: 'normal',
    peanutBank: 0,
    unlockedIds: DEFAULT_UNLOCKED_IDS,
    equipped: DEFAULT_EQUIPPED,
    unlockedNameColors: DEFAULT_NAME_COLORS,
    equippedNameColor: 'name_default',
    leveledBodyType: 'normal',
    leveledEquipped: DEFAULT_EQUIPPED,
    leveledEquippedNameColor: 'name_default',
    unlockedAchievements: [],
    bestLeveledCleanFlightSec: 0,
    upgrades: DEFAULT_UPGRADES,
    crateInventory: DEFAULT_CRATE_INVENTORY,
    unlockedLevel: 1,
    completedLevels: 0,
    bestLevelScore: 0,
    playerXp: 0,
    totalGamesPlayed: 0,
    totalPipesPassed: 0,
    totalBossesDefeated: 0,
    claimedPlayerLevelRewards: [],
    profileCustomization: DEFAULT_PROFILE_CUSTOMIZATION,
    unlockedProfileIds: DEFAULT_UNLOCKED_PROFILE_IDS,
    battlePass: createInitialBattlePassState(),
    friends: [],
    secretQuests: createEmptySecretQuestState(),
    dailyLogin: createDefaultDailyLoginState(),
    seasonLeague: createInitialSeasonLeagueState(),
    winStreak: createInitialWinStreakState(),
    trophyRoad: createInitialTrophyRoadState(),
    dailyArena: createDefaultDailyArenaState(),
    dynamicWeatherEnabled: true,
    updatedAtMs: 0,
  });
}

export function hasMeaningfulProfileData(parsed: unknown): parsed is Partial<SavedProfile> {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  const obj = parsed as Record<string, unknown>;
  return (
    Array.isArray(obj.unlockedIds) ||
    typeof obj.peanutBank === 'number' ||
    (obj.equipped !== null && typeof obj.equipped === 'object') ||
    typeof obj.unlockedLevel === 'number'
  );
}

export function loadProfile(storage: StorageLike | null = getDefaultStorage()): SavedProfile {
  if (!storage) return createDefaultProfile();
  let legacyCandidate: SavedProfile | null = null;

  for (let idx = 0; idx < 2; idx++) {
    const key = idx === 0 ? PROFILE_STORAGE_KEY : PROFILE_BACKUP_KEY;
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!hasMeaningfulProfileData(parsed)) continue;
      const canonical = canonicalizeProfile(parsed);
      const parsedSig = typeof (parsed as Record<string, unknown>).sig === 'string'
        ? String((parsed as Record<string, unknown>).sig)
        : '';

      if (parsedSig) {
        const expected = computeIntegritySig(JSON.stringify(canonical));
        if (parsedSig === expected) {
          // If recovered from backup because primary was corrupt/mismatched, heal primary immediately!
          if (idx === 1) {
            saveProfile(canonical, storage);
          }
          return canonical;
        }
        // Signature mismatch on primary -> try backup before considering anything else!
        if (!legacyCandidate && idx === 1) {
          legacyCandidate = canonical;
        }
        continue;
      }

      // Unsigned legacy save: preserve existing data instead of wiping!
      if (!legacyCandidate) legacyCandidate = canonical;
    } catch {
      // Try backup key if primary storage JSON is corrupt
    }
  }

  if (legacyCandidate) {
    saveProfile(legacyCandidate, storage);
    return legacyCandidate;
  }
  return createDefaultProfile();
}

export function saveProfile(
  profile: SavedProfile,
  storage: StorageLike | null = getDefaultStorage()
) {
  if (!storage) return;
  try {
    const canonical = canonicalizeProfile(profile);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    const serialized = JSON.stringify({ ...canonical, sig });
    storage.setItem(PROFILE_STORAGE_KEY, serialized);
    storage.setItem(PROFILE_BACKUP_KEY, serialized);
  } catch {
    // Ignore storage errors
  }
}

export function getPendingDirtyUid(storage: StorageLike | null = getDefaultStorage()): string {
  if (!storage) return '';
  try {
    return storage.getItem(PROFILE_DIRTY_UID_KEY) || '';
  } catch {
    return '';
  }
}

export function markProfileDirtyUid(
  uid: string | null,
  storage: StorageLike | null = getDefaultStorage()
) {
  if (!storage) return;
  try {
    if (uid) {
      storage.setItem(PROFILE_DIRTY_UID_KEY, uid);
    } else {
      storage.removeItem(PROFILE_DIRTY_UID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function canonicalizeDailyQuests(state: DailyQuestsState): DailyQuestsState {
  const sortedProgress: Record<string, number> = {};
  Object.keys(state.progress || {})
    .sort()
    .slice(0, 10)
    .forEach((k) => {
      sortedProgress[k] = Math.max(0, Math.min(99999, Math.floor(Number(state.progress[k]) || 0)));
    });
  const sortedClaimed = Array.from(new Set((state.claimedIds || []).map(String)))
    .sort()
    .slice(0, 3);
  return {
    dateKey: String(state.dateKey || getTodayDateKey()),
    progress: sortedProgress,
    claimedIds: sortedClaimed,
  };
}

export function loadDailyQuests(
  storage: StorageLike | null = getDefaultStorage(),
  todayKey = getTodayDateKey()
): DailyQuestsState {
  if (!storage) return createEmptyDailyQuestsState(todayKey);
  let unsignedFallback: DailyQuestsState | null = null;

  for (let idx = 0; idx < 2; idx++) {
    const key = idx === 0 ? DAILY_QUESTS_STORAGE_KEY : DAILY_QUESTS_BACKUP_KEY;
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.dateKey !== todayKey) continue;
      const canonical = canonicalizeDailyQuests({
        dateKey: todayKey,
        progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
        claimedIds: Array.isArray(parsed.claimedIds) ? parsed.claimedIds : [],
      });
      const expected = computeIntegritySig(JSON.stringify(canonical));
      if (parsed.sig) {
        if (parsed.sig === expected) {
          if (idx === 1) saveDailyQuests(canonical, storage);
          return canonical;
        }
        continue;
      }
      if (!unsignedFallback) unsignedFallback = canonical;
    } catch {
      // Try backup key if primary storage JSON is corrupt
    }
  }

  if (unsignedFallback) {
    saveDailyQuests(unsignedFallback, storage);
    return unsignedFallback;
  }
  return createEmptyDailyQuestsState(todayKey);
}

export function saveDailyQuests(
  state: DailyQuestsState,
  storage: StorageLike | null = getDefaultStorage()
) {
  if (!storage) return;
  try {
    const canonical = canonicalizeDailyQuests(state);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    const serialized = JSON.stringify({ ...canonical, sig });
    storage.setItem(DAILY_QUESTS_STORAGE_KEY, serialized);
    storage.setItem(DAILY_QUESTS_BACKUP_KEY, serialized);
  } catch {
    // Ignore storage errors
  }
}

export function canonicalizeSavedCharacters(raw: unknown): SavedCharacterPreset[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 12).map((item, idx) => ({
    id: String((item as Record<string, unknown>)?.id || `preset_${idx}`).slice(0, 48),
    name: String((item as Record<string, unknown>)?.name || `Kombin #${idx + 1}`).slice(0, 24),
    bodyType:
      (item as Record<string, unknown>)?.bodyType === 'slim' ||
      (item as Record<string, unknown>)?.bodyType === 'chubby'
        ? ((item as Record<string, unknown>).bodyType as BodyType)
        : 'normal',
    equipped: {
      hat: String(((item as Record<string, unknown>)?.equipped as Record<string, unknown>)?.hat || 'hat_none').slice(0, 40),
      glasses: String(((item as Record<string, unknown>)?.equipped as Record<string, unknown>)?.glasses || 'glasses_none').slice(0, 40),
      skin: String(((item as Record<string, unknown>)?.equipped as Record<string, unknown>)?.skin || 'skin_classic').slice(0, 40),
      trail: String(((item as Record<string, unknown>)?.equipped as Record<string, unknown>)?.trail || 'trail_none').slice(0, 40),
      suit: String(((item as Record<string, unknown>)?.equipped as Record<string, unknown>)?.suit || 'suit_none').slice(0, 40),
      pet: String(((item as Record<string, unknown>)?.equipped as Record<string, unknown>)?.pet || 'pet_none').slice(0, 40),
    },
    nameColorId: String((item as Record<string, unknown>)?.nameColorId || 'name_default').slice(0, 40),
    savedAtMs: Math.max(0, Math.floor(Number((item as Record<string, unknown>)?.savedAtMs) || 0)),
  }));
}

export function loadSavedCharacters(
  storage: StorageLike | null = getDefaultStorage()
): SavedCharacterPreset[] {
  if (!storage) return [];
  let unsignedFallback: SavedCharacterPreset[] | null = null;

  for (let idx = 0; idx < 2; idx++) {
    const key = idx === 0 ? SAVED_CHARACTERS_STORAGE_KEY : SAVED_CHARACTERS_BACKUP_KEY;
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const canonical = canonicalizeSavedCharacters(parsed);
        if (!unsignedFallback) unsignedFallback = canonical;
        continue;
      }
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.presets)) {
        const canonical = canonicalizeSavedCharacters(parsed.presets);
        const expected = computeIntegritySig(JSON.stringify(canonical));
        if (parsed.sig) {
          if (parsed.sig === expected) {
            if (idx === 1) persistSavedCharacters(canonical, storage);
            return canonical;
          }
          continue;
        }
        if (!unsignedFallback) unsignedFallback = canonical;
      }
    } catch {
      // Try backup key if primary JSON is corrupt
    }
  }

  if (unsignedFallback) {
    persistSavedCharacters(unsignedFallback, storage);
    return unsignedFallback;
  }
  return [];
}

export function persistSavedCharacters(
  presets: SavedCharacterPreset[],
  storage: StorageLike | null = getDefaultStorage()
) {
  if (!storage) return;
  try {
    const canonical = canonicalizeSavedCharacters(presets);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    const serialized = JSON.stringify({ presets: canonical, sig });
    storage.setItem(SAVED_CHARACTERS_STORAGE_KEY, serialized);
    storage.setItem(SAVED_CHARACTERS_BACKUP_KEY, serialized);
  } catch {
    // Ignore storage errors
  }
}

const CLOUD_LAST_SYNC_TS_PREFIX = 'ucan_fil_cloud_sync_ts_v1_';

export function getLastSyncedCloudUpdatedAtMs(
  uid: string,
  storage: StorageLike | null = getDefaultStorage()
): number {
  if (!storage || !uid) return 0;
  try {
    const raw = storage.getItem(`${CLOUD_LAST_SYNC_TS_PREFIX}${uid}`);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function setLastSyncedCloudUpdatedAtMs(
  uid: string,
  ts: number,
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage || !uid || !Number.isFinite(ts) || ts <= 0) return;
  try {
    storage.setItem(`${CLOUD_LAST_SYNC_TS_PREFIX}${uid}`, String(Math.floor(ts)));
  } catch {
    // Ignore storage errors
  }
}

export interface MergeCloudAndLocalInput {
  localProfile: SavedProfile;
  localHighScores: HighScoreMap;
  localDailyQuests: DailyQuestsState;
  localSavedCharacters: SavedCharacterPreset[];
  cloud: CloudUserProgress | null;
  existingSelf: Pick<LeaderboardEntry, 'bestScore' | 'difficulty'> | null;
  existingSelfLeveled: Pick<LeveledLeaderboardEntry, 'maxLevel' | 'bestLevelScore' | 'completedLevels'> | null;
  isSwitchingRegisteredAccount: boolean;
  isNewDeviceForAccount: boolean;
  hasPendingLocalDirty: boolean;
  lastSyncedCloudUpdatedAtMs?: number;
  forceKeepLocalChoices?: boolean;
  serverSeason: BattlePassServerSeason;
  serverNowMs: number;
  todayKey?: string;
}

export interface MergeCloudAndLocalResult {
  mergedProfile: SavedProfile;
  mergedHighScores: HighScoreMap;
  mergedDailyQuests: DailyQuestsState;
  mergedSavedCharacters: SavedCharacterPreset[];
  needsImmediateCloudPush: boolean;
}

export function mergeCloudAndLocalProgress(
  input: MergeCloudAndLocalInput
): MergeCloudAndLocalResult {
  const {
    localProfile,
    localHighScores,
    localDailyQuests,
    localSavedCharacters,
    cloud,
    existingSelf,
    existingSelfLeveled,
    isSwitchingRegisteredAccount,
    isNewDeviceForAccount,
    hasPendingLocalDirty,
    lastSyncedCloudUpdatedAtMs = 0,
    forceKeepLocalChoices = false,
    serverSeason,
    serverNowMs,
    todayKey = getTodayDateKey(),
  } = input;

  const baseScores: HighScoreMap = isSwitchingRegisteredAccount
    ? { easy: 0, classic: 0, turbo: 0 }
    : canonicalizeHighScores(localHighScores);

  const mergedHighScores: HighScoreMap = {
    easy: Math.max(baseScores.easy, cloud?.bestEasy ?? 0),
    classic: Math.max(baseScores.classic, cloud?.bestClassic ?? 0),
    turbo: Math.max(baseScores.turbo, cloud?.bestTurbo ?? 0),
  };
  if (existingSelf && existingSelf.bestScore > mergedHighScores[existingSelf.difficulty]) {
    mergedHighScores[existingSelf.difficulty] = existingSelf.bestScore;
  }

  const baseUnlockedLvl = isSwitchingRegisteredAccount ? 1 : localProfile.unlockedLevel;
  const baseCompletedLvls = isSwitchingRegisteredAccount ? 0 : localProfile.completedLevels;
  const baseBestLvlScore = isSwitchingRegisteredAccount ? 0 : localProfile.bestLevelScore;

  const nextUnlockedLvl = Math.max(
    baseUnlockedLvl,
    cloud?.unlockedLevel ?? 1,
    existingSelfLeveled?.maxLevel ?? 1
  );
  const nextCompletedLvls = Math.max(
    baseCompletedLvls,
    cloud?.completedLevels ?? 0,
    existingSelfLeveled?.completedLevels ?? 0
  );
  const nextBestLvlScore = Math.max(
    baseBestLvlScore,
    cloud?.bestLevelScore ?? 0,
    existingSelfLeveled?.bestLevelScore ?? 0
  );

  if (!cloud) {
    const cleanOrLocal = isSwitchingRegisteredAccount
      ? {
          ...createDefaultProfile(),
          battlePass: createInitialBattlePassState(serverSeason.seasonNumber),
        }
      : canonicalizeProfile(localProfile);

    const nextBp = rolloverBattlePassToSeason(cleanOrLocal.battlePass, serverSeason, serverNowMs);
    const nextDailyQuests = isSwitchingRegisteredAccount
      ? createEmptyDailyQuestsState(todayKey)
      : localDailyQuests.dateKey === todayKey
        ? canonicalizeDailyQuests(localDailyQuests)
        : createEmptyDailyQuestsState(todayKey);
    const nextSavedChars = isSwitchingRegisteredAccount ? [] : localSavedCharacters.slice(0, 12);

    return {
      mergedProfile: canonicalizeProfile({
        ...cleanOrLocal,
        unlockedLevel: nextUnlockedLvl,
        completedLevels: nextCompletedLvls,
        bestLevelScore: nextBestLvlScore,
        battlePass: nextBp,
      }),
      mergedHighScores,
      mergedDailyQuests: nextDailyQuests,
      mergedSavedCharacters: nextSavedChars,
      needsImmediateCloudPush: true,
    };
  }

  const localUpdated = localProfile.updatedAtMs || 0;
  const localIsEmpty =
    localUpdated === 0 &&
    localProfile.peanutBank === 0 &&
    localProfile.unlockedIds.length <= DEFAULT_UNLOCKED_IDS.length;
  const cloudUpdatedSinceLastSync =
    cloud.updatedAtMs !== undefined &&
    lastSyncedCloudUpdatedAtMs > 0 &&
    cloud.updatedAtMs > lastSyncedCloudUpdatedAtMs + 3000;
  const cloudIsNewer =
    cloudUpdatedSinceLastSync ||
    (cloud.updatedAtMs !== undefined && cloud.updatedAtMs > localUpdated + 10000);
  const shouldAdoptCloudEquipped =
    !forceKeepLocalChoices &&
    (isSwitchingRegisteredAccount ||
      (!hasPendingLocalDirty && (isNewDeviceForAccount || localIsEmpty || cloudIsNewer)));

  const localUnlocked = isSwitchingRegisteredAccount ? [] : localProfile.unlockedIds;
  const localNameColors = isSwitchingRegisteredAccount ? [] : localProfile.unlockedNameColors;

  const mergedUnlocked = Array.from(
    new Set([...DEFAULT_UNLOCKED_IDS, ...localUnlocked, ...cloud.unlockedIds])
  ).sort();
  const mergedNameColors = Array.from(
    new Set([...DEFAULT_NAME_COLORS, ...localNameColors, ...(cloud.unlockedNameColors || [])])
  ).sort();

  const nextBank = forceKeepLocalChoices
    ? localProfile.peanutBank
    : isSwitchingRegisteredAccount ||
        (!hasPendingLocalDirty &&
          (isNewDeviceForAccount ||
            localIsEmpty ||
            (cloudUpdatedSinceLastSync && (cloud.updatedAtMs ?? 0) > localUpdated + 2000)))
      ? cloud.peanutBank
      : Math.max(localProfile.peanutBank, cloud.peanutBank);
  const nextUpgrades: UpgradesState = isSwitchingRegisteredAccount
    ? cloud.upgrades
    : {
        magnetLevel: Math.max(localProfile.upgrades.magnetLevel, cloud.upgrades.magnetLevel),
        doublePeanutLevel: Math.max(
          localProfile.upgrades.doublePeanutLevel,
          cloud.upgrades.doublePeanutLevel
        ),
        shieldCount: Math.max(localProfile.upgrades.shieldCount, cloud.upgrades.shieldCount),
      };

  const nextCrates: CrateInventoryState = cloud.crateInventory
    ? isSwitchingRegisteredAccount
      ? cloud.crateInventory
      : {
          standard: Math.max(
            localProfile.crateInventory.standard,
            cloud.crateInventory.standard
          ),
          epic: Math.max(localProfile.crateInventory.epic, cloud.crateInventory.epic),
          mythic: Math.max(localProfile.crateInventory.mythic, cloud.crateInventory.mythic),
          outfit: Math.max(
            localProfile.crateInventory.outfit || 0,
            cloud.crateInventory.outfit || 0
          ),
          leveled_outfit: Math.max(
            localProfile.crateInventory.leveled_outfit || 0,
            cloud.crateInventory.leveled_outfit || 0
          ),
          special: Math.max(
            localProfile.crateInventory.special || 0,
            cloud.crateInventory.special || 0
          ),
          toon_chaos: Math.max(
            localProfile.crateInventory.toon_chaos || 0,
            cloud.crateInventory.toon_chaos || 0
          ),
          toon_pet: Math.max(
            localProfile.crateInventory.toon_pet || 0,
            cloud.crateInventory.toon_pet || 0
          ),
          toon_costume: Math.max(
            localProfile.crateInventory.toon_costume || 0,
            cloud.crateInventory.toon_costume || 0
          ),
        }
    : isSwitchingRegisteredAccount
      ? { ...DEFAULT_CRATE_INVENTORY }
      : localProfile.crateInventory;

  const localAch = isSwitchingRegisteredAccount ? [] : localProfile.unlockedAchievements;
  const mergedAchievements = Array.from(
    new Set([...localAch, ...(cloud.unlockedAchievements || [])])
  )
    .slice(0, 120)
    .sort();
  const nextCleanFlight = isSwitchingRegisteredAccount
    ? cloud.bestLeveledCleanFlightSec || 0
    : Math.max(localProfile.bestLeveledCleanFlightSec, cloud.bestLeveledCleanFlightSec || 0);

  const nextPlayerXp = isSwitchingRegisteredAccount
    ? cloud.playerXp || 0
    : Math.max(localProfile.playerXp, cloud.playerXp || 0);
  const nextTotalGames = isSwitchingRegisteredAccount
    ? cloud.totalGamesPlayed || 0
    : Math.max(localProfile.totalGamesPlayed, cloud.totalGamesPlayed || 0);
  const nextTotalPipes = isSwitchingRegisteredAccount
    ? cloud.totalPipesPassed || 0
    : Math.max(localProfile.totalPipesPassed, cloud.totalPipesPassed || 0);
  const nextTotalBosses = isSwitchingRegisteredAccount
    ? cloud.totalBossesDefeated || 0
    : Math.max(localProfile.totalBossesDefeated, cloud.totalBossesDefeated || 0);

  const nextClaimedLvlRewards = Array.from(
    new Set([
      ...(isSwitchingRegisteredAccount ? [] : localProfile.claimedPlayerLevelRewards),
      ...(cloud.claimedPlayerLevelRewards || []),
    ])
  ).sort((a, b) => a - b);

  const nextUnlockedProfileIds = Array.from(
    new Set([
      ...DEFAULT_UNLOCKED_PROFILE_IDS,
      ...(isSwitchingRegisteredAccount ? [] : localProfile.unlockedProfileIds),
      ...(cloud.unlockedProfileIds || []),
    ])
  ).sort();

  const localBp = isSwitchingRegisteredAccount
    ? createInitialBattlePassState(serverSeason.seasonNumber)
    : localProfile.battlePass;
  const cloudBp = cloud.battlePass || createInitialBattlePassState(serverSeason.seasonNumber);
  const sameBpSeason = localBp.seasonNumber === cloudBp.seasonNumber;
  const mergedBpRaw: BattlePassState =
    cloudBp.seasonNumber > localBp.seasonNumber
      ? cloudBp
      : !sameBpSeason
        ? localBp
        : {
            ...cloudBp,
            passXp: Math.max(localBp.passXp, cloudBp.passXp),
            isPremium: Boolean(localBp.isPremium || cloudBp.isPremium),
            claimedFreeLevels: Array.from(
              new Set([...localBp.claimedFreeLevels, ...cloudBp.claimedFreeLevels])
            ).sort((a, b) => a - b),
            claimedPremiumLevels: Array.from(
              new Set([...localBp.claimedPremiumLevels, ...cloudBp.claimedPremiumLevels])
            ).sort((a, b) => a - b),
            questClaimedIds: Array.from(
              new Set([...localBp.questClaimedIds, ...cloudBp.questClaimedIds])
            ).sort(),
            questProgress: (() => {
              const qp: Record<string, number> = { ...localBp.questProgress };
              Object.entries(cloudBp.questProgress || {}).forEach(([k, v]) => {
                qp[k] = Math.max(qp[k] || 0, v);
              });
              return qp;
            })(),
            claimHistory:
              (cloudBp.claimHistory?.length || 0) >= (localBp.claimHistory?.length || 0)
                ? cloudBp.claimHistory
                : localBp.claimHistory,
            archives:
              (cloudBp.archives?.length || 0) >= (localBp.archives?.length || 0)
                ? cloudBp.archives
                : localBp.archives,
          };
  const nextBattlePass = rolloverBattlePassToSeason(mergedBpRaw, serverSeason, serverNowMs);

  const friendMap = new Map<string, FriendRecord>();
  if (!isSwitchingRegisteredAccount) {
    localProfile.friends.forEach((f) => friendMap.set(f.uid, f));
  }
  (cloud.friends || []).forEach((f) => {
    if (!friendMap.has(f.uid)) friendMap.set(f.uid, f);
  });
  const nextFriends = Array.from(friendMap.values()).slice(0, 50);

  const baseDaily: DailyQuestsState =
    !isSwitchingRegisteredAccount && localDailyQuests.dateKey === todayKey
      ? localDailyQuests
      : createEmptyDailyQuestsState(todayKey);
  const mergedDailyProgress: Record<string, number> = { ...baseDaily.progress };
  if (cloud.dailyQuestsDate === todayKey && cloud.dailyQuestsProgress) {
    Object.entries(cloud.dailyQuestsProgress).forEach(([k, v]) => {
      mergedDailyProgress[k] = Math.max(mergedDailyProgress[k] || 0, v);
    });
  }
  const mergedDailyClaimed = Array.from(
    new Set([
      ...baseDaily.claimedIds,
      ...(cloud.dailyQuestsDate === todayKey ? cloud.dailyQuestsClaimed || [] : []),
    ])
  ).slice(0, 3);
  const mergedDailyQuests = canonicalizeDailyQuests({
    dateKey: todayKey,
    progress: mergedDailyProgress,
    claimedIds: mergedDailyClaimed,
  });

  const mergedSavedCharacters = (() => {
    if (!Array.isArray(cloud.savedCharacters)) {
      return isSwitchingRegisteredAccount ? [] : localSavedCharacters.slice(0, 12);
    }
    if (isSwitchingRegisteredAccount) {
      return canonicalizeSavedCharacters(cloud.savedCharacters);
    }
    const byId = new Map<string, SavedCharacterPreset>();
    for (const cp of canonicalizeSavedCharacters(cloud.savedCharacters)) {
      byId.set(cp.id, cp);
    }
    for (const p of localSavedCharacters) {
      if (!byId.has(p.id)) byId.set(p.id, p);
    }
    return Array.from(byId.values()).slice(0, 12);
  })();

  const safeCloudEquipped: EquippedCosmetics = COSMETIC_BY_ID[cloud.equipped.suit]?.leveledOnly
    ? { ...cloud.equipped, suit: 'suit_none' }
    : cloud.equipped;

  const chosenBodyType = shouldAdoptCloudEquipped ? cloud.bodyType : localProfile.bodyType;
  const chosenEquipped = shouldAdoptCloudEquipped ? safeCloudEquipped : localProfile.equipped;
  const chosenGameMode = shouldAdoptCloudEquipped
    ? cloud.preferredGameMode || localProfile.gameMode
    : localProfile.gameMode;
  const chosenDifficulty = shouldAdoptCloudEquipped
    ? cloud.preferredDifficulty || localProfile.difficulty
    : localProfile.difficulty;
  const chosenNameColor = shouldAdoptCloudEquipped
    ? cloud.equippedNameColor || localProfile.equippedNameColor
    : localProfile.equippedNameColor;
  const chosenLeveledBodyType = shouldAdoptCloudEquipped
    ? cloud.leveledBodyType || cloud.bodyType
    : localProfile.leveledBodyType;
  const chosenLeveledEquipped = shouldAdoptCloudEquipped
    ? cloud.leveledEquipped || { ...safeCloudEquipped, suit: 'suit_none' }
    : localProfile.leveledEquipped;
  const chosenLeveledNameColor = shouldAdoptCloudEquipped
    ? cloud.leveledEquippedNameColor || cloud.equippedNameColor || 'name_default'
    : localProfile.leveledEquippedNameColor;
  const chosenProfileCustomization = shouldAdoptCloudEquipped
    ? cloud.profileCustomization || localProfile.profileCustomization
    : localProfile.profileCustomization;
  const nextUpdatedAtMs = shouldAdoptCloudEquipped
    ? Math.max(serverNowMs, cloud.updatedAtMs ?? 0)
    : Math.max(localUpdated, cloud.updatedAtMs ?? 0);

  const cloudCrates = cloud.crateInventory;
  const cratesContributed =
    !cloudCrates ||
    nextCrates.standard > (cloudCrates.standard || 0) ||
    nextCrates.epic > (cloudCrates.epic || 0) ||
    nextCrates.mythic > (cloudCrates.mythic || 0) ||
    (nextCrates.outfit || 0) > (cloudCrates.outfit || 0) ||
    (nextCrates.leveled_outfit || 0) > (cloudCrates.leveled_outfit || 0) ||
    (nextCrates.special || 0) > (cloudCrates.special || 0) ||
    (nextCrates.toon_chaos || 0) > (cloudCrates.toon_chaos || 0) ||
    (nextCrates.toon_pet || 0) > (cloudCrates.toon_pet || 0) ||
    (nextCrates.toon_costume || 0) > (cloudCrates.toon_costume || 0);
  const upgradesContributed =
    nextUpgrades.magnetLevel > cloud.upgrades.magnetLevel ||
    nextUpgrades.doublePeanutLevel > cloud.upgrades.doublePeanutLevel ||
    nextUpgrades.shieldCount > cloud.upgrades.shieldCount;
  const scoresContributed =
    mergedHighScores.easy > (cloud.bestEasy ?? 0) ||
    mergedHighScores.classic > (cloud.bestClassic ?? 0) ||
    mergedHighScores.turbo > (cloud.bestTurbo ?? 0) ||
    nextBestLvlScore > (cloud.bestLevelScore ?? 0);
  const statsContributed =
    nextTotalGames > (cloud.totalGamesPlayed ?? 0) ||
    nextTotalPipes > (cloud.totalPipesPassed ?? 0) ||
    nextTotalBosses > (cloud.totalBossesDefeated ?? 0);
  const bpContributed =
    nextBattlePass.passXp > (cloud.battlePass?.passXp || 0) ||
    (nextBattlePass.isPremium && !cloud.battlePass?.isPremium) ||
    nextBattlePass.claimedFreeLevels.length > (cloud.battlePass?.claimedFreeLevels?.length || 0) ||
    nextBattlePass.claimedPremiumLevels.length > (cloud.battlePass?.claimedPremiumLevels?.length || 0) ||
    nextBattlePass.questClaimedIds.length > (cloud.battlePass?.questClaimedIds?.length || 0) ||
    Object.entries(nextBattlePass.questProgress || {}).some(
      ([k, v]) => v > (cloud.battlePass?.questProgress?.[k] || 0)
    );
  const questsContributed =
    mergedDailyQuests.claimedIds.length >
      (cloud.dailyQuestsDate === todayKey ? cloud.dailyQuestsClaimed?.length || 0 : 0) ||
    Object.entries(mergedDailyQuests.progress).some(
      ([k, v]) =>
        v > (cloud.dailyQuestsDate === todayKey ? cloud.dailyQuestsProgress?.[k] || 0 : 0)
    );

  const localSecret = isSwitchingRegisteredAccount
    ? createEmptySecretQuestState()
    : sanitizeSecretQuestState(localProfile.secretQuests);
  const cloudSecret = sanitizeSecretQuestState(cloud.secretQuests);
  const mergedSecretProgress: Record<string, number> = { ...localSecret.progress };
  Object.entries(cloudSecret.progress).forEach(([k, v]) => {
    mergedSecretProgress[k] = Math.max(mergedSecretProgress[k] || 0, v);
  });
  const mergedSecretClaimed = Array.from(
    new Set([...localSecret.claimedIds, ...cloudSecret.claimedIds])
  ).sort();
  const nextSecretQuests: SecretQuestProgressState = {
    progress: mergedSecretProgress,
    claimedIds: mergedSecretClaimed,
  };

  const localDailyLogin = isSwitchingRegisteredAccount
    ? createDefaultDailyLoginState()
    : sanitizeDailyLoginState(localProfile.dailyLogin);
  const cloudDailyLogin = sanitizeDailyLoginState(cloud.dailyLogin);
  const nextDailyLogin: DailyLoginState = (() => {
    if (isSwitchingRegisteredAccount) return cloudDailyLogin;
    if (localDailyLogin.lastClaimDateKey === cloudDailyLogin.lastClaimDateKey) {
      return {
        lastClaimDateKey: localDailyLogin.lastClaimDateKey,
        streak: Math.max(localDailyLogin.streak, cloudDailyLogin.streak),
        totalDaysClaimed: Math.max(
          localDailyLogin.totalDaysClaimed,
          cloudDailyLogin.totalDaysClaimed
        ),
        cycleDay: Math.max(localDailyLogin.cycleDay, cloudDailyLogin.cycleDay),
      };
    }
    if (
      localDailyLogin.lastClaimDateKey > cloudDailyLogin.lastClaimDateKey ||
      (localDailyLogin.totalDaysClaimed > cloudDailyLogin.totalDaysClaimed &&
        !cloudDailyLogin.lastClaimDateKey)
    ) {
      return {
        ...localDailyLogin,
        totalDaysClaimed: Math.max(
          localDailyLogin.totalDaysClaimed,
          cloudDailyLogin.totalDaysClaimed
        ),
      };
    }
    return {
      ...cloudDailyLogin,
      totalDaysClaimed: Math.max(
        localDailyLogin.totalDaysClaimed,
        cloudDailyLogin.totalDaysClaimed
      ),
    };
  })();

  const localLeague = isSwitchingRegisteredAccount
    ? createInitialSeasonLeagueState(serverSeason.seasonNumber)
    : sanitizeSeasonLeagueState(localProfile.seasonLeague, serverSeason.seasonNumber);
  const cloudLeague = sanitizeSeasonLeagueState(cloud.seasonLeague, serverSeason.seasonNumber);
  const mergedLeagueRaw: SeasonLeagueState = (() => {
    if (isSwitchingRegisteredAccount) return cloudLeague;
    if (cloudLeague.seasonNumber > localLeague.seasonNumber) return cloudLeague;
    if (localLeague.seasonNumber > cloudLeague.seasonNumber) return localLeague;
    const useCloudPoints =
      cloudLeague.matchesPlayed > localLeague.matchesPlayed ||
      (cloudLeague.matchesPlayed === localLeague.matchesPlayed && shouldAdoptCloudEquipped);
    const mergedPeakPoints = Math.max(localLeague.peakPoints, cloudLeague.peakPoints);
    return sanitizeSeasonLeagueState(
      {
        seasonNumber: localLeague.seasonNumber,
        leaguePoints: useCloudPoints ? cloudLeague.leaguePoints : localLeague.leaguePoints,
        peakPoints: mergedPeakPoints,
        highestLeagueReached:
          cloudLeague.peakPoints >= localLeague.peakPoints
            ? cloudLeague.highestLeagueReached
            : localLeague.highestLeagueReached,
        matchesPlayed: Math.max(localLeague.matchesPlayed, cloudLeague.matchesPlayed),
        claimedTiers: Array.from(
          new Set([...localLeague.claimedTiers, ...cloudLeague.claimedTiers])
        ),
        archives:
          cloudLeague.archives.length >= localLeague.archives.length
            ? cloudLeague.archives
            : localLeague.archives,
      },
      serverSeason.seasonNumber
    );
  })();
  const nextSeasonLeague = rolloverSeasonLeagueState(
    mergedLeagueRaw,
    serverSeason.seasonNumber,
    serverNowMs
  );

  const localStreak = isSwitchingRegisteredAccount
    ? createInitialWinStreakState()
    : sanitizeWinStreakState(localProfile.winStreak);
  const cloudStreak = sanitizeWinStreakState(cloud.winStreak);
  const nextWinStreak: WinStreakState = (() => {
    if (isSwitchingRegisteredAccount) return cloudStreak;
    const useCloudCurrent =
      cloudStreak.lastRunAtMs > localStreak.lastRunAtMs ||
      (cloudStreak.lastRunAtMs === localStreak.lastRunAtMs && shouldAdoptCloudEquipped);
    const bestStreak = Math.max(
      localStreak.bestStreak,
      cloudStreak.bestStreak,
      localStreak.currentStreak,
      cloudStreak.currentStreak
    );
    return sanitizeWinStreakState({
      currentStreak: useCloudCurrent ? cloudStreak.currentStreak : localStreak.currentStreak,
      bestStreak,
      totalWins: Math.max(localStreak.totalWins, cloudStreak.totalWins),
      totalLosses: Math.max(localStreak.totalLosses, cloudStreak.totalLosses),
      lastRunAtMs: Math.max(localStreak.lastRunAtMs, cloudStreak.lastRunAtMs),
      lastRunOutcome: useCloudCurrent ? cloudStreak.lastRunOutcome : localStreak.lastRunOutcome,
      claimedMilestones: Array.from(
        new Set([...localStreak.claimedMilestones, ...cloudStreak.claimedMilestones])
      ).sort((a, b) => a - b),
    });
  })();

  const localTrophyRoad = isSwitchingRegisteredAccount
    ? createInitialTrophyRoadState()
    : sanitizeTrophyRoadState(localProfile.trophyRoad);
  const cloudTrophyRoad = sanitizeTrophyRoadState(cloud.trophyRoad);
  const nextTrophyRoad: TrophyRoadState = isSwitchingRegisteredAccount
    ? cloudTrophyRoad
    : sanitizeTrophyRoadState({
        trophies: Math.max(localTrophyRoad.trophies, cloudTrophyRoad.trophies),
        highestRunScore: Math.max(
          localTrophyRoad.highestRunScore,
          cloudTrophyRoad.highestRunScore
        ),
        claimedNodes: Array.from(
          new Set([...localTrophyRoad.claimedNodes, ...cloudTrophyRoad.claimedNodes])
        ).sort((a, b) => a - b),
      });

  const localArena = isSwitchingRegisteredAccount
    ? createDefaultDailyArenaState(todayKey)
    : sanitizeDailyArenaState(localProfile.dailyArena, todayKey);
  const cloudArena = sanitizeDailyArenaState(cloud.dailyArena, todayKey);
  const nextDailyArena: DailyArenaState = isSwitchingRegisteredAccount
    ? cloudArena
    : sanitizeDailyArenaState(
        {
          dateKey: todayKey,
          bestTimeAttackScore: Math.max(
            localArena.bestTimeAttackScore,
            cloudArena.bestTimeAttackScore
          ),
          claimedTimeAttackTiers: Array.from(
            new Set([
              ...localArena.claimedTimeAttackTiers,
              ...cloudArena.claimedTimeAttackTiers,
            ])
          ).sort((a, b) => a - b),
          dailyBossDefeated: Boolean(
            localArena.dailyBossDefeated || cloudArena.dailyBossDefeated
          ),
          bestBossClearMs:
            localArena.bestBossClearMs > 0 && cloudArena.bestBossClearMs > 0
              ? Math.min(localArena.bestBossClearMs, cloudArena.bestBossClearMs)
              : Math.max(localArena.bestBossClearMs, cloudArena.bestBossClearMs),
          totalBossWins: Math.max(localArena.totalBossWins, cloudArena.totalBossWins),
          totalTimeAttackRuns: Math.max(
            localArena.totalTimeAttackRuns,
            cloudArena.totalTimeAttackRuns
          ),
        },
        todayKey
      );
  const nextDynamicWeatherEnabled = shouldAdoptCloudEquipped
    ? cloud.dynamicWeatherEnabled !== false
    : localProfile.dynamicWeatherEnabled !== false;

  const dailyArenaContributed =
    !cloud.dailyArena ||
    nextDailyArena.bestTimeAttackScore > cloudArena.bestTimeAttackScore ||
    nextDailyArena.claimedTimeAttackTiers.length > cloudArena.claimedTimeAttackTiers.length ||
    (nextDailyArena.dailyBossDefeated && !cloudArena.dailyBossDefeated) ||
    nextDailyArena.totalBossWins > cloudArena.totalBossWins ||
    nextDailyArena.totalTimeAttackRuns > cloudArena.totalTimeAttackRuns;

  const secretQuestsContributed =
    nextSecretQuests.claimedIds.length > cloudSecret.claimedIds.length ||
    Object.entries(nextSecretQuests.progress).some(
      ([k, v]) => v > (cloudSecret.progress[k] || 0)
    );
  const dailyLoginContributed =
    nextDailyLogin.totalDaysClaimed > cloudDailyLogin.totalDaysClaimed ||
    nextDailyLogin.lastClaimDateKey > cloudDailyLogin.lastClaimDateKey;
  const competitiveContributed =
    !cloud.seasonLeague ||
    !cloud.winStreak ||
    !cloud.trophyRoad ||
    nextSeasonLeague.matchesPlayed > cloudLeague.matchesPlayed ||
    nextSeasonLeague.claimedTiers.length > cloudLeague.claimedTiers.length ||
    nextWinStreak.totalWins > cloudStreak.totalWins ||
    nextWinStreak.totalLosses > cloudStreak.totalLosses ||
    nextWinStreak.bestStreak > cloudStreak.bestStreak ||
    nextWinStreak.claimedMilestones.length > cloudStreak.claimedMilestones.length ||
    nextTrophyRoad.trophies > cloudTrophyRoad.trophies ||
    nextTrophyRoad.claimedNodes.length > cloudTrophyRoad.claimedNodes.length;

  const needsImmediateCloudPush = Boolean(
    forceKeepLocalChoices ||
      hasPendingLocalDirty ||
      mergedUnlocked.length > cloud.unlockedIds.length ||
      mergedNameColors.length > (cloud.unlockedNameColors?.length || 0) ||
      nextUnlockedProfileIds.length > (cloud.unlockedProfileIds?.length || 0) ||
      mergedAchievements.length > (cloud.unlockedAchievements?.length || 0) ||
      nextClaimedLvlRewards.length > (cloud.claimedPlayerLevelRewards?.length || 0) ||
      nextFriends.length > (cloud.friends?.length || 0) ||
      nextBank > cloud.peanutBank ||
      nextPlayerXp > (cloud.playerXp || 0) ||
      nextUnlockedLvl > (cloud.unlockedLevel || 1) ||
      nextCompletedLvls > (cloud.completedLevels || 0) ||
      mergedSavedCharacters.length > (cloud.savedCharacters?.length || 0) ||
      cratesContributed ||
      upgradesContributed ||
      scoresContributed ||
      statsContributed ||
      bpContributed ||
      questsContributed ||
      secretQuestsContributed ||
      dailyLoginContributed ||
      competitiveContributed ||
      dailyArenaContributed
  );

  const mergedProfile = canonicalizeProfile({
    gameMode: chosenGameMode,
    difficulty: chosenDifficulty,
    bodyType: chosenBodyType,
    peanutBank: nextBank,
    unlockedIds: mergedUnlocked,
    equipped: chosenEquipped,
    unlockedNameColors: mergedNameColors,
    equippedNameColor: chosenNameColor,
    leveledBodyType: chosenLeveledBodyType,
    leveledEquipped: chosenLeveledEquipped,
    leveledEquippedNameColor: chosenLeveledNameColor,
    unlockedAchievements: mergedAchievements,
    bestLeveledCleanFlightSec: nextCleanFlight,
    upgrades: nextUpgrades,
    crateInventory: nextCrates,
    unlockedLevel: nextUnlockedLvl,
    completedLevels: nextCompletedLvls,
    bestLevelScore: nextBestLvlScore,
    playerXp: nextPlayerXp,
    totalGamesPlayed: nextTotalGames,
    totalPipesPassed: nextTotalPipes,
    totalBossesDefeated: nextTotalBosses,
    claimedPlayerLevelRewards: nextClaimedLvlRewards,
    profileCustomization: chosenProfileCustomization,
    unlockedProfileIds: nextUnlockedProfileIds,
    battlePass: nextBattlePass,
    friends: nextFriends,
    secretQuests: nextSecretQuests,
    dailyLogin: nextDailyLogin,
    seasonLeague: nextSeasonLeague,
    winStreak: nextWinStreak,
    trophyRoad: nextTrophyRoad,
    dailyArena: nextDailyArena,
    dynamicWeatherEnabled: nextDynamicWeatherEnabled,
    updatedAtMs: nextUpdatedAtMs,
  });

  return {
    mergedProfile,
    mergedHighScores,
    mergedDailyQuests,
    mergedSavedCharacters,
    needsImmediateCloudPush,
  };
}

export function flushAllLocalSaveSnapshots(
  snapshot: {
    profile: SavedProfile;
    highScores: HighScoreMap;
    dailyQuests: DailyQuestsState;
    savedCharacters: SavedCharacterPreset[];
  },
  storage: StorageLike | null = getDefaultStorage()
) {
  saveProfile(snapshot.profile, storage);
  saveHighScores(snapshot.highScores, storage);
  saveDailyQuests(snapshot.dailyQuests, storage);
  persistSavedCharacters(snapshot.savedCharacters, storage);
}
