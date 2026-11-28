import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Ban,
  Bookmark,
  Box,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Flag,
  Flame,
  Lock,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Package,
  Pause,
  Play,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  ShoppingBag,
  Sparkles,
  Tag,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  COSMETIC_BY_ID,
  COSMETIC_CATALOG,
  DEFAULT_COSMETIC_BY_CATEGORY,
  getCosmeticOwnershipSummary,
  getCosmeticSellPrice,
} from '../data/cosmetics';
import {
  CRATE_TIER_CONFIGS,
  DEFAULT_CRATE_INVENTORY,
  getTotalCrateCount,
} from '../data/crates';
import {
  BATTLE_PASS_PREMIUM_COST,
  FREE_PASS_REWARDS,
  PREMIUM_PASS_REWARDS,
  createDefaultServerSeason,
  createInitialBattlePassState,
  getAllActivePassQuests,
  getBattlePassLevelProgress,
  getServerDateKey,
  getServerWeekKey,
  rolloverBattlePassToSeason,
} from '../data/battlePass';
import { getChapterInfo, getLevelConfig } from '../data/levels';
import { NAME_COLOR_CATALOG, NameColorDefinition } from '../data/nameColors';
import {
  DEFAULT_PROFILE_CUSTOMIZATION,
  DEFAULT_UNLOCKED_PROFILE_IDS,
  PLAYER_LEVEL_MILESTONE_REWARDS,
  PROFILE_ITEMS,
  PROFILE_ITEM_BY_ID,
  getPlayerLevelProgress,
} from '../data/profileCustomization';
import {
  RENAME_PEANUT_COST,
  advanceServerSeasonForTest,
  banIpManually,
  banPlayerByUidAndIp,
  checkIfBanned,
  cleanupDuplicateCreatorLeaderboardEntries,
  deleteLeaderboardEntry,
  deleteLeveledLeaderboardEntry,
  fetchClientIp,
  fetchSelfLeaderboardEntry,
  fetchSelfLeveledLeaderboardEntry,
  fetchCloudUserProgress,
  isUserCreator,
  saveCloudUserProgress,
  saveUserPrivateIp,
  signInAsGuest,
  signOutUser,
  submitLeaderboardScore,
  submitLeveledLeaderboardScore,
  subscribeAuthState,
  subscribeBannedLists,
  subscribeLeaderboard,
  subscribeLeveledLeaderboard,
  syncBattlePassServerSeason,
  unbanIp,
  unbanUid,
} from '../firebase';
import AuthModal from './AuthModal';
import BattlePassModal from './BattlePassModal';
import CreatorPanelModal from './CreatorPanelModal';
import {
  ACHIEVEMENT_BY_ID,
  LEVELED_ACHIEVEMENTS,
  MEDAL_TIER_STYLES,
} from '../data/achievements';
import {
  AchievementDefinition,
  BODY_TYPE_CONFIGS,
  BannedIpRecord,
  BannedUidRecord,
  BattlePassClaimRecord,
  BattlePassQuestDefinition,
  BattlePassReward,
  BattlePassServerSeason,
  BattlePassState,
  BodyType,
  BossArchetype,
  BossProjectile,
  BossState,
  Cloud,
  CosmeticCrate,
  CosmeticItem,
  CrateInventoryState,
  CrateTier,
  DIFFICULTY_CONFIGS,
  Difficulty,
  ELEPHANT_RADIUS,
  ElephantState,
  EquippedCosmetics,
  FinishGate,
  FloatingText,
  FriendRecord,
  GAME_MODE_CONFIGS,
  GROUND_HEIGHT,
  GameMode,
  GameState,
  GameUser,
  LeaderboardEntry,
  LeveledLeaderboardEntry,
  Particle,
  PeanutBonus,
  PipePair,
  PlayerBolt,
  ProfileCustomizationItem,
  ProfileCustomizationState,
  ProfileItemCategory,
  SavedCharacterPreset,
  UpgradesState,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../types/game';
import {
  DailyQuestDefinition,
  DailyQuestsState,
  createEmptyDailyQuestsState,
  getDailyQuestsForDate,
  getTodayDateKey,
} from '../data/dailyQuests';
import { getBiomeTheme, renderGameScene } from '../utils/renderer';
import { AudioSettings, soundEngine } from '../utils/sound';
import AchievementsModal from './AchievementsModal';
import { ChapterIslandsModal, ChapterIslandsStrip } from './ChapterIslandsMenu';
import DailyQuestsModal from './DailyQuestsModal';
import CosmeticSellModal from './CosmeticSellModal';
import GuestNameModal from './GuestNameModal';
import LeaderboardModal from './LeaderboardModal';
import PlayerProfileModal, { InspectablePlayerProfile } from './PlayerProfileModal';
import ProfileFrameAvatar from './ProfileFrameAvatar';
import RareDropExplosionModal from './RareDropExplosionModal';
import SavedCharactersModal from './SavedCharactersModal';
import SettingsModal, { GraphicsQuality } from './SettingsModal';
import ShopModal, { CrateSpinPayload, ShopTab } from './ShopModal';
import StyledPlayerName from './StyledPlayerName';

const HIGH_SCORE_STORAGE_KEY = 'ucan_fil_high_scores_v1';
const PROFILE_STORAGE_KEY = 'ucan_fil_profile_v2';
const PROFILE_BACKUP_KEY = 'ucan_fil_profile_backup_v2';
const PROFILE_OWNER_UID_KEY = 'ucan_fil_profile_owner_uid_v1';
const PROFILE_DIRTY_UID_KEY = 'ucan_fil_profile_dirty_uid_v1';
const DAILY_QUESTS_STORAGE_KEY = 'ucan_fil_daily_quests_v1';
const SAVED_CHARACTERS_STORAGE_KEY = 'ucan_fil_saved_characters_v1';
const GRAPHICS_QUALITY_KEY = 'ucan_fil_graphics_quality_v1';
const GUEST_NAME_CHOSEN_KEY = 'ucan_fil_guest_name_chosen_v1';

type HighScoreMap = Record<Difficulty, number>;

const DEFAULT_UNLOCKED_IDS = ['hat_none', 'glasses_none', 'skin_classic', 'trail_none', 'pet_none'];
const DEFAULT_NAME_COLORS = ['name_default'];
const DEFAULT_EQUIPPED: EquippedCosmetics = {
  hat: 'hat_none',
  glasses: 'glasses_none',
  skin: 'skin_classic',
  trail: 'trail_none',
  suit: 'suit_none',
  pet: 'pet_none',
};
const DEFAULT_UPGRADES: UpgradesState = {
  magnetLevel: 0,
  doublePeanutLevel: 0,
  shieldCount: 0,
};

interface SavedProfile {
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
  updatedAtMs: number;
}

function computeIntegritySig(payload: string): string {
  let h = 2166136261;
  const salted = `ucan_fil_savanna_guard_v1:${payload}`;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function canonicalizeHighScores(raw: Partial<Record<Difficulty, unknown>>): HighScoreMap {
  return {
    easy: Math.max(0, Math.min(999999, Math.floor(Number(raw.easy) || 0))),
    classic: Math.max(0, Math.min(999999, Math.floor(Number(raw.classic) || 0))),
    turbo: Math.max(0, Math.min(999999, Math.floor(Number(raw.turbo) || 0))),
  };
}

function loadHighScores(): HighScoreMap {
  try {
    const raw = localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const scores = canonicalizeHighScores(parsed);
      const expected = computeIntegritySig(JSON.stringify(scores));
      if (parsed.sig && parsed.sig !== expected) {
        return { easy: 0, classic: 0, turbo: 0 };
      }
      return scores;
    }
  } catch {
    // Ignore storage errors
  }
  return { easy: 0, classic: 0, turbo: 0 };
}

function saveHighScores(scores: HighScoreMap) {
  try {
    const canonical = canonicalizeHighScores(scores);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    localStorage.setItem(HIGH_SCORE_STORAGE_KEY, JSON.stringify({ ...canonical, sig }));
  } catch {
    // Ignore storage errors
  }
}

function canonicalizeProfile(raw: Partial<SavedProfile>): SavedProfile {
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
    .slice(0, 80)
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
    questProgress:
      rawBp.questProgress && typeof rawBp.questProgress === 'object' ? { ...rawBp.questProgress } : {},
    questClaimedIds: Array.from(
      new Set(Array.isArray(rawBp.questClaimedIds) ? rawBp.questClaimedIds.map(String) : [])
    ),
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
          addedAtMs: Math.max(0, Math.floor(Number(f.addedAtMs) || Date.now())),
        }))
    : [];

  return {
    gameMode: raw.gameMode === 'leveled' ? 'leveled' : 'classic',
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
      standard: Math.min(
        9999,
        Math.max(0, Math.floor(Number(raw.crateInventory?.standard) || 0))
      ),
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
    updatedAtMs: Math.max(0, Math.floor(Number(raw.updatedAtMs) || 0)),
  };
}

function createDefaultProfile(): SavedProfile {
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
    updatedAtMs: 0,
  });
}

function hasMeaningfulProfileData(parsed: unknown): parsed is Partial<SavedProfile> {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return false;
  const obj = parsed as Record<string, unknown>;
  return (
    Array.isArray(obj.unlockedIds) ||
    typeof obj.peanutBank === 'number' ||
    (obj.equipped !== null && typeof obj.equipped === 'object') ||
    typeof obj.unlockedLevel === 'number'
  );
}

function loadProfile(): SavedProfile {
  for (const key of [PROFILE_STORAGE_KEY, PROFILE_BACKUP_KEY]) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (!hasMeaningfulProfileData(parsed)) continue;
      // Preserve valid local saves across schema additions instead of wiping to defaults
      return canonicalizeProfile(parsed);
    } catch {
      // Try backup key if primary storage JSON is corrupt
    }
  }
  return createDefaultProfile();
}

function saveProfile(profile: SavedProfile) {
  try {
    const canonical = canonicalizeProfile(profile);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    const serialized = JSON.stringify({ ...canonical, sig });
    localStorage.setItem(PROFILE_STORAGE_KEY, serialized);
    localStorage.setItem(PROFILE_BACKUP_KEY, serialized);
  } catch {
    // Ignore storage errors
  }
}

function getPendingDirtyUid(): string {
  try {
    return localStorage.getItem(PROFILE_DIRTY_UID_KEY) || '';
  } catch {
    return '';
  }
}

function markProfileDirtyUid(uid: string | null) {
  try {
    if (uid) {
      localStorage.setItem(PROFILE_DIRTY_UID_KEY, uid);
    } else {
      localStorage.removeItem(PROFILE_DIRTY_UID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function canonicalizeDailyQuests(state: DailyQuestsState): DailyQuestsState {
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

function loadDailyQuests(): DailyQuestsState {
  const todayKey = getTodayDateKey();
  try {
    const raw = localStorage.getItem(DAILY_QUESTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.dateKey === todayKey) {
        return canonicalizeDailyQuests({
          dateKey: todayKey,
          progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
          claimedIds: Array.isArray(parsed.claimedIds) ? parsed.claimedIds : [],
        });
      }
    }
  } catch {
    // Ignore storage errors
  }
  return createEmptyDailyQuestsState(todayKey);
}

function saveDailyQuests(state: DailyQuestsState) {
  try {
    const canonical = canonicalizeDailyQuests(state);
    const sig = computeIntegritySig(JSON.stringify(canonical));
    localStorage.setItem(DAILY_QUESTS_STORAGE_KEY, JSON.stringify({ ...canonical, sig }));
  } catch {
    // Ignore storage errors
  }
}

function loadSavedCharacters(): SavedCharacterPreset[] {
  try {
    const raw = localStorage.getItem(SAVED_CHARACTERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, 12).map((item, idx) => ({
      id: String(item?.id || `preset_${idx}`).slice(0, 48),
      name: String(item?.name || `Kombin #${idx + 1}`).slice(0, 24),
      bodyType: item?.bodyType === 'slim' || item?.bodyType === 'chubby' ? item.bodyType : 'normal',
      equipped: {
        hat: String(item?.equipped?.hat || 'hat_none').slice(0, 40),
        glasses: String(item?.equipped?.glasses || 'glasses_none').slice(0, 40),
        skin: String(item?.equipped?.skin || 'skin_classic').slice(0, 40),
        trail: String(item?.equipped?.trail || 'trail_none').slice(0, 40),
        suit: String(item?.equipped?.suit || 'suit_none').slice(0, 40),
        pet: String(item?.equipped?.pet || 'pet_none').slice(0, 40),
      },
      nameColorId: String(item?.nameColorId || 'name_default').slice(0, 40),
      savedAtMs: Math.max(0, Math.floor(Number(item?.savedAtMs) || Date.now())),
    }));
  } catch {
    return [];
  }
}

function persistSavedCharacters(presets: SavedCharacterPreset[]) {
  try {
    localStorage.setItem(SAVED_CHARACTERS_STORAGE_KEY, JSON.stringify(presets.slice(0, 12)));
  } catch {
    // Ignore storage errors
  }
}

function createInitialClouds(): Cloud[] {
  return [
    { x: 110, y: 78, scale: 0.9, speed: 18, opacity: 0.85 },
    { x: 340, y: 122, scale: 0.7, speed: 12, opacity: 0.7 },
    { x: 580, y: 66, scale: 1.05, speed: 22, opacity: 0.85 },
    { x: 780, y: 138, scale: 0.75, speed: 14, opacity: 0.65 },
  ];
}

function createInitialElephant(): ElephantState {
  return {
    x: 175,
    y: (WORLD_HEIGHT - GROUND_HEIGHT) * 0.45,
    vy: 0,
    rotation: 0,
    earPhase: 0,
    earFlapTimer: 0,
    trunkPhase: 0,
    scarfWave: 0,
    blinkTimer: 2.5,
    isHurt: false,
    invincibleTimer: 0,
  };
}

function createBossForLevel(level: number, kind: 'miniboss' | 'boss'): BossState {
  const archetypes: BossArchetype[] = ['iron_golem', 'cyber_drone', 'lava_wyrm', 'cosmic_titan'];
  const archIndex = Math.floor(Math.max(0, level / 5 - 1)) % archetypes.length;
  const archetype = archetypes[archIndex];
  const miniNames: Record<BossArchetype, string> = {
    iron_golem: 'Demir Muhafız',
    cyber_drone: 'Siber Gözcü',
    lava_wyrm: 'Kor Ejderi',
    cosmic_titan: 'Yıldız Nöbetçisi',
  };
  const bossNames: Record<BossArchetype, string> = {
    iron_golem: 'Titan Savan Golemi',
    cyber_drone: 'Aşırı Yük Mecha',
    lava_wyrm: 'Cehennem Ejderhası',
    cosmic_titan: 'Galaksi İmparatoru',
  };
  const maxHp =
    kind === 'boss'
      ? Math.round(12 + level * 0.85)
      : Math.round(8 + level * 0.55);
  return {
    active: true,
    defeated: false,
    kind,
    level,
    name: kind === 'boss' ? bossNames[archetype] : miniNames[archetype],
    archetype,
    x: WORLD_WIDTH + 95,
    y: (WORLD_HEIGHT - GROUND_HEIGHT) * 0.46,
    targetX: WORLD_WIDTH - (kind === 'boss' ? 140 : 132),
    radius: kind === 'boss' ? 42 : 33,
    hp: maxHp,
    maxHp,
    phase: 0,
    attackTimer: 1.7,
    beamCooldown: kind === 'boss' ? 5.6 : 999,
    beamState: 'none',
    beamTimer: 0,
    beamY: (WORLD_HEIGHT - GROUND_HEIGHT) * 0.46,
    beamHeight: kind === 'boss' ? 28 : 24,
    hitFlash: 0,
    enraged: false,
  };
}

function getMedalInfo(score: number): { label: string; colorClass: string; ringClass: string } | null {
  if (score >= 100) {
    return { label: 'Savan Efsanesi', colorClass: 'text-cyan-300', ringClass: 'border-cyan-400/50 bg-cyan-500/10' };
  }
  if (score >= 50) {
    return { label: 'Altın Madalya', colorClass: 'text-amber-300', ringClass: 'border-amber-400/50 bg-amber-500/10' };
  }
  if (score >= 25) {
    return { label: 'Gümüş Madalya', colorClass: 'text-slate-200', ringClass: 'border-slate-300/50 bg-slate-300/10' };
  }
  if (score >= 10) {
    return { label: 'Bronz Madalya', colorClass: 'text-orange-300', ringClass: 'border-orange-400/50 bg-orange-500/10' };
  }
  return null;
}

export default function FlappyElephantGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const initialProfile = useRef<SavedProfile>(loadProfile()).current;

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<GameMode>(initialProfile.gameMode);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialProfile.difficulty);
  const [leveledDifficulty, setLeveledDifficulty] = useState<'classic' | 'turbo'>('classic');
  const [bodyType, setBodyType] = useState<BodyType>(initialProfile.bodyType);
  const [unlockedLevel, setUnlockedLevel] = useState<number>(initialProfile.unlockedLevel);
  const [selectedLevel, setSelectedLevel] = useState<number>(initialProfile.unlockedLevel);
  const [completedLevels, setCompletedLevels] = useState<number>(initialProfile.completedLevels);
  const [bestLevelScore, setBestLevelScore] = useState<number>(initialProfile.bestLevelScore);
  const [peanutBank, setPeanutBank] = useState<number>(initialProfile.peanutBank);
  const [unlockedIds, setUnlockedIds] = useState<string[]>(initialProfile.unlockedIds);
  const [equipped, setEquipped] = useState<EquippedCosmetics>(initialProfile.equipped);
  const [unlockedNameColors, setUnlockedNameColors] = useState<string[]>(
    initialProfile.unlockedNameColors
  );
  const [equippedNameColor, setEquippedNameColor] = useState<string>(
    initialProfile.equippedNameColor
  );
  const [leveledBodyType, setLeveledBodyType] = useState<BodyType>(initialProfile.leveledBodyType);
  const [leveledEquipped, setLeveledEquipped] = useState<EquippedCosmetics>(
    initialProfile.leveledEquipped
  );
  const [leveledNameColor, setLeveledNameColor] = useState<string>(
    initialProfile.leveledEquippedNameColor
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(
    initialProfile.unlockedAchievements
  );
  const [bestLeveledCleanFlightSec, setBestLeveledCleanFlightSec] = useState<number>(
    initialProfile.bestLeveledCleanFlightSec
  );
  const [upgrades, setUpgrades] = useState<UpgradesState>(initialProfile.upgrades);
  const [crateInventory, setCrateInventory] = useState<CrateInventoryState>(
    initialProfile.crateInventory
  );
  const [playerXp, setPlayerXp] = useState<number>(initialProfile.playerXp);
  const [totalGamesPlayed, setTotalGamesPlayed] = useState<number>(initialProfile.totalGamesPlayed);
  const [totalPipesPassed, setTotalPipesPassed] = useState<number>(initialProfile.totalPipesPassed);
  const [totalBossesDefeated, setTotalBossesDefeated] = useState<number>(
    initialProfile.totalBossesDefeated
  );
  const [claimedPlayerLevelRewards, setClaimedPlayerLevelRewards] = useState<number[]>(
    initialProfile.claimedPlayerLevelRewards
  );
  const [profileCustomization, setProfileCustomization] = useState<ProfileCustomizationState>(
    initialProfile.profileCustomization
  );
  const [unlockedProfileIds, setUnlockedProfileIds] = useState<string[]>(
    initialProfile.unlockedProfileIds
  );
  const [battlePass, setBattlePass] = useState<BattlePassState>(initialProfile.battlePass);
  const [friends, setFriends] = useState<FriendRecord[]>(initialProfile.friends);
  const [serverSeason, setServerSeason] = useState<BattlePassServerSeason>(() =>
    createDefaultServerSeason(Date.now())
  );
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);

  const [savedCharacters, setSavedCharacters] = useState<SavedCharacterPreset[]>(() =>
    loadSavedCharacters()
  );

  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const arenaWrapperRef = useRef<HTMLDivElement | null>(null);
  const [fittedStageSize, setFittedStageSize] = useState<{ width: number; height: number } | null>(
    null
  );
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [isTheaterFullscreen, setIsTheaterFullscreen] = useState<boolean>(false);
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );
  const isFullscreen = isNativeFullscreen || isTheaterFullscreen;
  const isMobileMode = true;

  const [isShopOpen, setIsShopOpen] = useState<boolean>(false);
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('market');
  const [isSellOpen, setIsSellOpen] = useState<boolean>(false);
  const [isDailyQuestsOpen, setIsDailyQuestsOpen] = useState<boolean>(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState<boolean>(false);
  const [isBattlePassOpen, setIsBattlePassOpen] = useState<boolean>(false);
  const [profileModalMode, setProfileModalMode] = useState<'self' | 'inspect' | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<InspectablePlayerProfile | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isGuestNameModalOpen, setIsGuestNameModalOpen] = useState<boolean>(false);
  const [isSavedCharsOpen, setIsSavedCharsOpen] = useState<boolean>(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState<boolean>(false);
  const [isIslandsMapOpen, setIsIslandsMapOpen] = useState<boolean>(false);
  const [isCreatorPanelOpen, setIsCreatorPanelOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | 'guest'>('login');
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() =>
    soundEngine.getAudioSettings()
  );
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => {
    try {
      const saved = localStorage.getItem(GRAPHICS_QUALITY_KEY);
      if (saved === 'low' || saved === 'medium' || saved === 'high') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'medium';
  });
  const [canInstallPwa, setCanInstallPwa] = useState<boolean>(false);
  const [dailyQuestsState, setDailyQuestsState] = useState<DailyQuestsState>(() =>
    loadDailyQuests()
  );
  const [cloudHydratedUid, setCloudHydratedUid] = useState<string | null>(null);

  // Creator-only gameplay overrides
  const [godMode, setGodMode] = useState<boolean>(false);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [creatorBiomeOverride, setCreatorBiomeOverride] = useState<string | null>(null);
  const [customDisplayName, setCustomDisplayName] = useState<string>('');
  const [selfLeaderboardMeta, setSelfLeaderboardMeta] = useState<{
    displayName: string;
    hasCustomName: boolean;
    lastNameChangeMs?: number;
  } | null>(null);

  // Firestore Custom Auth, IP Ban & Leaderboard State
  const [user, setUser] = useState<GameUser | null>(null);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState<boolean>(true);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);
  const [leveledEntries, setLeveledEntries] = useState<LeveledLeaderboardEntry[]>([]);
  const [leveledLoading, setLeveledLoading] = useState<boolean>(true);
  const [leveledError, setLeveledError] = useState<string | null>(null);
  const [banStatus, setBanStatus] = useState<{ banned: boolean; reason?: string }>({
    banned: false,
  });
  const [bannedIps, setBannedIps] = useState<BannedIpRecord[]>([]);
  const [bannedUids, setBannedUids] = useState<BannedUidRecord[]>([]);
  const [hasActiveShield, setHasActiveShield] = useState<boolean>(false);

  const [score, setScore] = useState<number>(0);
  const [levelPipesCleared, setLevelPipesCleared] = useState<number>(0);
  const [bossHud, setBossHud] = useState<{
    name: string;
    kind: 'miniboss' | 'boss';
    hp: number;
    maxHp: number;
    enraged: boolean;
  } | null>(null);
  const [levelRewardSummary, setLevelRewardSummary] = useState<{
    level: number;
    chapter: number;
    stageInChapter: number;
    isChapterEnd: boolean;
    chapterTitle: string;
    peanuts: number;
    crateTier: CrateTier | null;
    isFirstClear: boolean;
    difficultyLabel: string;
    difficultyColor: string;
  } | null>(null);
  const [newlyUnlockedAchievements, setNewlyUnlockedAchievements] = useState<
    AchievementDefinition[]
  >([]);
  const [peanutsCollected, setPeanutsCollected] = useState<number>(0);
  const [runDrops, setRunDrops] = useState<CosmeticItem[]>([]);
  const [dropBanner, setDropBanner] = useState<string | null>(null);
  const [rareExplosionItem, setRareExplosionItem] = useState<CosmeticItem | null>(null);
  const [rareExplosionIsTest, setRareExplosionIsTest] = useState<boolean>(false);

  const [highScores, setHighScores] = useState<HighScoreMap>(() => loadHighScores());
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Mutable refs for 60fps loop
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const isShopOpenRef = useRef<boolean>(false);
  const isSellOpenRef = useRef<boolean>(false);
  const isLandscapeRef = useRef<boolean>(
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );
  const cameraViewRef = useRef<{ x: number; width: number }>({ x: 0, width: WORLD_WIDTH });
  const gameModeRef = useRef<GameMode>(initialProfile.gameMode);
  const difficultyRef = useRef<Difficulty>(initialProfile.difficulty);
  const leveledDifficultyRef = useRef<'classic' | 'turbo'>('classic');
  const activeDifficultyRef = useRef<Difficulty>(
    initialProfile.gameMode === 'leveled' ? 'classic' : initialProfile.difficulty
  );
  const bodyTypeRef = useRef<BodyType>(initialProfile.bodyType);
  const unlockedLevelRef = useRef<number>(initialProfile.unlockedLevel);
  const selectedLevelRef = useRef<number>(initialProfile.unlockedLevel);
  const completedLevelsRef = useRef<number>(initialProfile.completedLevels);
  const bestLevelScoreRef = useRef<number>(initialProfile.bestLevelScore);
  const equippedRef = useRef<EquippedCosmetics>(initialProfile.equipped);
  const unlockedIdsRef = useRef<string[]>(initialProfile.unlockedIds);
  const unlockedNameColorsRef = useRef<string[]>(initialProfile.unlockedNameColors);
  const equippedNameColorRef = useRef<string>(initialProfile.equippedNameColor);
  const leveledBodyTypeRef = useRef<BodyType>('normal');
  const leveledEquippedRef = useRef<EquippedCosmetics>(initialProfile.leveledEquipped);
  const leveledNameColorRef = useRef<string>(initialProfile.leveledEquippedNameColor);
  const activeBodyTypeRef = useRef<BodyType>(
    initialProfile.gameMode === 'leveled' ? 'normal' : initialProfile.bodyType
  );
  const activeEquippedRef = useRef<EquippedCosmetics>(
    initialProfile.gameMode === 'leveled' ? initialProfile.leveledEquipped : initialProfile.equipped
  );
  const activeNameColorRef = useRef<string>(
    initialProfile.gameMode === 'leveled'
      ? initialProfile.leveledEquippedNameColor
      : initialProfile.equippedNameColor
  );
  const unlockedAchievementsRef = useRef<string[]>(initialProfile.unlockedAchievements);
  const bestLeveledCleanFlightSecRef = useRef<number>(initialProfile.bestLeveledCleanFlightSec);
  const leveledCleanFlightSecRef = useRef<number>(0);
  const leveledCleanFlightWholeSecRef = useRef<number>(0);
  const upgradesRef = useRef<UpgradesState>(initialProfile.upgrades);
  const crateInventoryRef = useRef<CrateInventoryState>(initialProfile.crateInventory);
  const peanutBankRef = useRef<number>(initialProfile.peanutBank);
  const playerXpRef = useRef<number>(initialProfile.playerXp);
  const totalGamesPlayedRef = useRef<number>(initialProfile.totalGamesPlayed);
  const totalPipesPassedRef = useRef<number>(initialProfile.totalPipesPassed);
  const totalBossesDefeatedRef = useRef<number>(initialProfile.totalBossesDefeated);
  const claimedPlayerLevelRewardsRef = useRef<number[]>(initialProfile.claimedPlayerLevelRewards);
  const profileCustomizationRef = useRef<ProfileCustomizationState>(
    initialProfile.profileCustomization
  );
  const unlockedProfileIdsRef = useRef<string[]>(initialProfile.unlockedProfileIds);
  const battlePassRef = useRef<BattlePassState>(initialProfile.battlePass);
  const friendsRef = useRef<FriendRecord[]>(initialProfile.friends);
  const serverSeasonRef = useRef<BattlePassServerSeason>(serverSeason);
  const serverOffsetMsRef = useRef<number>(0);
  const runBossShieldBrokenRef = useRef<boolean>(false);
  const profileUpdatedAtMsRef = useRef<number>(initialProfile.updatedAtMs);
  const prevDataSignatureRef = useRef<string | null>(null);
  const prevImportantSignatureRef = useRef<string | null>(null);
  const lastSavedMutationAtRef = useRef<number>(0);
  const cloudFlushTimerRef = useRef<number | null>(null);
  const latestCloudPayloadRef = useRef<{
    uid: string;
    progress: Parameters<typeof saveCloudUserProgress>[1];
    mutationId: number;
  } | null>(null);
  const isMobileModeRef = useRef<boolean>(isMobileMode);
  const cloudHydratedUidRef = useRef<string | null>(null);
  const userRef = useRef<GameUser | null>(null);
  const clientIpRef = useRef<{ ipRaw: string; ipKey: string } | null>(null);
  const hasActiveShieldRef = useRef<boolean>(false);
  const freeBossShieldActiveRef = useRef<boolean>(false);
  const graphicsQualityRef = useRef<GraphicsQuality>(graphicsQuality);
  const deferredPwaPromptRef = useRef<{ prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> } | null>(null);
  const guestPromptShownRef = useRef<boolean>(false);
  const godModeRef = useRef<boolean>(false);
  const speedMultiplierRef = useRef<number>(1);
  const creatorBiomeOverrideRef = useRef<string | null>(null);
  const customDisplayNameRef = useRef<string>('');

  const scoreRef = useRef<number>(0);
  const runStartMsRef = useRef<number>(0);
  const runPipesPassedRef = useRef<number>(0);
  const runPeanutPickupsRef = useRef<number>(0);
  const highScoresRef = useRef<HighScoreMap>(highScores);
  const gameOverTimestampRef = useRef<number>(0);
  const dropBannerTimerRef = useRef<number>(0);
  const trailTickRef = useRef<number>(0);

  const elephantRef = useRef<ElephantState>(createInitialElephant());
  const pipesRef = useRef<PipePair[]>([]);
  const peanutsRef = useRef<PeanutBonus[]>([]);
  const cratesRef = useRef<CosmeticCrate[]>([]);
  const finishGateRef = useRef<FinishGate | null>(null);
  const levelClearingRef = useRef<{
    active: boolean;
    timer: number;
    duration: number;
    fireworkStep: number;
    level: number;
    isChapterEnd: boolean;
  } | null>(null);
  const bossRef = useRef<BossState | null>(null);
  const bossProjectilesRef = useRef<BossProjectile[]>([]);
  const playerBoltsRef = useRef<PlayerBolt[]>([]);
  const autoFireTimerRef = useRef<number>(0.42);
  const lastFlapShotMsRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const cloudsRef = useRef<Cloud[]>(createInitialClouds());

  const groundOffsetRef = useRef<number>(0);
  const bgOffsetRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const pipeSpawnCountRef = useRef<number>(0);
  const nextEntityIdRef = useRef<number>(1);
  const flashAlphaRef = useRef<number>(0);
  const timeRef = useRef<number>(0);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  useEffect(() => {
    isShopOpenRef.current = isShopOpen;
  }, [isShopOpen]);
  useEffect(() => {
    isSellOpenRef.current = isSellOpen;
  }, [isSellOpen]);
  useEffect(() => {
    const syncOrientation = () => {
      const next = window.innerWidth > window.innerHeight;
      isLandscapeRef.current = next;
      setIsLandscape((prev) => (prev === next ? prev : next));
    };
    let delayedId = 0;
    const onOrientationChange = () => {
      syncOrientation();
      window.clearTimeout(delayedId);
      delayedId = window.setTimeout(syncOrientation, 120);
    };
    syncOrientation();
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', onOrientationChange);
    return () => {
      window.clearTimeout(delayedId);
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', onOrientationChange);
    };
  }, []);
  useEffect(() => {
    gameModeRef.current = gameMode;
  }, [gameMode]);
  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);
  useEffect(() => {
    leveledDifficultyRef.current = leveledDifficulty;
  }, [leveledDifficulty]);
  useEffect(() => {
    activeDifficultyRef.current =
      gameMode === 'leveled'
        ? unlockedLevel > 10 && leveledDifficulty === 'turbo'
          ? 'turbo'
          : 'classic'
        : difficulty;
  }, [gameMode, difficulty, leveledDifficulty, unlockedLevel]);
  useEffect(() => {
    bodyTypeRef.current = bodyType;
  }, [bodyType]);
  useEffect(() => {
    unlockedLevelRef.current = unlockedLevel;
  }, [unlockedLevel]);
  useEffect(() => {
    selectedLevelRef.current = selectedLevel;
  }, [selectedLevel]);
  useEffect(() => {
    completedLevelsRef.current = completedLevels;
  }, [completedLevels]);
  useEffect(() => {
    bestLevelScoreRef.current = bestLevelScore;
  }, [bestLevelScore]);
  useEffect(() => {
    equippedRef.current = equipped;
  }, [equipped]);
  useEffect(() => {
    unlockedIdsRef.current = unlockedIds;
  }, [unlockedIds]);
  useEffect(() => {
    unlockedNameColorsRef.current = unlockedNameColors;
  }, [unlockedNameColors]);
  useEffect(() => {
    equippedNameColorRef.current = equippedNameColor;
  }, [equippedNameColor]);
  useEffect(() => {
    leveledBodyTypeRef.current = 'normal';
  }, [leveledBodyType]);
  useEffect(() => {
    leveledEquippedRef.current = leveledEquipped;
  }, [leveledEquipped]);
  useEffect(() => {
    leveledNameColorRef.current = leveledNameColor;
  }, [leveledNameColor]);
  useEffect(() => {
    activeBodyTypeRef.current = gameMode === 'leveled' ? 'normal' : bodyType;
    activeEquippedRef.current = gameMode === 'leveled' ? leveledEquipped : equipped;
    activeNameColorRef.current = gameMode === 'leveled' ? leveledNameColor : equippedNameColor;
  }, [gameMode, bodyType, equipped, leveledEquipped, equippedNameColor, leveledNameColor]);
  useEffect(() => {
    unlockedAchievementsRef.current = unlockedAchievements;
  }, [unlockedAchievements]);
  useEffect(() => {
    bestLeveledCleanFlightSecRef.current = bestLeveledCleanFlightSec;
  }, [bestLeveledCleanFlightSec]);
  useEffect(() => {
    upgradesRef.current = upgrades;
  }, [upgrades]);
  useEffect(() => {
    crateInventoryRef.current = crateInventory;
  }, [crateInventory]);
  useEffect(() => {
    peanutBankRef.current = peanutBank;
  }, [peanutBank]);
  useEffect(() => {
    playerXpRef.current = playerXp;
  }, [playerXp]);
  useEffect(() => {
    totalGamesPlayedRef.current = totalGamesPlayed;
  }, [totalGamesPlayed]);
  useEffect(() => {
    totalPipesPassedRef.current = totalPipesPassed;
  }, [totalPipesPassed]);
  useEffect(() => {
    totalBossesDefeatedRef.current = totalBossesDefeated;
  }, [totalBossesDefeated]);
  useEffect(() => {
    claimedPlayerLevelRewardsRef.current = claimedPlayerLevelRewards;
  }, [claimedPlayerLevelRewards]);
  useEffect(() => {
    profileCustomizationRef.current = profileCustomization;
  }, [profileCustomization]);
  useEffect(() => {
    unlockedProfileIdsRef.current = unlockedProfileIds;
  }, [unlockedProfileIds]);
  useEffect(() => {
    battlePassRef.current = battlePass;
  }, [battlePass]);
  useEffect(() => {
    friendsRef.current = friends;
  }, [friends]);
  useEffect(() => {
    serverSeasonRef.current = serverSeason;
  }, [serverSeason]);
  useEffect(() => {
    serverOffsetMsRef.current = serverOffsetMs;
  }, [serverOffsetMs]);
  useEffect(() => {
    highScoresRef.current = highScores;
  }, [highScores]);
  useEffect(() => {
    userRef.current = user;
  }, [user]);
  useEffect(() => {
    godModeRef.current = godMode;
  }, [godMode]);
  useEffect(() => {
    speedMultiplierRef.current = speedMultiplier;
  }, [speedMultiplier]);
  useEffect(() => {
    customDisplayNameRef.current = customDisplayName;
  }, [customDisplayName]);

  useEffect(() => {
    isMobileModeRef.current = true;
  }, []);

  useEffect(() => {
    graphicsQualityRef.current = graphicsQuality;
    try {
      localStorage.setItem(GRAPHICS_QUALITY_KEY, graphicsQuality);
    } catch {
      // Ignore storage errors
    }
  }, [graphicsQuality]);

  useEffect(() => {
    const unlockMusic = () => {
      soundEngine.unlockAndStartMusic();
    };
    window.addEventListener('pointerdown', unlockMusic, { once: true, passive: true });
    window.addEventListener('keydown', unlockMusic, { once: true });
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPwaPromptRef.current = e as unknown as {
        prompt: () => Promise<void>;
        userChoice: Promise<{ outcome: string }>;
      };
      setCanInstallPwa(true);
    };
    const onAppInstalled = () => {
      deferredPwaPromptRef.current = null;
      setCanInstallPwa(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('pointerdown', unlockMusic);
      window.removeEventListener('keydown', unlockMusic);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const flushPendingCloudSave = useCallback(() => {
    if (cloudFlushTimerRef.current !== null) {
      window.clearTimeout(cloudFlushTimerRef.current);
      cloudFlushTimerRef.current = null;
    }
    const payload = latestCloudPayloadRef.current;
    if (!payload) return;
    latestCloudPayloadRef.current = null;
    saveCloudUserProgress(payload.uid, payload.progress)
      .then(() => {
        if (lastSavedMutationAtRef.current <= payload.mutationId) {
          markProfileDirtyUid(null);
        }
      })
      .catch((err) => {
        markProfileDirtyUid(payload.uid);
        console.warn('Cloud progress save deferred (kept local dirty backup):', err);
      });
  }, []);

  useEffect(() => {
    const onHideOrExit = () => {
      flushPendingCloudSave();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushPendingCloudSave();
      }
    };
    window.addEventListener('pagehide', onHideOrExit);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onHideOrExit);
      document.removeEventListener('visibilitychange', onVisibility);
      flushPendingCloudSave();
    };
  }, [flushPendingCloudSave]);

  // Server-controlled 30-day Battle Pass Season & Daily/Weekly Quest Rollover sync
  const refreshServerSeason = useCallback(async () => {
    const res = await syncBattlePassServerSeason();
    serverSeasonRef.current = res.season;
    serverOffsetMsRef.current = res.serverOffsetMs;
    setServerSeason(res.season);
    setServerOffsetMs(res.serverOffsetMs);
    setBattlePass((prev) => {
      const next = rolloverBattlePassToSeason(prev, res.season, Date.now() + res.serverOffsetMs);
      battlePassRef.current = next;
      return next;
    });
  }, []);

  useEffect(() => {
    void refreshServerSeason();
  }, [refreshServerSeason]);

  // Persist locally & to Firestore cleanly with immediate flush on inventory/outfit changes
  useEffect(() => {
    const importantSig = JSON.stringify({
      gameMode,
      difficulty,
      bodyType,
      unlockedLevel,
      completedLevels,
      bestLevelScore,
      peanutBank,
      unlockedIds,
      equipped,
      unlockedNameColors,
      equippedNameColor,
      leveledBodyType,
      leveledEquipped,
      leveledNameColor,
      unlockedAchievements,
      bestLeveledCleanFlightSec,
      upgrades,
      crateInventory,
      savedCharacters,
      claimedQuests: dailyQuestsState.claimedIds,
      claimedPlayerLevelRewards,
      profileCustomization,
      unlockedProfileIds,
      bpPremium: battlePass.isPremium,
      bpClaimedFree: battlePass.claimedFreeLevels,
      bpClaimedPrem: battlePass.claimedPremiumLevels,
      bpQuestClaimed: battlePass.questClaimedIds,
      bpSeason: battlePass.seasonNumber,
      friends,
    });
    const dataSig = JSON.stringify({
      importantSig,
      highScores,
      dailyQuestsState,
      playerXp,
      totalGamesPlayed,
      totalPipesPassed,
      totalBossesDefeated,
      battlePass,
    });
    let hasImportantChange = false;
    let hasAnyMutation = false;
    if (prevDataSignatureRef.current === null) {
      prevDataSignatureRef.current = dataSig;
      prevImportantSignatureRef.current = importantSig;
    } else if (prevDataSignatureRef.current !== dataSig) {
      hasAnyMutation = true;
      prevDataSignatureRef.current = dataSig;
      profileUpdatedAtMsRef.current = Date.now();
      if (prevImportantSignatureRef.current !== importantSig) {
        hasImportantChange = true;
        prevImportantSignatureRef.current = importantSig;
      }
    }

    saveProfile({
      gameMode,
      difficulty,
      bodyType,
      peanutBank,
      unlockedIds,
      equipped,
      unlockedNameColors,
      equippedNameColor,
      leveledBodyType,
      leveledEquipped,
      leveledEquippedNameColor: leveledNameColor,
      unlockedAchievements,
      bestLeveledCleanFlightSec,
      upgrades,
      crateInventory,
      unlockedLevel,
      completedLevels,
      bestLevelScore,
      playerXp,
      totalGamesPlayed,
      totalPipesPassed,
      totalBossesDefeated,
      claimedPlayerLevelRewards,
      profileCustomization,
      unlockedProfileIds,
      battlePass,
      friends,
      updatedAtMs: profileUpdatedAtMsRef.current,
    });
    saveHighScores(highScores);
    saveDailyQuests(dailyQuestsState);
    persistSavedCharacters(savedCharacters);
    if (user && !user.isGuest && cloudHydratedUid === user.uid) {
      const mutationId = lastSavedMutationAtRef.current + 1;
      if (hasAnyMutation) {
        lastSavedMutationAtRef.current = mutationId;
        markProfileDirtyUid(user.uid);
      }
      latestCloudPayloadRef.current = {
        uid: user.uid,
        mutationId: lastSavedMutationAtRef.current,
        progress: {
          peanutBank,
          bodyType,
          unlockedIds,
          equipped,
          unlockedNameColors,
          equippedNameColor,
          leveledBodyType,
          leveledEquipped,
          leveledEquippedNameColor: leveledNameColor,
          unlockedAchievements,
          bestLeveledCleanFlightSec,
          upgrades,
          crateInventory,
          savedCharacters,
          dailyQuestsDate: dailyQuestsState.dateKey,
          dailyQuestsProgress: dailyQuestsState.progress,
          dailyQuestsClaimed: dailyQuestsState.claimedIds,
          preferredDifficulty: difficulty,
          preferredGameMode: gameMode,
          unlockedLevel,
          completedLevels,
          bestLevelScore,
          bestEasy: highScores.easy,
          bestClassic: highScores.classic,
          bestTurbo: highScores.turbo,
          playerXp,
          totalGamesPlayed,
          totalPipesPassed,
          totalBossesDefeated,
          claimedPlayerLevelRewards,
          profileCustomization,
          unlockedProfileIds,
          battlePass,
          friends,
        },
      };

      if (hasImportantChange || getPendingDirtyUid() === user.uid) {
        flushPendingCloudSave();
      } else {
        if (cloudFlushTimerRef.current !== null) {
          window.clearTimeout(cloudFlushTimerRef.current);
        }
        cloudFlushTimerRef.current = window.setTimeout(() => {
          flushPendingCloudSave();
        }, 700);
      }
    }
  }, [
    gameMode,
    difficulty,
    bodyType,
    unlockedLevel,
    completedLevels,
    bestLevelScore,
    peanutBank,
    unlockedIds,
    equipped,
    unlockedNameColors,
    equippedNameColor,
    leveledBodyType,
    leveledEquipped,
    leveledNameColor,
    unlockedAchievements,
    bestLeveledCleanFlightSec,
    upgrades,
    crateInventory,
    savedCharacters,
    highScores,
    dailyQuestsState,
    playerXp,
    totalGamesPlayed,
    totalPipesPassed,
    totalBossesDefeated,
    claimedPlayerLevelRewards,
    profileCustomization,
    unlockedProfileIds,
    battlePass,
    friends,
    user,
    cloudHydratedUid,
    flushPendingCloudSave,
  ]);

  // Keep public leaderboard character previews, profile frames, levels & animated name colors synced per mode
  useEffect(() => {
    if (!user || (!user.isGuest && cloudHydratedUid !== user.uid)) return;
    const timer = window.setTimeout(() => {
      const bestLocal = Math.max(
        highScoresRef.current.easy,
        highScoresRef.current.classic,
        highScoresRef.current.turbo
      );
      const lvlProgress = getPlayerLevelProgress(playerXp);
      submitLeaderboardScore({
        user,
        score: bestLocal,
        difficulty: difficultyRef.current,
        bodyType,
        equipped,
        nameColorId: equippedNameColor,
        profileCustomization,
        playerLevel: lvlProgress.level,
        playerXp,
        syncOutfitOnly: true,
      }).catch(() => {});
      if (unlockedLevelRef.current > 1 || completedLevelsRef.current > 0) {
        submitLeveledLeaderboardScore({
          user,
          maxLevel: unlockedLevelRef.current,
          bestLevelScore: bestLevelScoreRef.current,
          completedLevels: completedLevelsRef.current,
          difficulty:
            unlockedLevelRef.current > 10 && leveledDifficultyRef.current === 'turbo'
              ? 'turbo'
              : 'classic',
          bodyType: 'normal',
          equipped: leveledEquipped,
          nameColorId: leveledNameColor,
          profileCustomization,
          playerLevel: lvlProgress.level,
          playerXp,
          syncOutfitOnly: true,
        }).catch(() => {});
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [
    bodyType,
    equipped,
    equippedNameColor,
    leveledBodyType,
    leveledEquipped,
    leveledNameColor,
    profileCustomization,
    playerXp,
    user,
    cloudHydratedUid,
  ]);

  const switchGameMode = useCallback((nextMode: GameMode) => {
    gameModeRef.current = nextMode;
    if (nextMode === 'leveled') {
      activeBodyTypeRef.current = 'normal';
      activeDifficultyRef.current =
        unlockedLevelRef.current > 10 && leveledDifficultyRef.current === 'turbo'
          ? 'turbo'
          : 'classic';
      activeEquippedRef.current = leveledEquippedRef.current;
      activeNameColorRef.current = leveledNameColorRef.current;
    } else {
      activeBodyTypeRef.current = bodyTypeRef.current;
      activeDifficultyRef.current = difficultyRef.current;
      activeEquippedRef.current = equippedRef.current;
      activeNameColorRef.current = equippedNameColorRef.current;
    }
    setGameMode(nextMode);
  }, []);

  const setActiveBodyType = useCallback((bt: BodyType) => {
    if (gameModeRef.current === 'leveled') {
      leveledBodyTypeRef.current = 'normal';
      setLeveledBodyType('normal');
      activeBodyTypeRef.current = 'normal';
      return;
    }
    bodyTypeRef.current = bt;
    setBodyType(bt);
    activeBodyTypeRef.current = bt;
  }, []);

  const setActiveEquipped = useCallback(
    (updater: (prev: EquippedCosmetics) => EquippedCosmetics) => {
      if (gameModeRef.current === 'leveled') {
        setLeveledEquipped((prev) => {
          const next = updater(prev);
          leveledEquippedRef.current = next;
          activeEquippedRef.current = next;
          return next;
        });
      } else {
        setEquipped((prev) => {
          const rawNext = updater(prev);
          // Never allow Seviyeli-only costumes on Classic character
          const safeSuit = COSMETIC_BY_ID[rawNext.suit]?.leveledOnly
            ? 'suit_none'
            : rawNext.suit;
          const next = { ...rawNext, suit: safeSuit };
          equippedRef.current = next;
          activeEquippedRef.current = next;
          return next;
        });
      }
    },
    []
  );

  const setActiveNameColor = useCallback((colorId: string) => {
    if (gameModeRef.current === 'leveled') {
      leveledNameColorRef.current = colorId;
      setLeveledNameColor(colorId);
    } else {
      equippedNameColorRef.current = colorId;
      setEquippedNameColor(colorId);
    }
    activeNameColorRef.current = colorId;
  }, []);

  const grantCreatorEverything = useCallback(() => {
    const allIds = COSMETIC_CATALOG.map((c) => c.id);
    const allNameColorIds = NAME_COLOR_CATALOG.map((n) => n.id);
    const allProfileItemIds = PROFILE_ITEMS.map((p) => p.id);
    setUnlockedIds((prev) => {
      const next = Array.from(new Set([...prev, ...allIds])).sort();
      unlockedIdsRef.current = next;
      return next;
    });
    unlockedNameColorsRef.current = allNameColorIds;
    setUnlockedNameColors(allNameColorIds);
    setUnlockedProfileIds((prev) => {
      const next = Array.from(new Set([...prev, ...allProfileItemIds])).sort();
      unlockedProfileIdsRef.current = next;
      return next;
    });
    setPeanutBank((prev) => {
      const next = Math.max(prev, 99999);
      peanutBankRef.current = next;
      return next;
    });
    setCrateInventory((prev) => {
      const next: CrateInventoryState = {
        standard: Math.min(9999, (prev.standard || 0) + 10),
        epic: Math.min(9999, (prev.epic || 0) + 10),
        mythic: Math.min(9999, (prev.mythic || 0) + 10),
        outfit: Math.min(9999, (prev.outfit || 0) + 10),
        leveled_outfit: Math.min(9999, (prev.leveled_outfit || 0) + 10),
        special: Math.min(9999, (prev.special || 0) + 10),
        toon_chaos: Math.min(9999, (prev.toon_chaos || 0) + 10),
        toon_pet: Math.min(9999, (prev.toon_pet || 0) + 10),
        toon_costume: Math.min(9999, (prev.toon_costume || 0) + 10),
      };
      crateInventoryRef.current = next;
      return next;
    });
    setUpgrades({
      magnetLevel: 5,
      doublePeanutLevel: 5,
      shieldCount: 99,
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantSecretTuxedo = useCallback(() => {
    setUnlockedIds((prev) => {
      const next = prev.includes('suit_tuxedo') ? prev : [...prev, 'suit_tuxedo'];
      unlockedIdsRef.current = next;
      return next;
    });
    setActiveEquipped((prev) => ({ ...prev, suit: 'suit_tuxedo' }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, [setActiveEquipped]);

  const grantSpecialCollection = useCallback(() => {
    const specialItems = COSMETIC_CATALOG.filter((c) => c.isSpecial);
    const specialIds = specialItems.map((c) => c.id);
    setUnlockedIds((prev) => {
      const next = Array.from(new Set([...prev, ...specialIds])).sort();
      unlockedIdsRef.current = next;
      return next;
    });
    setActiveEquipped((prev) => {
      const next = { ...prev };
      for (const item of specialItems) {
        next[item.category] = item.id;
      }
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, [setActiveEquipped]);

  const grantBlackCollection = useCallback(() => {
    const blackItems = COSMETIC_CATALOG.filter((c) => c.isBlackCollection);
    const blackIds = blackItems.map((c) => c.id);
    setUnlockedIds((prev) => {
      const next = Array.from(new Set([...prev, ...blackIds])).sort();
      unlockedIdsRef.current = next;
      return next;
    });
    setActiveEquipped((prev) => {
      const next = { ...prev };
      for (const item of blackItems) {
        next[item.category] = item.id;
      }
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, [setActiveEquipped]);

  const grantAllSuits = useCallback(() => {
    const suitIds = COSMETIC_CATALOG.filter(
      (c) => c.category === 'suit' && !c.leveledOnly
    ).map((c) => c.id);
    setUnlockedIds((prev) => {
      const next = Array.from(new Set([...prev, ...suitIds]));
      unlockedIdsRef.current = next;
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantAllLeveledSuits = useCallback(() => {
    const suitIds = COSMETIC_CATALOG.filter((c) => c.leveledOnly).map((c) => c.id);
    setUnlockedIds((prev) => {
      const next = Array.from(new Set([...prev, ...suitIds]));
      unlockedIdsRef.current = next;
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantOutfitCrates = useCallback((amount: number) => {
    setCrateInventory((prev) => ({
      ...prev,
      outfit: Math.min(9999, (prev.outfit || 0) + amount),
    }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantLeveledSuitCrates = useCallback((amount: number) => {
    setCrateInventory((prev) => ({
      ...prev,
      leveled_outfit: Math.min(9999, (prev.leveled_outfit || 0) + amount),
    }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantSpecialCrates = useCallback((amount: number) => {
    setCrateInventory((prev) => ({
      ...prev,
      special: Math.min(9999, (prev.special || 0) + amount),
    }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  // Check IP ban immediately on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ip = await fetchClientIp();
      if (cancelled) return;
      clientIpRef.current = ip;
      const result = await checkIfBanned(ip.ipKey, userRef.current?.uid);
      if (!cancelled && result.banned && !isUserCreator(userRef.current)) {
        setBanStatus(result);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Subscribe to Firebase Auth
  useEffect(() => {
    let unsubBanned: (() => void) | null = null;
    let cloudRetryTimer: number | null = null;
    let authEpoch = 0;

    const hydrateRegisteredUser = async (nextUser: GameUser, epoch: number) => {
      const creator = isUserCreator(nextUser);
      const ip = clientIpRef.current || (await fetchClientIp());
      if (epoch !== authEpoch) return;
      clientIpRef.current = ip;

      if (!creator) {
        const banResult = await checkIfBanned(ip.ipKey, nextUser.uid);
        if (epoch !== authEpoch) return;
        if (banResult.banned) {
          setBanStatus(banResult);
          return;
        }
      } else {
        setBanStatus({ banned: false });
        if (!unsubBanned) {
          unsubBanned = subscribeBannedLists(setBannedIps, setBannedUids);
        }
      }

      // Record player IP privately for creator moderation
      saveUserPrivateIp(nextUser.uid, ip.ipKey, ip.ipRaw).catch(() => {});

      if (!creator) {
        setIsCreatorPanelOpen(false);
        setGodMode(false);
        setSpeedMultiplier(1);
      }

      const [existingSelfRes, existingSelfLeveledRes, cloudRes] = await Promise.allSettled([
        fetchSelfLeaderboardEntry(nextUser.uid),
        fetchSelfLeveledLeaderboardEntry(nextUser.uid),
        fetchCloudUserProgress(nextUser.uid),
      ]);
      if (epoch !== authEpoch) return;

      if (cloudRes.status === 'rejected') {
        // Retry transiently failed cloud fetch instead of permanently locking out cloud saves
        if (cloudRetryTimer !== null) window.clearTimeout(cloudRetryTimer);
        cloudRetryTimer = window.setTimeout(() => {
          if (epoch === authEpoch && userRef.current?.uid === nextUser.uid) {
            void hydrateRegisteredUser(nextUser, epoch);
          }
        }, 2500);
        return;
      }

      const existingSelf = existingSelfRes.status === 'fulfilled' ? existingSelfRes.value : null;
      const existingSelfLeveled =
        existingSelfLeveledRes.status === 'fulfilled' ? existingSelfLeveledRes.value : null;
      const cloud = cloudRes.value;

      let prevLocalOwner = '';
      try {
        prevLocalOwner = localStorage.getItem(PROFILE_OWNER_UID_KEY) || '';
      } catch {
        prevLocalOwner = '';
      }
      const isSwitchingRegisteredAccount =
        prevLocalOwner !== '' && prevLocalOwner !== nextUser.uid;
      const isNewDeviceForAccount = prevLocalOwner !== nextUser.uid;
      const hasPendingLocalDirty =
        !isSwitchingRegisteredAccount && getPendingDirtyUid() === nextUser.uid;

      if (existingSelf) {
        setCustomDisplayName(existingSelf.displayName);
        customDisplayNameRef.current = existingSelf.displayName;
        setSelfLeaderboardMeta({
          displayName: existingSelf.displayName,
          hasCustomName: Boolean(existingSelf.hasCustomName),
          lastNameChangeMs: existingSelf.lastNameChangeMs,
        });
      }

      // Merge high scores across local (unless switching accounts), cloud progress, and leaderboard entry
      const baseScores = isSwitchingRegisteredAccount
        ? { easy: 0, classic: 0, turbo: 0 }
        : highScoresRef.current;
      const mergedScores: HighScoreMap = {
        easy: Math.max(baseScores.easy, cloud?.bestEasy ?? 0),
        classic: Math.max(baseScores.classic, cloud?.bestClassic ?? 0),
        turbo: Math.max(baseScores.turbo, cloud?.bestTurbo ?? 0),
      };
      if (existingSelf && existingSelf.bestScore > mergedScores[existingSelf.difficulty]) {
        mergedScores[existingSelf.difficulty] = existingSelf.bestScore;
      }
      highScoresRef.current = mergedScores;
      setHighScores(mergedScores);
      saveHighScores(mergedScores);

      // Merge Seviyeli level progression
      const baseUnlockedLvl = isSwitchingRegisteredAccount ? 1 : unlockedLevelRef.current;
      const baseCompletedLvls = isSwitchingRegisteredAccount ? 0 : completedLevelsRef.current;
      const baseBestLvlScore = isSwitchingRegisteredAccount ? 0 : bestLevelScoreRef.current;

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
      unlockedLevelRef.current = nextUnlockedLvl;
      selectedLevelRef.current = nextUnlockedLvl;
      completedLevelsRef.current = nextCompletedLvls;
      bestLevelScoreRef.current = nextBestLvlScore;
      setUnlockedLevel(nextUnlockedLvl);
      setSelectedLevel(nextUnlockedLvl);
      setCompletedLevels(nextCompletedLvls);
      setBestLevelScore(nextBestLvlScore);

      if (cloud) {
        const localUpdated = profileUpdatedAtMsRef.current;
        const localIsEmpty =
          localUpdated === 0 &&
          peanutBankRef.current === 0 &&
          unlockedIdsRef.current.length <= DEFAULT_UNLOCKED_IDS.length;
        // Require a generous 10s lead to prevent phone clock skew from overwriting fresh local changes
        const cloudIsNewer =
          cloud.updatedAtMs !== undefined && cloud.updatedAtMs > localUpdated + 10000;

        if (!hasPendingLocalDirty && (isNewDeviceForAccount || localIsEmpty || cloudIsNewer)) {
          const localUnlockedForMerge = isSwitchingRegisteredAccount ? [] : unlockedIdsRef.current;
          const localNameColorsForMerge = isSwitchingRegisteredAccount
            ? []
            : unlockedNameColorsRef.current;

          const mergedUnlocked = Array.from(
            new Set([...DEFAULT_UNLOCKED_IDS, ...localUnlockedForMerge, ...cloud.unlockedIds])
          ).sort();
          const mergedNameColors = Array.from(
            new Set([
              ...DEFAULT_NAME_COLORS,
              ...localNameColorsForMerge,
              ...(cloud.unlockedNameColors || []),
            ])
          ).sort();

          const nextBank = isSwitchingRegisteredAccount
            ? cloud.peanutBank
            : Math.max(peanutBankRef.current, cloud.peanutBank);
          const nextUpgrades: UpgradesState = isSwitchingRegisteredAccount
            ? cloud.upgrades
            : {
                magnetLevel: Math.max(
                  upgradesRef.current.magnetLevel,
                  cloud.upgrades.magnetLevel
                ),
                doublePeanutLevel: Math.max(
                  upgradesRef.current.doublePeanutLevel,
                  cloud.upgrades.doublePeanutLevel
                ),
                shieldCount: Math.max(
                  upgradesRef.current.shieldCount,
                  cloud.upgrades.shieldCount
                ),
              };
          const nextCrates: CrateInventoryState = cloud.crateInventory
            ? isSwitchingRegisteredAccount
              ? cloud.crateInventory
              : {
                  standard: Math.max(
                    crateInventoryRef.current.standard,
                    cloud.crateInventory.standard
                  ),
                  epic: Math.max(crateInventoryRef.current.epic, cloud.crateInventory.epic),
                  mythic: Math.max(
                    crateInventoryRef.current.mythic,
                    cloud.crateInventory.mythic
                  ),
                  outfit: Math.max(
                    crateInventoryRef.current.outfit || 0,
                    cloud.crateInventory.outfit || 0
                  ),
                  leveled_outfit: Math.max(
                    crateInventoryRef.current.leveled_outfit || 0,
                    cloud.crateInventory.leveled_outfit || 0
                  ),
                  special: Math.max(
                    crateInventoryRef.current.special || 0,
                    cloud.crateInventory.special || 0
                  ),
                  toon_chaos: Math.max(
                    crateInventoryRef.current.toon_chaos || 0,
                    cloud.crateInventory.toon_chaos || 0
                  ),
                  toon_pet: Math.max(
                    crateInventoryRef.current.toon_pet || 0,
                    cloud.crateInventory.toon_pet || 0
                  ),
                  toon_costume: Math.max(
                    crateInventoryRef.current.toon_costume || 0,
                    cloud.crateInventory.toon_costume || 0
                  ),
                }
            : isSwitchingRegisteredAccount
              ? { ...DEFAULT_CRATE_INVENTORY }
              : crateInventoryRef.current;

          const safeClassicEquipped: EquippedCosmetics = COSMETIC_BY_ID[cloud.equipped.suit]?.leveledOnly
            ? { ...cloud.equipped, suit: 'suit_none' }
            : cloud.equipped;
          const nextLeveledBodyType = cloud.leveledBodyType || cloud.bodyType;
          const nextLeveledEquipped = cloud.leveledEquipped || {
            ...safeClassicEquipped,
            suit: 'suit_none',
          };
          const nextLeveledNameColor =
            cloud.leveledEquippedNameColor || cloud.equippedNameColor || 'name_default';
          const localAchForMerge = isSwitchingRegisteredAccount
            ? []
            : unlockedAchievementsRef.current;
          const mergedAchievements = Array.from(
            new Set([...localAchForMerge, ...(cloud.unlockedAchievements || [])])
          )
            .slice(0, 80)
            .sort();
          const nextCleanFlight = isSwitchingRegisteredAccount
            ? cloud.bestLeveledCleanFlightSec || 0
            : Math.max(bestLeveledCleanFlightSecRef.current, cloud.bestLeveledCleanFlightSec || 0);

          const nextPlayerXp = isSwitchingRegisteredAccount
            ? cloud.playerXp || 0
            : Math.max(playerXpRef.current, cloud.playerXp || 0);
          const nextTotalGames = isSwitchingRegisteredAccount
            ? cloud.totalGamesPlayed || 0
            : Math.max(totalGamesPlayedRef.current, cloud.totalGamesPlayed || 0);
          const nextTotalPipes = isSwitchingRegisteredAccount
            ? cloud.totalPipesPassed || 0
            : Math.max(totalPipesPassedRef.current, cloud.totalPipesPassed || 0);
          const nextTotalBosses = isSwitchingRegisteredAccount
            ? cloud.totalBossesDefeated || 0
            : Math.max(totalBossesDefeatedRef.current, cloud.totalBossesDefeated || 0);
          const nextClaimedLvlRewards = Array.from(
            new Set([
              ...(isSwitchingRegisteredAccount ? [] : claimedPlayerLevelRewardsRef.current),
              ...(cloud.claimedPlayerLevelRewards || []),
            ])
          );
          const nextProfileCustom = cloud.profileCustomization || profileCustomizationRef.current;
          const nextUnlockedProfileIds = Array.from(
            new Set([
              ...DEFAULT_UNLOCKED_PROFILE_IDS,
              ...(isSwitchingRegisteredAccount ? [] : unlockedProfileIdsRef.current),
              ...(cloud.unlockedProfileIds || []),
            ])
          ).sort();

          const localBp = isSwitchingRegisteredAccount
            ? createInitialBattlePassState(serverSeasonRef.current.seasonNumber)
            : battlePassRef.current;
          const cloudBp = cloud.battlePass || createInitialBattlePassState(serverSeasonRef.current.seasonNumber);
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
                    ),
                    claimedPremiumLevels: Array.from(
                      new Set([...localBp.claimedPremiumLevels, ...cloudBp.claimedPremiumLevels])
                    ),
                    questClaimedIds: Array.from(
                      new Set([...localBp.questClaimedIds, ...cloudBp.questClaimedIds])
                    ),
                    questProgress: (() => {
                      const qp: Record<string, number> = { ...localBp.questProgress };
                      Object.entries(cloudBp.questProgress || {}).forEach(([k, v]) => {
                        qp[k] = Math.max(qp[k] || 0, v);
                      });
                      return qp;
                    })(),
                    claimHistory: (cloudBp.claimHistory?.length || 0) >= (localBp.claimHistory?.length || 0)
                      ? cloudBp.claimHistory
                      : localBp.claimHistory,
                    archives: (cloudBp.archives?.length || 0) >= (localBp.archives?.length || 0)
                      ? cloudBp.archives
                      : localBp.archives,
                  };
          const nextBattlePass = rolloverBattlePassToSeason(
            mergedBpRaw,
            serverSeasonRef.current,
            Date.now() + serverOffsetMsRef.current
          );
          const friendMap = new Map<string, FriendRecord>();
          if (!isSwitchingRegisteredAccount) {
            friendsRef.current.forEach((f) => friendMap.set(f.uid, f));
          }
          (cloud.friends || []).forEach((f) => {
            if (!friendMap.has(f.uid)) friendMap.set(f.uid, f);
          });
          const nextFriends = Array.from(friendMap.values()).slice(0, 50);

          profileUpdatedAtMsRef.current = Math.max(
            Date.now(),
            cloud.updatedAtMs ?? 0
          );
          peanutBankRef.current = nextBank;
          unlockedIdsRef.current = mergedUnlocked;
          unlockedNameColorsRef.current = mergedNameColors;
          unlockedAchievementsRef.current = mergedAchievements;
          bestLeveledCleanFlightSecRef.current = nextCleanFlight;
          upgradesRef.current = nextUpgrades;
          crateInventoryRef.current = nextCrates;
          bodyTypeRef.current = cloud.bodyType;
          equippedRef.current = safeClassicEquipped;
          leveledBodyTypeRef.current = nextLeveledBodyType;
          leveledEquippedRef.current = nextLeveledEquipped;
          leveledNameColorRef.current = nextLeveledNameColor;
          playerXpRef.current = nextPlayerXp;
          totalGamesPlayedRef.current = nextTotalGames;
          totalPipesPassedRef.current = nextTotalPipes;
          totalBossesDefeatedRef.current = nextTotalBosses;
          claimedPlayerLevelRewardsRef.current = nextClaimedLvlRewards;
          profileCustomizationRef.current = nextProfileCustom;
          unlockedProfileIdsRef.current = nextUnlockedProfileIds;
          battlePassRef.current = nextBattlePass;
          friendsRef.current = nextFriends;

          setPeanutBank(nextBank);
          setBodyType(cloud.bodyType);
          setLeveledBodyType(nextLeveledBodyType);
          if (cloud.preferredGameMode) {
            gameModeRef.current = cloud.preferredGameMode;
            setGameMode(cloud.preferredGameMode);
          }
          if (cloud.preferredDifficulty) {
            difficultyRef.current = cloud.preferredDifficulty;
            setDifficulty(cloud.preferredDifficulty);
          }
          setEquipped(safeClassicEquipped);
          setLeveledEquipped(nextLeveledEquipped);
          setUnlockedIds(mergedUnlocked);
          setUnlockedNameColors(mergedNameColors);
          setUnlockedAchievements(mergedAchievements);
          setBestLeveledCleanFlightSec(nextCleanFlight);
          if (cloud.equippedNameColor) {
            equippedNameColorRef.current = cloud.equippedNameColor;
            setEquippedNameColor(cloud.equippedNameColor);
          }
          setLeveledNameColor(nextLeveledNameColor);
          setUpgrades(nextUpgrades);
          setCrateInventory(nextCrates);
          setPlayerXp(nextPlayerXp);
          setTotalGamesPlayed(nextTotalGames);
          setTotalPipesPassed(nextTotalPipes);
          setTotalBossesDefeated(nextTotalBosses);
          setClaimedPlayerLevelRewards(nextClaimedLvlRewards);
          setProfileCustomization(nextProfileCustom);
          setUnlockedProfileIds(nextUnlockedProfileIds);
          setBattlePass(nextBattlePass);
          setFriends(nextFriends);
        } else {
          // Local session is authoritative (dirty local mutation or newer local timestamp):
          // Keep local equipped/bank/crates/upgrades, only union unlocks & achievements from cloud unless dirty
          if (!hasPendingLocalDirty) {
            setPeanutBank((prev) => {
              const next = Math.max(prev, cloud.peanutBank);
              peanutBankRef.current = next;
              return next;
            });
            setUnlockedIds((prev) => {
              const next = Array.from(
                new Set([...DEFAULT_UNLOCKED_IDS, ...prev, ...cloud.unlockedIds])
              ).sort();
              unlockedIdsRef.current = next;
              return next;
            });
            setUnlockedNameColors((prev) => {
              const next = Array.from(
                new Set([
                  ...DEFAULT_NAME_COLORS,
                  ...prev,
                  ...(cloud.unlockedNameColors || []),
                ])
              ).sort();
              unlockedNameColorsRef.current = next;
              return next;
            });
            setUnlockedProfileIds((prev) => {
              const next = Array.from(
                new Set([
                  ...DEFAULT_UNLOCKED_PROFILE_IDS,
                  ...prev,
                  ...(cloud.unlockedProfileIds || []),
                ])
              ).sort();
              unlockedProfileIdsRef.current = next;
              return next;
            });
            if (typeof cloud.playerXp === 'number') {
              setPlayerXp((prev) => {
                const next = Math.max(prev, cloud.playerXp || 0);
                playerXpRef.current = next;
                return next;
              });
            }
            if (cloud.battlePass) {
              setBattlePass((prev) => {
                if (prev.seasonNumber !== cloud.battlePass!.seasonNumber) {
                  return cloud.battlePass!.seasonNumber > prev.seasonNumber ? cloud.battlePass! : prev;
                }
                const next: BattlePassState = {
                  ...prev,
                  passXp: Math.max(prev.passXp, cloud.battlePass!.passXp),
                  isPremium: Boolean(prev.isPremium || cloud.battlePass!.isPremium),
                  claimedFreeLevels: Array.from(
                    new Set([...prev.claimedFreeLevels, ...cloud.battlePass!.claimedFreeLevels])
                  ),
                  claimedPremiumLevels: Array.from(
                    new Set([...prev.claimedPremiumLevels, ...cloud.battlePass!.claimedPremiumLevels])
                  ),
                };
                battlePassRef.current = next;
                return next;
              });
            }
            setUpgrades((prev) => {
              const next = {
                magnetLevel: Math.max(prev.magnetLevel, cloud.upgrades.magnetLevel),
                doublePeanutLevel: Math.max(
                  prev.doublePeanutLevel,
                  cloud.upgrades.doublePeanutLevel
                ),
                shieldCount: Math.max(prev.shieldCount, cloud.upgrades.shieldCount),
              };
              upgradesRef.current = next;
              return next;
            });
            if (cloud.crateInventory) {
              setCrateInventory((prev) => {
                const next = {
                  standard: Math.max(prev.standard, cloud.crateInventory!.standard),
                  epic: Math.max(prev.epic, cloud.crateInventory!.epic),
                  mythic: Math.max(prev.mythic, cloud.crateInventory!.mythic),
                  outfit: Math.max(prev.outfit || 0, cloud.crateInventory!.outfit || 0),
                  leveled_outfit: Math.max(
                    prev.leveled_outfit || 0,
                    cloud.crateInventory!.leveled_outfit || 0
                  ),
                  special: Math.max(prev.special || 0, cloud.crateInventory!.special || 0),
                  toon_chaos: Math.max(prev.toon_chaos || 0, cloud.crateInventory!.toon_chaos || 0),
                  toon_pet: Math.max(prev.toon_pet || 0, cloud.crateInventory!.toon_pet || 0),
                  toon_costume: Math.max(
                    prev.toon_costume || 0,
                    cloud.crateInventory!.toon_costume || 0
                  ),
                };
                crateInventoryRef.current = next;
                return next;
              });
            }
          }
          if (cloud.unlockedAchievements && cloud.unlockedAchievements.length > 0) {
            setUnlockedAchievements((prev) =>
              Array.from(new Set([...prev, ...cloud.unlockedAchievements!]))
                .slice(0, 80)
                .sort()
            );
          }
          if (typeof cloud.bestLeveledCleanFlightSec === 'number') {
            setBestLeveledCleanFlightSec((prev) =>
              Math.max(prev, cloud.bestLeveledCleanFlightSec || 0)
            );
          }
        }

        const todayKey = getTodayDateKey();
        if (cloud.dailyQuestsDate === todayKey) {
          setDailyQuestsState((prev) => {
            const base =
              !isSwitchingRegisteredAccount && prev.dateKey === todayKey
                ? prev
                : createEmptyDailyQuestsState(todayKey);
            const mergedProgress: Record<string, number> = { ...base.progress };
            if (cloud.dailyQuestsProgress) {
              Object.entries(cloud.dailyQuestsProgress).forEach(([k, v]) => {
                mergedProgress[k] = Math.max(mergedProgress[k] || 0, v);
              });
            }
            const mergedClaimed = Array.from(
              new Set([...base.claimedIds, ...(cloud.dailyQuestsClaimed || [])])
            ).slice(0, 3);
            return {
              dateKey: todayKey,
              progress: mergedProgress,
              claimedIds: mergedClaimed,
            };
          });
        } else if (isSwitchingRegisteredAccount) {
          setDailyQuestsState(createEmptyDailyQuestsState(todayKey));
        }

        if (Array.isArray(cloud.savedCharacters)) {
          setSavedCharacters((prev) => {
            if (isSwitchingRegisteredAccount) {
              return cloud.savedCharacters!.slice(0, 12);
            }
            const byId = new Map<string, SavedCharacterPreset>();
            for (const cp of cloud.savedCharacters!) {
              byId.set(cp.id, cp);
            }
            for (const p of prev) {
              if (!byId.has(p.id)) byId.set(p.id, p);
            }
            return Array.from(byId.values()).slice(0, 12);
          });
        }
      } else if (isSwitchingRegisteredAccount) {
        const clean = createDefaultProfile();
        profileUpdatedAtMsRef.current = 0;
        peanutBankRef.current = clean.peanutBank;
        unlockedIdsRef.current = clean.unlockedIds;
        unlockedNameColorsRef.current = clean.unlockedNameColors;
        equippedNameColorRef.current = clean.equippedNameColor;
        leveledBodyTypeRef.current = clean.leveledBodyType;
        leveledEquippedRef.current = clean.leveledEquipped;
        leveledNameColorRef.current = clean.leveledEquippedNameColor;
        unlockedAchievementsRef.current = clean.unlockedAchievements;
        bestLeveledCleanFlightSecRef.current = clean.bestLeveledCleanFlightSec;
        upgradesRef.current = clean.upgrades;
        crateInventoryRef.current = clean.crateInventory;
        bodyTypeRef.current = clean.bodyType;
        equippedRef.current = clean.equipped;
        gameModeRef.current = clean.gameMode;
        unlockedLevelRef.current = clean.unlockedLevel;
        selectedLevelRef.current = clean.unlockedLevel;
        completedLevelsRef.current = clean.completedLevels;
        bestLevelScoreRef.current = clean.bestLevelScore;
        playerXpRef.current = clean.playerXp;
        totalGamesPlayedRef.current = clean.totalGamesPlayed;
        totalPipesPassedRef.current = clean.totalPipesPassed;
        totalBossesDefeatedRef.current = clean.totalBossesDefeated;
        claimedPlayerLevelRewardsRef.current = clean.claimedPlayerLevelRewards;
        profileCustomizationRef.current = clean.profileCustomization;
        unlockedProfileIdsRef.current = clean.unlockedProfileIds;
        battlePassRef.current = createInitialBattlePassState(serverSeasonRef.current.seasonNumber);
        friendsRef.current = clean.friends;
        setGameMode(clean.gameMode);
        setDifficulty(clean.difficulty);
        setBodyType(clean.bodyType);
        setLeveledBodyType(clean.leveledBodyType);
        setUnlockedLevel(clean.unlockedLevel);
        setSelectedLevel(clean.unlockedLevel);
        setCompletedLevels(clean.completedLevels);
        setBestLevelScore(clean.bestLevelScore);
        setPeanutBank(clean.peanutBank);
        setUnlockedIds(clean.unlockedIds);
        setEquipped(clean.equipped);
        setLeveledEquipped(clean.leveledEquipped);
        setUnlockedNameColors(clean.unlockedNameColors);
        setEquippedNameColor(clean.equippedNameColor);
        setLeveledNameColor(clean.leveledEquippedNameColor);
        setUnlockedAchievements(clean.unlockedAchievements);
        setBestLeveledCleanFlightSec(clean.bestLeveledCleanFlightSec);
        setUpgrades(clean.upgrades);
        setCrateInventory(clean.crateInventory);
        setPlayerXp(clean.playerXp);
        setTotalGamesPlayed(clean.totalGamesPlayed);
        setTotalPipesPassed(clean.totalPipesPassed);
        setTotalBossesDefeated(clean.totalBossesDefeated);
        setClaimedPlayerLevelRewards(clean.claimedPlayerLevelRewards);
        setProfileCustomization(clean.profileCustomization);
        setUnlockedProfileIds(clean.unlockedProfileIds);
        setBattlePass(battlePassRef.current);
        setFriends(clean.friends);
        setSavedCharacters([]);
        setDailyQuestsState(createEmptyDailyQuestsState(getTodayDateKey()));
      }

      try {
        localStorage.setItem(PROFILE_OWNER_UID_KEY, nextUser.uid);
      } catch {
        // Ignore storage errors
      }

      // Only auto-grant creator starter pack on fresh/nearly-empty inventory so custom choices & sells persist across F5
      const currentUnlockedLen = Math.max(
        unlockedIdsRef.current.length,
        cloud?.unlockedIds.length ?? 0
      );
      if (
        creator &&
        currentUnlockedLen <= DEFAULT_UNLOCKED_IDS.length + 2 &&
        peanutBankRef.current < 100 &&
        (cloud?.peanutBank ?? 0) < 100
      ) {
        grantCreatorEverything();
      } else if (
        creator &&
        Math.max(
          unlockedNameColorsRef.current.length,
          cloud?.unlockedNameColors?.length ?? 0
        ) <= 1
      ) {
        const allNameColorIds = NAME_COLOR_CATALOG.map((n) => n.id);
        unlockedNameColorsRef.current = allNameColorIds;
        setUnlockedNameColors(allNameColorIds);
      }

      cloudHydratedUidRef.current = nextUser.uid;
      setCloudHydratedUid(nextUser.uid);

      const bestLocal = Math.max(mergedScores.easy, mergedScores.classic, mergedScores.turbo);
      const lvlProgress = getPlayerLevelProgress(playerXpRef.current);
      try {
        const syncRes = await submitLeaderboardScore({
          user: nextUser,
          score: bestLocal,
          difficulty: difficultyRef.current,
          bodyType: bodyTypeRef.current,
          equipped: equippedRef.current,
          nameColorId: equippedNameColorRef.current,
          profileCustomization: profileCustomizationRef.current,
          playerLevel: lvlProgress.level,
          playerXp: playerXpRef.current,
          forceWrite: creator,
        });
        if (epoch !== authEpoch) return;
        setCustomDisplayName(syncRes.displayName);
        customDisplayNameRef.current = syncRes.displayName;
        setSelfLeaderboardMeta({
          displayName: syncRes.displayName,
          hasCustomName: syncRes.hasCustomName,
          lastNameChangeMs: syncRes.lastNameChangeMs,
        });

        if (nextUnlockedLvl > 1 || nextCompletedLvls > 0) {
          submitLeveledLeaderboardScore({
            user: nextUser,
            maxLevel: nextUnlockedLvl,
            bestLevelScore: nextBestLvlScore,
            completedLevels: nextCompletedLvls,
            difficulty:
              nextUnlockedLvl > 10 && leveledDifficultyRef.current === 'turbo'
                ? 'turbo'
                : 'classic',
            bodyType: 'normal',
            equipped: leveledEquippedRef.current,
            nameColorId: leveledNameColorRef.current,
            profileCustomization: profileCustomizationRef.current,
            playerLevel: lvlProgress.level,
            playerXp: playerXpRef.current,
            customDisplayName: syncRes.displayName,
            forceWrite: creator,
          }).catch(() => {});
        }
      } catch {
        // Leaderboard sync error must never block profile cloud hydration
      }

      if (creator) {
        cleanupDuplicateCreatorLeaderboardEntries(nextUser)
          .then(({ highestMergedScore }) => {
            if (highestMergedScore > bestLocal) {
              const boosted = {
                ...highScoresRef.current,
                [difficultyRef.current]: Math.max(
                  highScoresRef.current[difficultyRef.current],
                  highestMergedScore
                ),
              };
              highScoresRef.current = boosted;
              setHighScores(boosted);
              saveHighScores(boosted);
            }
          })
          .catch(() => {});
      }
    };

    const unsub = subscribeAuthState(async (nextUser) => {
      // Do not reset cloud hydration or re-overwrite local state on display-name updates for the same uid
      if (nextUser && !nextUser.isGuest && cloudHydratedUidRef.current === nextUser.uid) {
        setUser(nextUser);
        userRef.current = nextUser;
        setCustomDisplayName(nextUser.displayName);
        customDisplayNameRef.current = nextUser.displayName;
        return;
      }

      authEpoch++;
      const epoch = authEpoch;
      if (cloudRetryTimer !== null) {
        window.clearTimeout(cloudRetryTimer);
        cloudRetryTimer = null;
      }
      cloudHydratedUidRef.current = null;
      setCloudHydratedUid(null);
      setUser(nextUser);
      userRef.current = nextUser;
      if (unsubBanned) {
        unsubBanned();
        unsubBanned = null;
      }

      if (nextUser && !nextUser.isGuest) {
        void hydrateRegisteredUser(nextUser, epoch);
      } else if (nextUser && nextUser.isGuest) {
        const ip = clientIpRef.current || (await fetchClientIp());
        if (epoch !== authEpoch) return;
        clientIpRef.current = ip;
        cloudHydratedUidRef.current = null;
        setCloudHydratedUid(null);
        setCustomDisplayName(nextUser.displayName);
        customDisplayNameRef.current = nextUser.displayName;
        setSelfLeaderboardMeta(null);
        setIsCreatorPanelOpen(false);
        setGodMode(false);
        setSpeedMultiplier(1);
        setBannedIps([]);
        setBannedUids([]);
        const banResult = await checkIfBanned(ip.ipKey, nextUser.uid);
        if (epoch === authEpoch) {
          setBanStatus(banResult);
          let guestChosen = false;
          try {
            guestChosen = Boolean(localStorage.getItem(GUEST_NAME_CHOSEN_KEY));
          } catch {
            guestChosen = false;
          }
          if (!banResult.banned && !guestChosen && !guestPromptShownRef.current) {
            guestPromptShownRef.current = true;
            setIsGuestNameModalOpen(true);
          }
        }
      } else {
        const ip = clientIpRef.current || (await fetchClientIp());
        if (epoch !== authEpoch) return;
        clientIpRef.current = ip;
        cloudHydratedUidRef.current = null;
        setCloudHydratedUid(null);
        setCustomDisplayName('');
        customDisplayNameRef.current = '';
        setSelfLeaderboardMeta(null);
        setIsCreatorPanelOpen(false);
        setGodMode(false);
        setSpeedMultiplier(1);
        setBannedIps([]);
        setBannedUids([]);
        const banResult = await checkIfBanned(ip.ipKey);
        if (epoch === authEpoch) {
          setBanStatus(banResult);
          if (!banResult.banned && !guestPromptShownRef.current) {
            guestPromptShownRef.current = true;
            setIsGuestNameModalOpen(true);
          }
        }
      }
    });
    return () => {
      unsub();
      if (unsubBanned) unsubBanned();
    };
  }, [grantCreatorEverything]);

  // Subscribe to real-time Klasik & Seviyeli Leaderboards
  useEffect(() => {
    const unsubClassic = subscribeLeaderboard(
      (entries) => {
        setLeaderboardEntries(entries);
        setLeaderboardLoading(false);
        setLeaderboardError(null);
        const currentUid = userRef.current?.uid;
        if (currentUid) {
          const selfEntry = entries.find((e) => e.uid === currentUid);
          if (selfEntry) {
            setCustomDisplayName(selfEntry.displayName);
            customDisplayNameRef.current = selfEntry.displayName;
            setSelfLeaderboardMeta({
              displayName: selfEntry.displayName,
              hasCustomName: Boolean(selfEntry.hasCustomName),
              lastNameChangeMs: selfEntry.lastNameChangeMs,
            });
          }
        }
      },
      (err) => {
        setLeaderboardLoading(false);
        setLeaderboardError(err.message);
      }
    );

    const unsubLeveled = subscribeLeveledLeaderboard(
      (entries) => {
        setLeveledEntries(entries);
        setLeveledLoading(false);
        setLeveledError(null);
      },
      (err) => {
        setLeveledLoading(false);
        setLeveledError(err.message);
      }
    );

    return () => {
      unsubClassic();
      unsubLeveled();
    };
  }, []);

  const showBanner = useCallback((msg: string, duration = 2800) => {
    setDropBanner(msg);
    if (dropBannerTimerRef.current) window.clearTimeout(dropBannerTimerRef.current);
    dropBannerTimerRef.current = window.setTimeout(() => setDropBanner(null), duration);
  }, []);

  const advanceDailyQuests = useCallback(
    (event: 'pipe' | 'peanut' | 'crate' | 'run_end') => {
      const todayKey = getTodayDateKey();
      const todaysQuests = getDailyQuestsForDate(todayKey);
      const currentScore = scoreRef.current;
      const activeBody = activeBodyTypeRef.current;
      const activeDiff = activeDifficultyRef.current;
      const pipesThisRun = runPipesPassedRef.current;
      const peanutsThisRun = runPeanutPickupsRef.current;

      setDailyQuestsState((prev) => {
        const base = prev.dateKey === todayKey ? prev : createEmptyDailyQuestsState(todayKey);
        const nextProgress: Record<string, number> = { ...base.progress };
        let changed = base.dateKey !== prev.dateKey;
        let newlyCompletedQuest: DailyQuestDefinition | null = null;

        for (const q of todaysQuests) {
          const oldVal = nextProgress[q.id] || 0;
          let nextVal = oldVal;

          if (event === 'pipe') {
            if (q.metric === 'pipes_total') nextVal = oldVal + 1;
            if (q.metric === 'pipes_single') nextVal = Math.max(oldVal, pipesThisRun);
          } else if (event === 'peanut') {
            if (q.metric === 'peanuts_total') nextVal = oldVal + 1;
            if (q.metric === 'peanuts_single') nextVal = Math.max(oldVal, peanutsThisRun);
          } else if (event === 'crate') {
            if (q.metric === 'crates_total') nextVal = oldVal + 1;
          } else if (event === 'run_end') {
            if (q.metric === 'runs_total') nextVal = oldVal + 1;
          }

          if (q.metric === 'body_score' && q.requiredBodyType === activeBody) {
            nextVal = Math.max(oldVal, currentScore);
          }
          if (q.metric === 'diff_score' && q.requiredDifficulty === activeDiff) {
            nextVal = Math.max(oldVal, currentScore);
          }

          nextVal = Math.min(q.target, nextVal);
          if (nextVal !== oldVal) {
            nextProgress[q.id] = nextVal;
            changed = true;
            if (oldVal < q.target && nextVal >= q.target) {
              newlyCompletedQuest = q;
            }
          }
        }

        if (newlyCompletedQuest) {
          showBanner(
            `Görev Tamamlandı: ${newlyCompletedQuest.title} (+${newlyCompletedQuest.rewardPeanuts}F)`,
            3000
          );
        }

        return changed ? { ...base, progress: nextProgress } : prev;
      });
    },
    [showBanner]
  );

  const handleClaimQuestReward = useCallback(
    (quest: DailyQuestDefinition) => {
      const todayKey = getTodayDateKey();
      setDailyQuestsState((prev) => {
        const base = prev.dateKey === todayKey ? prev : createEmptyDailyQuestsState(todayKey);
        const val = base.progress[quest.id] || 0;
        if (val < quest.target || base.claimedIds.includes(quest.id)) return prev;
        setPeanutBank((p) => p + quest.rewardPeanuts);
        soundEngine.playCrateUnlock();
        return {
          ...base,
          claimedIds: [...base.claimedIds, quest.id],
        };
      });
    },
    []
  );

  const handleClaimAllQuestRewards = useCallback(() => {
    const todayKey = getTodayDateKey();
    const todaysQuests = getDailyQuestsForDate(todayKey);
    setDailyQuestsState((prev) => {
      const base = prev.dateKey === todayKey ? prev : createEmptyDailyQuestsState(todayKey);
      let totalReward = 0;
      const nextClaimed = [...base.claimedIds];
      for (const q of todaysQuests) {
        if ((base.progress[q.id] || 0) >= q.target && !nextClaimed.includes(q.id)) {
          totalReward += q.rewardPeanuts;
          nextClaimed.push(q.id);
        }
      }
      if (totalReward <= 0) return prev;
      setPeanutBank((p) => p + totalReward);
      soundEngine.playCrateUnlock();
      return {
        ...base,
        claimedIds: nextClaimed,
      };
    });
  }, []);

  const spawnTrailParticles = useCallback((x: number, y: number, count: number, isFlap: boolean) => {
    const quality = graphicsQualityRef.current;
    const cap = quality === 'low' ? 12 : quality === 'medium' ? 24 : 48;
    if (particlesRef.current.length >= cap) return;
    const emitCount =
      quality === 'low'
        ? 1
        : quality === 'medium'
          ? Math.max(1, Math.ceil(count * 0.5))
          : count;
    const trailItem = COSMETIC_BY_ID[activeEquippedRef.current.trail] || COSMETIC_BY_ID['trail_none'];
    const rainbowPalette = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'];

    for (let i = 0; i < emitCount; i++) {
      let color = trailItem.previewColor;
      let type: Particle['type'] = 'puff';
      let glyph: Particle['glyph'];

      if (trailItem.shape === 'rainbow' || trailItem.shape === 'confetti') {
        color = rainbowPalette[Math.floor(Math.random() * rainbowPalette.length)];
        type = 'spark';
      } else if (trailItem.shape === 'aurora') {
        color = i % 2 === 0 ? '#2DD4BF' : '#A855F7';
        type = 'puff';
      } else if (trailItem.shape === 'royal') {
        color = i % 2 === 0 ? '#9333EA' : '#FACC15';
        type = 'spark';
      } else if (trailItem.shape === 'music') {
        color = i % 2 === 0 ? '#38BDF8' : '#F472B6';
        type = 'spark';
        glyph = 'note';
      } else if (trailItem.shape === 'binary') {
        color = i % 2 === 0 ? '#22C55E' : '#86EFAC';
        type = 'spark';
        glyph = 'binary';
      } else if (trailItem.shape === 'butterflies') {
        color = i % 2 === 0 ? '#F472B6' : '#FDE047';
        type = 'spark';
        glyph = 'butterfly';
      } else if (trailItem.shape === 'orbit_moons') {
        color = i % 2 === 0 ? '#FDE047' : '#A855F7';
        type = 'spark';
        glyph = 'moon';
      } else if (trailItem.shape === 'golden_rings') {
        const useSpark = i % 3 === 2;
        color = useSpark ? '#7DD3FC' : i % 2 === 0 ? '#FACC15' : '#FEF08A';
        type = useSpark ? 'spark' : 'ring';
        glyph = useSpark ? undefined : 'golden_ring';
      } else if (trailItem.shape === 'black_eclipse') {
        const useSpark = i % 3 === 2;
        color = useSpark ? '#F43F5E' : '#A855F7';
        type = useSpark ? 'spark' : 'ring';
        glyph = useSpark ? undefined : 'black_eclipse';
      } else if (trailItem.shape === 'bubble_fish') {
        const isFish = i % 3 === 0;
        color = isFish ? trailItem.accentColor || '#FB923C' : trailItem.previewColor;
        type = isFish ? 'spark' : 'ring';
        glyph = isFish ? 'fish' : 'bubble';
      } else if (trailItem.shape === 'retro_synth') {
        const useBar = i % 3 !== 2;
        color = i % 2 === 0 ? '#22D3EE' : '#EC4899';
        type = useBar ? 'spark' : 'ring';
        glyph = useBar ? 'retro_vhs' : undefined;
      } else if (trailItem.shape === 'cosmic_coffee') {
        color = i % 2 === 0 ? '#FDE047' : '#B45309';
        type = 'spark';
        glyph = 'lightning_bolt';
      } else if (trailItem.id === 'trail_neon_bolts') {
        color = i % 2 === 0 ? '#22D3EE' : '#EC4899';
        type = i % 2 === 0 ? 'ring' : 'spark';
      } else if (trailItem.shape === 'ring') {
        type = 'ring';
      } else if (trailItem.shape === 'spark') {
        type = 'spark';
      }

      particlesRef.current.push({
        x: x - 16 + (Math.random() - 0.5) * 10,
        y: y + 4 + (Math.random() - 0.5) * 12,
        vx: (isFlap ? -75 : -45) - Math.random() * 65,
        vy: (isFlap ? 28 : 0) + (Math.random() - 0.5) * 70,
        size: isFlap ? 4 + Math.random() * 4 : 3 + Math.random() * 2.5,
        life: 0.36 + Math.random() * 0.2,
        maxLife: 0.56,
        color,
        type,
        glyph,
      });
    }
  }, []);

  const spawnCrashParticles = useCallback((x: number, y: number, isShieldBreak = false) => {
    for (let i = 0; i < 18; i++) {
      const angle = (Math.PI * 2 * i) / 18 + Math.random() * 0.3;
      const speed = 90 + Math.random() * 170;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3.5 + Math.random() * 4.5,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color: isShieldBreak
          ? i % 2 === 0
            ? '#38BDF8'
            : '#E0F2FE'
          : i % 3 === 0
            ? '#FBBF24'
            : i % 2 === 0
              ? '#F87171'
              : '#FFFFFF',
        type: 'spark',
      });
    }
  }, []);

  const spawnPeanutParticles = useCallback((x: number, y: number) => {
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12;
      const speed = 70 + Math.random() * 90;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.random() * 3,
        life: 0.4 + Math.random() * 0.15,
        maxLife: 0.55,
        color: i % 2 === 0 ? '#FDE047' : '#F59E0B',
        type: 'spark',
      });
    }
  }, []);

  const spawnCrateParticles = useCallback((x: number, y: number) => {
    const colors = ['#A855F7', '#FACC15', '#38BDF8', '#F472B6'];
    for (let i = 0; i < 20; i++) {
      const angle = (Math.PI * 2 * i) / 20;
      const speed = 80 + Math.random() * 130;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + Math.random() * 3.5,
        life: 0.55 + Math.random() * 0.2,
        maxLife: 0.75,
        color: colors[i % colors.length],
        type: 'spark',
      });
    }
  }, []);

  const spawnLevelCompleteFireworks = useCallback((cx: number, cy: number) => {
    const colors = ['#34D399', '#FACC15', '#38BDF8', '#F472B6', '#A855F7', '#FFFFFF'];
    const origins = [
      { x: cx, y: cy },
      { x: WORLD_WIDTH * 0.35, y: WORLD_HEIGHT * 0.3 },
      { x: WORLD_WIDTH * 0.65, y: WORLD_HEIGHT * 0.25 },
    ];
    origins.forEach((orig, oIdx) => {
      const count = oIdx === 0 ? 20 : 12;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
        const speed = 95 + Math.random() * 185;
        particlesRef.current.push({
          x: orig.x,
          y: orig.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 4 + Math.random() * 4,
          life: 0.75 + Math.random() * 0.35,
          maxLife: 1.1,
          color: colors[(i + oIdx) % colors.length],
          type: i % 3 === 0 ? 'ring' : 'spark',
        });
      }
    });
    floatingTextsRef.current.push({
      x: cx,
      y: Math.max(70, cy - 34),
      text: 'BÖLÜM TAMAM!',
      color: '#34D399',
      life: 1.4,
      maxLife: 1.4,
    });
  }, []);

  const checkAndUnlockLeveledAchievements = useCallback(() => {
    if (gameModeRef.current !== 'leveled') return;
    const currentSet = new Set(unlockedAchievementsRef.current);
    const newlyEarned: AchievementDefinition[] = [];

    for (const ach of LEVELED_ACHIEVEMENTS) {
      if (currentSet.has(ach.id)) continue;
      let satisfied = false;
      if (ach.category === 'score') {
        satisfied = scoreRef.current >= ach.target;
      } else if (ach.category === 'flight') {
        satisfied = leveledCleanFlightSecRef.current >= ach.target;
      } else if (ach.category === 'level') {
        satisfied = completedLevelsRef.current >= ach.target;
      }
      if (satisfied) {
        currentSet.add(ach.id);
        newlyEarned.push(ach);
      }
    }

    if (newlyEarned.length === 0) return;

    const nextIds = Array.from(currentSet).slice(0, 80).sort();
    unlockedAchievementsRef.current = nextIds;
    setUnlockedAchievements(nextIds);
    setNewlyUnlockedAchievements((prev) => [...prev, ...newlyEarned]);

    let bonusPeanuts = 0;
    const crateAdditions: Partial<CrateInventoryState> = {};
    const unlockedProfAdditions: string[] = [];
    for (const ach of newlyEarned) {
      bonusPeanuts += ach.rewardPeanuts;
      if (ach.rewardCrateTier) {
        crateAdditions[ach.rewardCrateTier] = (crateAdditions[ach.rewardCrateTier] || 0) + 1;
      }
      if (ach.rewardProfileItemId) {
        unlockedProfAdditions.push(ach.rewardProfileItemId);
      }
    }
    if (bonusPeanuts > 0) {
      setPeanutBank((prev) => prev + bonusPeanuts);
    }
    if (unlockedProfAdditions.length > 0) {
      setUnlockedProfileIds((prev) => {
        const next = Array.from(new Set([...prev, ...unlockedProfAdditions])).sort();
        unlockedProfileIdsRef.current = next;
        return next;
      });
    }
    if (Object.keys(crateAdditions).length > 0) {
      setCrateInventory((prev) => {
        const next = { ...prev };
        (Object.entries(crateAdditions) as [CrateTier, number][]).forEach(([tier, qty]) => {
          next[tier] = Math.min(9999, (next[tier] || 0) + qty);
        });
        return next;
      });
    }

    const latest = newlyEarned[newlyEarned.length - 1];
    soundEngine.playAchievementUnlock();
    showBanner(
      `Madalya Kazanıldı: ${latest.title} (+${bonusPeanuts}F${latest.rewardCrateTier ? ' + Kasa' : ''})!`,
      3400
    );
  }, [showBanner]);

  const spawnScoreEffect = useCallback((x: number, y: number, label: string) => {
    const effectId = profileCustomizationRef.current.scoreEffectId || 'se_default';
    if (effectId === 'se_default') return;

    const paletteMap: Record<string, string[]> = {
      se_bp_free_6: ['#7DD3FC', '#38BDF8', '#E0F2FE'],
      se_bp_free_23: ['#34D399', '#10B981', '#A7F3D0'],
      se_bp_free_47: ['#FDE047', '#FACC15', '#FFFFFF'],
      se_bp_prem_6: ['#22D3EE', '#EC4899', '#A855F7'],
      se_bp_prem_19: ['#F97316', '#FACC15', '#EF4444'],
      se_bp_prem_35: ['#F43F5E', '#FDE047', '#38BDF8', '#A855F7'],
    };
    const colors = paletteMap[effectId] || ['#FACC15', '#FFFFFF'];
    const count =
      effectId === 'se_bp_prem_35' ? 14 : effectId.startsWith('se_bp_prem') ? 10 : 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const spd = 60 + Math.random() * 110;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: effectId === 'se_bp_prem_35' ? 5 : 3.5,
        life: 0.48,
        maxLife: 0.48,
        color: colors[i % colors.length],
        type: i % 3 === 0 ? 'ring' : 'spark',
      });
    }
    floatingTextsRef.current.push({
      x: x + 10,
      y: y - 16,
      text: label,
      color: colors[0],
      life: 0.72,
      maxLife: 0.72,
    });
  }, []);

  const spawnEntryEffect = useCallback((x: number, y: number) => {
    const entryId = profileCustomizationRef.current.entryAnimId || 'ea_none';
    if (entryId === 'ea_none') return;
    const palette =
      entryId === 'ea_bp_prem_15'
        ? ['#22D3EE', '#A855F7', '#E0F2FE']
        : entryId === 'ea_bp_prem_30'
          ? ['#FACC15', '#F97316', '#FFFFFF']
          : ['#F43F5E', '#38BDF8', '#FACC15', '#A855F7'];
    const ringCount = entryId === 'ea_bp_prem_47' ? 22 : 16;
    for (let i = 0; i < ringCount; i++) {
      const ang = (Math.PI * 2 * i) / ringCount;
      const spd = 110 + Math.random() * 140;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4.5 + Math.random() * 3,
        life: 0.65,
        maxLife: 0.65,
        color: palette[i % palette.length],
        type: i % 4 === 0 ? 'ring' : 'spark',
      });
    }
    floatingTextsRef.current.push({
      x: x + 18,
      y: Math.max(60, y - 34),
      text:
        entryId === 'ea_bp_prem_47'
          ? 'İMPARATOR GİRİŞİ!'
          : entryId === 'ea_bp_prem_30'
            ? 'METEOR KALKIŞI!'
            : 'SİBER IŞINLANMA!',
      color: palette[0],
      life: 1.0,
      maxLife: 1.0,
    });
  }, []);

  const spawnWinEffect = useCallback(
    (x: number, y: number) => {
      const winId = profileCustomizationRef.current.winAnimId || 'wa_default';
      spawnLevelCompleteFireworks(x, y);
      if (winId === 'wa_default') return;
      const colors =
        winId === 'wa_bp_prem_39'
          ? ['#F43F5E', '#22D3EE', '#FDE047', '#A855F7', '#34D399']
          : ['#FACC15', '#EC4899', '#FDE047', '#FFFFFF'];
      const extraCount = winId === 'wa_bp_prem_39' ? 32 : 22;
      for (let i = 0; i < extraCount; i++) {
        const ang = (Math.PI * 2 * i) / extraCount + Math.random() * 0.2;
        const spd = 120 + Math.random() * 200;
        particlesRef.current.push({
          x: WORLD_WIDTH * (0.25 + (i % 3) * 0.25),
          y: WORLD_HEIGHT * 0.38,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 45,
          size: 5 + Math.random() * 4,
          life: 1.05,
          maxLife: 1.05,
          color: colors[i % colors.length],
          type: i % 2 === 0 ? 'spark' : 'ring',
        });
      }
      floatingTextsRef.current.push({
        x: WORLD_WIDTH * 0.5,
        y: 88,
        text: winId === 'wa_bp_prem_39' ? 'SÜPERNOVA ZAFERİ!' : 'ALTIN KONFETİ ŞÖLENİ!',
        color: colors[0],
        life: 1.35,
        maxLife: 1.35,
      });
    },
    [spawnLevelCompleteFireworks]
  );

  const triggerProfileFx = useCallback(
    (fxType: 'score' | 'entry' | 'win') => {
      const el = elephantRef.current;
      if (fxType === 'score') {
        spawnScoreEffect(el.x + 12, el.y - 16, '+1 SKOR!');
        soundEngine.playScore();
      } else if (fxType === 'entry') {
        spawnEntryEffect(el.x, el.y);
        soundEngine.playCrateUnlock();
      } else {
        spawnWinEffect(el.x, el.y);
        soundEngine.playLevelComplete(true);
      }
    },
    [spawnEntryEffect, spawnScoreEffect, spawnWinEffect]
  );

  const grantPlayerXp = useCallback(
    (amount: number) => {
      const cleanAmt = Math.max(0, Math.floor(amount));
      if (cleanAmt <= 0) return;
      const prevLevel = getPlayerLevelProgress(playerXpRef.current).level;
      const nextXp = Math.min(99999999, playerXpRef.current + cleanAmt);
      playerXpRef.current = nextXp;
      setPlayerXp(nextXp);
      const nextLevel = getPlayerLevelProgress(nextXp).level;
      if (nextLevel > prevLevel) {
        soundEngine.playAchievementUnlock();
        showBanner(`Seviye Atladın! Oyuncu Sv.${nextLevel}`, 3000);
      }
    },
    [showBanner]
  );

  const grantBattlePassXp = useCallback(
    (amount: number) => {
      const cleanAmt = Math.max(0, Math.floor(amount));
      if (cleanAmt <= 0) return;
      setBattlePass((prev) => {
        const oldLvl = getBattlePassLevelProgress(prev.passXp).level;
        const nextXp = Math.min(9999999, prev.passXp + cleanAmt);
        const newLvl = getBattlePassLevelProgress(nextXp).level;
        const next = { ...prev, passXp: nextXp };
        battlePassRef.current = next;
        if (newLvl > oldLvl) {
          showBanner(`Battle Pass Seviye ${newLvl} Açıldı!`, 2800);
        }
        return next;
      });
    },
    [showBanner]
  );

  const advanceBattlePassQuests = useCallback(
    (
      event:
        | 'pipe'
        | 'peanut'
        | 'crate'
        | 'boss_defeat'
        | 'level_complete'
        | 'run_end'
        | 'new_record'
        | 'secret_zero_peanut'
        | 'secret_quick_crash'
        | 'secret_shield_boss'
        | 'secret_lucky_33'
    ) => {
      const serverNow = Date.now() + serverOffsetMsRef.current;
      const season = serverSeasonRef.current;
      const currentScore = scoreRef.current;
      const activeDiff = activeDifficultyRef.current;
      const runPipes = runPipesPassedRef.current;
      const runPeanuts = runPeanutPickupsRef.current;

      setBattlePass((prev) => {
        const base = rolloverBattlePassToSeason(prev, season, serverNow);
        const activeQuests = getAllActivePassQuests(base.dailyKey, base.weeklyKey);
        const nextProgress = { ...(base.questProgress || {}) };
        let changed = base !== prev;
        let completedQuestTitle: string | null = null;
        let completedQuestXp = 0;

        for (const q of activeQuests) {
          const oldVal = nextProgress[q.id] || 0;
          let nextVal = oldVal;

          if (q.metric === 'pipes_total' && event === 'pipe') nextVal += 1;
          else if (q.metric === 'peanuts_total' && event === 'peanut') nextVal += 1;
          else if (q.metric === 'crates_total' && event === 'crate') nextVal += 1;
          else if (q.metric === 'boss_defeats' && event === 'boss_defeat') nextVal += 1;
          else if (q.metric === 'levels_completed' && event === 'level_complete') nextVal += 1;
          else if (q.metric === 'games_played' && (event === 'run_end' || event === 'level_complete'))
            nextVal += 1;
          else if (q.metric === 'new_records' && event === 'new_record') nextVal += 1;
          else if (q.metric === 'pipes_single' && event === 'pipe')
            nextVal = Math.max(oldVal, runPipes);
          else if (q.metric === 'peanuts_single' && event === 'peanut')
            nextVal = Math.max(oldVal, runPeanuts);
          else if (q.metric === 'classic_score_single' && (event === 'pipe' || event === 'peanut' || event === 'run_end' || event === 'level_complete'))
            nextVal = Math.max(oldVal, currentScore);
          else if (
            q.metric === 'turbo_score_single' &&
            activeDiff === 'turbo' &&
            (event === 'pipe' || event === 'peanut' || event === 'run_end' || event === 'level_complete')
          )
            nextVal = Math.max(oldVal, currentScore);
          else if (q.metric === 'secret_zero_peanut_run' && event === 'secret_zero_peanut')
            nextVal = 1;
          else if (q.metric === 'secret_quick_crash' && event === 'secret_quick_crash')
            nextVal = 1;
          else if (q.metric === 'secret_shield_boss_win' && event === 'secret_shield_boss')
            nextVal = 1;
          else if (q.metric === 'secret_lucky_33' && event === 'secret_lucky_33')
            nextVal = 1;

          nextVal = Math.min(q.target, nextVal);
          if (nextVal !== oldVal) {
            nextProgress[q.id] = nextVal;
            changed = true;
            if (oldVal < q.target && nextVal >= q.target) {
              completedQuestTitle = q.title;
              completedQuestXp = q.rewardXp;
            }
          }
        }

        if (completedQuestTitle) {
          showBanner(`Pass Görevi Tamam: ${completedQuestTitle} (+${completedQuestXp} XP)`, 2800);
        }

        if (!changed) return prev;
        const updated = { ...base, questProgress: nextProgress };
        battlePassRef.current = updated;
        return updated;
      });
    },
    [showBanner]
  );

  const checkAndUnlockSecretAchievements = useCallback(
    (ctx?: { isRunEnd?: boolean; runElapsedSec?: number; isBossDefeat?: boolean }) => {
      const currentSet = new Set(unlockedAchievementsRef.current);
      const candidates: string[] = [];

      if (ctx?.isRunEnd && (ctx.runElapsedSec ?? 99) < 2.0) {
        candidates.push('ach_secret_quick_crash');
        advanceBattlePassQuests('secret_quick_crash');
      }
      if (runPeanutPickupsRef.current === 0 && runPipesPassedRef.current >= 12) {
        candidates.push('ach_secret_zero_peanut');
        advanceBattlePassQuests('secret_zero_peanut');
      }
      if (ctx?.isRunEnd && scoreRef.current === 33) {
        candidates.push('ach_secret_lucky_33');
        advanceBattlePassQuests('secret_lucky_33');
      }
      if (ctx?.isBossDefeat && !runBossShieldBrokenRef.current && hasActiveShieldRef.current) {
        candidates.push('ach_secret_shield_boss');
        advanceBattlePassQuests('secret_shield_boss');
      }
      if (activeDifficultyRef.current === 'turbo' && scoreRef.current >= 25) {
        candidates.push('ach_secret_turbo_25');
      }

      const newlyEarned: AchievementDefinition[] = [];
      for (const id of candidates) {
        if (currentSet.has(id)) continue;
        const def = ACHIEVEMENT_BY_ID[id];
        if (!def) continue;
        currentSet.add(id);
        newlyEarned.push(def);
      }

      if (newlyEarned.length === 0) return;

      const nextIds = Array.from(currentSet).slice(0, 80).sort();
      unlockedAchievementsRef.current = nextIds;
      setUnlockedAchievements(nextIds);
      setNewlyUnlockedAchievements((prev) => [...prev, ...newlyEarned]);

      let bonusPeanuts = 0;
      const crateAdditions: Partial<CrateInventoryState> = {};
      const unlockedProfAdditions: string[] = [];
      for (const ach of newlyEarned) {
        bonusPeanuts += ach.rewardPeanuts;
        if (ach.rewardCrateTier) {
          crateAdditions[ach.rewardCrateTier] = (crateAdditions[ach.rewardCrateTier] || 0) + 1;
        }
        if (ach.rewardProfileItemId) {
          unlockedProfAdditions.push(ach.rewardProfileItemId);
        }
      }
      if (bonusPeanuts > 0) {
        setPeanutBank((prev) => prev + bonusPeanuts);
      }
      if (unlockedProfAdditions.length > 0) {
        setUnlockedProfileIds((prev) => {
          const next = Array.from(new Set([...prev, ...unlockedProfAdditions])).sort();
          unlockedProfileIdsRef.current = next;
          return next;
        });
      }
      if (Object.keys(crateAdditions).length > 0) {
        setCrateInventory((prev) => {
          const next = { ...prev };
          (Object.entries(crateAdditions) as [CrateTier, number][]).forEach(([tier, qty]) => {
            next[tier] = Math.min(9999, (next[tier] || 0) + qty);
          });
          return next;
        });
      }
      soundEngine.playAchievementUnlock();
      const latest = newlyEarned[newlyEarned.length - 1];
      showBanner(`GİZLİ BAŞARIM AÇILDI: ${latest.title} (+${bonusPeanuts}F)!`, 3600);
    },
    [advanceBattlePassQuests, showBanner]
  );

  const grantBattlePassRewardItem = useCallback((reward: BattlePassReward) => {
    if (reward.type === 'peanuts' && reward.amount) {
      setPeanutBank((prev) => {
        const next = prev + reward.amount!;
        peanutBankRef.current = next;
        return next;
      });
    } else if (reward.type === 'pass_xp' && reward.amount) {
      setBattlePass((prev) => {
        const next = { ...prev, passXp: Math.min(9999999, prev.passXp + reward.amount!) };
        battlePassRef.current = next;
        return next;
      });
    } else if ((reward.type === 'skin' || reward.type === 'trail') && reward.itemId) {
      const id = reward.itemId;
      setUnlockedIds((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id].sort();
        unlockedIdsRef.current = next;
        return next;
      });
    } else if (reward.type === 'name_color' && reward.itemId) {
      const id = reward.itemId;
      setUnlockedNameColors((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id].sort();
        unlockedNameColorsRef.current = next;
        return next;
      });
    } else if (reward.itemId && PROFILE_ITEM_BY_ID[reward.itemId]) {
      const id = reward.itemId;
      setUnlockedProfileIds((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id].sort();
        unlockedProfileIdsRef.current = next;
        return next;
      });
    }
  }, []);

  const handleBuyPremiumPass = useCallback(async () => {
    const cost = serverSeasonRef.current.premiumCost || BATTLE_PASS_PREMIUM_COST;
    const current = battlePassRef.current;
    if (current.isPremium) {
      return { ok: false, message: 'Bu sezon Premium Pass zaten aktif!' };
    }
    if (peanutBankRef.current < cost) {
      return {
        ok: false,
        message: `Premium Pass için ${cost.toLocaleString('tr-TR')} Fıstık gerekli.`,
      };
    }
    setPeanutBank((prev) => {
      const next = Math.max(0, prev - cost);
      peanutBankRef.current = next;
      return next;
    });
    setBattlePass((prev) => {
      const next = { ...prev, isPremium: true };
      battlePassRef.current = next;
      return next;
    });
    soundEngine.playAchievementUnlock();
    showBanner('Premium Battle Pass Aktif Edildi! Geçmiş seviyelerdeki ödülleri toplayabilirsin.', 3400);
    return { ok: true, message: 'Premium Pass başarıyla açıldı!' };
  }, [showBanner]);

  const handleClaimBattlePassReward = useCallback(
    async (level: number, track: 'free' | 'premium') => {
      const current = battlePassRef.current;
      const { level: reachedLevel } = getBattlePassLevelProgress(current.passXp);
      if (level > reachedLevel) {
        return { ok: false, message: `Bu ödül için Pass Sv.${level} gerekli.` };
      }
      if (track === 'premium' && !current.isPremium) {
        return { ok: false, message: 'Önce Premium Pass satın almalısın.' };
      }
      const claimedList =
        track === 'free' ? current.claimedFreeLevels : current.claimedPremiumLevels;
      if (claimedList.includes(level)) {
        return { ok: false, message: 'Bu ödül zaten alındı.' };
      }
      const rewardDef = (track === 'free' ? FREE_PASS_REWARDS : PREMIUM_PASS_REWARDS).find(
        (r) => r.level === level
      );
      if (!rewardDef) {
        return { ok: false, message: 'Ödül tanımı bulunamadı.' };
      }
      grantBattlePassRewardItem(rewardDef);
      const record: BattlePassClaimRecord = {
        id: `${current.seasonId}_${track}_${level}_${Date.now()}`,
        seasonId: current.seasonId,
        seasonNumber: current.seasonNumber,
        level,
        track,
        label: rewardDef.label,
        claimedAtMs: Date.now() + serverOffsetMsRef.current,
      };
      setBattlePass((prev) => {
        const next: BattlePassState = {
          ...prev,
          claimedFreeLevels:
            track === 'free'
              ? Array.from(new Set([...prev.claimedFreeLevels, level])).sort((a, b) => a - b)
              : prev.claimedFreeLevels,
          claimedPremiumLevels:
            track === 'premium'
              ? Array.from(new Set([...prev.claimedPremiumLevels, level])).sort((a, b) => a - b)
              : prev.claimedPremiumLevels,
          claimHistory: [record, ...(prev.claimHistory || [])].slice(0, 150),
        };
        battlePassRef.current = next;
        return next;
      });
      soundEngine.playCrateUnlock();
      return { ok: true, message: `Alındı: ${rewardDef.label}` };
    },
    [grantBattlePassRewardItem]
  );

  const handleClaimAllBattlePassRewards = useCallback(async () => {
    const current = battlePassRef.current;
    const { level: reachedLevel } = getBattlePassLevelProgress(current.passXp);
    const claimedFreeSet = new Set(current.claimedFreeLevels);
    const claimedPremSet = new Set(current.claimedPremiumLevels);
    const newRecords: BattlePassClaimRecord[] = [];
    const nowMs = Date.now() + serverOffsetMsRef.current;
    let count = 0;

    for (const r of FREE_PASS_REWARDS) {
      if (r.level <= reachedLevel && !claimedFreeSet.has(r.level)) {
        claimedFreeSet.add(r.level);
        grantBattlePassRewardItem(r);
        newRecords.push({
          id: `${current.seasonId}_free_${r.level}_${nowMs}_${count}`,
          seasonId: current.seasonId,
          seasonNumber: current.seasonNumber,
          level: r.level,
          track: 'free',
          label: r.label,
          claimedAtMs: nowMs,
        });
        count += 1;
      }
    }

    if (current.isPremium) {
      for (const r of PREMIUM_PASS_REWARDS) {
        if (r.level <= reachedLevel && !claimedPremSet.has(r.level)) {
          claimedPremSet.add(r.level);
          grantBattlePassRewardItem(r);
          newRecords.push({
            id: `${current.seasonId}_premium_${r.level}_${nowMs}_${count}`,
            seasonId: current.seasonId,
            seasonNumber: current.seasonNumber,
            level: r.level,
            track: 'premium',
            label: r.label,
            claimedAtMs: nowMs,
          });
          count += 1;
        }
      }
    }

    if (count === 0) {
      return { ok: false, message: 'Alınabilecek hazır ödül yok.', count: 0 };
    }

    setBattlePass((prev) => {
      const next: BattlePassState = {
        ...prev,
        claimedFreeLevels: Array.from(claimedFreeSet).sort((a, b) => a - b),
        claimedPremiumLevels: Array.from(claimedPremSet).sort((a, b) => a - b),
        claimHistory: [...newRecords.reverse(), ...(prev.claimHistory || [])].slice(0, 150),
      };
      battlePassRef.current = next;
      return next;
    });
    soundEngine.playAchievementUnlock();
    showBanner(`${count} Battle Pass ödülü alındı!`, 2800);
    return { ok: true, message: `${count} ödül hesabına eklendi!`, count };
  }, [grantBattlePassRewardItem, showBanner]);

  const handleClaimBattlePassQuest = useCallback(
    async (quest: BattlePassQuestDefinition) => {
      const current = battlePassRef.current;
      const val = current.questProgress[quest.id] || 0;
      if (val < quest.target || current.questClaimedIds.includes(quest.id)) {
        return { ok: false, message: 'Bu görev henüz tamamlanmadı veya ödülü alındı.' };
      }
      setBattlePass((prev) => {
        const next: BattlePassState = {
          ...prev,
          passXp: Math.min(9999999, prev.passXp + quest.rewardXp),
          questClaimedIds: [...prev.questClaimedIds, quest.id],
        };
        battlePassRef.current = next;
        return next;
      });
      soundEngine.playCrateUnlock();
      return { ok: true, message: `+${quest.rewardXp} Pass XP kazanıldı!` };
    },
    []
  );

  const handleEquipProfileItem = useCallback((category: ProfileItemCategory, itemId: string) => {
    const keyMap: Record<ProfileItemCategory, keyof ProfileCustomizationState> = {
      profile_frame: 'frameId',
      profile_bg: 'bgId',
      profile_badge: 'badgeId',
      title: 'titleId',
      name_effect: 'nameEffectId',
      score_effect: 'scoreEffectId',
      entry_anim: 'entryAnimId',
      win_anim: 'winAnimId',
    };
    const key = keyMap[category];
    setProfileCustomization((prev) => {
      const next = { ...prev, [key]: itemId };
      profileCustomizationRef.current = next;
      return next;
    });
    soundEngine.playSelect();
  }, []);

  const handleBuyProfileItem = useCallback(
    (item: ProfileCustomizationItem) => {
      if (unlockedProfileIdsRef.current.includes(item.id)) {
        return true;
      }
      if (peanutBankRef.current < item.cost) {
        showBanner(`${item.name} için ${item.cost} Fıstık gerekli.`, 2400);
        return false;
      }
      setPeanutBank((prev) => {
        const next = Math.max(0, prev - item.cost);
        peanutBankRef.current = next;
        return next;
      });
      setUnlockedProfileIds((prev) => {
        const next = Array.from(new Set([...prev, item.id])).sort();
        unlockedProfileIdsRef.current = next;
        return next;
      });
      handleEquipProfileItem(item.category, item.id);
      soundEngine.playCrateUnlock();
      showBanner(`${item.name} açıldı ve kuşandı!`, 2400);
      return true;
    },
    [handleEquipProfileItem, showBanner]
  );

  const handleClaimPlayerLevelMilestone = useCallback(
    (level: number) => {
      const currentLevel = getPlayerLevelProgress(playerXpRef.current).level;
      if (currentLevel < level) return false;
      if (claimedPlayerLevelRewardsRef.current.includes(level)) return false;
      const milestone = PLAYER_LEVEL_MILESTONE_REWARDS.find((m) => m.level === level);
      if (!milestone) return false;

      if (milestone.peanuts > 0) {
        setPeanutBank((prev) => {
          const next = prev + milestone.peanuts;
          peanutBankRef.current = next;
          return next;
        });
      }
      if (milestone.profileItemId) {
        const itemId = milestone.profileItemId;
        setUnlockedProfileIds((prev) => {
          const next = Array.from(new Set([...prev, itemId])).sort();
          unlockedProfileIdsRef.current = next;
          return next;
        });
      }
      setClaimedPlayerLevelRewards((prev) => {
        const next = Array.from(new Set([...prev, level])).sort((a, b) => a - b);
        claimedPlayerLevelRewardsRef.current = next;
        return next;
      });
      soundEngine.playAchievementUnlock();
      showBanner(`Sv.${level} Ödülü Alındı: ${milestone.label}`, 2800);
      return true;
    },
    [showBanner]
  );

  const handleAddFriend = useCallback(
    (uid: string, displayName: string) => {
      if (!uid || uid === userRef.current?.uid) return;
      setFriends((prev) => {
        if (prev.some((f) => f.uid === uid)) return prev;
        const next = [
          { uid, displayName: displayName || 'Oyuncu', addedAtMs: Date.now() },
          ...prev,
        ].slice(0, 50);
        friendsRef.current = next;
        return next;
      });
      soundEngine.playCrateUnlock();
      showBanner(`${displayName} arkadaş listene eklendi!`, 2200);
    },
    [showBanner]
  );

  const handleRemoveFriend = useCallback((uid: string) => {
    setFriends((prev) => {
      const next = prev.filter((f) => f.uid !== uid);
      friendsRef.current = next;
      return next;
    });
  }, []);

  const unlockAndEquipCrateDrop = useCallback(
    (cx: number, cy: number) => {
      const unlockedSet = new Set(unlockedIdsRef.current);
      const tuxedoItem = COSMETIC_BY_ID['suit_tuxedo'];
      const hitTuxedo = Boolean(
        tuxedoItem && !unlockedSet.has(tuxedoItem.id) && Math.random() < 1 / 100000
      );
      const lockedNormalItems = COSMETIC_CATALOG.filter(
        (item) => !item.dropOnly && !unlockedSet.has(item.id)
      );

      spawnCrateParticles(cx, cy);

      const dropped = hitTuxedo
        ? tuxedoItem
        : lockedNormalItems.length > 0
          ? lockedNormalItems[Math.floor(Math.random() * lockedNormalItems.length)]
          : null;

      const crateScoreBonus = activeDifficultyRef.current === 'turbo' ? 8 : 5;
      if (dropped) {
        const nextUnlocked = [...unlockedIdsRef.current, dropped.id];
        unlockedIdsRef.current = nextUnlocked;
        setUnlockedIds(nextUnlocked);

        setActiveEquipped((prev) => ({
          ...prev,
          [dropped.category]: dropped.id,
        }));

        scoreRef.current += crateScoreBonus;
        setScore(scoreRef.current);
        if (dropped.id === 'suit_tuxedo') {
          if (gameStateRef.current === 'PLAYING') {
            gameStateRef.current = 'PAUSED';
            setGameState('PAUSED');
          }
          setRareExplosionIsTest(false);
          setRareExplosionItem(dropped);
        } else {
          soundEngine.playCrateUnlock();
        }
        setRunDrops((prev) => [...prev, dropped]);
        showBanner(
          dropped.id === 'suit_tuxedo'
            ? "İNANILMAZ ŞANS (100.000'de 1): Kraliyet Smokin Çıktı!"
            : `Kutudan Çıktı: ${dropped.name}! (+${crateScoreBonus} Skor)`,
          dropped.id === 'suit_tuxedo' ? 5000 : 3200
        );

        floatingTextsRef.current.push({
          x: cx,
          y: cy - 16,
          text: dropped.id === 'suit_tuxedo' ? 'SMOKİN!' : `${dropped.name}!`,
          color: dropped.id === 'suit_tuxedo' ? '#FB7185' : '#E879F9',
          life: 1.05,
          maxLife: 1.05,
        });
      } else {
        scoreRef.current += crateScoreBonus;
        setScore(scoreRef.current);
        setPeanutBank((prev) => prev + 5);
        setPeanutsCollected((prev) => prev + 5);
        showBanner(`Tüm kozmetikler açık · +5 Fıstık & +${crateScoreBonus} Skor!`);

        floatingTextsRef.current.push({
          x: cx,
          y: cy - 16,
          text: '+5 Fıstık!',
          color: '#FDE047',
          life: 0.9,
          maxLife: 0.9,
        });
      }
    },
    [showBanner, spawnCrateParticles]
  );

  const resetWorld = useCallback(() => {
    elephantRef.current = createInitialElephant();
    pipesRef.current = [];
    peanutsRef.current = [];
    cratesRef.current = [];
    finishGateRef.current = null;
    levelClearingRef.current = null;
    bossRef.current = null;
    bossProjectilesRef.current = [];
    playerBoltsRef.current = [];
    autoFireTimerRef.current = 0.42;
    lastFlapShotMsRef.current = 0;
    particlesRef.current = [];
    floatingTextsRef.current = [];
    spawnTimerRef.current = 1.1;
    pipeSpawnCountRef.current = 0;
    runPipesPassedRef.current = 0;
    runPeanutPickupsRef.current = 0;
    runBossShieldBrokenRef.current = false;
    leveledCleanFlightSecRef.current = 0;
    leveledCleanFlightWholeSecRef.current = 0;
    flashAlphaRef.current = 0;
    scoreRef.current = 0;
    const isLeveled = gameModeRef.current === 'leveled';
    const levelCfg = isLeveled ? getLevelConfig(selectedLevelRef.current) : null;
    const chapterInfo = getChapterInfo(selectedLevelRef.current);
    const isBossStage = Boolean(levelCfg?.isBoss);
    const shieldAllowed = !isLeveled || chapterInfo.shieldUnlocked || isBossStage;
    const freeBossShield = isBossStage;
    freeBossShieldActiveRef.current = freeBossShield;
    const shieldReady = freeBossShield || (shieldAllowed && upgradesRef.current.shieldCount > 0);
    hasActiveShieldRef.current = shieldReady;
    setHasActiveShield(shieldReady);
    setScore(0);
    setLevelPipesCleared(0);
    setBossHud(null);
    setLevelRewardSummary(null);
    setNewlyUnlockedAchievements([]);
    setPeanutsCollected(0);
    setRunDrops([]);
    setDropBanner(null);
    setIsNewRecord(false);
  }, []);

  const flap = useCallback(() => {
    if (levelClearingRef.current?.active) return;
    const cfg = DIFFICULTY_CONFIGS[activeDifficultyRef.current];
    const bodyCfg = BODY_TYPE_CONFIGS[activeBodyTypeRef.current];
    const el = elephantRef.current;
    el.vy = cfg.flapVelocity * bodyCfg.flapMult;
    el.earFlapTimer = 0.28;
    spawnTrailParticles(el.x, el.y, 6, true);
    soundEngine.playFlap();

    // Shoot a golden peanut bolt when battling a Boss or Mini-Boss!
    const activeBoss = bossRef.current;
    if (activeBoss && activeBoss.active && !activeBoss.defeated) {
      const nowMs = performance.now();
      if (nowMs - lastFlapShotMsRef.current >= 140) {
        lastFlapShotMsRef.current = nowMs;
        playerBoltsRef.current.push({
          id: nextEntityIdRef.current++,
          x: el.x + 28,
          y: el.y - 4,
          vx: 720,
          vy: 0,
          radius: 8.5,
          damage: 1,
        });
        soundEngine.playLaserBolt();
      }
    }
  }, [spawnTrailParticles]);

  const startGame = useCallback(
    (overrideLevel?: number) => {
      if (typeof overrideLevel === 'number' && !Number.isNaN(overrideLevel)) {
        const clamped = Math.max(1, Math.min(unlockedLevelRef.current, Math.floor(overrideLevel)));
        selectedLevelRef.current = clamped;
        setSelectedLevel(clamped);
      }
      setIsShopOpen(false);
      setIsSellOpen(false);
      setIsLeaderboardOpen(false);
      setIsAchievementsOpen(false);
      setIsBattlePassOpen(false);
      setProfileModalMode(null);
      resetWorld();
      spawnEntryEffect(elephantRef.current.x, elephantRef.current.y);
      runStartMsRef.current = performance.now();
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
      flap();
    },
    [flap, resetWorld, spawnEntryEffect]
  );

  const triggerLevelComplete = useCallback((soundAlreadyPlayed = false) => {
    if (gameStateRef.current !== 'PLAYING') return;
    const el = elephantRef.current;
    const activeLevel = selectedLevelRef.current;
    const lvlCfg = getLevelConfig(activeLevel);
    const diff = activeDifficultyRef.current;
    const isFirstClear = activeLevel >= unlockedLevelRef.current;

    const baseReward = isFirstClear ? lvlCfg.rewardPeanuts : lvlCfg.replayPeanuts;
    const earnedPeanuts = diff === 'turbo' ? Math.round(baseReward * 1.5) : baseReward;
    const grantedCrate = isFirstClear ? lvlCfg.rewardCrateTier : null;

    if (!soundAlreadyPlayed) {
      spawnCrateParticles(el.x, el.y);
      spawnWinEffect(el.x, el.y);
      flashAlphaRef.current = 0.56;
      // Normal seviye atlayınca müzik çalmasın; sadece Bölüm tamamlandığında (her 5 seviyede) zafer müziği çalsın
      if (lvlCfg.isChapterEnd) {
        soundEngine.playLevelComplete(lvlCfg.bossKind === 'boss');
      } else {
        soundEngine.playScore();
      }
    } else {
      spawnWinEffect(el.x, el.y);
    }

    setPeanutBank((prev) => prev + earnedPeanuts);
    setPeanutsCollected((prev) => prev + earnedPeanuts);

    if (grantedCrate) {
      setCrateInventory((prev) => ({
        ...prev,
        [grantedCrate]: Math.min(9999, (prev[grantedCrate] || 0) + 1),
      }));
    }

    const nextUnlocked = Math.max(unlockedLevelRef.current, activeLevel + 1);
    const nextCompleted = completedLevelsRef.current + 1;
    const nextBestLvlScore = Math.max(bestLevelScoreRef.current, scoreRef.current);

    unlockedLevelRef.current = nextUnlocked;
    completedLevelsRef.current = nextCompleted;
    bestLevelScoreRef.current = nextBestLvlScore;
    setUnlockedLevel(nextUnlocked);
    setCompletedLevels(nextCompleted);
    setBestLevelScore(nextBestLvlScore);

    totalGamesPlayedRef.current += 1;
    setTotalGamesPlayed(totalGamesPlayedRef.current);

    setLevelRewardSummary({
      level: activeLevel,
      chapter: lvlCfg.chapter,
      stageInChapter: lvlCfg.stageInChapter,
      isChapterEnd: lvlCfg.isChapterEnd,
      chapterTitle: lvlCfg.chapterTitle,
      peanuts: earnedPeanuts,
      crateTier: grantedCrate,
      isFirstClear,
      difficultyLabel: lvlCfg.difficultyLabel,
      difficultyColor: lvlCfg.difficultyColor,
    });

    checkAndUnlockLeveledAchievements();
    checkAndUnlockSecretAchievements();
    grantPlayerXp(30);
    grantBattlePassXp(50);

    const lvlProgress = getPlayerLevelProgress(playerXpRef.current);
    if (userRef.current) {
      submitLeveledLeaderboardScore({
        user: userRef.current,
        maxLevel: nextUnlocked,
        bestLevelScore: nextBestLvlScore,
        completedLevels: nextCompleted,
        difficulty: diff,
        bodyType: 'normal',
        equipped: leveledEquippedRef.current,
        nameColorId: leveledNameColorRef.current,
        profileCustomization: profileCustomizationRef.current,
        playerLevel: lvlProgress.level,
        playerXp: playerXpRef.current,
      }).catch(() => {});
    }

    advanceDailyQuests('run_end');
    advanceBattlePassQuests('level_complete');
    gameOverTimestampRef.current = performance.now();
    gameStateRef.current = 'LEVEL_COMPLETE';
    setGameState('LEVEL_COMPLETE');
  }, [
    advanceBattlePassQuests,
    advanceDailyQuests,
    checkAndUnlockLeveledAchievements,
    checkAndUnlockSecretAchievements,
    grantBattlePassXp,
    grantPlayerXp,
    spawnCrateParticles,
    spawnWinEffect,
  ]);

  const triggerGameOver = useCallback(() => {
    if (gameStateRef.current === 'GAME_OVER' || gameStateRef.current === 'LEVEL_COMPLETE') return;

    const el = elephantRef.current;
    el.isHurt = true;
    flashAlphaRef.current = 0.72;
    spawnCrashParticles(el.x, el.y);
    soundEngine.playCrash();

    const currentScore = scoreRef.current;
    const diff = activeDifficultyRef.current;
    const runElapsedSec = Math.max(0.5, (performance.now() - runStartMsRef.current) / 1000);
    const maxPlausibleScore = Math.ceil(
      runElapsedSec * (diff === 'turbo' ? 11 : 5) + (diff === 'turbo' ? 35 : 20)
    );
    const isPlausible = isUserCreator(userRef.current) || currentScore <= maxPlausibleScore;

    totalGamesPlayedRef.current += 1;
    setTotalGamesPlayed(totalGamesPlayedRef.current);

    let brokeRecord = false;
    if (gameModeRef.current === 'leveled') {
      checkAndUnlockLeveledAchievements();
      if (isPlausible && currentScore > bestLevelScoreRef.current) {
        bestLevelScoreRef.current = currentScore;
        setBestLevelScore(currentScore);
        setIsNewRecord(true);
        brokeRecord = true;
      }
      const lvlProgress = getPlayerLevelProgress(playerXpRef.current);
      if (isPlausible && userRef.current) {
        submitLeveledLeaderboardScore({
          user: userRef.current,
          maxLevel: unlockedLevelRef.current,
          bestLevelScore: Math.max(bestLevelScoreRef.current, currentScore),
          completedLevels: completedLevelsRef.current,
          difficulty: diff,
          bodyType: 'normal',
          equipped: leveledEquippedRef.current,
          nameColorId: leveledNameColorRef.current,
          profileCustomization: profileCustomizationRef.current,
          playerLevel: lvlProgress.level,
          playerXp: playerXpRef.current,
        }).catch(() => {});
      }
    } else {
      const prevBest = highScoresRef.current[diff];
      if (isPlausible && currentScore > prevBest) {
        const updated = { ...highScoresRef.current, [diff]: currentScore };
        highScoresRef.current = updated;
        setHighScores(updated);
        saveHighScores(updated);
        setIsNewRecord(true);
        brokeRecord = true;
      }

      const lvlProgress = getPlayerLevelProgress(playerXpRef.current);
      // Submit score to Klasik Firestore Leaderboard for both registered & guest players
      if (isPlausible && userRef.current) {
        submitLeaderboardScore({
          user: userRef.current,
          score: currentScore,
          difficulty: diff,
          bodyType: bodyTypeRef.current,
          equipped: equippedRef.current,
          nameColorId: equippedNameColorRef.current,
          profileCustomization: profileCustomizationRef.current,
          playerLevel: lvlProgress.level,
          playerXp: playerXpRef.current,
        }).catch(() => {});
      }
    }

    if (brokeRecord) {
      spawnWinEffect(el.x, el.y);
      advanceBattlePassQuests('new_record');
    }

    checkAndUnlockSecretAchievements({ isRunEnd: true, runElapsedSec });
    if (runElapsedSec >= 1.2) {
      advanceDailyQuests('run_end');
      grantPlayerXp(15);
      grantBattlePassXp(25);
    }
    advanceBattlePassQuests('run_end');

    gameOverTimestampRef.current = performance.now();
    gameStateRef.current = 'GAME_OVER';
    setGameState('GAME_OVER');
  }, [
    advanceBattlePassQuests,
    advanceDailyQuests,
    checkAndUnlockLeveledAchievements,
    checkAndUnlockSecretAchievements,
    grantBattlePassXp,
    grantPlayerXp,
    spawnCrashParticles,
    spawnWinEffect,
  ]);

  const togglePause = useCallback(() => {
    if (gameStateRef.current === 'PLAYING') {
      gameStateRef.current = 'PAUSED';
      setGameState('PAUSED');
    } else if (gameStateRef.current === 'PAUSED') {
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleChangeAudioSettings = useCallback((partial: Partial<AudioSettings>) => {
    const updated = soundEngine.updateAudioSettings(partial);
    setAudioSettings(updated);
    if (!updated.sfxEnabled && !updated.musicEnabled) {
      setIsMuted(true);
      soundEngine.setMuted(true);
    } else {
      setIsMuted(false);
      soundEngine.setMuted(false);
    }
  }, []);

  const handleInstallPwa = useCallback(async () => {
    const promptObj = deferredPwaPromptRef.current;
    if (!promptObj) return;
    try {
      await promptObj.prompt();
      await promptObj.userChoice;
    } catch {
      // Ignore user cancel
    } finally {
      deferredPwaPromptRef.current = null;
      setCanInstallPwa(false);
    }
  }, []);

  const handleCanvasAction = useCallback(() => {
    if (
      isShopOpen ||
      isSellOpen ||
      isDailyQuestsOpen ||
      isLeaderboardOpen ||
      isBattlePassOpen ||
      Boolean(profileModalMode) ||
      isSettingsOpen ||
      isGuestNameModalOpen ||
      isSavedCharsOpen ||
      isAchievementsOpen ||
      isIslandsMapOpen ||
      isCreatorPanelOpen ||
      isAuthModalOpen ||
      Boolean(rareExplosionItem)
    ) {
      return;
    }
    const state = gameStateRef.current;
    if (state === 'PLAYING') {
      flap();
    } else if (state === 'PAUSED') {
      togglePause();
    }
  }, [
    flap,
    isAchievementsOpen,
    isAuthModalOpen,
    isBattlePassOpen,
    isCreatorPanelOpen,
    isDailyQuestsOpen,
    isGuestNameModalOpen,
    isIslandsMapOpen,
    isLeaderboardOpen,
    isSavedCharsOpen,
    isSellOpen,
    isSettingsOpen,
    isShopOpen,
    profileModalMode,
    rareExplosionItem,
    togglePause,
  ]);

  // Shop Handlers
  const handleSelectOrBuyCosmetic = (item: CosmeticItem) => {
    if (item.leveledOnly && gameModeRef.current !== 'leveled') {
      showBanner('Bu kostüm sadece Seviyeli modda kuşanılabilir!', 2400);
      return;
    }
    const isUnlocked = unlockedIdsRef.current.includes(item.id);
    if (isUnlocked) {
      setActiveEquipped((prev) => {
        if (item.category === 'suit' && prev.suit === item.id) {
          return { ...prev, suit: 'suit_none' };
        }
        if (item.category === 'pet' && prev.pet === item.id) {
          return { ...prev, pet: 'pet_none' };
        }
        return { ...prev, [item.category]: item.id };
      });
      profileUpdatedAtMsRef.current = Date.now();
      soundEngine.playScore();
      return;
    }

    if (item.dropOnly) return;

    if (peanutBankRef.current >= item.cost) {
      const nextBank = Math.max(0, peanutBankRef.current - item.cost);
      peanutBankRef.current = nextBank;
      setPeanutBank(nextBank);
      const nextUnlocked = Array.from(new Set([...unlockedIdsRef.current, item.id])).sort();
      unlockedIdsRef.current = nextUnlocked;
      setUnlockedIds(nextUnlocked);
      setActiveEquipped((prev) => ({ ...prev, [item.category]: item.id }));
      profileUpdatedAtMsRef.current = Date.now();
      soundEngine.playCrateUnlock();
    }
  };

  const handleEquipCosmetic = (item: CosmeticItem) => {
    if (item.leveledOnly && gameModeRef.current !== 'leveled') {
      showBanner('Bu kostüm sadece Seviyeli modda kuşanılabilir!', 2400);
      return;
    }
    setActiveEquipped((prev) => ({ ...prev, [item.category]: item.id }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playScore();
  };

  const handleSelectOrBuyNameColor = (item: NameColorDefinition) => {
    const isUnlocked =
      item.id === 'name_default' || unlockedNameColorsRef.current.includes(item.id);
    if (isUnlocked) {
      setActiveNameColor(item.id);
      profileUpdatedAtMsRef.current = Date.now();
      soundEngine.playScore();
      return;
    }

    if (peanutBankRef.current >= item.cost) {
      const nextBank = Math.max(0, peanutBankRef.current - item.cost);
      peanutBankRef.current = nextBank;
      setPeanutBank(nextBank);
      const nextColors = Array.from(new Set([...unlockedNameColorsRef.current, item.id])).sort();
      unlockedNameColorsRef.current = nextColors;
      setUnlockedNameColors(nextColors);
      setActiveNameColor(item.id);
      profileUpdatedAtMsRef.current = Date.now();
      soundEngine.playCrateUnlock();
    }
  };

  const rollCrateDrops = (tier: CrateTier, crateCount: number) => {
    const cfg = CRATE_TIER_CONFIGS[tier];
    const totalSlots = crateCount * cfg.dropsPerOpen;
    const unlockedSet = new Set(unlockedIdsRef.current);
    const tuxedoItem = COSMETIC_BY_ID['suit_tuxedo'];
    // Keep normal secret suits and Seviyeli-only costumes strictly separated across crate pools
    const normalSecretSuits = COSMETIC_CATALOG.filter(
      (c) => c.category === 'suit' && !c.leveledOnly
    );
    const leveledOnlySuits = COSMETIC_CATALOG.filter((c) => c.leveledOnly);
    const specialCollection = COSMETIC_CATALOG.filter((c) => c.isSpecial);
    const petsPool = COSMETIC_CATALOG.filter(
      (c) => c.category === 'pet' && c.cost > 0 && !c.dropOnly
    );
    const shopSuitsPool = COSMETIC_CATALOG.filter(
      (c) => c.category === 'suit' && c.cost > 0 && !c.dropOnly && !c.leveledOnly
    );
    const cartoonCatalogPool = COSMETIC_CATALOG.filter(
      (c) => !c.dropOnly && !c.leveledOnly && c.cost > 0 && (c.isNew || c.rarity === 'epic' || c.rarity === 'legendary' || c.rarity === 'mythic')
    );
    const pickedItems: CosmeticItem[] = [];
    const newlyUnlockedIds: string[] = [];
    let duplicateCount = 0;
    let hitOutfitCount = 0;
    let hitLeveledCount = 0;
    let hitSpecialCount = 0;
    let hitToonPetCount = 0;
    let hitToonSuitCount = 0;

    for (let slot = 0; slot < totalSlots; slot++) {
      if (tier === 'special') {
        const lockedSpecial = specialCollection.filter((s) => !unlockedSet.has(s.id));
        if (lockedSpecial.length > 0 && Math.random() < 0.6) {
          const wonSpecial = lockedSpecial[Math.floor(Math.random() * lockedSpecial.length)];
          unlockedSet.add(wonSpecial.id);
          newlyUnlockedIds.push(wonSpecial.id);
          pickedItems.push(wonSpecial);
          hitSpecialCount++;
          continue;
        }
      } else if (tier === 'toon_pet') {
        const lockedPets = petsPool.filter((p) => !unlockedSet.has(p.id));
        if (lockedPets.length > 0 && Math.random() < 0.85) {
          const highPets = lockedPets.filter((p) => p.rarity === 'mythic' || p.rarity === 'legendary');
          const pickFrom = highPets.length > 0 && Math.random() < 0.42 ? highPets : lockedPets;
          const wonPet = pickFrom[Math.floor(Math.random() * pickFrom.length)];
          unlockedSet.add(wonPet.id);
          newlyUnlockedIds.push(wonPet.id);
          pickedItems.push(wonPet);
          hitToonPetCount++;
          continue;
        }
      } else if (tier === 'toon_costume') {
        const lockedSuits = shopSuitsPool.filter((s) => !unlockedSet.has(s.id));
        if (lockedSuits.length > 0 && Math.random() < 0.82) {
          const mythSuits = lockedSuits.filter((s) => s.rarity === 'mythic' || s.rarity === 'legendary');
          const pickFrom = mythSuits.length > 0 && Math.random() < 0.45 ? mythSuits : lockedSuits;
          const wonSuit = pickFrom[Math.floor(Math.random() * pickFrom.length)];
          unlockedSet.add(wonSuit.id);
          newlyUnlockedIds.push(wonSuit.id);
          pickedItems.push(wonSuit);
          hitToonSuitCount++;
          continue;
        }
        // Bonus chance at a secret outfit if all shop suits are already unlocked
        const lockedSecrets = normalSecretSuits.filter(
          (s) => !unlockedSet.has(s.id) && (s.dropRateChance ?? 0) > 0
        );
        if (lockedSecrets.length > 0 && Math.random() < 0.08) {
          const wonSecret = lockedSecrets[Math.floor(Math.random() * lockedSecrets.length)];
          unlockedSet.add(wonSecret.id);
          newlyUnlockedIds.push(wonSecret.id);
          pickedItems.push(wonSecret);
          hitToonSuitCount++;
          continue;
        }
      } else if (tier === 'toon_chaos') {
        const lockedToon = cartoonCatalogPool.filter((c) => !unlockedSet.has(c.id));
        if (lockedToon.length > 0 && Math.random() < 0.88) {
          const newToon = lockedToon.filter((c) => c.isNew);
          const mythicToon = lockedToon.filter((c) => c.rarity === 'mythic');
          const pickPool =
            mythicToon.length > 0 && Math.random() < 0.28
              ? mythicToon
              : newToon.length > 0 && Math.random() < 0.72
                ? newToon
                : lockedToon;
          const wonItem = pickPool[Math.floor(Math.random() * pickPool.length)];
          unlockedSet.add(wonItem.id);
          newlyUnlockedIds.push(wonItem.id);
          pickedItems.push(wonItem);
          continue;
        }
      } else if (tier === 'leveled_outfit') {
        const lockedLeveled = leveledOnlySuits.filter((s) => !unlockedSet.has(s.id));
        if (lockedLeveled.length > 0 && Math.random() < 0.45) {
          const totalWeight = lockedLeveled.reduce((sum, s) => sum + (s.dropRateChance ?? 0.2), 0);
          let cursor = Math.random() * totalWeight;
          let wonLeveled = lockedLeveled[0];
          for (const s of lockedLeveled) {
            cursor -= s.dropRateChance ?? 0.2;
            if (cursor <= 0) {
              wonLeveled = s;
              break;
            }
          }
          unlockedSet.add(wonLeveled.id);
          newlyUnlockedIds.push(wonLeveled.id);
          pickedItems.push(wonLeveled);
          hitLeveledCount++;
          continue;
        }
      } else if (tier === 'outfit') {
        // Check rarest-to-easiest or cumulative drop rates for non-leveled secret suits
        const lockedSuits = normalSecretSuits
          .filter((s) => !unlockedSet.has(s.id) && (s.dropRateChance ?? 0) > 0)
          .sort((a, b) => (a.dropRateChance ?? 0) - (b.dropRateChance ?? 0));

        const roll = Math.random();
        let cursor = 0;
        let wonSuit: CosmeticItem | null = null;
        for (const s of lockedSuits) {
          cursor += s.dropRateChance ?? 0;
          if (roll < cursor) {
            wonSuit = s;
            break;
          }
        }

        if (wonSuit) {
          unlockedSet.add(wonSuit.id);
          newlyUnlockedIds.push(wonSuit.id);
          pickedItems.push(wonSuit);
          hitOutfitCount++;
          continue;
        }
      } else {
        const hitTuxedo = Boolean(
          tuxedoItem && !unlockedSet.has(tuxedoItem.id) && Math.random() < 1 / 100000
        );

        if (hitTuxedo && tuxedoItem) {
          unlockedSet.add(tuxedoItem.id);
          newlyUnlockedIds.push(tuxedoItem.id);
          pickedItems.push(tuxedoItem);
          continue;
        }
      }

      const availableNormal = COSMETIC_CATALOG.filter(
        (c) => !c.dropOnly && !c.leveledOnly && !unlockedSet.has(c.id)
      );

      if (availableNormal.length > 0) {
        const availableMythic = availableNormal.filter((c) => c.rarity === 'mythic');
        const availableHigh = availableNormal.filter(
          (c) => c.rarity === 'legendary' || c.rarity === 'epic'
        );
        const mythicChance =
          tier === 'mythic'
            ? slot % cfg.dropsPerOpen === 0
              ? 1
              : 0.55
            : tier === 'special'
              ? 0.45
              : tier === 'toon_costume'
                ? 0.34
                : tier === 'toon_pet'
                  ? 0.3
                  : tier === 'toon_chaos'
                    ? 0.28
                    : tier === 'leveled_outfit'
                      ? 0.22
                      : tier === 'outfit'
                        ? 0.25
                        : tier === 'epic'
                          ? 0.18
                          : 0.05;

        let pool = availableNormal;
        if (availableMythic.length > 0 && Math.random() < mythicChance) {
          pool = availableMythic;
        } else if (
          (tier === 'epic' ||
            tier === 'mythic' ||
            tier === 'special' ||
            tier === 'toon_chaos' ||
            tier === 'toon_pet' ||
            tier === 'toon_costume' ||
            tier === 'outfit' ||
            tier === 'leveled_outfit') &&
          availableHigh.length > 0
        ) {
          pool = availableHigh;
        }
        const chosen = pool[Math.floor(Math.random() * pool.length)];
        unlockedSet.add(chosen.id);
        newlyUnlockedIds.push(chosen.id);
        pickedItems.push(chosen);
      } else {
        const mythicShowcase = COSMETIC_CATALOG.filter(
          (c) => c.cost > 0 && !c.dropOnly && !c.leveledOnly && c.rarity === 'mythic'
        );
        const highTierShowcase = COSMETIC_CATALOG.filter(
          (c) =>
            c.cost > 0 &&
            !c.dropOnly &&
            !c.leveledOnly &&
            (c.rarity === 'legendary' || c.rarity === 'epic')
        );
        const fallbackPool =
          tier === 'toon_pet' && petsPool.length > 0
            ? petsPool
            : tier === 'toon_costume' && shopSuitsPool.length > 0
              ? shopSuitsPool
              : (tier === 'mythic' || tier === 'special') && mythicShowcase.length > 0
                ? mythicShowcase
                : (tier === 'epic' ||
                      tier === 'mythic' ||
                      tier === 'special' ||
                      tier === 'toon_chaos' ||
                      tier === 'toon_pet' ||
                      tier === 'toon_costume' ||
                      tier === 'outfit' ||
                      tier === 'leveled_outfit') &&
                    highTierShowcase.length > 0
                  ? highTierShowcase
                  : COSMETIC_CATALOG.filter((c) => c.cost > 0 && !c.dropOnly && !c.leveledOnly);
        const showcase = fallbackPool[Math.floor(Math.random() * fallbackPool.length)];
        pickedItems.push(showcase);
        duplicateCount++;
      }
    }

    const duplicateRefund = duplicateCount * cfg.duplicateRefundPerSlot;
    const rarityRank: Record<string, number> = {
      mythic: 5,
      legendary: 4,
      epic: 3,
      rare: 2,
      common: 1,
    };
    pickedItems.sort((a, b) => (rarityRank[b.rarity] || 0) - (rarityRank[a.rarity] || 0));

    let note: string | undefined;
    if (tier === 'special') {
      const remainingSpecial = specialCollection.filter((s) => !unlockedSet.has(s.id)).length;
      if (hitSpecialCount > 0) {
        note = `İMPARATOR ÖZEL! ${hitSpecialCount} Özel Koleksiyon parçası düştü!`;
      } else if (remainingSpecial === 0) {
        note = 'Tüm Özel İmparator Koleksiyonu açık! Mitik/Efsanevi ödül verildi.';
      } else {
        note = 'Bu açılışta Özel Koleksiyon denk gelmedi (%60 şans) · Yüksek nadirlik ödülü verildi.';
      }
    } else if (tier === 'toon_pet') {
      const remainingPets = petsPool.filter((p) => !unlockedSet.has(p.id)).length;
      if (hitToonPetCount > 0) {
        note = `ÇİZGİ PET! ${hitToonPetCount} yeni animasyonlu pet yoldaşı açtın!`;
      } else if (remainingPets === 0) {
        note = 'Tüm mağaza petleri zaten açık! Ekstra yüksek nadirlik ödülü verildi.';
      } else {
        note = 'Bu tur yüksek nadirlikli kozmetik düştü · Pet şansı sıradaki kutuda!';
      }
    } else if (tier === 'toon_costume') {
      if (hitToonSuitCount > 0) {
        note = `SÜPER KOSTÜM! ${hitToonSuitCount} yeni çizgi film kostümü kazandın!`;
      } else {
        note = 'Tüm çizgi kostümler açık veya yüksek nadirlik ödülü düştü!';
      }
    } else if (tier === 'toon_chaos') {
      note = 'ÇILGIN ÇİZGİ KASA! Çizgi film koleksiyonundan havalı ödül açıldı!';
    } else if (tier === 'leveled_outfit') {
      const remainingLocked = leveledOnlySuits.filter((s) => !unlockedSet.has(s.id)).length;
      if (hitLeveledCount > 0) {
        note = `SEVİYELİ ÖZEL! ${hitLeveledCount} Seviyeli kostüm kazandın!`;
      } else if (remainingLocked === 0) {
        note = 'Tüm Seviyeli özel kostümler açık! Ekstra kozmetik/iade verildi.';
      } else {
        note = 'Bu açılışta Seviyeli özel kostüm çıkmadı (%45 şans) · Destansı/Efsanevi ödül verildi.';
      }
    } else if (tier === 'outfit') {
      note =
        hitOutfitCount > 0
          ? `EFSANE ŞANS! ${hitOutfitCount} gizli kıyafet (???) kazandın!`
          : "Gizli kıyafet şansı bu tur tutmadı (En kolay 5.000'de 1) · Teselli ödülü verildi.";
    }

    return {
      pickedItems,
      newlyUnlockedIds,
      duplicateCount,
      duplicateRefund,
      note,
    };
  };

  const handleOpenMarketCrate = (tier: CrateTier): CrateSpinPayload | null => {
    if (tier === 'leveled_outfit' && gameModeRef.current !== 'leveled') return null;
    const cost = CRATE_TIER_CONFIGS[tier].unitCost;
    if (peanutBankRef.current < cost) return null;

    const { pickedItems, newlyUnlockedIds, duplicateCount, duplicateRefund, note } = rollCrateDrops(
      tier,
      1
    );
    const nextBank = Math.max(0, peanutBankRef.current - cost + duplicateRefund);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    if (newlyUnlockedIds.length > 0) {
      const nextUnlocked = Array.from(
        new Set([...unlockedIdsRef.current, ...newlyUnlockedIds])
      ).sort();
      unlockedIdsRef.current = nextUnlocked;
      setUnlockedIds(nextUnlocked);
    }
    profileUpdatedAtMsRef.current = Date.now();

    return {
      items: pickedItems,
      isDuplicateBonus: duplicateCount > 0,
      duplicateRefund,
      openedCount: 1,
      note,
    };
  };

  const handleBuyCrates = (tier: CrateTier, quantity: number): boolean => {
    if (tier === 'leveled_outfit' && gameModeRef.current !== 'leveled') return false;
    const cleanQty = Math.max(1, Math.min(100, Math.floor(quantity) || 1));
    const totalCost = CRATE_TIER_CONFIGS[tier].unitCost * cleanQty;
    if (peanutBankRef.current < totalCost) return false;
    const curCrateQty = crateInventoryRef.current[tier] || 0;
    if (curCrateQty + cleanQty > 9999) return false;

    const nextBank = Math.max(0, peanutBankRef.current - totalCost);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    const nextCrates: CrateInventoryState = {
      ...crateInventoryRef.current,
      [tier]: Math.min(9999, curCrateQty + cleanQty),
    };
    crateInventoryRef.current = nextCrates;
    setCrateInventory(nextCrates);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
    return true;
  };

  const handleOpenCratesFromInventory = (
    tier: CrateTier,
    quantity: number
  ): CrateSpinPayload | null => {
    if (tier === 'leveled_outfit' && gameModeRef.current !== 'leveled') return null;
    const owned = crateInventoryRef.current[tier] || 0;
    const maxBatch = tier === 'mythic' || tier === 'special' ? 10 : 20;
    const openQty = Math.min(owned, maxBatch, Math.max(1, Math.floor(quantity) || 1));
    if (openQty <= 0) return null;

    const { pickedItems, newlyUnlockedIds, duplicateCount, duplicateRefund, note } = rollCrateDrops(
      tier,
      openQty
    );

    const nextCrates: CrateInventoryState = {
      ...crateInventoryRef.current,
      [tier]: Math.max(0, owned - openQty),
    };
    crateInventoryRef.current = nextCrates;
    setCrateInventory(nextCrates);
    if (duplicateRefund > 0) {
      const nextBank = peanutBankRef.current + duplicateRefund;
      peanutBankRef.current = nextBank;
      setPeanutBank(nextBank);
    }
    if (newlyUnlockedIds.length > 0) {
      const nextUnlocked = Array.from(
        new Set([...unlockedIdsRef.current, ...newlyUnlockedIds])
      ).sort();
      unlockedIdsRef.current = nextUnlocked;
      setUnlockedIds(nextUnlocked);
    }
    profileUpdatedAtMsRef.current = Date.now();

    return {
      items: pickedItems,
      isDuplicateBonus: duplicateCount > 0,
      duplicateRefund,
      openedCount: openQty,
      note,
    };
  };

  const handleUpgradeMagnet = () => {
    const cost = (upgradesRef.current.magnetLevel + 1) * 12;
    if (upgradesRef.current.magnetLevel >= 5 || peanutBankRef.current < cost) return;
    const nextBank = Math.max(0, peanutBankRef.current - cost);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    const nextUpgrades = {
      ...upgradesRef.current,
      magnetLevel: upgradesRef.current.magnetLevel + 1,
    };
    upgradesRef.current = nextUpgrades;
    setUpgrades(nextUpgrades);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  };

  const handleUpgradeDoublePeanut = () => {
    const cost = (upgradesRef.current.doublePeanutLevel + 1) * 14;
    if (upgradesRef.current.doublePeanutLevel >= 5 || peanutBankRef.current < cost) return;
    const nextBank = Math.max(0, peanutBankRef.current - cost);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    const nextUpgrades = {
      ...upgradesRef.current,
      doublePeanutLevel: upgradesRef.current.doublePeanutLevel + 1,
    };
    upgradesRef.current = nextUpgrades;
    setUpgrades(nextUpgrades);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  };

  const handleBuyShield = (amount: number, cost: number) => {
    if (peanutBankRef.current < cost || upgradesRef.current.shieldCount + amount > 99) return;
    const nextBank = Math.max(0, peanutBankRef.current - cost);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    const nextUpgrades = {
      ...upgradesRef.current,
      shieldCount: upgradesRef.current.shieldCount + amount,
    };
    upgradesRef.current = nextUpgrades;
    setUpgrades(nextUpgrades);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  };

  const handleSellCosmetic = (item: CosmeticItem) => {
    if (item.cost <= 0 || item.dropOnly || !unlockedIdsRef.current.includes(item.id)) return;
    const gain = getCosmeticSellPrice(item);
    if (gain <= 0) return;

    const nextUnlocked = unlockedIdsRef.current.filter((id) => id !== item.id);
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);
    const nextBank = peanutBankRef.current + gain;
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    const resetSlotIfMatched = (prev: EquippedCosmetics): EquippedCosmetics =>
      prev[item.category] === item.id
        ? { ...prev, [item.category]: DEFAULT_COSMETIC_BY_CATEGORY[item.category] }
        : prev;
    setEquipped((prev) => {
      const next = resetSlotIfMatched(prev);
      equippedRef.current = next;
      if (gameModeRef.current !== 'leveled') activeEquippedRef.current = next;
      return next;
    });
    setLeveledEquipped((prev) => {
      const next = resetSlotIfMatched(prev);
      leveledEquippedRef.current = next;
      if (gameModeRef.current === 'leveled') activeEquippedRef.current = next;
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playPeanut();
  };

  const handleSellBulkCosmetics = (items: CosmeticItem[]) => {
    const unlockedSet = new Set(unlockedIdsRef.current);
    const sellIds = new Set<string>();
    let totalGain = 0;

    for (const item of items) {
      if (item.cost > 0 && !item.dropOnly && unlockedSet.has(item.id) && !sellIds.has(item.id)) {
        sellIds.add(item.id);
        totalGain += getCosmeticSellPrice(item);
      }
    }

    if (sellIds.size === 0 || totalGain <= 0) return;

    const nextUnlocked = unlockedIdsRef.current.filter((id) => !sellIds.has(id));
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);
    const nextBank = peanutBankRef.current + totalGain;
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);
    const stripSoldSlots = (prev: EquippedCosmetics): EquippedCosmetics => {
      const next = { ...prev };
      (['hat', 'glasses', 'skin', 'trail', 'suit', 'pet'] as const).forEach((cat) => {
        if (sellIds.has(next[cat])) {
          next[cat] = DEFAULT_COSMETIC_BY_CATEGORY[cat];
        }
      });
      return next;
    };
    setEquipped((prev) => {
      const next = stripSoldSlots(prev);
      equippedRef.current = next;
      if (gameModeRef.current !== 'leveled') activeEquippedRef.current = next;
      return next;
    });
    setLeveledEquipped((prev) => {
      const next = stripSoldSlots(prev);
      leveledEquippedRef.current = next;
      if (gameModeRef.current === 'leveled') activeEquippedRef.current = next;
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  };

  const handleSaveCharacterPreset = useCallback(
    (name: string) => {
      setSavedCharacters((prev) => {
        if (prev.length >= 12) return prev;
        const newPreset: SavedCharacterPreset = {
          id: `char_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          name: name.trim().slice(0, 24) || `Kombin #${prev.length + 1}`,
          bodyType: activeBodyTypeRef.current,
          equipped: { ...activeEquippedRef.current },
          nameColorId: activeNameColorRef.current,
          savedAtMs: Date.now(),
        };
        return [newPreset, ...prev].slice(0, 12);
      });
      soundEngine.playCrateUnlock();
    },
    []
  );

  const handleOverwriteCharacterPreset = useCallback((presetId: string) => {
    setSavedCharacters((prev) =>
      prev.map((p) =>
        p.id === presetId
          ? {
              ...p,
              bodyType: activeBodyTypeRef.current,
              equipped: { ...activeEquippedRef.current },
              nameColorId: activeNameColorRef.current,
              savedAtMs: Date.now(),
            }
          : p
      )
    );
    soundEngine.playCrateUnlock();
  }, []);

  const handleLoadCharacterPreset = useCallback(
    (preset: SavedCharacterPreset) => {
      const unlockedSet = new Set(unlockedIdsRef.current);
      const nameColorSet = new Set(unlockedNameColorsRef.current);
      const rawSuit =
        preset.equipped.suit && unlockedSet.has(preset.equipped.suit)
          ? preset.equipped.suit
          : DEFAULT_COSMETIC_BY_CATEGORY.suit;
      const isLeveledSuit = Boolean(COSMETIC_BY_ID[rawSuit]?.leveledOnly);
      const safeSuit =
        isLeveledSuit && gameModeRef.current !== 'leveled'
          ? DEFAULT_COSMETIC_BY_CATEGORY.suit
          : rawSuit;
      const nextEquipped: EquippedCosmetics = {
        hat: unlockedSet.has(preset.equipped.hat)
          ? preset.equipped.hat
          : DEFAULT_COSMETIC_BY_CATEGORY.hat,
        glasses: unlockedSet.has(preset.equipped.glasses)
          ? preset.equipped.glasses
          : DEFAULT_COSMETIC_BY_CATEGORY.glasses,
        skin: unlockedSet.has(preset.equipped.skin)
          ? preset.equipped.skin
          : DEFAULT_COSMETIC_BY_CATEGORY.skin,
        trail: unlockedSet.has(preset.equipped.trail)
          ? preset.equipped.trail
          : DEFAULT_COSMETIC_BY_CATEGORY.trail,
        suit: safeSuit,
        pet:
          preset.equipped.pet && unlockedSet.has(preset.equipped.pet)
            ? preset.equipped.pet
            : DEFAULT_COSMETIC_BY_CATEGORY.pet,
      };
      setActiveBodyType(preset.bodyType);
      setActiveEquipped(() => nextEquipped);
      if (nameColorSet.has(preset.nameColorId)) {
        setActiveNameColor(preset.nameColorId);
      }
      soundEngine.playPeanut();
      showBanner(
        isLeveledSuit && gameModeRef.current !== 'leveled'
          ? `Kombin giyildi: ${preset.name} (Seviyeli kostüm Klasik modda çıkarıldı)`
          : `Kombin giyildi: ${preset.name}`,
        2400
      );
    },
    [setActiveBodyType, setActiveEquipped, setActiveNameColor, showBanner]
  );

  const handleDeleteCharacterPreset = useCallback((presetId: string) => {
    setSavedCharacters((prev) => prev.filter((p) => p.id !== presetId));
    soundEngine.playScore();
  }, []);

  // Track native browser fullscreen state (including webkit vendor prefix)
  useEffect(() => {
    const getFullscreenElement = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      return document.fullscreenElement || doc.webkitFullscreenElement || null;
    };
    const onFullscreenChange = () => {
      const active = Boolean(getFullscreenElement());
      setIsNativeFullscreen(active);
      if (active) {
        setIsTheaterFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange);
    };
  }, []);

  // Responsive stage sizing for Portrait Full-Bleed Play, Unobscured Live Preview, Landscape Mode, and Fullscreen
  useEffect(() => {
    const isCustomizing = gameState === 'TITLE_MENU' && !isFullscreen && (isShopOpen || isSellOpen);
    const shouldKeepIdlePortraitAspect =
      !isFullscreen && gameState === 'TITLE_MENU' && !isLandscape && !isCustomizing;

    if (shouldKeepIdlePortraitAspect) {
      setFittedStageSize(null);
      return;
    }

    const computeSize = () => {
      const wrapper = arenaWrapperRef.current;
      if (!wrapper) return;
      const availW = Math.max(200, Math.floor(wrapper.clientWidth || wrapper.getBoundingClientRect().width));
      const availH = Math.max(140, Math.floor(wrapper.clientHeight || wrapper.getBoundingClientRect().height));

      // Portrait gameplay & all live preview containers fill 100% of their wrapper smoothly
      if (isCustomizing || (gameState === 'TITLE_MENU' && isLandscape && !isFullscreen) || (!isFullscreen && !isLandscape)) {
        setFittedStageSize((prev) =>
          prev && prev.width === availW && prev.height === availH
            ? prev
            : { width: availW, height: availH }
        );
        return;
      }

      // Landscape play & Fullscreen: preserve full 860:540 framing to fit arena height cleanly
      const scale = Math.min(availW / WORLD_WIDTH, availH / WORLD_HEIGHT);
      const width = Math.max(240, Math.floor(WORLD_WIDTH * scale));
      const height = Math.max(150, Math.round((width * WORLD_HEIGHT) / WORLD_WIDTH));
      setFittedStageSize((prev) =>
        prev && prev.width === width && prev.height === height ? prev : { width, height }
      );
    };

    computeSize();
    const rafId = requestAnimationFrame(computeSize);
    const t1 = window.setTimeout(computeSize, 60);
    const t2 = window.setTimeout(computeSize, 220);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && arenaWrapperRef.current) {
      ro = new ResizeObserver(computeSize);
      ro.observe(arenaWrapperRef.current);
    }
    window.addEventListener('resize', computeSize);
    window.addEventListener('orientationchange', computeSize);
    document.addEventListener('fullscreenchange', computeSize);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', computeSize);
      window.removeEventListener('orientationchange', computeSize);
      document.removeEventListener('fullscreenchange', computeSize);
    };
  }, [isFullscreen, gameState, isLandscape, isShopOpen, isSellOpen]);

  useEffect(() => {
    const anyModalOpen =
      isShopOpen ||
      isSellOpen ||
      isDailyQuestsOpen ||
      isLeaderboardOpen ||
      isSettingsOpen ||
      isGuestNameModalOpen ||
      isSavedCharsOpen ||
      isAchievementsOpen ||
      isIslandsMapOpen ||
      isCreatorPanelOpen ||
      isAuthModalOpen ||
      Boolean(rareExplosionItem);
    if (anyModalOpen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }, [
    isAchievementsOpen,
    isAuthModalOpen,
    isCreatorPanelOpen,
    isDailyQuestsOpen,
    isGuestNameModalOpen,
    isIslandsMapOpen,
    isLeaderboardOpen,
    isSavedCharsOpen,
    isSellOpen,
    isSettingsOpen,
    isShopOpen,
    rareExplosionItem,
  ]);

  const handleSignOut = useCallback(() => {
    try {
      localStorage.removeItem(PROFILE_OWNER_UID_KEY);
    } catch {
      // Ignore storage errors
    }
    const clean = createDefaultProfile();
    profileUpdatedAtMsRef.current = 0;
    gameModeRef.current = clean.gameMode;
    unlockedLevelRef.current = clean.unlockedLevel;
    selectedLevelRef.current = clean.unlockedLevel;
    completedLevelsRef.current = clean.completedLevels;
    bestLevelScoreRef.current = clean.bestLevelScore;
    leveledBodyTypeRef.current = clean.leveledBodyType;
    leveledEquippedRef.current = clean.leveledEquipped;
    leveledNameColorRef.current = clean.leveledEquippedNameColor;
    unlockedAchievementsRef.current = clean.unlockedAchievements;
    bestLeveledCleanFlightSecRef.current = clean.bestLeveledCleanFlightSec;
    setGameMode(clean.gameMode);
    setDifficulty(clean.difficulty);
    setBodyType(clean.bodyType);
    setLeveledBodyType(clean.leveledBodyType);
    setUnlockedLevel(clean.unlockedLevel);
    setSelectedLevel(clean.unlockedLevel);
    setCompletedLevels(clean.completedLevels);
    setBestLevelScore(clean.bestLevelScore);
    setPeanutBank(clean.peanutBank);
    setUnlockedIds(clean.unlockedIds);
    setEquipped(clean.equipped);
    setLeveledEquipped(clean.leveledEquipped);
    setUnlockedNameColors(clean.unlockedNameColors);
    setEquippedNameColor(clean.equippedNameColor);
    setLeveledNameColor(clean.leveledEquippedNameColor);
    setUnlockedAchievements(clean.unlockedAchievements);
    setBestLeveledCleanFlightSec(clean.bestLeveledCleanFlightSec);
    setUpgrades(clean.upgrades);
    setCrateInventory(clean.crateInventory);
    setSavedCharacters([]);
    setHighScores({ easy: 0, classic: 0, turbo: 0 });
    setDailyQuestsState(createEmptyDailyQuestsState(getTodayDateKey()));
    signOutUser().catch(() => {});
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const target = stageContainerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const fsElement = document.fullscreenElement || doc.webkitFullscreenElement || null;

    if (fsElement || isNativeFullscreen || isTheaterFullscreen) {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore exit error and reset state below
        }
      } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
        try {
          await doc.webkitExitFullscreen();
        } catch {
          // Ignore exit error and reset state below
        }
      }
      setIsNativeFullscreen(false);
      setIsTheaterFullscreen(false);
      return;
    }

    if (target) {
      if (typeof target.requestFullscreen === 'function') {
        try {
          await target.requestFullscreen();
          return;
        } catch {
          // Iframe may block native Fullscreen API; fall back seamlessly to CSS Theater Fullscreen
        }
      } else if (typeof target.webkitRequestFullscreen === 'function') {
        try {
          await target.webkitRequestFullscreen();
          setIsNativeFullscreen(true);
          return;
        } catch {
          // Fall back to CSS Theater Fullscreen
        }
      }
    }
    setIsTheaterFullscreen(true);
  }, [isNativeFullscreen, isTheaterFullscreen]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        isShopOpen ||
        isSellOpen ||
        isDailyQuestsOpen ||
        isLeaderboardOpen ||
        isSettingsOpen ||
        isGuestNameModalOpen ||
        isSavedCharsOpen ||
        isAchievementsOpen ||
        isIslandsMapOpen ||
        isCreatorPanelOpen ||
        isAuthModalOpen
      ) {
        if (e.code === 'Escape') {
          setIsShopOpen(false);
          setIsSellOpen(false);
          setIsDailyQuestsOpen(false);
          setIsLeaderboardOpen(false);
          setIsSettingsOpen(false);
          setIsGuestNameModalOpen(false);
          setIsSavedCharsOpen(false);
          setIsAchievementsOpen(false);
          setIsIslandsMapOpen(false);
          setIsCreatorPanelOpen(false);
          setIsAuthModalOpen(false);
        }
        return;
      }
      if (e.code === 'Escape' && (isTheaterFullscreen || isNativeFullscreen)) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (e.code === 'KeyF' && !e.repeat) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (e.repeat) return;

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        const state = gameStateRef.current;
        if (state === 'PLAYING') {
          flap();
        } else if (state === 'TITLE_MENU') {
          startGame();
        } else if (state === 'GAME_OVER') {
          if (performance.now() - gameOverTimestampRef.current > 420) {
            startGame();
          }
        } else if (state === 'LEVEL_COMPLETE') {
          if (performance.now() - gameOverTimestampRef.current > 420) {
            startGame(selectedLevelRef.current + 1);
          }
        } else if (state === 'PAUSED') {
          togglePause();
        }
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
      } else if (e.code === 'KeyM') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    flap,
    isAchievementsOpen,
    isAuthModalOpen,
    isCreatorPanelOpen,
    isDailyQuestsOpen,
    isGuestNameModalOpen,
    isIslandsMapOpen,
    isLeaderboardOpen,
    isNativeFullscreen,
    isSavedCharsOpen,
    isSellOpen,
    isSettingsOpen,
    isShopOpen,
    isTheaterFullscreen,
    startGame,
    toggleFullscreen,
    toggleMute,
    togglePause,
  ]);

  // Main 60fps Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const spawnPipeAndRewards = () => {
      const cfg = DIFFICULTY_CONFIGS[activeDifficultyRef.current];
      const isLeveled = gameModeRef.current === 'leveled';
      const levelCfg = isLeveled ? getLevelConfig(selectedLevelRef.current) : null;
      if (levelCfg && pipeSpawnCountRef.current >= levelCfg.targetPipes) {
        return;
      }

      const activeGap = levelCfg ? Math.max(122, cfg.gap - levelCfg.gapReduction) : cfg.gap;
      const playableHeight = WORLD_HEIGHT - GROUND_HEIGHT;
      const minGapTop = 64;
      const maxGapTop = playableHeight - activeGap - 64;

      const lastPipe = pipesRef.current[pipesRef.current.length - 1];
      let gapTop: number;
      if (lastPipe) {
        const maxDelta = activeDifficultyRef.current === 'turbo' ? 165 : 135;
        const lowBound = Math.max(minGapTop, lastPipe.gapTop - maxDelta);
        const highBound = Math.min(maxGapTop, lastPipe.gapTop + maxDelta);
        gapTop = lowBound + Math.random() * (highBound - lowBound);
      } else {
        const mid = (minGapTop + maxGapTop) * 0.5;
        gapTop = mid + (Math.random() - 0.5) * 90;
      }

      const pipeWidth = 68;
      const pipeX = WORLD_WIDTH + 40;
      pipeSpawnCountRef.current += 1;

      const isMovingPipe =
        Boolean(levelCfg) &&
        levelCfg!.movingPipeChance > 0 &&
        Math.random() < levelCfg!.movingPipeChance;
      const moveAmp = isMovingPipe ? levelCfg!.movingPipeAmplitude : 0;
      const moveSpeed = isMovingPipe ? levelCfg!.movingPipeSpeed : 0;

      pipesRef.current.push({
        id: nextEntityIdRef.current++,
        x: pipeX,
        gapTop,
        gapHeight: activeGap,
        width: pipeWidth,
        passed: false,
        baseGapTop: isMovingPipe ? gapTop : undefined,
        moveAmp: isMovingPipe ? moveAmp : undefined,
        moveSpeed: isMovingPipe ? moveSpeed : undefined,
        movePhase: isMovingPipe ? Math.random() * Math.PI * 2 : undefined,
      });

      if (levelCfg && !levelCfg.isBoss && pipeSpawnCountRef.current === levelCfg.targetPipes) {
        finishGateRef.current = {
          x: pipeX + pipeWidth + 190,
          level: levelCfg.level,
          isBoss: levelCfg.isBoss,
          crossed: false,
        };
      }

      if (pipeSpawnCountRef.current % 4 === 0) {
        const crateX = pipeX + pipeWidth / 2;
        const crateY = gapTop + activeGap * (0.35 + Math.random() * 0.3);
        cratesRef.current.push({
          id: nextEntityIdRef.current++,
          x: crateX,
          y: crateY,
          size: 26,
          collected: false,
          bobPhase: Math.random() * Math.PI * 2,
        });
      } else if (Math.random() < 0.72) {
        const insideGap = Math.random() < 0.65;
        const px = insideGap ? pipeX + pipeWidth / 2 : pipeX + pipeWidth + 95;
        const py = insideGap
          ? gapTop + activeGap * (0.3 + Math.random() * 0.4)
          : 90 + Math.random() * (playableHeight - 180);

        peanutsRef.current.push({
          id: nextEntityIdRef.current++,
          x: px,
          y: py,
          radius: 13,
          collected: false,
          bobPhase: Math.random() * Math.PI * 2,
        });
        if (Math.random() < 0.25) {
          peanutsRef.current.push({
            id: nextEntityIdRef.current++,
            x: px + 42,
            y: Math.max(60, Math.min(playableHeight - 60, py + (Math.random() - 0.5) * 32)),
            radius: 13,
            collected: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
      }
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      const dt = Math.min(rawDt, 0.05);
      lastTime = now;

      const state = gameStateRef.current;
      const cfg = DIFFICULTY_CONFIGS[activeDifficultyRef.current];
      const bodyCfg = BODY_TYPE_CONFIGS[activeBodyTypeRef.current];
      const isLeveled = gameModeRef.current === 'leveled';
      const activeLevelCfg = isLeveled ? getLevelConfig(selectedLevelRef.current) : null;
      const playableHeight = WORLD_HEIGHT - GROUND_HEIGHT;

      if (state !== 'PAUSED') {
        timeRef.current += dt;
      }

      if (flashAlphaRef.current > 0) {
        flashAlphaRef.current = Math.max(0, flashAlphaRef.current - dt * 2.8);
      }

      if (state === 'TITLE_MENU' || state === 'PLAYING') {
        for (const c of cloudsRef.current) {
          c.x -= c.speed * dt;
          if (c.x < -120) {
            c.x = WORLD_WIDTH + 100;
            c.y = 55 + Math.random() * 115;
          }
        }
      }

      const el = elephantRef.current;

      el.blinkTimer -= dt;
      if (el.blinkTimer < -0.1) {
        el.blinkTimer = 2.2 + Math.random() * 2.8;
      }

      if (state === 'TITLE_MENU') {
        groundOffsetRef.current += 105 * dt;
        bgOffsetRef.current += 45 * dt;
        const targetX = WORLD_WIDTH * 0.42;
        el.x += (targetX - el.x) * Math.min(1, dt * 8);
        el.y = playableHeight * 0.45 + Math.sin(timeRef.current * 3.2) * 11;
        el.earPhase += dt * 6;
        el.rotation = Math.sin(timeRef.current * 3.2) * 0.06;
        el.scarfWave += dt * 2;
        if (activeEquippedRef.current.trail !== 'trail_none') {
          trailTickRef.current += dt;
          const q = graphicsQualityRef.current;
          const interval = q === 'low' ? 0.22 : q === 'medium' ? 0.14 : 0.08;
          if (trailTickRef.current >= interval) {
            trailTickRef.current = 0;
            spawnTrailParticles(el.x, el.y, 1, false);
          }
        }
      } else if (state === 'PLAYING') {
        const creatorSpeedMult = isUserCreator(userRef.current) ? speedMultiplierRef.current : 1;
        const levelSpeedMult = activeLevelCfg ? activeLevelCfg.speedMultiplier : 1;
        const activeSpeed = cfg.speed * levelSpeedMult * creatorSpeedMult;

        const lc = levelClearingRef.current;
        if (lc?.active) {
          lc.timer += dt;
          groundOffsetRef.current += activeSpeed * 0.85 * dt;
          bgOffsetRef.current += activeSpeed * 0.38 * dt;

          if (finishGateRef.current) {
            finishGateRef.current.x -= activeSpeed * 0.85 * dt;
          }

          const targetHoverY = playableHeight * 0.42 + Math.sin(timeRef.current * 6) * 14;
          el.y += (targetHoverY - el.y) * Math.min(1, dt * 6);
          el.vy = 0;
          el.rotation += (-0.12 - el.rotation) * Math.min(1, dt * 9);
          el.earPhase += dt * 16;
          el.scarfWave += dt * 4.5;

          trailTickRef.current += dt;
          if (trailTickRef.current >= 0.08) {
            trailTickRef.current = 0;
            spawnTrailParticles(el.x, el.y, 2, true);
          }

          if (lc.fireworkStep === 0 && lc.timer >= 0.35) {
            lc.fireworkStep = 1;
            spawnLevelCompleteFireworks(
              Math.min(WORLD_WIDTH - 90, el.x + 130),
              playableHeight * 0.36
            );
          } else if (lc.fireworkStep === 1 && lc.timer >= 0.72) {
            lc.fireworkStep = 2;
            spawnLevelCompleteFireworks(
              Math.min(WORLD_WIDTH - 70, el.x + 85),
              playableHeight * 0.56
            );
          }

          if (lc.timer >= lc.duration) {
            levelClearingRef.current = null;
            triggerLevelComplete(true);
          }
        } else {
          groundOffsetRef.current += activeSpeed * dt;
          bgOffsetRef.current += activeSpeed * 0.45 * dt;

        if (isLeveled) {
          leveledCleanFlightSecRef.current += dt;
          const wholeSec = Math.floor(leveledCleanFlightSecRef.current);
          if (wholeSec > leveledCleanFlightWholeSecRef.current) {
            leveledCleanFlightWholeSecRef.current = wholeSec;
            if (wholeSec > bestLeveledCleanFlightSecRef.current) {
              bestLeveledCleanFlightSecRef.current = wholeSec;
              setBestLeveledCleanFlightSec(wholeSec);
            }
            checkAndUnlockLeveledAchievements();
          }
        }

        if (el.invincibleTimer > 0) {
          el.invincibleTimer = Math.max(0, el.invincibleTimer - dt);
        }

        // Ambient trail emission for equipped custom trails
        if (activeEquippedRef.current.trail !== 'trail_none') {
          trailTickRef.current += dt;
          const q = graphicsQualityRef.current;
          const interval = q === 'low' ? 0.2 : q === 'medium' ? 0.12 : 0.06;
          if (trailTickRef.current >= interval) {
            trailTickRef.current = 0;
            spawnTrailParticles(el.x, el.y, 1, false);
          }
        }

        el.vy = Math.min(520, el.vy + cfg.gravity * bodyCfg.gravityMult * dt);
        el.y += el.vy * dt;
        el.earPhase += dt * 7;
        el.scarfWave += dt * 2.5;
        if (el.earFlapTimer > 0) {
          el.earFlapTimer = Math.max(0, el.earFlapTimer - dt);
        }

        const targetRot =
          el.vy < 0
            ? Math.max(-0.42, (el.vy / Math.abs(cfg.flapVelocity)) * 0.42)
            : Math.min(1.15, (el.vy / 650) * 1.15);
        el.rotation += (targetRot - el.rotation) * Math.min(1, dt * 12);

        const visualRadius = ELEPHANT_RADIUS * bodyCfg.scaleY;

        if (el.y - visualRadius < 0) {
          el.y = visualRadius;
          if (el.vy < 0) el.vy = 0;
        }

        const consumeActiveShield = (message: string) => {
          hasActiveShieldRef.current = false;
          runBossShieldBrokenRef.current = true;
          setHasActiveShield(false);
          if (freeBossShieldActiveRef.current) {
            freeBossShieldActiveRef.current = false;
          } else {
            setUpgrades((prev) => ({
              ...prev,
              shieldCount: Math.max(0, prev.shieldCount - 1),
            }));
          }
          if (isLeveled) {
            leveledCleanFlightSecRef.current = 0;
            leveledCleanFlightWholeSecRef.current = 0;
          }
          el.invincibleTimer = 1.65;
          flashAlphaRef.current = 0.45;
          spawnCrashParticles(el.x, el.y, true);
          showBanner(message, 2000);
          soundEngine.playCrateUnlock();
        };

        // Ground collision
        const isGodActive = isUserCreator(userRef.current) && godModeRef.current;
        if (el.y + bodyCfg.hitboxRadius >= playableHeight) {
          if (isGodActive) {
            el.y = playableHeight - bodyCfg.hitboxRadius - 4;
            el.vy = cfg.flapVelocity * 0.85;
          } else if (hasActiveShieldRef.current) {
            // Shield saves from ground bump once
            el.y = playableHeight - bodyCfg.hitboxRadius - 10;
            el.vy = cfg.flapVelocity * 1.05;
            consumeActiveShield('Kalkan Kurtardı!');
          } else {
            el.y = playableHeight - bodyCfg.hitboxRadius;
            triggerGameOver();
          }
        }

        if (!activeLevelCfg || pipeSpawnCountRef.current < activeLevelCfg.targetPipes) {
          spawnTimerRef.current -= dt * levelSpeedMult * creatorSpeedMult;
          if (spawnTimerRef.current <= 0) {
            spawnPipeAndRewards();
            spawnTimerRef.current = cfg.spawnInterval;
          }
        }

        const hitboxRadius = bodyCfg.hitboxRadius;
        for (const pipe of pipesRef.current) {
          pipe.x -= activeSpeed * dt;
          if (pipe.moveAmp && pipe.baseGapTop !== undefined) {
            const osc = Math.sin(
              timeRef.current * (pipe.moveSpeed || 2) + (pipe.movePhase || 0)
            );
            pipe.gapTop = Math.max(
              52,
              Math.min(playableHeight - pipe.gapHeight - 52, pipe.baseGapTop + osc * pipe.moveAmp)
            );
          }

          if (!pipe.passed && pipe.x + pipe.width < el.x) {
            pipe.passed = true;
            runPipesPassedRef.current += 1;
            totalPipesPassedRef.current += 1;
            setTotalPipesPassed(totalPipesPassedRef.current);
            setLevelPipesCleared(runPipesPassedRef.current);
            const pipePoints = activeDifficultyRef.current === 'turbo' ? 2 : 1;
            scoreRef.current += pipePoints;
            setScore(scoreRef.current);
            spawnScoreEffect(el.x, el.y - 18, `+${pipePoints}`);
            grantPlayerXp(2);
            grantBattlePassXp(8);
            if (isLeveled) {
              checkAndUnlockLeveledAchievements();
            }
            checkAndUnlockSecretAchievements();
            advanceDailyQuests('pipe');
            advanceBattlePassQuests('pipe');
            soundEngine.playScore();
          }

          if (el.invincibleTimer <= 0 && !isGodActive) {
            const closestX = Math.max(pipe.x, Math.min(el.x, pipe.x + pipe.width));
            const closestTopY = Math.max(0, Math.min(el.y, pipe.gapTop));
            const distTopSq = (el.x - closestX) ** 2 + (el.y - closestTopY) ** 2;

            const bottomY = pipe.gapTop + pipe.gapHeight;
            const closestBotY = Math.max(bottomY, Math.min(el.y, playableHeight));
            const distBotSq = (el.x - closestX) ** 2 + (el.y - closestBotY) ** 2;

            if (distTopSq < hitboxRadius ** 2 || distBotSq < hitboxRadius ** 2) {
              if (hasActiveShieldRef.current) {
                consumeActiveShield('Savan Kalkanı Kırıldı!');
              } else {
                triggerGameOver();
                break;
              }
            }
          }
        }

        pipesRef.current = pipesRef.current.filter((p) => p.x + p.width > -40);

        if (finishGateRef.current) {
          finishGateRef.current.x -= activeSpeed * dt;
          if (!finishGateRef.current.crossed && el.x >= finishGateRef.current.x) {
            finishGateRef.current.crossed = true;
            pipesRef.current = [];
            bossProjectilesRef.current = [];
            playerBoltsRef.current = [];
            levelClearingRef.current = {
              active: true,
              timer: 0,
              duration: activeLevelCfg?.isChapterEnd ? 1.45 : 1.05,
              fireworkStep: 0,
              level: activeLevelCfg?.level ?? selectedLevelRef.current,
              isChapterEnd: Boolean(activeLevelCfg?.isChapterEnd),
            };
            spawnCrateParticles(el.x, el.y);
            spawnLevelCompleteFireworks(el.x, el.y);
            flashAlphaRef.current = 0.44;
            if (activeLevelCfg?.isChapterEnd) {
              soundEngine.playLevelComplete(activeLevelCfg.bossKind === 'boss');
            } else {
              soundEngine.playScore();
            }
            floatingTextsRef.current.push({
              x: el.x + 12,
              y: Math.max(70, el.y - 34),
              text: activeLevelCfg?.isChapterEnd ? 'BÖLÜM GEÇİLDİ!' : 'SEVİYE TAMAM!',
              color: '#34D399',
              life: 1.2,
              maxLife: 1.2,
            });
          }
        }

        // Boss Arena Spawn & Combat Loop on every 5th (Mini Patron) & 10th (Büyük Patron) level
        if (
          activeLevelCfg &&
          activeLevelCfg.bossKind !== 'none' &&
          !bossRef.current &&
          !finishGateRef.current &&
          pipeSpawnCountRef.current >= activeLevelCfg.targetPipes &&
          pipesRef.current.every((p) => p.x + p.width < el.x + 90)
        ) {
          const spawnedBoss = createBossForLevel(activeLevelCfg.level, activeLevelCfg.bossKind);
          bossRef.current = spawnedBoss;
          setBossHud({
            name: spawnedBoss.name,
            kind: spawnedBoss.kind,
            hp: spawnedBoss.hp,
            maxHp: spawnedBoss.maxHp,
            enraged: false,
          });
          soundEngine.playBossWarning();
          showBanner(
            `${spawnedBoss.kind === 'boss' ? 'BÜYÜK PATRON' : 'MİNİ PATRON'}: ${spawnedBoss.name} Ortaya Çıktı!`,
            3000
          );
          floatingTextsRef.current.push({
            x: WORLD_WIDTH * 0.5,
            y: 110,
            text:
              spawnedBoss.kind === 'boss'
                ? `PATRON: ${spawnedBoss.name.toUpperCase()}!`
                : `MİNİ PATRON: ${spawnedBoss.name.toUpperCase()}!`,
            color: spawnedBoss.kind === 'boss' ? '#FB7185' : '#FBBF24',
            life: 1.4,
            maxLife: 1.4,
          });
        }

        const activeBoss = bossRef.current;
        if (activeBoss && activeBoss.active && !activeBoss.defeated) {
          if (activeBoss.hitFlash > 0) {
            activeBoss.hitFlash = Math.max(0, activeBoss.hitFlash - dt);
          }

          // Slide into arena then patrol vertically (fair & friendly pacing)
          const levelDifficultyFactor = 1 + Math.min(1.0, (activeBoss.level - 5) * 0.03);
          const enrageFactor = activeBoss.enraged ? 1.12 : 1;
          if (activeBoss.x > activeBoss.targetX) {
            activeBoss.x = Math.max(activeBoss.targetX, activeBoss.x - 210 * dt);
          } else {
            activeBoss.phase += dt * (1.35 + Math.min(1.0, activeBoss.level * 0.03)) * enrageFactor;
            const minBossY = activeBoss.radius + 58;
            const maxBossY = playableHeight - activeBoss.radius - 48;
            const midY = (minBossY + maxBossY) * 0.5;
            const ampY = (maxBossY - minBossY) * 0.38;
            const targetPatrolY =
              midY +
              Math.sin(activeBoss.phase) * ampY * 0.65 +
              (el.y - midY) * 0.18;
            activeBoss.y += (Math.max(minBossY, Math.min(maxBossY, targetPatrolY)) - activeBoss.y) * Math.min(1, dt * 3.8);
          }

          // Auto-fire steady support bolts while fighting Boss (in addition to flap shots!)
          autoFireTimerRef.current -= dt;
          if (autoFireTimerRef.current <= 0) {
            autoFireTimerRef.current = 0.3;
            playerBoltsRef.current.push({
              id: nextEntityIdRef.current++,
              x: el.x + 28,
              y: el.y - 3,
              vx: 720,
              vy: 0,
              radius: 8.5,
              damage: 1,
            });
          }

          // Update Player Bolts & Check Hit against Boss
          for (const bolt of playerBoltsRef.current) {
            bolt.x += bolt.vx * dt;
            bolt.y += bolt.vy * dt;
            const distToBoss = Math.hypot(bolt.x - activeBoss.x, bolt.y - activeBoss.y);
            if (distToBoss <= activeBoss.radius + bolt.radius + 6) {
              bolt.x = WORLD_WIDTH + 999; // mark spent
              activeBoss.hp = Math.max(0, activeBoss.hp - bolt.damage);
              activeBoss.hitFlash = 0.11;
              if (!activeBoss.enraged && activeBoss.hp <= activeBoss.maxHp * 0.35) {
                activeBoss.enraged = true;
                showBanner(`${activeBoss.name} Öfkelendi!`, 2000);
              }
              spawnPeanutParticles(activeBoss.x - activeBoss.radius * 0.6, bolt.y);
              soundEngine.playBossHit();
              setBossHud({
                name: activeBoss.name,
                kind: activeBoss.kind,
                hp: activeBoss.hp,
                maxHp: activeBoss.maxHp,
                enraged: activeBoss.enraged,
              });
            }
          }
          playerBoltsRef.current = playerBoltsRef.current.filter(
            (b) => b.x < WORLD_WIDTH + 60
          );

          // Check Boss Defeat!
          if (activeBoss.hp <= 0) {
            activeBoss.defeated = true;
            activeBoss.active = false;
            bossProjectilesRef.current = [];
            playerBoltsRef.current = [];
            setBossHud(null);
            spawnLevelCompleteFireworks(activeBoss.x, activeBoss.y);
            soundEngine.playBossDefeat();
            flashAlphaRef.current = 0.48;
            const bossBonus = activeBoss.kind === 'boss' ? 30 : 15;
            scoreRef.current += bossBonus;
            setScore(scoreRef.current);
            totalBossesDefeatedRef.current += 1;
            setTotalBossesDefeated(totalBossesDefeatedRef.current);
            grantPlayerXp(60);
            grantBattlePassXp(100);
            advanceBattlePassQuests('boss_defeat');
            checkAndUnlockLeveledAchievements();
            checkAndUnlockSecretAchievements({ isBossDefeat: true });
            floatingTextsRef.current.push({
              x: activeBoss.x - 20,
              y: activeBoss.y - 24,
              text: `PATRON YENİLDİ! +${bossBonus}`,
              color: '#FACC15',
              life: 1.5,
              maxLife: 1.5,
            });
            showBanner('Patron Yenildi! Bitiş Kapısından Geç!', 2400);
            finishGateRef.current = {
              x: Math.min(WORLD_WIDTH - 45, Math.max(el.x + 195, activeBoss.x - 40)),
              level: activeBoss.level,
              isBoss: true,
              crossed: false,
            };
          } else if (activeBoss.x <= activeBoss.targetX + 20) {
            // Boss Projectile Attacks (friendly pacing & clear gaps)
            activeBoss.attackTimer -= dt * enrageFactor;
            if (activeBoss.attackTimer <= 0) {
              const baseInterval = Math.max(
                1.35,
                (activeBoss.kind === 'boss' ? 2.15 : 2.35) -
                  Math.min(0.75, (activeBoss.level - 5) * 0.015)
              );
              activeBoss.attackTimer = baseInterval;

              const projSpeed = Math.min(
                280,
                (165 + activeBoss.level * 2.8) * (activeBoss.enraged ? 1.08 : 1)
              );
              const aimDx = el.x - (activeBoss.x - activeBoss.radius);
              const aimDy = el.y - activeBoss.y;
              const aimAngle = Math.atan2(aimDy, aimDx);
              const spreadCount =
                activeBoss.kind === 'boss'
                  ? activeBoss.enraged || activeBoss.level >= 25
                    ? 2
                    : 1
                  : activeBoss.level >= 30
                    ? 2
                    : 1;
              const style: BossProjectile['style'] =
                activeBoss.archetype === 'cyber_drone'
                  ? 'spike'
                  : activeBoss.archetype === 'lava_wyrm'
                    ? 'flame'
                    : 'orb';
              const color =
                activeBoss.archetype === 'cyber_drone'
                  ? '#22D3EE'
                  : activeBoss.archetype === 'cosmic_titan'
                    ? '#E879F9'
                    : '#F97316';

              for (let s = 0; s < spreadCount; s++) {
                const offsetAngle =
                  spreadCount === 1
                    ? 0
                    : (s - (spreadCount - 1) / 2) * (activeBoss.kind === 'boss' ? 0.28 : 0.24);
                const ang = aimAngle + offsetAngle;
                bossProjectilesRef.current.push({
                  id: nextEntityIdRef.current++,
                  x: activeBoss.x - activeBoss.radius - 6,
                  y: activeBoss.y + 6,
                  vx: Math.cos(ang) * projSpeed,
                  vy: Math.sin(ang) * projSpeed,
                  radius: activeBoss.kind === 'boss' ? 8.5 : 7.5,
                  color,
                  coreColor: '#FFFFFF',
                  style,
                });
              }
            }

            // Full Boss Telegraphed Laser Beam Attack (Level 10, 20, 30...)
            if (activeBoss.kind === 'boss') {
              if (activeBoss.beamState === 'none') {
                activeBoss.beamCooldown -= dt * enrageFactor;
                if (activeBoss.beamCooldown <= 0) {
                  activeBoss.beamState = 'charging';
                  activeBoss.beamTimer = Math.max(1.15, 1.45 - activeBoss.level * 0.005);
                  activeBoss.beamY = Math.max(
                    58,
                    Math.min(playableHeight - 58, el.y)
                  );
                }
              } else if (activeBoss.beamState === 'charging') {
                activeBoss.beamTimer -= dt;
                if (activeBoss.beamTimer <= 0) {
                  activeBoss.beamState = 'firing';
                  activeBoss.beamTimer = 0.36;
                }
              } else if (activeBoss.beamState === 'firing') {
                activeBoss.beamTimer -= dt;
                if (
                  el.invincibleTimer <= 0 &&
                  !isGodActive &&
                  Math.abs(el.y - activeBoss.beamY) <= activeBoss.beamHeight * 0.4 + hitboxRadius * 0.58 &&
                  el.x < activeBoss.x
                ) {
                  if (hasActiveShieldRef.current) {
                    consumeActiveShield('Boss Kalkanı Kırıldı!');
                  } else {
                    triggerGameOver();
                  }
                }
                if (activeBoss.beamTimer <= 0) {
                  activeBoss.beamState = 'none';
                  activeBoss.beamCooldown = Math.max(4.5, 6.5 - activeBoss.level * 0.03) / levelDifficultyFactor;
                }
              }
            }
          }
        }

        // Update Boss Projectiles & Check Player Collisions
        if (bossProjectilesRef.current.length > 0) {
          for (const proj of bossProjectilesRef.current) {
            proj.x += proj.vx * dt;
            proj.y += proj.vy * dt;
            if (el.invincibleTimer <= 0 && !isGodActive) {
              const dist = Math.hypot(el.x - proj.x, el.y - proj.y);
              if (dist < hitboxRadius + proj.radius - 4) {
                proj.x = -999; // consume projectile
                if (hasActiveShieldRef.current) {
                  consumeActiveShield('Boss Kalkanı Kırıldı!');
                } else {
                  triggerGameOver();
                  break;
                }
              }
            }
          }
          bossProjectilesRef.current = bossProjectilesRef.current.filter(
            (p) => p.x > -40 && p.x < WORLD_WIDTH + 60 && p.y > -40 && p.y < playableHeight + 40
          );
        }

        // Magnet pull range
        const magnetLvl = upgradesRef.current.magnetLevel;
        const magnetRange = magnetLvl > 0 ? 65 + magnetLvl * 45 : 0;

        // Peanuts pickup
        for (const peanut of peanutsRef.current) {
          peanut.x -= activeSpeed * dt;
          if (!peanut.collected) {
            const dx = el.x - peanut.x;
            const dy = el.y - peanut.y;
            const dist = Math.hypot(dx, dy);

            if (magnetRange > 0 && dist < magnetRange && dist > 1) {
              const pullSpeed = 290 + magnetLvl * 50;
              peanut.x += (dx / dist) * pullSpeed * dt;
              peanut.y += (dy / dist) * pullSpeed * dt;
            }

            const collectDist = hitboxRadius + peanut.radius + 8;
            if (dist <= collectDist) {
              peanut.collected = true;
              const dblChance = upgradesRef.current.doublePeanutLevel * 0.2;
              const isDouble = Math.random() < dblChance;
              const peanutGain = isDouble ? 3 : 1;

              const peanutScoreBonus = activeDifficultyRef.current === 'turbo' ? 5 : 3;
              runPeanutPickupsRef.current += 1;
              scoreRef.current += peanutScoreBonus;
              setScore(scoreRef.current);
              if (isLeveled) {
                checkAndUnlockLeveledAchievements();
              }
              setPeanutsCollected((prev) => prev + peanutGain);
              setPeanutBank((prev) => prev + peanutGain);
              grantPlayerXp(3);
              grantBattlePassXp(6);
              advanceDailyQuests('peanut');
              advanceBattlePassQuests('peanut');
              spawnPeanutParticles(peanut.x, peanut.y);
              floatingTextsRef.current.push({
                x: peanut.x,
                y: peanut.y - 12,
                text: isDouble
                  ? `+${peanutScoreBonus} Skor · +${peanutGain} Fıstık!`
                  : `+${peanutScoreBonus} Skor · +1 Fıstık`,
                color: '#FDE047',
                life: 0.78,
                maxLife: 0.78,
              });
              soundEngine.playPeanut();
            }
          }
        }
        peanutsRef.current = peanutsRef.current.filter((p) => !p.collected && p.x > -40);

        // Mystery Cosmetic Crates pickup
        for (const crate of cratesRef.current) {
          crate.x -= activeSpeed * dt;
          if (!crate.collected) {
            const dx = el.x - crate.x;
            const dy = el.y - crate.y;
            const dist = Math.hypot(dx, dy);

            if (magnetRange > 0 && dist < magnetRange && dist > 1) {
              const pullSpeed = 260 + magnetLvl * 45;
              crate.x += (dx / dist) * pullSpeed * dt;
              crate.y += (dy / dist) * pullSpeed * dt;
            }

            const collectDist = hitboxRadius + crate.size * 0.7 + 6;
            if (dist <= collectDist) {
              crate.collected = true;
              unlockAndEquipCrateDrop(crate.x, crate.y);
              if (isLeveled) {
                checkAndUnlockLeveledAchievements();
              }
              advanceDailyQuests('crate');
              advanceBattlePassQuests('crate');
            }
          }
        }
        cratesRef.current = cratesRef.current.filter((c) => !c.collected && c.x > -40);
        }
      } else if (state === 'GAME_OVER') {
        if (el.y + bodyCfg.hitboxRadius < playableHeight) {
          el.vy += 1550 * dt;
          el.y = Math.min(playableHeight - bodyCfg.hitboxRadius, el.y + el.vy * dt);
          el.rotation = Math.min(1.4, el.rotation + dt * 5);
        }
      } else if (state === 'LEVEL_COMPLETE') {
        groundOffsetRef.current += 90 * dt;
        bgOffsetRef.current += 40 * dt;
        el.earPhase += dt * 8;
        el.rotation += (0 - el.rotation) * Math.min(1, dt * 8);
      }

      if (state !== 'PAUSED') {
        for (const p of particlesRef.current) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
        }
        particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

        for (const ft of floatingTextsRef.current) {
          ft.y -= 42 * dt;
          ft.life -= dt;
        }
        floatingTextsRef.current = floatingTextsRef.current.filter((ft) => ft.life > 0);
      }

      const rawDpr = window.devicePixelRatio || 1;
      const quality = graphicsQualityRef.current;
      const mobilePerf = quality !== 'high';
      const displayW = Math.max(1, canvas.clientWidth || WORLD_WIDTH);
      const displayH = Math.max(
        1,
        canvas.clientHeight || Math.round((displayW * WORLD_HEIGHT) / WORLD_WIDTH)
      );
      const maxDpr = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
      const dpr = Math.min(rawDpr, maxDpr);
      const targetW = Math.max(1, Math.round(displayW * dpr));
      const targetH = Math.max(1, Math.round(displayH * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const isCustomizing =
        state === 'TITLE_MENU' && (isShopOpenRef.current || isSellOpenRef.current);
      const portraitGameplay =
        !isLandscapeRef.current && state !== 'TITLE_MENU' && !document.fullscreenElement;
      const needsBossWideFrame =
        bossRef.current !== null ||
        Boolean(finishGateRef.current && finishGateRef.current.x < 790);

      let targetCamX = 0;
      let targetCamW = WORLD_WIDTH;
      let scale = Math.min(canvas.width / WORLD_WIDTH, canvas.height / WORLD_HEIGHT);
      let offsetX = 0;
      let offsetY = 0;

      if (isCustomizing || (state === 'TITLE_MENU' && isLandscapeRef.current)) {
        // Frame the elephant + pet + trail cleanly without side bars or distortion
        const desiredVisH = isCustomizing ? 410 : 455;
        scale = Math.max(canvas.height / desiredVisH, canvas.width / WORLD_WIDTH);
        const visW = Math.min(WORLD_WIDTH, canvas.width / scale);
        targetCamW = visW;
        targetCamX = Math.max(0, Math.min(WORLD_WIDTH - visW, el.x - visW * 0.56));
        cameraViewRef.current = { x: targetCamX, width: targetCamW };
        offsetX = -targetCamX * scale;
        offsetY = Math.round(canvas.height - WORLD_HEIGHT * scale * 0.94);
      } else if (portraitGameplay) {
        targetCamW = needsBossWideFrame ? 720 : 500;
        targetCamX = needsBossWideFrame ? 78 : 65;
        const camLerp = Math.min(1, dt * 5.5);
        cameraViewRef.current.x += (targetCamX - cameraViewRef.current.x) * camLerp;
        cameraViewRef.current.width += (targetCamW - cameraViewRef.current.width) * camLerp;
        const camX = cameraViewRef.current.x;
        const camW = cameraViewRef.current.width;
        scale = Math.min(canvas.width / camW, canvas.height / WORLD_HEIGHT);
        offsetX = Math.round((canvas.width - camW * scale) * 0.5 - camX * scale);
        offsetY = Math.round((canvas.height - WORLD_HEIGHT * scale) * 0.42);
      } else {
        cameraViewRef.current = { x: 0, width: WORLD_WIDTH };
        scale = Math.min(canvas.width / WORLD_WIDTH, canvas.height / WORLD_HEIGHT);
        offsetX = Math.round((canvas.width - WORLD_WIDTH * scale) * 0.5);
        offsetY = Math.round((canvas.height - WORLD_HEIGHT * scale) * 0.5);
      }

      const activeBiome = getBiomeTheme(
        scoreRef.current,
        isUserCreator(userRef.current) ? creatorBiomeOverrideRef.current : null,
        activeLevelCfg ? activeLevelCfg.biomeIndex : null
      );

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Seamless top sky extension for full-bleed vertical & custom preview framing
      ctx.fillStyle = activeBiome.skyTop;
      ctx.fillRect(0, 0, canvas.width, Math.max(0, offsetY + 6));

      // Seamless bottom earth extension below the playable ground
      const worldBottomPx = offsetY + (WORLD_HEIGHT - 6) * scale;
      if (worldBottomPx < canvas.height) {
        const earthFill = ctx.createLinearGradient(0, worldBottomPx, 0, canvas.height);
        earthFill.addColorStop(0, activeBiome.earthMid);
        earthFill.addColorStop(1, activeBiome.earthBottom);
        ctx.fillStyle = earthFill;
        ctx.fillRect(0, worldBottomPx, canvas.width, canvas.height - worldBottomPx);
      }

      ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
      ctx.imageSmoothingEnabled = true;
      renderGameScene({
        ctx,
        elephant: el,
        bodyType: activeBodyTypeRef.current,
        equipped: activeEquippedRef.current,
        hasShield: hasActiveShieldRef.current && state === 'PLAYING',
        pipes: pipesRef.current,
        peanuts: peanutsRef.current,
        crates: cratesRef.current,
        finishGate: finishGateRef.current,
        boss: bossRef.current,
        bossProjectiles: bossProjectilesRef.current,
        playerBolts: playerBoltsRef.current,
        particles: particlesRef.current,
        floatingTexts: floatingTextsRef.current,
        clouds: cloudsRef.current,
        groundOffset: groundOffsetRef.current,
        bgOffset: bgOffsetRef.current,
        score: scoreRef.current,
        biomeIndexOverride: activeLevelCfg ? activeLevelCfg.biomeIndex : null,
        biomeIdOverride: isUserCreator(userRef.current) ? creatorBiomeOverrideRef.current : null,
        time: timeRef.current,
        flashAlpha: flashAlphaRef.current,
        mobilePerf,
      });

      // Crisp upper arena horizon guide when portrait sky extends above y=0
      if (portraitGameplay && offsetY > 10) {
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.fillRect(0, -10, WORLD_WIDTH, 10);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(WORLD_WIDTH, 0);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [
    advanceDailyQuests,
    checkAndUnlockLeveledAchievements,
    showBanner,
    spawnCrashParticles,
    spawnLevelCompleteFireworks,
    spawnPeanutParticles,
    spawnTrailParticles,
    triggerGameOver,
    triggerLevelComplete,
    unlockAndEquipCrateDrop,
  ]);

  const currentBest = highScores[difficulty];
  const medal = getMedalInfo(score);
  const creatorActive = isUserCreator(user);
  const selfLeaderboardEntry = leaderboardEntries.find((e) => e.uid === user?.uid);
  const todaysQuests = useMemo(
    () => getDailyQuestsForDate(dailyQuestsState.dateKey),
    [dailyQuestsState.dateKey]
  );
  const questsDoneCount = todaysQuests.filter(
    (q) => (dailyQuestsState.progress[q.id] || 0) >= q.target
  ).length;
  const questsUnclaimedCount = todaysQuests.filter(
    (q) =>
      (dailyQuestsState.progress[q.id] || 0) >= q.target &&
      !dailyQuestsState.claimedIds.includes(q.id)
  ).length;

  if (banStatus.banned && !creatorActive) {
    return (
      <div className="w-full max-w-lg mx-auto my-12 bg-slate-900 border border-rose-500/60 rounded-2xl p-6 sm:p-8 text-center shadow-2xl">
        <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/20 border border-rose-400/50 flex items-center justify-center text-rose-400">
          <Ban className="w-7 h-7" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-white">Erişimin Yasaklandı</h1>
        <p className="mt-2 text-sm text-rose-200">
          {banStatus.reason || 'Hesabın veya IP adresin oyunun yapımcısı tarafından engellendi.'}
        </p>
        {user && (
          <button
            type="button"
            onClick={() => signOutUser().catch(() => {})}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Hesaptan Çıkış Yap</span>
          </button>
        )}
      </div>
    );
  }

  const totalCrates = getTotalCrateCount(crateInventory);
  const ownershipSummary = getCosmeticOwnershipSummary(unlockedIds);
  const ownedNameColorCount = Math.max(0, new Set(['name_default', ...unlockedNameColors]).size - 1);
  const currentLevelConfig = getLevelConfig(selectedLevel);
  const activeBodyType: BodyType = gameMode === 'leveled' ? 'normal' : bodyType;
  const activeDifficulty: Difficulty =
    gameMode === 'leveled'
      ? unlockedLevel > 10 && leveledDifficulty === 'turbo'
        ? 'turbo'
        : 'classic'
      : difficulty;
  const isLeveledTurboUnlocked = unlockedLevel > 10;
  const activeEquipped = gameMode === 'leveled' ? leveledEquipped : equipped;
  const activeNameColor = gameMode === 'leveled' ? leveledNameColor : equippedNameColor;
  const currentBiome = getBiomeTheme(
    score,
    creatorActive ? creatorBiomeOverride : null,
    gameMode === 'leveled' ? currentLevelConfig.biomeIndex : null
  );
  const playerLvlProgress = getPlayerLevelProgress(playerXp);
  const bpLevelProgress = getBattlePassLevelProgress(battlePass.passXp);
  const bpUnclaimedCount = useMemo(() => {
    let total = 0;
    for (const r of FREE_PASS_REWARDS) {
      if (r.level <= bpLevelProgress.level && !battlePass.claimedFreeLevels.includes(r.level)) {
        total++;
      }
    }
    if (battlePass.isPremium) {
      for (const r of PREMIUM_PASS_REWARDS) {
        if (r.level <= bpLevelProgress.level && !battlePass.claimedPremiumLevels.includes(r.level)) {
          total++;
        }
      }
    }
    const activePassQuests = getAllActivePassQuests(battlePass.dailyKey, battlePass.weeklyKey);
    for (const q of activePassQuests) {
      if (
        (battlePass.questProgress[q.id] || 0) >= q.target &&
        !battlePass.questClaimedIds.includes(q.id)
      ) {
        total++;
      }
    }
    return total;
  }, [battlePass, bpLevelProgress.level]);
  const bpDaysLeft = Math.max(
    0,
    Math.ceil((serverSeason.endsAtMs - (Date.now() + serverOffsetMs)) / (24 * 60 * 60 * 1000))
  );

  const anyModalOpen =
    isShopOpen ||
    isSellOpen ||
    isDailyQuestsOpen ||
    isLeaderboardOpen ||
    isBattlePassOpen ||
    Boolean(profileModalMode) ||
    isSettingsOpen ||
    isGuestNameModalOpen ||
    isSavedCharsOpen ||
    isAchievementsOpen ||
    isIslandsMapOpen ||
    isCreatorPanelOpen ||
    isAuthModalOpen;
  const isCustomizing = gameState === 'TITLE_MENU' && !isFullscreen && (isShopOpen || isSellOpen);
  const showTopHeader = !isFullscreen && gameState === 'TITLE_MENU' && !isCustomizing;
  const isLandscapeMenu = !isFullscreen && gameState === 'TITLE_MENU' && isLandscape;
  const isPortraitFullBleedPlay = !isFullscreen && !isLandscape && gameState !== 'TITLE_MENU';

  return (
    <div className="h-full w-full flex flex-col bg-slate-950 overflow-hidden select-none">
      {/* Compact Mobile Top App Bar (hidden during gameplay & customization so live canvas gets maximum view) */}
      {showTopHeader && (
        <header
          className={`shrink-0 ${
            isLandscape ? 'h-[44px]' : 'h-[52px]'
          } px-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 z-20`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0">
              Uçan Fil
            </h1>
            {user && (
              <button
                type="button"
                onClick={() => {
                  setInspectedPlayer(null);
                  setProfileModalMode('self');
                }}
                className="flex items-center gap-1.5 px-1.5 py-0.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/80 cursor-pointer touch-manipulation min-w-0"
                title="Profil & Çerçeve Özelleştirme"
              >
                <ProfileFrameAvatar
                  bodyType={activeBodyType}
                  skinId={activeEquipped.skin}
                  hatId={activeEquipped.hat}
                  glassesId={activeEquipped.glasses}
                  suitId={activeEquipped.suit}
                  petId={activeEquipped.pet}
                  frameId={profileCustomization.frameId}
                  size={26}
                  playerLevel={playerLvlProgress.level}
                  showLevelBadge={false}
                />
                <StyledPlayerName
                  name={customDisplayName || user.displayName || 'Oyuncu'}
                  colorId={activeNameColor}
                  effectId={profileCustomization.nameEffectId}
                  className="text-xs font-extrabold truncate max-w-[82px]"
                />
                <span className="text-[10px] font-mono-num font-bold text-cyan-300 shrink-0">
                  Sv.{playerLvlProgress.level}
                </span>
              </button>
            )}
            {creatorActive && (
              <button
                type="button"
                onClick={() => setIsCreatorPanelOpen(true)}
                className="min-h-[36px] px-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0 touch-manipulation"
                aria-label="Yapımcı Menüsü"
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Yapımcı</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700/80 text-xs font-mono-num">
              <span className={gameMode === 'leveled' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {gameMode === 'leveled' ? `Sv.${unlockedLevel}` : `R:${currentBest}`}
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-yellow-300 font-bold">{peanutBank}F</span>
            </div>

            {(!user || user.isGuest) ? (
              <button
                type="button"
                onClick={() => {
                  setAuthModalMode(user?.isGuest ? 'register' : 'login');
                  setIsAuthModalOpen(true);
                }}
                className="min-h-[40px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer touch-manipulation"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{user?.isGuest ? 'Bağla' : 'Giriş'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer touch-manipulation"
                aria-label="Hesaptan çıkış yap"
                title="Çıkış Yap"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer touch-manipulation"
              aria-label={isMuted ? 'Sesi aç' : 'Sesi kapat'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Responsive Body: Stacked in Portrait, Split 2-Column in Landscape Menu */}
      <div
        className={`flex-1 min-h-0 flex overflow-hidden ${
          isLandscapeMenu ? 'flex-row' : 'flex-col'
        }`}
      >
        {/* Left/Top Stage Column (in Landscape Menu occupies 44% width; otherwise full width) */}
        <div
          className={
            isLandscapeMenu
              ? 'w-[44%] shrink-0 h-full flex flex-col border-r border-slate-800/80 bg-slate-950 overflow-hidden'
              : gameState === 'TITLE_MENU' && !isFullscreen
                ? 'shrink-0 flex flex-col'
                : 'flex-1 min-h-0 flex flex-col overflow-hidden'
          }
        >
          {/* Main Stage (Live Preview in TITLE_MENU / Customization, Full-Bleed Arena during Play/Pause/GameOver) */}
          <div
            ref={stageContainerRef}
            className={
              isTheaterFullscreen
                ? 'fixed inset-0 z-40 bg-slate-950 flex flex-col items-center justify-center p-2 select-none overflow-hidden'
                : isNativeFullscreen
                  ? 'w-full h-full bg-slate-950 flex flex-col items-center justify-center p-2 select-none overflow-hidden'
                  : gameState === 'TITLE_MENU'
                    ? isLandscape
                      ? 'flex-1 min-h-0 w-full flex flex-col p-2 pb-1.5 select-none overflow-hidden'
                      : isCustomizing
                        ? 'h-[35dvh] shrink-0 px-2 pt-2 pb-1 flex flex-col select-none overflow-hidden'
                        : 'shrink-0 px-3 pt-2.5 pb-1 select-none'
                    : 'flex-1 min-h-0 flex flex-col bg-slate-950 select-none touch-manipulation overflow-hidden'
            }
          >
            <div
              ref={arenaWrapperRef}
              onPointerDown={() => {
                if (gameStateRef.current === 'PLAYING') {
                  handleCanvasAction();
                }
              }}
              className={
                isFullscreen || gameState !== 'TITLE_MENU' || isLandscape || isCustomizing
                  ? `relative flex-1 min-h-0 w-full h-full flex flex-col items-center justify-center bg-slate-950 overflow-hidden overscroll-contain ${
                      gameState === 'PLAYING' ? 'touch-none' : 'touch-manipulation'
                    }`
                  : 'relative w-full flex items-center justify-center'
              }
            >
              <div
                style={
                  (isFullscreen || gameState !== 'TITLE_MENU' || isLandscape || isCustomizing) &&
                  fittedStageSize
                    ? { width: `${fittedStageSize.width}px`, height: `${fittedStageSize.height}px` }
                    : undefined
                }
                className={`relative shrink-0 overflow-hidden bg-slate-900 ${
                  isPortraitFullBleedPlay
                    ? 'rounded-none ring-0 shadow-none'
                    : isFullscreen || gameState !== 'TITLE_MENU' || isLandscape || isCustomizing
                      ? fittedStageSize
                        ? 'rounded-2xl shadow-xl ring-1 ring-slate-700/70'
                        : 'rounded-2xl w-full max-w-[min(100%,calc(100vh*860/540))] aspect-[860/540] shadow-xl ring-1 ring-slate-700/70'
                      : 'w-full aspect-[860/540] rounded-2xl shadow-xl ring-1 ring-slate-700/70'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={(e) => {
                    if (gameStateRef.current !== 'PLAYING') return;
                    e.stopPropagation();
                    handleCanvasAction();
                  }}
                  className={`w-full h-full block cursor-pointer ${
                    gameState === 'PLAYING' ? 'touch-none' : 'touch-manipulation'
                  }`}
                />

                {/* Preview Overlay Badges on TITLE_MENU */}
                {gameState === 'TITLE_MENU' && !isFullscreen && (
                  <>
                    <div className="pointer-events-none absolute top-2 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-700/80 text-[11px] font-bold text-slate-100">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: currentBiome.badgeColor }}
                      />
                      <span>{currentBiome.name}</span>
                    </div>
                    <div className="pointer-events-none absolute bottom-2 left-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-slate-700/70 text-[11px] font-semibold text-slate-200">
                      <span>{BODY_TYPE_CONFIGS[activeBodyType].label} Fil</span>
                      {upgrades.shieldCount > 0 && (
                        <span className="text-sky-300 font-bold">· Kalkan {upgrades.shieldCount}</span>
                      )}
                      {upgrades.magnetLevel > 0 && (
                        <span className="text-amber-300 font-bold">· Mık.{upgrades.magnetLevel}</span>
                      )}
                    </div>
                    {!isCustomizing && (
                      <button
                        type="button"
                        onClick={() => {
                          setShopInitialTab('3d');
                          setIsShopOpen(true);
                        }}
                        className="absolute bottom-2 right-2.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-extrabold shadow-md cursor-pointer touch-manipulation"
                      >
                        <Box className="w-3.5 h-3.5" />
                        <span>3D Market</span>
                      </button>
                    )}
                  </>
                )}

                {/* Active Shield Indicator during Play */}
                {gameState === 'PLAYING' && hasActiveShield && (
                  <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/85 border border-sky-400/50 text-xs font-bold text-sky-300">
                    <Shield className="w-3.5 h-3.5" />
                    <span>{currentLevelConfig.isBoss ? 'Boss Kalkanı' : 'Kalkan'}</span>
                  </div>
                )}
                {gameState === 'PLAYING' &&
                  gameMode === 'leveled' &&
                  !currentLevelConfig.shieldUnlocked &&
                  !currentLevelConfig.isBoss &&
                  upgrades.shieldCount > 0 && (
                    <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-semibold text-slate-400">
                      <Lock className="w-3 h-3" />
                      <span>Kalkan: 3. Bölüm+</span>
                    </div>
                  )}

            {/* Live Score HUD */}
            {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
              <div className="pointer-events-none absolute top-2.5 left-0 right-0 flex flex-col items-center">
                {gameMode === 'leveled' && (
                  <div className="mb-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-950/80 border border-emerald-400/50 text-[11px] font-extrabold text-emerald-300 shadow">
                    <Flag className="w-3 h-3" />
                    <span>
                      B{currentLevelConfig.chapter} ({currentLevelConfig.stageInChapter}/5) · Sv.{selectedLevel} ·{' '}
                      {currentLevelConfig.isBoss
                        ? 'Boss Arenası'
                        : `${Math.min(levelPipesCleared, currentLevelConfig.targetPipes)}/${currentLevelConfig.targetPipes}`}
                    </span>
                    <span
                      className="px-1 py-0.5 rounded text-[9px] font-extrabold border bg-slate-900/90"
                      style={{
                        color: currentLevelConfig.difficultyColor,
                        borderColor: `${currentLevelConfig.difficultyColor}55`,
                      }}
                    >
                      {currentLevelConfig.difficultyLabel}
                    </span>
                  </div>
                )}
                <div
                  className="font-mono-num text-4xl font-extrabold text-white tracking-tight"
                  style={{
                    textShadow: '0 4px 0 #0F172A',
                  }}
                >
                  {score}
                </div>
                {gameMode === 'leveled' && bossHud ? (
                  <div className="mt-1 w-52 rounded-xl bg-slate-950/90 border border-rose-500/60 px-2.5 py-1 shadow-lg">
                    <div className="flex items-center justify-between text-[10px] font-extrabold">
                      <span className={bossHud.kind === 'boss' ? 'text-rose-300' : 'text-amber-300'}>
                        {bossHud.kind === 'boss' ? 'BÜYÜK PATRON' : 'MİNİ PATRON'} · {bossHud.name}
                      </span>
                      <span className="font-mono-num text-white">
                        {bossHud.hp}/{bossHud.maxHp}
                      </span>
                    </div>
                    <div className="mt-1 w-full h-2 rounded-full bg-slate-800 border border-slate-700 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-100 ${
                          bossHud.enraged ? 'bg-rose-500' : 'bg-amber-400'
                        }`}
                        style={{
                          width: `${Math.max(0, Math.round((bossHud.hp / Math.max(1, bossHud.maxHp)) * 100))}%`,
                        }}
                      />
                    </div>
                    <div className="mt-0.5 text-[9px] text-center font-semibold text-slate-300">
                      Otomatik Atış Aktif · Zıplama = Ek Fıstık!
                    </div>
                  </div>
                ) : (
                  gameMode === 'leveled' &&
                  !currentLevelConfig.isBoss && (
                    <div className="mt-1 w-32 h-2 rounded-full bg-slate-950/80 border border-slate-700/80 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-200"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round((levelPipesCleared / Math.max(1, currentLevelConfig.targetPipes)) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  )
                )}
                {dropBanner && (
                  <div className="mt-1.5 px-2.5 py-1 rounded-lg bg-purple-950/95 border border-purple-400/60 text-xs font-bold text-purple-100 shadow-lg">
                    {dropBanner}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Top-right Stage Controls during Active Play / Fullscreen */}
          {(gameState !== 'TITLE_MENU' || isFullscreen) && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2.5 right-2.5 z-40 flex items-center gap-1.5"
            >
              {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
                <div className="pointer-events-none inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/85 border border-slate-700/80 text-[10px] font-bold text-slate-100">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: currentBiome.badgeColor }}
                  />
                  <span>{currentBiome.name}</span>
                </div>
              )}
              {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
                <button
                  type="button"
                  onClick={togglePause}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-slate-100 transition-colors cursor-pointer touch-manipulation"
                  aria-label="Duraklat"
                >
                  {gameState === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className={`min-h-[40px] inline-flex items-center justify-center gap-1 rounded-lg border transition-colors cursor-pointer touch-manipulation ${
                  isFullscreen
                    ? 'px-2.5 bg-sky-400 hover:bg-sky-300 border-sky-300 text-slate-950 font-bold text-xs shadow-lg'
                    : 'min-w-[40px] bg-slate-900/85 hover:bg-slate-800 border-slate-700/80 text-slate-100'
                }`}
                title={isFullscreen ? 'Tam ekrandan çık (F / ESC)' : 'Tam ekran (F)'}
                aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran'}
              >
                {isFullscreen ? <Minimize2 className="w-4 h-4 shrink-0" /> : <Maximize2 className="w-4 h-4 shrink-0" />}
                {isFullscreen && <span>Çık</span>}
              </button>
            </div>
          )}

          {/* Subtle non-blocking thumb hint inside lower extended earth area in Portrait Play */}
          {isPortraitFullBleedPlay && gameState === 'PLAYING' && (
            <div className="pointer-events-none absolute bottom-4 inset-x-0 z-20 flex justify-center px-4">
              <div className="px-4 py-1.5 rounded-full bg-slate-950/50 border border-white/10 text-[11px] font-semibold text-slate-200/85">
                Zıplamak için ekrana dokun
              </div>
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {gameState === 'PAUSED' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-slate-950/80 overflow-y-auto overscroll-contain touch-pan-y flex items-center justify-center p-4"
            >
              <div className="my-auto w-full max-w-xs bg-slate-900 border border-slate-700 rounded-2xl p-5 text-center shadow-2xl">
                <h2 className="text-xl font-extrabold text-white">Oyun Duraklatıldı</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Fil havada nefes alıyor.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={togglePause}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer touch-manipulation"
                  >
                    Devam Et
                  </button>
                  <button
                    type="button"
                    onClick={() => startGame()}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer touch-manipulation"
                  >
                    Baştan Başla
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetWorld();
                      gameStateRef.current = 'TITLE_MENU';
                      setGameState('TITLE_MENU');
                    }}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800/60 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-colors cursor-pointer touch-manipulation"
                  >
                    Ana Menü
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GAME OVER OVERLAY */}
          {gameState === 'GAME_OVER' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-slate-950/80 overflow-y-auto overscroll-contain touch-pan-y flex items-center justify-center p-3"
            >
              <div className="my-auto w-full max-w-sm bg-slate-900/95 border border-slate-700/80 rounded-2xl p-4 shadow-2xl text-center">
                <div className="text-xs font-semibold tracking-wide text-rose-400">
                  Uçuş Bitti
                </div>
                <h2 className="mt-0.5 text-2xl font-extrabold text-white">
                  {isNewRecord ? 'Yeni Rekor!' : 'İyi Deneme!'}
                </h2>

                {medal && (
                  <div
                    className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold ${medal.colorClass} ${medal.ringClass}`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>{medal.label}</span>
                  </div>
                )}

                {runDrops.length > 0 && (
                  <div className="mt-2 text-xs text-purple-300 font-semibold">
                    Kutudan Çıkan: {runDrops.map((d) => d.name).join(', ')}
                  </div>
                )}

                {gameMode === 'leveled' && newlyUnlockedAchievements.length > 0 && (
                  <div className="mt-2.5 flex flex-col gap-1">
                    <div className="text-[11px] font-bold text-emerald-300">
                      Kazanılan Rozetler
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {newlyUnlockedAchievements.map((ach) => {
                        const tierStyle = MEDAL_TIER_STYLES[ach.medalTier];
                        return (
                          <span
                            key={ach.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold bg-gradient-to-r ${tierStyle.badgeBg} ${tierStyle.border} ${tierStyle.text}`}
                          >
                            <Award className="w-3 h-3" />
                            <span>{ach.title}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2 py-2.5 border-y border-slate-800">
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {gameMode === 'leveled' ? 'Seviye' : 'Skor'}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-white">
                      {gameMode === 'leveled' ? `Sv.${selectedLevel}` : score}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {gameMode === 'leveled' ? 'En Yüksek' : 'En İyi'}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-amber-400">
                      {gameMode === 'leveled' ? `Sv.${unlockedLevel}` : currentBest}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Fıstık</div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-yellow-300">
                      +{peanutsCollected}
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => startGame()}
                    className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-sm transition-all cursor-pointer touch-manipulation"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Tekrar Oyna</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetWorld();
                      gameStateRef.current = 'TITLE_MENU';
                      setGameState('TITLE_MENU');
                    }}
                    className="min-h-[46px] py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer touch-manipulation"
                  >
                    Menü
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LEVEL COMPLETE OVERLAY */}
          {gameState === 'LEVEL_COMPLETE' && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute inset-0 z-30 bg-slate-950/80 overflow-y-auto overscroll-contain touch-pan-y flex items-center justify-center p-3"
            >
              <div className="relative my-auto w-full max-w-sm bg-slate-900/95 border border-emerald-400/70 rounded-2xl p-4 shadow-2xl text-center animate-level-card overflow-hidden">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-9 -translate-x-1/2 w-28 h-28 rounded-full border-2 border-emerald-400/50 animate-level-burst"
                />
                <div className="mx-auto mb-1.5 w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-emerald-300 animate-level-float">
                  {levelRewardSummary?.isChapterEnd ? (
                    <Trophy className="w-6 h-6 text-amber-300" />
                  ) : (
                    <Flag className="w-5 h-5 text-emerald-300" />
                  )}
                </div>
                <div className="flex items-center justify-center gap-2 text-xs font-extrabold tracking-wide text-emerald-400">
                  <span>
                    Bölüm {levelRewardSummary?.chapter ?? currentLevelConfig.chapter} · Sv.
                    {levelRewardSummary?.level ?? selectedLevel} ({levelRewardSummary?.stageInChapter ?? currentLevelConfig.stageInChapter}/5)
                  </span>
                  {levelRewardSummary?.difficultyLabel && (
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-extrabold border bg-slate-950/80"
                      style={{
                        color: levelRewardSummary.difficultyColor,
                        borderColor: `${levelRewardSummary.difficultyColor}66`,
                      }}
                    >
                      {levelRewardSummary.difficultyLabel}
                    </span>
                  )}
                </div>
                <h2 className="mt-0.5 text-2xl font-extrabold text-white">
                  {levelRewardSummary?.isChapterEnd
                    ? `${levelRewardSummary.chapter}. Bölüm Geçildi!`
                    : 'Seviye Tamamlandı!'}
                </h2>

                {/* 5-Stage Visual Chapter Progress Bar */}
                <div className="mt-2 px-6 flex items-center justify-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((stageNum) => {
                    const currentStage =
                      levelRewardSummary?.stageInChapter ?? currentLevelConfig.stageInChapter;
                    const done = stageNum <= currentStage;
                    return (
                      <span
                        key={stageNum}
                        className={`h-1.5 flex-1 rounded-full transition-all ${
                          done
                            ? stageNum === 5
                              ? 'bg-amber-400'
                              : 'bg-emerald-400'
                            : 'bg-slate-800'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 animate-level-badge">
                  {levelRewardSummary && levelRewardSummary.peanuts > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-yellow-400/50 bg-yellow-500/15 text-xs font-bold text-yellow-200">
                      +{levelRewardSummary.peanuts} Ödül Fıstık
                    </span>
                  )}
                  {levelRewardSummary?.crateTier && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-cyan-400/60 bg-cyan-500/15 text-xs font-bold text-cyan-200">
                      <Package className="w-3.5 h-3.5" />
                      <span>+1 {CRATE_TIER_CONFIGS[levelRewardSummary.crateTier].name}!</span>
                    </span>
                  )}
                </div>

                {newlyUnlockedAchievements.length > 0 && (
                  <div className="mt-2.5 flex flex-col gap-1 animate-level-badge-delayed">
                    <div className="text-[11px] font-bold text-emerald-300">
                      Yeni Kazanılan Rozetler
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {newlyUnlockedAchievements.map((ach) => {
                        const tierStyle = MEDAL_TIER_STYLES[ach.medalTier];
                        return (
                          <span
                            key={ach.id}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold bg-gradient-to-r ${tierStyle.badgeBg} ${tierStyle.border} ${tierStyle.text}`}
                          >
                            <Award className="w-3 h-3" />
                            <span>{ach.title}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2 py-2.5 border-y border-slate-800 animate-level-badge-delayed">
                  <div>
                    <div className="text-[11px] text-slate-400">Puan</div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-white">
                      {score}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Açık Seviye</div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-emerald-400">
                      Sv.{unlockedLevel}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Fıstık</div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-yellow-300">
                      +{peanutsCollected}
                    </div>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => startGame(selectedLevel + 1)}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-sm transition-all cursor-pointer touch-manipulation"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Sonraki Seviye (Sv.{selectedLevel + 1})</span>
                  </button>
                  <div className="flex flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => startGame(selectedLevel)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors cursor-pointer touch-manipulation"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Tekrar Oyna</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLevel(unlockedLevel);
                        resetWorld();
                        gameStateRef.current = 'TITLE_MENU';
                        setGameState('TITLE_MENU');
                      }}
                      className="min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition-colors cursor-pointer touch-manipulation"
                    >
                      Menü
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Tools below Live Preview when in Landscape Idle Menu */}
      {isLandscapeMenu && !isCustomizing && (
        <div className="shrink-0 px-2 pb-2 pt-0.5 grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={() => {
              setIsShopOpen(false);
              setIsSellOpen(true);
            }}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
          >
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>Satış</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSavedCharsOpen(true)}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-indigo-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
          >
            <Bookmark className="w-3.5 h-3.5 shrink-0" />
            <span>Setler</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShopInitialTab('3d');
              setIsShopOpen(true);
            }}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-sky-500/50 text-sky-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
          >
            <SettingsIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Ayarlar</span>
          </button>
        </div>
      )}
    </div>

      {/* Scrollable Mobile Setup & Thumb-Zone Actions on TITLE_MENU (hidden while customizing so sheet fits unobscured) */}
      {gameState === 'TITLE_MENU' && !isFullscreen && !isCustomizing && (
        <div className={isLandscape ? 'flex-1 min-w-0 h-full flex flex-col overflow-hidden' : 'flex-1 min-h-0 flex flex-col overflow-hidden'}>
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3 pt-1.5 pb-2.5 flex flex-col gap-2">
            {/* Game Mode Selector */}
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                <span>Oyun Modu</span>
                <span className="text-slate-200 font-medium truncate max-w-[65%]">
                  {GAME_MODE_CONFIGS[gameMode].description}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                {(['classic', 'leveled'] as GameMode[]).map((modeKey) => {
                  const cfg = GAME_MODE_CONFIGS[modeKey];
                  const active = gameMode === modeKey;
                  return (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => switchGameMode(modeKey)}
                      className={`min-h-[40px] py-1.5 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-center gap-1.5 touch-manipulation ${
                        active
                          ? modeKey === 'leveled'
                            ? 'bg-emerald-400 text-slate-950 shadow-sm'
                            : 'bg-amber-400 text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <span>{cfg.label}</span>
                      {modeKey === 'leveled' && (
                        <span
                          className={`text-[10px] font-mono-num font-extrabold px-1.5 py-0.5 rounded ${
                            active
                              ? 'bg-emerald-950/20 text-emerald-950'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          Sv.{unlockedLevel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chapter & Level Picker when Seviyeli mode is active */}
            {gameMode === 'leveled' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-400/40">
                  <button
                    type="button"
                    disabled={selectedLevel <= 1}
                    onClick={() => setSelectedLevel((prev) => Math.max(1, prev - 1))}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer touch-manipulation"
                    aria-label="Önceki Seviye"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-center min-w-0 flex-1">
                    <div className="flex items-center justify-center gap-1 text-[10px] font-bold text-amber-300 truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: currentBiome.badgeColor }}
                      />
                      <span>
                        Bölüm {currentLevelConfig.chapter}: {currentLevelConfig.chapterTitle}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-emerald-300">
                        {currentLevelConfig.stageInChapter}/5
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-center gap-1.5 text-xs font-extrabold text-emerald-300 truncate">
                      <span>Sv.{selectedLevel} · {currentLevelConfig.title}</span>
                      <span
                        className="px-1.5 py-0.5 rounded text-[10px] font-extrabold border bg-slate-950/70 shrink-0"
                        style={{
                          color: currentLevelConfig.difficultyColor,
                          borderColor: `${currentLevelConfig.difficultyColor}66`,
                        }}
                      >
                        {currentLevelConfig.difficultyLabel}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      {currentLevelConfig.isBoss
                        ? 'Direkt Boss Savaşı (Ücretsiz Kalkan)'
                        : `${currentLevelConfig.targetPipes} Boru`}{' '}
                      ·{' '}
                      <span className="font-mono-num font-bold text-yellow-300">
                        +{selectedLevel >= unlockedLevel ? currentLevelConfig.rewardPeanuts : currentLevelConfig.replayPeanuts}F
                      </span>
                      {selectedLevel >= unlockedLevel && currentLevelConfig.rewardCrateTier && (
                        <span className="ml-1 text-cyan-300 font-bold">
                          + {CRATE_TIER_CONFIGS[currentLevelConfig.rewardCrateTier].name}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={selectedLevel >= unlockedLevel}
                    onClick={() => setSelectedLevel((prev) => Math.min(unlockedLevel, prev + 1))}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer touch-manipulation"
                    aria-label="Sonraki Seviye"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <ChapterIslandsStrip
                  selectedLevel={selectedLevel}
                  unlockedLevel={unlockedLevel}
                  onSelectLevel={(lvl) => setSelectedLevel(lvl)}
                  onOpenFullMap={() => setIsIslandsMapOpen(true)}
                />

                <button
                  type="button"
                  onClick={() => setIsAchievementsOpen(true)}
                  className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-xs font-bold transition-colors cursor-pointer touch-manipulation"
                >
                  <Award className="w-4 h-4 text-emerald-300" />
                  <span>
                    Seviyeli Başarımlar ({unlockedAchievements.length}/{LEVELED_ACHIEVEMENTS.length})
                  </span>
                </button>
              </div>
            )}

            {/* Body Type & Difficulty Row (2 columns in landscape for compact layout) */}
            <div className="grid grid-cols-1 landscape:grid-cols-2 gap-2">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                  <span>
                    Fil Yapısı{' '}
                    <span className="text-[10px] text-slate-500">
                      ({gameMode === 'leveled' ? 'Seviyelide Normal' : 'Klasik'})
                    </span>
                  </span>
                  <span className="text-slate-200 font-medium">
                    {BODY_TYPE_CONFIGS[activeBodyType].subtitle}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                  {(['slim', 'normal', 'chubby'] as BodyType[]).map((bt) => {
                    const cfg = BODY_TYPE_CONFIGS[bt];
                    const active = activeBodyType === bt;
                    const lockedInLeveled = gameMode === 'leveled' && bt !== 'normal';
                    return (
                      <button
                        key={bt}
                        type="button"
                        disabled={lockedInLeveled}
                        onClick={() => setActiveBodyType(bt)}
                        className={`min-h-[40px] py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors touch-manipulation ${
                          lockedInLeveled
                            ? 'text-slate-600 opacity-45 cursor-not-allowed'
                            : active
                              ? gameMode === 'leveled'
                                ? 'bg-emerald-400 text-slate-950 shadow-sm cursor-pointer'
                                : 'bg-sky-400 text-slate-950 shadow-sm cursor-pointer'
                              : 'text-slate-300 hover:text-white cursor-pointer'
                        }`}
                      >
                        {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                  <span>Zorluk</span>
                  <span className="text-slate-200 font-medium">
                    {gameMode === 'leveled' && !isLeveledTurboUnlocked
                      ? '10. Sv sonrası Turbo'
                      : DIFFICULTY_CONFIGS[activeDifficulty].description}
                  </span>
                </div>
                {gameMode === 'leveled' ? (
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                    {(['classic', 'turbo'] as const).map((diffKey) => {
                      const cfg = DIFFICULTY_CONFIGS[diffKey];
                      const isLocked = diffKey === 'turbo' && !isLeveledTurboUnlocked;
                      const active = activeDifficulty === diffKey;
                      return (
                        <button
                          key={diffKey}
                          type="button"
                          disabled={isLocked}
                          onClick={() => {
                            if (isLocked) return;
                            leveledDifficultyRef.current = diffKey;
                            activeDifficultyRef.current = diffKey;
                            setLeveledDifficulty(diffKey);
                          }}
                          className={`min-h-[40px] py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 touch-manipulation ${
                            isLocked
                              ? 'text-slate-500 opacity-60 cursor-not-allowed'
                              : active
                                ? 'bg-emerald-400 text-slate-950 shadow-sm cursor-pointer'
                                : 'text-slate-300 hover:text-white cursor-pointer'
                          }`}
                        >
                          {isLocked && <Lock className="w-3 h-3 shrink-0" />}
                          <span>{cfg.label}</span>
                          {diffKey === 'turbo' && (
                            <span
                              className={`text-[10px] font-extrabold ${
                                isLocked
                                  ? 'text-slate-400'
                                  : active
                                    ? 'text-rose-700'
                                    : 'text-amber-300'
                              }`}
                            >
                              {isLocked ? '10. Sv+' : '2x'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                    {(['easy', 'classic', 'turbo'] as Difficulty[]).map((diffKey) => {
                      const cfg = DIFFICULTY_CONFIGS[diffKey];
                      const active = difficulty === diffKey;
                      return (
                        <button
                          key={diffKey}
                          type="button"
                          onClick={() => {
                            difficultyRef.current = diffKey;
                            activeDifficultyRef.current = diffKey;
                            setDifficulty(diffKey);
                          }}
                          className={`min-h-[40px] py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer touch-manipulation ${
                            active
                              ? 'bg-amber-400 text-slate-950 shadow-sm'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {cfg.label}
                          {diffKey === 'turbo' && (
                            <span
                              className={`ml-1 text-[10px] font-extrabold ${
                                active ? 'text-rose-700' : 'text-amber-300'
                              }`}
                            >
                              2x
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Primary Thumb-Zone CTA */}
            <button
              type="button"
              onClick={() => startGame()}
              className={`w-full min-h-[48px] py-3 px-6 rounded-2xl active:scale-[0.98] text-slate-950 font-display font-extrabold text-base transition-all cursor-pointer shadow-lg touch-manipulation ${
                gameMode === 'leveled'
                  ? 'bg-emerald-400 hover:bg-emerald-300 shadow-emerald-500/20'
                  : 'bg-amber-400 hover:bg-amber-300 shadow-amber-500/20'
              }`}
            >
              {gameMode === 'leveled' ? `Seviye ${selectedLevel}'e Başla` : 'Uçuşa Başla'}
            </button>

            {/* Battle Pass Season Strip */}
            <button
              type="button"
              onClick={() => {
                void refreshServerSeason();
                setIsBattlePassOpen(true);
              }}
              className="w-full rounded-xl bg-gradient-to-r from-amber-500/15 via-purple-500/15 to-slate-900 border border-amber-400/50 hover:border-amber-300 px-3 py-2 text-left transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-amber-400/20 border border-amber-400/60 flex items-center justify-center shrink-0 text-amber-300">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-white truncate">
                      <span>Battle Pass · {serverSeason.seasonName}</span>
                      {battlePass.isPremium && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-400 text-slate-950 text-[9px] font-black">
                          PREMİUM
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-amber-200/90 font-semibold">
                      Seviye {bpLevelProgress.level}/50 · {bpDaysLeft} gün kaldı
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {bpUnclaimedCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[10px] font-black animate-pulse">
                      {bpUnclaimedCount} Hazır!
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-amber-300" />
                </div>
              </div>
              <div className="mt-1.5 w-full h-1.5 rounded-full bg-slate-900/90 overflow-hidden border border-slate-700/80">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                  style={{ width: `${bpLevelProgress.percent}%` }}
                />
              </div>
            </button>

            {/* Owned Inventory Summary Strip */}
            <button
              type="button"
              onClick={() => {
                setIsSellOpen(false);
                setShopInitialTab('cosmetics');
                setIsShopOpen(true);
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/95 border border-slate-800 hover:border-amber-400/40 text-left transition-colors cursor-pointer touch-manipulation"
            >
              <div className="flex items-center gap-2 min-w-0">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="text-[11px] font-bold text-slate-200 truncate">
                  Eşyaların:{' '}
                  <span className="font-mono-num text-amber-300">
                    {ownershipSummary.ownedCollectibles}/{ownershipSummary.totalCollectibles}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono-num font-bold shrink-0">
                <span className="text-cyan-300">Kasa: {totalCrates}</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-fuchsia-300">İsim: {ownedNameColorCount}</span>
              </div>
            </button>

            {/* Quick Mobile Tool Shortcuts (Portrait only; in Landscape they sit under the live preview) */}
            {!isLandscape && (
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsShopOpen(false);
                    setIsSellOpen(true);
                  }}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
                >
                  <Tag className="w-4 h-4 shrink-0" />
                  <span>Satış</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSavedCharsOpen(true)}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 text-indigo-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
                >
                  <Bookmark className="w-4 h-4 shrink-0" />
                  <span>Setler</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopInitialTab('3d');
                    setIsShopOpen(true);
                  }}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl bg-slate-900 border border-slate-800 hover:border-cyan-500/50 text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
                >
                  <Box className="w-4 h-4 shrink-0" />
                  <span>3D Market</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl bg-slate-900 border border-slate-800 hover:border-sky-500/50 text-sky-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation"
                >
                  <SettingsIcon className="w-4 h-4 shrink-0" />
                  <span>Ayarlar</span>
                </button>
              </div>
            )}
          </div>

          {/* Native Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Alt Mobil Menü"
            className="shrink-0 bg-slate-900 border-t border-slate-800 px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] grid grid-cols-5 items-center z-20"
          >
            <button
              type="button"
              onClick={() => {
                setIsShopOpen(false);
                setIsSellOpen(false);
                setIsDailyQuestsOpen(false);
                setIsLeaderboardOpen(false);
              }}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                !anyModalOpen ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Play className="w-5 h-5" />
              <span className="text-[10px] font-bold tracking-tight">Oyna</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSellOpen(false);
                setShopInitialTab('market');
                setIsShopOpen(true);
              }}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                isShopOpen ? 'text-purple-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShoppingBag className="w-5 h-5" />
              <span className="text-[10px] font-bold tracking-tight">Market</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSellOpen(false);
                setShopInitialTab('crateInventory');
                setIsShopOpen(true);
              }}
              className={`relative min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                totalCrates > 0 ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Package className="w-5 h-5" />
              <span className="text-[10px] font-bold tracking-tight">
                Kutular{totalCrates > 0 ? ` (${totalCrates})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                const todayKey = getTodayDateKey();
                if (dailyQuestsState.dateKey !== todayKey) {
                  setDailyQuestsState(createEmptyDailyQuestsState(todayKey));
                }
                setIsDailyQuestsOpen(true);
              }}
              className={`relative min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                isDailyQuestsOpen || questsUnclaimedCount > 0
                  ? 'text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="relative">
                <CalendarCheck2 className="w-5 h-5" />
                {questsUnclaimedCount > 0 && (
                  <span className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-amber-400" />
                )}
              </div>
              <span className="text-[10px] font-bold tracking-tight">
                Görev ({questsDoneCount}/3)
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsLeaderboardOpen(true)}
              className={`min-h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                isLeaderboardOpen ? 'text-amber-300' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Trophy className="w-5 h-5" />
              <span className="text-[10px] font-bold tracking-tight">Sıralama</span>
            </button>
          </nav>
        </div>
      )}
    </div>

      {/* Modals */}
      <ShopModal
        isOpen={isShopOpen}
        isLandscape={isLandscape}
        initialTab={shopInitialTab}
        gameMode={gameMode}
        onSwitchToLeveled={() => switchGameMode('leveled')}
        onClose={() => setIsShopOpen(false)}
        peanutBank={peanutBank}
        bodyType={activeBodyType}
        onChangeBodyType={setActiveBodyType}
        unlockedIds={unlockedIds}
        equipped={activeEquipped}
        unlockedNameColors={unlockedNameColors}
        equippedNameColor={activeNameColor}
        previewPlayerName={customDisplayName || user?.displayName || 'Uçan Fil'}
        upgrades={upgrades}
        crateInventory={crateInventory}
        onSelectOrBuyCosmetic={handleSelectOrBuyCosmetic}
        onEquipCosmetic={handleEquipCosmetic}
        onSelectOrBuyNameColor={handleSelectOrBuyNameColor}
        onOpenCrate={handleOpenMarketCrate}
        onBuyCrates={handleBuyCrates}
        onOpenCratesFromInventory={handleOpenCratesFromInventory}
        onUpgradeMagnet={handleUpgradeMagnet}
        onUpgradeDoublePeanut={handleUpgradeDoublePeanut}
        onBuyShield={handleBuyShield}
        onUltraRareDrop={(item) => {
          setRareExplosionIsTest(false);
          setRareExplosionItem(item);
        }}
        graphicsQuality={graphicsQuality}
      />

      <CosmeticSellModal
        isOpen={isSellOpen}
        isLandscape={isLandscape}
        onClose={() => setIsSellOpen(false)}
        peanutBank={peanutBank}
        unlockedIds={unlockedIds}
        equipped={activeEquipped}
        onSellCosmetic={handleSellCosmetic}
        onSellBulkCosmetics={handleSellBulkCosmetics}
      />

      <DailyQuestsModal
        isOpen={isDailyQuestsOpen}
        onClose={() => setIsDailyQuestsOpen(false)}
        quests={todaysQuests}
        questState={dailyQuestsState}
        onClaimReward={handleClaimQuestReward}
        onClaimAllRewards={handleClaimAllQuestRewards}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        audioSettings={audioSettings}
        onChangeAudioSettings={handleChangeAudioSettings}
        onTestSfx={() => soundEngine.playCrateUnlock()}
        graphicsQuality={graphicsQuality}
        onChangeGraphicsQuality={setGraphicsQuality}
        playerName={customDisplayName || user?.displayName || 'Misafir Fil'}
        equippedNameColor={activeNameColor}
        isGuest={!user || user.isGuest}
        onOpenGuestRename={() => setIsGuestNameModalOpen(true)}
        onOpenAuth={() => {
          setAuthModalMode(user?.isGuest ? 'register' : 'login');
          setIsAuthModalOpen(true);
        }}
        canInstallPwa={canInstallPwa}
        onInstallPwa={handleInstallPwa}
      />

      <GuestNameModal
        isOpen={isGuestNameModalOpen}
        initialName={customDisplayName || user?.displayName || ''}
        canDismiss={Boolean(user)}
        onClose={() => {
          try {
            localStorage.setItem(GUEST_NAME_CHOSEN_KEY, '1');
          } catch {
            // Ignore storage errors
          }
          setIsGuestNameModalOpen(false);
        }}
        onSuccess={(guestUser) => {
          try {
            localStorage.setItem(GUEST_NAME_CHOSEN_KEY, '1');
          } catch {
            // Ignore storage errors
          }
          setUser(guestUser);
          userRef.current = guestUser;
          setCustomDisplayName(guestUser.displayName);
          customDisplayNameRef.current = guestUser.displayName;
          const bestLocal = Math.max(
            highScoresRef.current.easy,
            highScoresRef.current.classic,
            highScoresRef.current.turbo
          );
          submitLeaderboardScore({
            user: guestUser,
            score: bestLocal,
            difficulty: difficultyRef.current,
            bodyType: bodyTypeRef.current,
            equipped: equippedRef.current,
            nameColorId: equippedNameColorRef.current,
            customDisplayName: guestUser.displayName,
            profileCustomization: profileCustomizationRef.current,
            playerLevel: getPlayerLevelProgress(playerXpRef.current).level,
            playerXp: playerXpRef.current,
            forceWrite: true,
          }).catch(() => {});
          showBanner(`Hoş geldin ${guestUser.displayName}!`, 2400);
        }}
        onSwitchToAuth={() => {
          setAuthModalMode('login');
          setIsAuthModalOpen(true);
        }}
      />

      <SavedCharactersModal
        isOpen={isSavedCharsOpen}
        onClose={() => setIsSavedCharsOpen(false)}
        presets={savedCharacters}
        currentBodyType={activeBodyType}
        currentEquipped={activeEquipped}
        currentNameColorId={activeNameColor}
        previewPlayerName={customDisplayName || user?.displayName || 'Uçan Fil'}
        onSavePreset={handleSaveCharacterPreset}
        onLoadPreset={handleLoadCharacterPreset}
        onOverwritePreset={handleOverwriteCharacterPreset}
        onDeletePreset={handleDeleteCharacterPreset}
      />

      <LeaderboardModal
        isOpen={isLeaderboardOpen}
        onClose={() => setIsLeaderboardOpen(false)}
        entries={leaderboardEntries}
        loading={leaderboardLoading}
        errorMsg={leaderboardError}
        leveledEntries={leveledEntries}
        leveledLoading={leveledLoading}
        leveledErrorMsg={leveledError}
        initialModeTab={gameMode}
        user={user}
        isCreator={creatorActive}
        peanutBank={peanutBank}
        customDisplayName={customDisplayName}
        equippedNameColor={activeNameColor}
        equippedFrameId={profileCustomization.frameId}
        equippedTitleId={profileCustomization.titleId}
        equippedBadgeId={profileCustomization.badgeId}
        equippedNameEffectId={profileCustomization.nameEffectId}
        playerLevel={playerLvlProgress.level}
        hasCustomName={
          selfLeaderboardEntry?.hasCustomName ?? selfLeaderboardMeta?.hasCustomName ?? false
        }
        lastNameChangeMs={
          selfLeaderboardEntry?.lastNameChangeMs ?? selfLeaderboardMeta?.lastNameChangeMs
        }
        friends={friends}
        onAddFriend={handleAddFriend}
        onRemoveFriend={handleRemoveFriend}
        onInspectPlayer={(profile) => {
          setInspectedPlayer(profile);
          setProfileModalMode('inspect');
        }}
        onOpenOwnProfile={() => {
          setInspectedPlayer(null);
          setProfileModalMode('self');
        }}
        onOpenNameColorShop={() => {
          setIsLeaderboardOpen(false);
          setIsSellOpen(false);
          setShopInitialTab('nameColors');
          setIsShopOpen(true);
        }}
        onSaveDisplayName={async (newName) => {
          if (!user) {
            throw new Error('İsim değiştirmek için önce bir oyuncu ismi belirlemelisin.');
          }
          if (peanutBankRef.current < RENAME_PEANUT_COST) {
            throw new Error(`İsim değiştirmek için ${RENAME_PEANUT_COST} Fıstık gerekiyor.`);
          }
          if (user.isGuest) {
            const updatedGuest = await signInAsGuest(newName);
            setUser(updatedGuest);
            userRef.current = updatedGuest;
          }
          const bestLocal = Math.max(
            highScoresRef.current.easy,
            highScoresRef.current.classic,
            highScoresRef.current.turbo
          );
          const lvlProg = getPlayerLevelProgress(playerXpRef.current);
          const res = await submitLeaderboardScore({
            user: user.isGuest ? { ...user, displayName: newName } : user,
            score: bestLocal,
            difficulty: difficultyRef.current,
            bodyType: bodyTypeRef.current,
            equipped: equippedRef.current,
            nameColorId: equippedNameColorRef.current,
            customDisplayName: newName,
            profileCustomization: profileCustomizationRef.current,
            playerLevel: lvlProg.level,
            playerXp: playerXpRef.current,
            forceWrite: true,
          });
          if (res.renamed) {
            setPeanutBank((prev) => Math.max(0, prev - RENAME_PEANUT_COST));
            soundEngine.playCrateUnlock();
          }
          setCustomDisplayName(res.displayName);
          customDisplayNameRef.current = res.displayName;
          setSelfLeaderboardMeta({
            displayName: res.displayName,
            hasCustomName: res.hasCustomName,
            lastNameChangeMs: res.lastNameChangeMs,
          });
        }}
        onSignIn={() => {
          setIsLeaderboardOpen(false);
          setAuthModalMode(user?.isGuest ? 'register' : 'login');
          setIsAuthModalOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        initialMode={authModalMode}
      />

      {creatorActive && (
        <CreatorPanelModal
          isOpen={isCreatorPanelOpen}
          onClose={() => setIsCreatorPanelOpen(false)}
          godMode={godMode}
          onToggleGodMode={() => setGodMode((prev) => !prev)}
          speedMultiplier={speedMultiplier}
          onChangeSpeedMultiplier={(val) => setSpeedMultiplier(val)}
          onGrantAllItems={grantCreatorEverything}
          onGrantSecretTuxedo={grantSecretTuxedo}
          onGrantSpecialCollection={grantSpecialCollection}
          onGrantBlackCollection={grantBlackCollection}
          onTestGuestPrompt={() => {
            setIsCreatorPanelOpen(false);
            setIsGuestNameModalOpen(true);
          }}
          onGrantAllSuits={grantAllSuits}
          onGrantAllLeveledSuits={grantAllLeveledSuits}
          onGrantOutfitCrates={grantOutfitCrates}
          onGrantLeveledSuitCrates={grantLeveledSuitCrates}
          onGrantSpecialCrates={grantSpecialCrates}
          onTestRareDropAnimation={(suitId) => {
            const secretSuits = COSMETIC_CATALOG.filter((c) => c.category === 'suit');
            const picked =
              (suitId && COSMETIC_BY_ID[suitId]) ||
              secretSuits[Math.floor(Math.random() * secretSuits.length)] ||
              COSMETIC_BY_ID['suit_tuxedo'];
            if (picked) {
              setRareExplosionIsTest(true);
              setRareExplosionItem(picked);
            }
          }}
          onAddPeanuts={(amount) => setPeanutBank((prev) => prev + amount)}
          onSetCreatorLeaderboardScore={async (newScore) => {
            const cleanScore = Math.max(0, Math.min(999999, Math.floor(newScore)));
            const updatedScores = {
              ...highScoresRef.current,
              [difficultyRef.current]: cleanScore,
            };
            highScoresRef.current = updatedScores;
            setHighScores(updatedScores);
            saveHighScores(updatedScores);
            if (user && !user.isGuest) {
              const lvlProg = getPlayerLevelProgress(playerXpRef.current);
              await submitLeaderboardScore({
                user,
                score: cleanScore,
                difficulty: difficultyRef.current,
                bodyType: bodyTypeRef.current,
                equipped: equippedRef.current,
                nameColorId: equippedNameColorRef.current,
                profileCustomization: profileCustomizationRef.current,
                playerLevel: lvlProg.level,
                playerXp: playerXpRef.current,
                forceWrite: true,
              });
            }
          }}
          onSetCreatorLevel={async (newLevel) => {
            const cleanLvl = Math.max(1, Math.min(9999, Math.floor(newLevel)));
            unlockedLevelRef.current = cleanLvl;
            selectedLevelRef.current = cleanLvl;
            setUnlockedLevel(cleanLvl);
            setSelectedLevel(cleanLvl);
            if (user && !user.isGuest) {
              const lvlProg = getPlayerLevelProgress(playerXpRef.current);
              await submitLeveledLeaderboardScore({
                user,
                maxLevel: cleanLvl,
                bestLevelScore: bestLevelScoreRef.current,
                completedLevels: Math.max(completedLevelsRef.current, cleanLvl - 1),
                difficulty:
                  cleanLvl > 10 && leveledDifficultyRef.current === 'turbo' ? 'turbo' : 'classic',
                bodyType: 'normal',
                equipped: leveledEquippedRef.current,
                nameColorId: leveledNameColorRef.current,
                profileCustomization: profileCustomizationRef.current,
                playerLevel: lvlProg.level,
                playerXp: playerXpRef.current,
                forceWrite: true,
              });
            }
          }}
          leaderboardEntries={leaderboardEntries}
          leveledEntries={leveledEntries}
          onDeleteLeaderboardEntry={deleteLeaderboardEntry}
          onDeleteLeveledLeaderboardEntry={deleteLeveledLeaderboardEntry}
          bannedIps={bannedIps}
          bannedUids={bannedUids}
          onBanPlayer={(entry, reason) =>
            banPlayerByUidAndIp({
              targetUid: entry.uid,
              displayName: entry.displayName,
              reason,
            })
          }
          onBanIpManually={banIpManually}
          onUnbanIp={unbanIp}
          onUnbanUid={unbanUid}
          biomeOverrideId={creatorBiomeOverride}
          onChangeBiomeOverride={(id) => {
            creatorBiomeOverrideRef.current = id;
            setCreatorBiomeOverride(id);
          }}
          onAddPassXp={(amount) => grantBattlePassXp(amount)}
          onJumpPassLevels={(levels) => {
            const curLvl = getBattlePassLevelProgress(battlePassRef.current.passXp).level;
            const targetLvl = Math.min(50, curLvl + levels);
            let xpDelta = 0;
            for (let lv = curLvl + 1; lv <= targetLvl; lv++) {
              xpDelta += 120 + (lv - 2) * 11;
            }
            grantBattlePassXp(Math.max(150, xpDelta));
          }}
          onTogglePremiumPass={() => {
            setBattlePass((prev) => {
              const next = { ...prev, isPremium: !prev.isPremium };
              battlePassRef.current = next;
              return next;
            });
          }}
          isPremiumPassActive={battlePass.isPremium}
          onAddPlayerXp={(amount) => grantPlayerXp(amount)}
          onUnlockAllProfileItems={() => {
            const allIds = PROFILE_ITEMS.map((p) => p.id);
            setUnlockedProfileIds((prev) => {
              const next = Array.from(new Set([...prev, ...allIds])).sort();
              unlockedProfileIdsRef.current = next;
              return next;
            });
            soundEngine.playAchievementUnlock();
          }}
          onUnlockAllSecretAchievements={() => {
            const secretIds = LEVELED_ACHIEVEMENTS.filter((a) => a.isSecret).map((a) => a.id);
            const profRewards = LEVELED_ACHIEVEMENTS.filter((a) => a.isSecret && a.rewardProfileItemId)
              .map((a) => a.rewardProfileItemId!)
              .filter(Boolean);
            setUnlockedAchievements((prev) => {
              const next = Array.from(new Set([...prev, ...secretIds])).slice(0, 80).sort();
              unlockedAchievementsRef.current = next;
              return next;
            });
            if (profRewards.length > 0) {
              setUnlockedProfileIds((prev) => {
                const next = Array.from(new Set([...prev, ...profRewards])).sort();
                unlockedProfileIdsRef.current = next;
                return next;
              });
            }
            soundEngine.playAchievementUnlock();
          }}
          onPreviewFx={triggerProfileFx}
          onAdvanceSeasonTest={async () => {
            const nextSeason = await advanceServerSeasonForTest();
            serverSeasonRef.current = nextSeason;
            setServerSeason(nextSeason);
            setBattlePass((prev) => {
              const next = rolloverBattlePassToSeason(
                prev,
                nextSeason,
                Date.now() + serverOffsetMsRef.current
              );
              battlePassRef.current = next;
              return next;
            });
            showBanner(`Sezon ${nextSeason.seasonNumber} (${nextSeason.seasonName}) Testi Başladı!`, 3000);
          }}
          onAddTestFriend={() => {
            const target = leaderboardEntries.find((e) => e.uid !== user?.uid);
            if (target) {
              handleAddFriend(target.uid, target.displayName);
            } else {
              handleAddFriend(`test_friend_${Date.now()}`, 'Test Rakip Fil');
            }
          }}
        />
      )}

      <BattlePassModal
        isOpen={isBattlePassOpen}
        onClose={() => setIsBattlePassOpen(false)}
        battlePass={battlePass}
        serverSeason={serverSeason}
        serverOffsetMs={serverOffsetMs}
        peanutBank={peanutBank}
        onBuyPremium={handleBuyPremiumPass}
        onClaimReward={handleClaimBattlePassReward}
        onClaimAllAvailable={handleClaimAllBattlePassRewards}
        onClaimQuest={handleClaimBattlePassQuest}
      />

      <PlayerProfileModal
        isOpen={Boolean(profileModalMode)}
        onClose={() => {
          setProfileModalMode(null);
          setInspectedPlayer(null);
        }}
        mode={profileModalMode || 'self'}
        inspectedPlayer={inspectedPlayer}
        selfUid={user?.uid || 'local'}
        selfDisplayName={customDisplayName || user?.displayName || 'Uçan Fil'}
        selfIsCreator={creatorActive}
        selfBodyType={activeBodyType}
        selfEquipped={{
          skinId: activeEquipped.skin,
          hatId: activeEquipped.hat,
          glassesId: activeEquipped.glasses,
          suitId: activeEquipped.suit,
          petId: activeEquipped.pet,
          nameColorId: activeNameColor,
        }}
        selfPlayerXp={playerXp}
        selfPeanutBank={peanutBank}
        selfBestClassicScore={Math.max(highScores.easy, highScores.classic, highScores.turbo)}
        selfMaxLeveledLevel={unlockedLevel}
        selfTotalGamesPlayed={totalGamesPlayed}
        selfTotalPipesPassed={totalPipesPassed}
        selfTotalBossesDefeated={totalBossesDefeated}
        selfProfileCustomization={profileCustomization}
        selfUnlockedProfileIds={unlockedProfileIds}
        selfClaimedLevelRewards={claimedPlayerLevelRewards}
        isFriend={Boolean(
          inspectedPlayer && friends.some((f) => f.uid === inspectedPlayer.uid)
        )}
        onAddFriend={handleAddFriend}
        onRemoveFriend={handleRemoveFriend}
        onEquipProfileItem={handleEquipProfileItem}
        onBuyProfileItem={handleBuyProfileItem}
        onClaimLevelMilestone={handleClaimPlayerLevelMilestone}
        onOpenNameColorShop={() => {
          setProfileModalMode(null);
          setIsSellOpen(false);
          setShopInitialTab('nameColors');
          setIsShopOpen(true);
        }}
      />

      <AchievementsModal
        isOpen={isAchievementsOpen}
        onClose={() => setIsAchievementsOpen(false)}
        unlockedAchievementIds={unlockedAchievements}
        unlockedLevel={unlockedLevel}
        bestLeveledScore={bestLevelScore}
        bestLeveledCleanFlightSec={bestLeveledCleanFlightSec}
      />

      <ChapterIslandsModal
        isOpen={isIslandsMapOpen}
        selectedLevel={selectedLevel}
        unlockedLevel={unlockedLevel}
        onSelectLevel={(lvl) => setSelectedLevel(lvl)}
        onStartLevel={(lvl) => startGame(lvl)}
        onClose={() => setIsIslandsMapOpen(false)}
      />

      <RareDropExplosionModal
        item={rareExplosionItem}
        bodyType={activeBodyType}
        equipped={activeEquipped}
        isTestPreview={rareExplosionIsTest}
        onClose={() => {
          setRareExplosionItem(null);
          setRareExplosionIsTest(false);
        }}
        onEquipAndClose={(item) => {
          handleEquipCosmetic(item);
          setRareExplosionItem(null);
          setRareExplosionIsTest(false);
        }}
      />
    </div>
  );
}
