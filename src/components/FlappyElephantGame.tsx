import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Ban,
  Bookmark,
  Box,
  CalendarCheck2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CloudRain,
  CloudSun,
  Crown,
  Flag,
  Flame,
  Gift,
  Hammer,
  Lock,
  LogIn,
  LogOut,
  Map as MapIcon,
  Moon,
  Package,
  Pause,
  Play,
  RotateCcw,
  Settings as SettingsIcon,
  Shield,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Swords,
  Tag,
  Timer,
  Trophy,
  UserCheck,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  COSMETIC_BY_ID,
  COSMETIC_CATALOG,
  DEFAULT_COSMETIC_BY_CATEGORY,
  SECRET_VAULT_COSMETICS,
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
import {
  SECRET_QUESTS,
  SECRET_QUEST_BY_ID,
  createEmptySecretQuestState,
  getSecretQuestClaimableCount,
} from '../data/secretQuests';
import {
  canClaimDailyLoginToday,
  claimDailyLoginReward,
  createDefaultDailyLoginState,
  getNextDailyLoginDayNumber,
} from '../data/dailyLogin';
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
  claimPlayerGiftDoc,
  cleanupDuplicateLeaderboardEntries,
  deleteClaimedPlayerGiftDoc,
  deleteLeaderboardEntry,
  deleteLeveledLeaderboardEntry,
  fetchClientIp,
  fetchSelfLeaderboardEntry,
  fetchSelfLeveledLeaderboardEntry,
  fetchCloudUserProgress,
  isUserCreator,
  saveCloudUserProgress,
  saveUserPrivateIp,
  sendPlayerGift,
  signInAsGuest,
  signOutUser,
  submitLeaderboardScore,
  submitLeveledLeaderboardScore,
  subscribeAuthState,
  subscribeBannedLists,
  subscribeCloudUserProgress,
  subscribeIncomingPlayerGifts,
  subscribeLeaderboard,
  subscribeLeveledLeaderboard,
  syncBattlePassServerSeason,
  unbanIp,
  unbanUid,
} from '../firebase';
import AuthModal from './AuthModal';
import BattlePassModal from './BattlePassModal';
import CompetitiveHubModal, { CompetitiveHubTab } from './CompetitiveHubModal';
import CraftAndGiftModal from './CraftAndGiftModal';
import CreatorPanelModal from './CreatorPanelModal';
import DailyArenaModal from './DailyArenaModal';
import DailyLoginModal from './DailyLoginModal';
import ProgressionCelebrationOverlay, {
  ProgressionCelebrationItem,
} from './ProgressionCelebrationOverlay';
import SecretVaultModal from './SecretVaultModal';
import {
  TIME_ATTACK_DURATION_SEC,
  TIME_ATTACK_REWARD_TIERS,
  createDefaultDailyArenaState,
  getTodayDailyBossConfig,
  sanitizeDailyArenaState,
} from '../data/dailyArena';
import { WEATHER_PHASE_CONFIGS, pickSteadyWeatherForRun } from '../data/weather';
import {
  LEAGUE_TIERS,
  LEAGUE_TIER_BY_ID,
  LeagueRewardGrant,
  calculateRunLeaguePointsDelta,
  getHigherLeagueTier,
  getLeagueArenaRules,
  getLeagueDivisionLabel,
  getLeagueProgressDetails,
  getLeagueTierForPoints,
  rolloverSeasonLeagueState,
} from '../data/seasonLeagues';
import {
  STREAK_CLASSIC_MIN_SCORE,
  STREAK_MILESTONES,
  applyRunToWinStreak,
  createInitialWinStreakState,
} from '../data/winStreak';
import {
  TROPHY_ROAD_NODE_BY_ID,
  TROPHY_ROAD_NODES,
  TROPHY_ROAD_TOTAL_NODES,
  calculateTrophiesFromRunScore,
  createInitialTrophyRoadState,
  getTrophyRoadSummary,
} from '../data/trophyRoad';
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
  DailyArenaMode,
  DailyArenaState,
  DailyLoginState,
  Difficulty,
  DynamicWeatherType,
  ELEPHANT_RADIUS,
  ElephantState,
  EntryEffectState,
  EquippedCosmetics,
  FinishGate,
  FloatingText,
  FriendRecord,
  GAME_MODE_CONFIGS,
  GROUND_HEIGHT,
  GameMode,
  GameState,
  GameUser,
  LEVELED_PLAY_STYLE_CONFIGS,
  LeaderboardEntry,
  LeveledLeaderboardEntry,
  LeveledPlayStyle,
  LeveledPlayVisualState,
  Particle,
  PeanutBonus,
  PipePair,
  PlayerBolt,
  PlayerGiftRecord,
  ProfileCustomizationItem,
  ProfileCustomizationState,
  ProfileItemCategory,
  Rarity,
  SavedCharacterPreset,
  SeasonLeagueState,
  SecretQuestProgressState,
  SkyAnchorRing,
  StormCloudHazard,
  ThermalBarrierGate,
  TrophyRoadState,
  UpgradesState,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  WinStreakState,
  LeagueTierId,
} from '../types/game';

const LEVELED_PLAY_STYLE_STORAGE_KEY = 'ucanfil_leveled_play_style_v1';
import {
  DailyQuestDefinition,
  DailyQuestsState,
  createEmptyDailyQuestsState,
  getDailyQuestsForDate,
  getTodayDateKey,
} from '../data/dailyQuests';
import { getBiomeTheme, renderGameScene } from '../utils/renderer';
import {
  DEFAULT_EQUIPPED,
  DEFAULT_NAME_COLORS,
  DEFAULT_UNLOCKED_IDS,
  DEFAULT_UPGRADES,
  GRAPHICS_QUALITY_KEY,
  GUEST_NAME_CHOSEN_KEY,
  HighScoreMap,
  PROFILE_OWNER_UID_KEY,
  SavedProfile,
  UI_THEME_STORAGE_KEY,
  createDefaultProfile,
  flushAllLocalSaveSnapshots,
  getLastSyncedCloudUpdatedAtMs,
  getPendingDirtyUid,
  loadDailyQuests,
  loadHighScores,
  loadProfile,
  loadSavedCharacters,
  markProfileDirtyUid,
  mergeCloudAndLocalProgress,
  persistSavedCharacters,
  saveDailyQuests,
  saveHighScores,
  saveProfile,
  setLastSyncedCloudUpdatedAtMs,
} from '../utils/saveSystem';
import { AudioSettings, soundEngine } from '../utils/sound';
import AchievementsModal from './AchievementsModal';
import { ChapterIslandsModal, ChapterIslandsStrip } from './ChapterIslandsMenu';
import DailyQuestsModal from './DailyQuestsModal';
import CosmeticSellModal from './CosmeticSellModal';
import GameIntroOverlay from './GameIntroOverlay';
import GuestNameModal from './GuestNameModal';
import LeaderboardModal from './LeaderboardModal';
import PlayerProfileModal, { InspectablePlayerProfile } from './PlayerProfileModal';
import ProfileFrameAvatar from './ProfileFrameAvatar';
import RareDropExplosionModal from './RareDropExplosionModal';
import SavedCharactersModal from './SavedCharactersModal';
import SettingsModal, { GraphicsQuality, UiTheme } from './SettingsModal';
import ShopModal, { CrateSpinPayload, ShopTab } from './ShopModal';
import StyledPlayerName from './StyledPlayerName';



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
      ? Math.round(40 + level * 2.1)
      : Math.round(24 + level * 1.45);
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
    attackTimer: 1.05,
    beamCooldown: kind === 'boss' ? 3.8 : 999,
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
  const [leveledPlayStyle, setLeveledPlayStyle] = useState<LeveledPlayStyle>(() => {
    try {
      const saved = localStorage.getItem(LEVELED_PLAY_STYLE_STORAGE_KEY);
      if (saved === 'gravity_ears' || saved === 'trunk_swing' || saved === 'classic') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'classic';
  });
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
  const [secretQuests, setSecretQuests] = useState<SecretQuestProgressState>(
    initialProfile.secretQuests
  );
  const [dailyLogin, setDailyLogin] = useState<DailyLoginState>(initialProfile.dailyLogin);
  const [seasonLeague, setSeasonLeague] = useState<SeasonLeagueState>(initialProfile.seasonLeague);
  const [winStreak, setWinStreak] = useState<WinStreakState>(initialProfile.winStreak);
  const [trophyRoad, setTrophyRoad] = useState<TrophyRoadState>(initialProfile.trophyRoad);
  const [dailyArena, setDailyArena] = useState<DailyArenaState>(() =>
    sanitizeDailyArenaState(initialProfile.dailyArena)
  );
  const [dynamicWeatherEnabled, setDynamicWeatherEnabled] = useState<boolean>(
    initialProfile.dynamicWeatherEnabled !== false
  );
  const [dailyArenaMode, setDailyArenaMode] = useState<DailyArenaMode>('none');
  const [timeAttackRemainingSec, setTimeAttackRemainingSec] = useState<number>(
    TIME_ATTACK_DURATION_SEC
  );
  const [activeWeather, setActiveWeather] = useState<DynamicWeatherType>('clear');
  const [dailyArenaVictorySummary, setDailyArenaVictorySummary] = useState<{
    mode: 'daily_boss' | 'time_attack';
    title: string;
    subtitle: string;
    rewardPeanuts: number;
    rewardCrateTier: CrateTier | null;
    isFirstBossWin?: boolean;
    clearTimeSec?: number;
  } | null>(null);
  const [incomingGifts, setIncomingGifts] = useState<PlayerGiftRecord[]>([]);
  const [serverSeason, setServerSeason] = useState<BattlePassServerSeason>(() =>
    createDefaultServerSeason(Date.now())
  );
  const [serverOffsetMs, setServerOffsetMs] = useState<number>(0);

  const [savedCharacters, setSavedCharacters] = useState<SavedCharacterPreset[]>(() =>
    loadSavedCharacters()
  );
  const savedCharactersRef = useRef<SavedCharacterPreset[]>(savedCharacters);

  const arenaWrapperRef = useRef<HTMLDivElement | null>(null);
  const [fittedStageSize, setFittedStageSize] = useState<{ width: number; height: number } | null>(
    null
  );
  const [isLandscape, setIsLandscape] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );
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
  const [isIntroOpen, setIsIntroOpen] = useState<boolean>(true);
  const [isGuestNameModalOpen, setIsGuestNameModalOpen] = useState<boolean>(false);
  const [isSavedCharsOpen, setIsSavedCharsOpen] = useState<boolean>(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState<boolean>(false);
  const [isIslandsMapOpen, setIsIslandsMapOpen] = useState<boolean>(false);
  const [isCreatorPanelOpen, setIsCreatorPanelOpen] = useState<boolean>(false);
  const [isSecretVaultOpen, setIsSecretVaultOpen] = useState<boolean>(false);
  const [isDailyLoginOpen, setIsDailyLoginOpen] = useState<boolean>(false);
  const [isCompetitiveOpen, setIsCompetitiveOpen] = useState<boolean>(false);
  const [competitiveTab, setCompetitiveTab] = useState<CompetitiveHubTab>('league');
  const [isDailyArenaOpen, setIsDailyArenaOpen] = useState<boolean>(false);
  const [isCraftGiftOpen, setIsCraftGiftOpen] = useState<boolean>(false);
  const [craftGiftTab, setCraftGiftTab] = useState<'craft' | 'send' | 'inbox'>('craft');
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
  const [uiTheme, setUiTheme] = useState<UiTheme>(() => {
    try {
      const saved = localStorage.getItem(UI_THEME_STORAGE_KEY);
      if (saved === 'ferah' || saved === 'modern') return saved;
    } catch {
      // Ignore storage errors
    }
    return 'modern';
  });
  const [isFerahFlightOptsOpen, setIsFerahFlightOptsOpen] = useState<boolean>(false);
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
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [lastCloudSyncedAtMs, setLastCloudSyncedAtMs] = useState<number>(0);
  const [lastLocalSavedAtMs, setLastLocalSavedAtMs] = useState<number>(
    () => initialProfile.updatedAtMs || Date.now()
  );
  const [cloudSyncErrorMsg, setCloudSyncErrorMsg] = useState<string | null>(null);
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
  const [runCompetitiveSummary, setRunCompetitiveSummary] = useState<{
    didWin: boolean;
    lpDelta: number;
    newPoints: number;
    tierName: string;
    tierColor: string;
    promotedToName: string | null;
    demotedToName: string | null;
    prevStreak: number;
    nextStreak: number;
    brokeStreak: boolean;
    trophiesEarned: number;
    totalTrophies: number;
  } | null>(null);

  const [highScores, setHighScores] = useState<HighScoreMap>(() => loadHighScores());
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [gameOverLockRemainingSec, setGameOverLockRemainingSec] = useState<number>(0);
  const [celebrationQueue, setCelebrationQueue] = useState<ProgressionCelebrationItem[]>([]);

  // Mutable refs for 60fps loop
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  const isShopOpenRef = useRef<boolean>(false);
  const isSellOpenRef = useRef<boolean>(false);
  const isLandscapeRef = useRef<boolean>(
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );
  const cameraViewRef = useRef<{ x: number; width: number }>({ x: 0, width: WORLD_WIDTH });
  const gameModeRef = useRef<GameMode>(initialProfile.gameMode);
  const leveledPlayStyleRef = useRef<LeveledPlayStyle>(leveledPlayStyle);
  const difficultyRef = useRef<Difficulty>(initialProfile.difficulty);
  const leveledDifficultyRef = useRef<'classic' | 'turbo'>('classic');
  const activeDifficultyRef = useRef<Difficulty>(
    initialProfile.gameMode === 'leveled' || initialProfile.gameMode === 'league'
      ? 'classic'
      : initialProfile.difficulty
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
    initialProfile.gameMode === 'leveled' || initialProfile.gameMode === 'league'
      ? 'normal'
      : initialProfile.bodyType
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
  const secretQuestsRef = useRef<SecretQuestProgressState>(initialProfile.secretQuests);
  const dailyLoginRef = useRef<DailyLoginState>(initialProfile.dailyLogin);
  const seasonLeagueRef = useRef<SeasonLeagueState>(initialProfile.seasonLeague);
  const winStreakRef = useRef<WinStreakState>(initialProfile.winStreak);
  const trophyRoadRef = useRef<TrophyRoadState>(initialProfile.trophyRoad);
  const dailyArenaRef = useRef<DailyArenaState>(sanitizeDailyArenaState(initialProfile.dailyArena));
  const dynamicWeatherEnabledRef = useRef<boolean>(initialProfile.dynamicWeatherEnabled !== false);
  const dailyArenaModeRef = useRef<DailyArenaMode>('none');
  const timeAttackRemainingRef = useRef<number>(TIME_ATTACK_DURATION_SEC);
  const activeWeatherRef = useRef<DynamicWeatherType>('clear');
  const dailyAutoPopupCheckedRef = useRef<boolean>(false);
  const serverSeasonRef = useRef<BattlePassServerSeason>(serverSeason);
  const serverOffsetMsRef = useRef<number>(0);
  const runBossShieldBrokenRef = useRef<boolean>(false);
  const profileUpdatedAtMsRef = useRef<number>(initialProfile.updatedAtMs);
  const prevDataSignatureRef = useRef<string | null>(null);
  const prevImportantSignatureRef = useRef<string | null>(null);
  const justHydratedSkipEchoRef = useRef<string | null>(null);
  const dailyQuestsStateRef = useRef<DailyQuestsState>(dailyQuestsState);
  const lastSavedMutationAtRef = useRef<number>(0);
  const lastCloudWriteStartedAtRef = useRef<number>(0);
  const activeCloudWriteCountRef = useRef<number>(0);
  const cloudFlushTimerRef = useRef<number | null>(null);
  const latestCloudPayloadRef = useRef<{
    uid: string;
    progress: Parameters<typeof saveCloudUserProgress>[1];
    mutationId: number;
  } | null>(null);
  const isMobileModeRef = useRef<boolean>(isMobileMode);
  const cloudHydratedUidRef = useRef<string | null>(null);
  const pendingCloudSnapshotRef = useRef<Awaited<ReturnType<typeof fetchCloudUserProgress>> | null>(null);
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
  const isHoldingInputRef = useRef<boolean>(false);
  const pipesRef = useRef<PipePair[]>([]);
  const thermalBarriersRef = useRef<ThermalBarrierGate[]>([]);
  const swingRingsRef = useRef<SkyAnchorRing[]>([]);
  const stormCloudsRef = useRef<StormCloudHazard[]>([]);
  const countedRingIdsRef = useRef<Set<number>>(new Set());
  const swingStateRef = useRef<{ activeRingId: number | null; surgeTimer: number }>({
    activeRingId: null,
    surgeTimer: 0,
  });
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
  const entryFxRef = useRef<EntryEffectState | null>(null);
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
    leveledPlayStyleRef.current = leveledPlayStyle;
    try {
      localStorage.setItem(LEVELED_PLAY_STYLE_STORAGE_KEY, leveledPlayStyle);
    } catch {
      // Ignore storage errors
    }
  }, [leveledPlayStyle]);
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
        : gameMode === 'league'
          ? 'classic'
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
    activeBodyTypeRef.current =
      gameMode === 'leveled' || gameMode === 'league' ? 'normal' : bodyType;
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
    secretQuestsRef.current = secretQuests;
  }, [secretQuests]);
  useEffect(() => {
    dailyLoginRef.current = dailyLogin;
  }, [dailyLogin]);
  useEffect(() => {
    seasonLeagueRef.current = seasonLeague;
  }, [seasonLeague]);
  useEffect(() => {
    winStreakRef.current = winStreak;
  }, [winStreak]);
  useEffect(() => {
    trophyRoadRef.current = trophyRoad;
  }, [trophyRoad]);
  useEffect(() => {
    dailyArenaRef.current = dailyArena;
  }, [dailyArena]);
  useEffect(() => {
    dynamicWeatherEnabledRef.current = dynamicWeatherEnabled;
  }, [dynamicWeatherEnabled]);
  useEffect(() => {
    dailyArenaModeRef.current = dailyArenaMode;
  }, [dailyArenaMode]);
  useEffect(() => {
    activeWeatherRef.current = activeWeather;
  }, [activeWeather]);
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
    if (gameState !== 'GAME_OVER') {
      setGameOverLockRemainingSec(0);
      return;
    }
    const tickGuard = () => {
      const elapsed = performance.now() - gameOverTimestampRef.current;
      const remMs = Math.max(0, 2000 - elapsed);
      const sec = remMs <= 0 ? 0 : Math.ceil(remMs / 1000);
      setGameOverLockRemainingSec(sec);
      return remMs <= 0;
    };
    if (tickGuard()) return;
    const id = window.setInterval(() => {
      if (tickGuard()) {
        window.clearInterval(id);
      }
    }, 120);
    return () => window.clearInterval(id);
  }, [gameState]);

  useEffect(() => {
    if (gameState !== 'PLAYING' || celebrationQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setCelebrationQueue((prev) => prev.slice(1));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [gameState, celebrationQueue]);
  useEffect(() => {
    customDisplayNameRef.current = customDisplayName;
  }, [customDisplayName]);
  useEffect(() => {
    savedCharactersRef.current = savedCharacters;
  }, [savedCharacters]);
  useEffect(() => {
    dailyQuestsStateRef.current = dailyQuestsState;
  }, [dailyQuestsState]);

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
    try {
      localStorage.setItem(UI_THEME_STORAGE_KEY, uiTheme);
    } catch {
      // Ignore storage errors
    }
  }, [uiTheme]);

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

  const buildCurrentSavedProfile = useCallback((): SavedProfile => {
    return {
      gameMode: gameModeRef.current,
      difficulty: difficultyRef.current,
      bodyType: bodyTypeRef.current,
      peanutBank: peanutBankRef.current,
      unlockedIds: unlockedIdsRef.current,
      equipped: equippedRef.current,
      unlockedNameColors: unlockedNameColorsRef.current,
      equippedNameColor: equippedNameColorRef.current,
      leveledBodyType: leveledBodyTypeRef.current,
      leveledEquipped: leveledEquippedRef.current,
      leveledEquippedNameColor: leveledNameColorRef.current,
      unlockedAchievements: unlockedAchievementsRef.current,
      bestLeveledCleanFlightSec: bestLeveledCleanFlightSecRef.current,
      upgrades: upgradesRef.current,
      crateInventory: crateInventoryRef.current,
      unlockedLevel: unlockedLevelRef.current,
      completedLevels: completedLevelsRef.current,
      bestLevelScore: bestLevelScoreRef.current,
      playerXp: playerXpRef.current,
      totalGamesPlayed: totalGamesPlayedRef.current,
      totalPipesPassed: totalPipesPassedRef.current,
      totalBossesDefeated: totalBossesDefeatedRef.current,
      claimedPlayerLevelRewards: claimedPlayerLevelRewardsRef.current,
      profileCustomization: profileCustomizationRef.current,
      unlockedProfileIds: unlockedProfileIdsRef.current,
      battlePass: battlePassRef.current,
      friends: friendsRef.current,
      secretQuests: secretQuestsRef.current,
      dailyLogin: dailyLoginRef.current,
      seasonLeague: seasonLeagueRef.current,
      winStreak: winStreakRef.current,
      trophyRoad: trophyRoadRef.current,
      dailyArena: dailyArenaRef.current,
      dynamicWeatherEnabled: dynamicWeatherEnabledRef.current,
      updatedAtMs: profileUpdatedAtMsRef.current,
    };
  }, []);

  const buildCloudProgressPayload = useCallback(
    (scores: HighScoreMap = highScoresRef.current) => ({
      peanutBank: peanutBankRef.current,
      bodyType: bodyTypeRef.current,
      unlockedIds: unlockedIdsRef.current,
      equipped: equippedRef.current,
      unlockedNameColors: unlockedNameColorsRef.current,
      equippedNameColor: equippedNameColorRef.current,
      leveledBodyType: leveledBodyTypeRef.current,
      leveledEquipped: leveledEquippedRef.current,
      leveledEquippedNameColor: leveledNameColorRef.current,
      unlockedAchievements: unlockedAchievementsRef.current,
      bestLeveledCleanFlightSec: bestLeveledCleanFlightSecRef.current,
      upgrades: upgradesRef.current,
      crateInventory: crateInventoryRef.current,
      savedCharacters: savedCharactersRef.current,
      dailyQuestsDate: dailyQuestsStateRef.current.dateKey,
      dailyQuestsProgress: dailyQuestsStateRef.current.progress,
      dailyQuestsClaimed: dailyQuestsStateRef.current.claimedIds,
      preferredDifficulty: difficultyRef.current,
      preferredGameMode: gameModeRef.current,
      unlockedLevel: unlockedLevelRef.current,
      completedLevels: completedLevelsRef.current,
      bestLevelScore: bestLevelScoreRef.current,
      bestEasy: scores.easy,
      bestClassic: scores.classic,
      bestTurbo: scores.turbo,
      playerXp: playerXpRef.current,
      totalGamesPlayed: totalGamesPlayedRef.current,
      totalPipesPassed: totalPipesPassedRef.current,
      totalBossesDefeated: totalBossesDefeatedRef.current,
      claimedPlayerLevelRewards: claimedPlayerLevelRewardsRef.current,
      profileCustomization: profileCustomizationRef.current,
      unlockedProfileIds: unlockedProfileIdsRef.current,
      battlePass: battlePassRef.current,
      friends: friendsRef.current,
      secretQuests: secretQuestsRef.current,
      dailyLogin: dailyLoginRef.current,
      seasonLeague: seasonLeagueRef.current,
      winStreak: winStreakRef.current,
      trophyRoad: trophyRoadRef.current,
      dailyArena: dailyArenaRef.current,
      dynamicWeatherEnabled: dynamicWeatherEnabledRef.current,
    }),
    []
  );

  const flushPendingCloudSave = useCallback(() => {
    if (cloudFlushTimerRef.current !== null) {
      window.clearTimeout(cloudFlushTimerRef.current);
      cloudFlushTimerRef.current = null;
    }
    const payload = latestCloudPayloadRef.current;
    if (!payload) return;
    lastCloudWriteStartedAtRef.current = Date.now();
    activeCloudWriteCountRef.current += 1;
    setCloudSyncStatus('syncing');
    setCloudSyncErrorMsg(null);
    saveCloudUserProgress(payload.uid, payload.progress)
      .then(() => {
        if (latestCloudPayloadRef.current?.mutationId === payload.mutationId) {
          latestCloudPayloadRef.current = null;
        }
        if (lastSavedMutationAtRef.current <= payload.mutationId) {
          markProfileDirtyUid(null);
        }
        const now = Date.now();
        const serverAwareTs = Math.max(now + serverOffsetMsRef.current + 3000, now + 3000);
        setLastSyncedCloudUpdatedAtMs(payload.uid, serverAwareTs);
        setLastCloudSyncedAtMs(now);
        setLastLocalSavedAtMs(now);
        setCloudSyncStatus('synced');
        setCloudSyncErrorMsg(null);
      })
      .catch((err) => {
        markProfileDirtyUid(payload.uid);
        if (!latestCloudPayloadRef.current) {
          latestCloudPayloadRef.current = payload;
        }
        setCloudSyncStatus('error');
        setCloudSyncErrorMsg('Bulut kaydı bekletildi — internetini kontrol et.');
        console.warn('Cloud progress save deferred (kept local dirty backup):', err);
      })
      .finally(() => {
        activeCloudWriteCountRef.current = Math.max(0, activeCloudWriteCountRef.current - 1);
      });
  }, []);

  const applyMergedCloudSnapshot = useCallback(
    (
      cloud: NonNullable<Awaited<ReturnType<typeof fetchCloudUserProgress>>> | null,
      targetUser: GameUser,
      options?: {
        existingSelf?: LeaderboardEntry | null;
        existingSelfLeveled?: LeveledLeaderboardEntry | null;
        isSwitchingRegisteredAccount?: boolean;
        isNewDeviceForAccount?: boolean;
        forceKeepLocalChoices?: boolean;
      }
    ) => {
      const hasPendingLocalDirty =
        !options?.isSwitchingRegisteredAccount && getPendingDirtyUid() === targetUser.uid;
      const lastSyncedCloudTs = getLastSyncedCloudUpdatedAtMs(targetUser.uid);

      const mergedResult = mergeCloudAndLocalProgress({
        localProfile: buildCurrentSavedProfile(),
        localHighScores: highScoresRef.current,
        localDailyQuests: dailyQuestsStateRef.current,
        localSavedCharacters: savedCharactersRef.current,
        cloud,
        existingSelf: options?.existingSelf ?? null,
        existingSelfLeveled: options?.existingSelfLeveled ?? null,
        isSwitchingRegisteredAccount: Boolean(options?.isSwitchingRegisteredAccount),
        isNewDeviceForAccount: Boolean(options?.isNewDeviceForAccount),
        hasPendingLocalDirty,
        lastSyncedCloudUpdatedAtMs: lastSyncedCloudTs,
        forceKeepLocalChoices: Boolean(options?.forceKeepLocalChoices),
        serverSeason: serverSeasonRef.current,
        serverNowMs: Date.now() + serverOffsetMsRef.current,
      });

      const {
        mergedProfile,
        mergedHighScores: mergedScores,
        mergedDailyQuests,
        mergedSavedCharacters,
        needsImmediateCloudPush,
      } = mergedResult;

      highScoresRef.current = mergedScores;
      setHighScores(mergedScores);
      saveHighScores(mergedScores);

      const nextUnlockedLvl = mergedProfile.unlockedLevel;
      const nextCompletedLvls = mergedProfile.completedLevels;
      const nextBestLvlScore = mergedProfile.bestLevelScore;

      unlockedLevelRef.current = nextUnlockedLvl;
      selectedLevelRef.current = nextUnlockedLvl;
      completedLevelsRef.current = nextCompletedLvls;
      bestLevelScoreRef.current = nextBestLvlScore;
      setUnlockedLevel(nextUnlockedLvl);
      setSelectedLevel(nextUnlockedLvl);
      setCompletedLevels(nextCompletedLvls);
      setBestLevelScore(nextBestLvlScore);

      profileUpdatedAtMsRef.current = mergedProfile.updatedAtMs;
      gameModeRef.current = mergedProfile.gameMode;
      difficultyRef.current = mergedProfile.difficulty;
      bodyTypeRef.current = mergedProfile.bodyType;
      equippedRef.current = mergedProfile.equipped;
      unlockedIdsRef.current = mergedProfile.unlockedIds;
      unlockedNameColorsRef.current = mergedProfile.unlockedNameColors;
      equippedNameColorRef.current = mergedProfile.equippedNameColor;
      leveledBodyTypeRef.current = mergedProfile.leveledBodyType;
      leveledEquippedRef.current = mergedProfile.leveledEquipped;
      leveledNameColorRef.current = mergedProfile.leveledEquippedNameColor;
      unlockedAchievementsRef.current = mergedProfile.unlockedAchievements;
      bestLeveledCleanFlightSecRef.current = mergedProfile.bestLeveledCleanFlightSec;
      upgradesRef.current = mergedProfile.upgrades;
      crateInventoryRef.current = mergedProfile.crateInventory;
      peanutBankRef.current = mergedProfile.peanutBank;
      playerXpRef.current = mergedProfile.playerXp;
      totalGamesPlayedRef.current = mergedProfile.totalGamesPlayed;
      totalPipesPassedRef.current = mergedProfile.totalPipesPassed;
      totalBossesDefeatedRef.current = mergedProfile.totalBossesDefeated;
      claimedPlayerLevelRewardsRef.current = mergedProfile.claimedPlayerLevelRewards;
      profileCustomizationRef.current = mergedProfile.profileCustomization;
      unlockedProfileIdsRef.current = mergedProfile.unlockedProfileIds;
      battlePassRef.current = mergedProfile.battlePass;
      friendsRef.current = mergedProfile.friends;
      secretQuestsRef.current = mergedProfile.secretQuests;
      dailyLoginRef.current = mergedProfile.dailyLogin;
      seasonLeagueRef.current = mergedProfile.seasonLeague;
      winStreakRef.current = mergedProfile.winStreak;
      trophyRoadRef.current = mergedProfile.trophyRoad;
      dailyArenaRef.current = mergedProfile.dailyArena;
      dynamicWeatherEnabledRef.current = mergedProfile.dynamicWeatherEnabled;
      dailyQuestsStateRef.current = mergedDailyQuests;
      savedCharactersRef.current = mergedSavedCharacters;

      setGameMode(mergedProfile.gameMode);
      setDifficulty(mergedProfile.difficulty);
      setBodyType(mergedProfile.bodyType);
      setLeveledBodyType(mergedProfile.leveledBodyType);
      setEquipped(mergedProfile.equipped);
      setLeveledEquipped(mergedProfile.leveledEquipped);
      setPeanutBank(mergedProfile.peanutBank);
      setUnlockedIds(mergedProfile.unlockedIds);
      setUnlockedNameColors(mergedProfile.unlockedNameColors);
      setEquippedNameColor(mergedProfile.equippedNameColor);
      setLeveledNameColor(mergedProfile.leveledEquippedNameColor);
      setUnlockedAchievements(mergedProfile.unlockedAchievements);
      setBestLeveledCleanFlightSec(mergedProfile.bestLeveledCleanFlightSec);
      setUpgrades(mergedProfile.upgrades);
      setCrateInventory(mergedProfile.crateInventory);
      setPlayerXp(mergedProfile.playerXp);
      setTotalGamesPlayed(mergedProfile.totalGamesPlayed);
      setTotalPipesPassed(mergedProfile.totalPipesPassed);
      setTotalBossesDefeated(mergedProfile.totalBossesDefeated);
      setClaimedPlayerLevelRewards(mergedProfile.claimedPlayerLevelRewards);
      setProfileCustomization(mergedProfile.profileCustomization);
      setUnlockedProfileIds(mergedProfile.unlockedProfileIds);
      setBattlePass(mergedProfile.battlePass);
      setFriends(mergedProfile.friends);
      setSecretQuests(mergedProfile.secretQuests);
      setDailyLogin(mergedProfile.dailyLogin);
      setSeasonLeague(mergedProfile.seasonLeague);
      setWinStreak(mergedProfile.winStreak);
      setTrophyRoad(mergedProfile.trophyRoad);
      setDailyArena(mergedProfile.dailyArena);
      setDynamicWeatherEnabled(mergedProfile.dynamicWeatherEnabled);
      setDailyQuestsState(mergedDailyQuests);
      setSavedCharacters(mergedSavedCharacters);

      if (cloud?.updatedAtMs) {
        setLastSyncedCloudUpdatedAtMs(targetUser.uid, cloud.updatedAtMs);
        setLastCloudSyncedAtMs(cloud.updatedAtMs);
      } else {
        setLastCloudSyncedAtMs(Date.now());
      }
      setCloudSyncStatus('synced');
      setCloudSyncErrorMsg(null);
      justHydratedSkipEchoRef.current = targetUser.uid;

      flushAllLocalSaveSnapshots({
        profile: buildCurrentSavedProfile(),
        highScores: mergedScores,
        dailyQuests: mergedDailyQuests,
        savedCharacters: mergedSavedCharacters,
      });
      setLastLocalSavedAtMs(Date.now());

      return { mergedScores, needsImmediateCloudPush };
    },
    [buildCurrentSavedProfile]
  );

  const handleManualCloudSync = useCallback(async (): Promise<boolean> => {
    const now = Date.now();
    profileUpdatedAtMsRef.current = now;
    flushAllLocalSaveSnapshots({
      profile: buildCurrentSavedProfile(),
      highScores: highScoresRef.current,
      dailyQuests: dailyQuestsStateRef.current,
      savedCharacters: savedCharactersRef.current,
    });
    setLastLocalSavedAtMs(now);

    const currentUser = userRef.current;
    if (!currentUser || currentUser.isGuest) {
      return true;
    }

    if (cloudFlushTimerRef.current !== null) {
      window.clearTimeout(cloudFlushTimerRef.current);
      cloudFlushTimerRef.current = null;
    }
    cloudHydratedUidRef.current = currentUser.uid;
    setCloudHydratedUid(currentUser.uid);
    lastCloudWriteStartedAtRef.current = Date.now();
    activeCloudWriteCountRef.current += 1;
    setCloudSyncStatus('syncing');
    setCloudSyncErrorMsg(null);
    try {
      let latestCloud: Awaited<ReturnType<typeof fetchCloudUserProgress>> = null;
      try {
        latestCloud = await fetchCloudUserProgress(currentUser.uid);
      } catch {
        latestCloud = null;
      }
      let targetScores = highScoresRef.current;
      if (latestCloud) {
        const mergedRes = applyMergedCloudSnapshot(latestCloud, currentUser, {
          forceKeepLocalChoices: true,
        });
        targetScores = mergedRes.mergedScores;
      }
      await saveCloudUserProgress(currentUser.uid, buildCloudProgressPayload(targetScores));
      latestCloudPayloadRef.current = null;
      markProfileDirtyUid(null);
      const doneAt = Date.now();
      const serverAwareTs = Math.max(doneAt + serverOffsetMsRef.current + 3000, doneAt + 3000);
      setLastSyncedCloudUpdatedAtMs(currentUser.uid, serverAwareTs);
      setLastCloudSyncedAtMs(doneAt);
      setLastLocalSavedAtMs(doneAt);
      setCloudSyncStatus('synced');
      setCloudSyncErrorMsg(null);
      return true;
    } catch (err) {
      const code =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : '';
      const detail = code || msg;
      let friendly = 'Cihazına kaydedildi ama buluta ulaşılamadı; internetini kontrol edip tekrar dene.';
      if (detail.includes('permission-denied') || detail.includes('PERMISSION_DENIED')) {
        friendly = 'Cihazına kaydedildi ama bulut yazma izni reddedildi; hesabını kontrol et.';
      } else if (detail.includes('resource-exhausted') || detail.includes('Quota')) {
        friendly = 'Cihazına kaydedildi ama günlük bulut kotası doldu; daha sonra tekrar dene.';
      } else if (detail.includes('unavailable') || detail.includes('offline')) {
        friendly = 'Cihazına kaydedildi ama internet/bulut bağlantısı kurulamadı.';
      }
      markProfileDirtyUid(currentUser.uid);
      setCloudSyncStatus('error');
      setCloudSyncErrorMsg(friendly);
      return false;
    } finally {
      activeCloudWriteCountRef.current = Math.max(0, activeCloudWriteCountRef.current - 1);
    }
  }, [applyMergedCloudSnapshot, buildCloudProgressPayload, buildCurrentSavedProfile]);

  useEffect(() => {
    if (!user || user.isGuest || cloudHydratedUid !== user.uid) return;
    const retryInterval = window.setInterval(() => {
      if (getPendingDirtyUid() === user.uid && latestCloudPayloadRef.current) {
        flushPendingCloudSave();
      }
    }, 5000);
    return () => window.clearInterval(retryInterval);
  }, [user, cloudHydratedUid, flushPendingCloudSave]);

  // Real-time cross-device sync listener on users/{uid}: pulls newer PC/mobile changes automatically
  useEffect(() => {
    if (!user || user.isGuest || cloudHydratedUid !== user.uid) return;
    const targetUid = user.uid;
    const unsubCloud = subscribeCloudUserProgress(
      targetUid,
      (cloud) => {
        if (!cloud) return;
        const lastSynced = getLastSyncedCloudUpdatedAtMs(targetUid);
        const incomingTs = cloud.updatedAtMs || 0;
        if (activeCloudWriteCountRef.current > 0) {
          return;
        }
        if (
          Date.now() - lastCloudWriteStartedAtRef.current < 4000 &&
          incomingTs <= profileUpdatedAtMsRef.current + 4000
        ) {
          return;
        }
        if (incomingTs > 0 && lastSynced > 0 && incomingTs <= lastSynced) {
          return;
        }
        if (gameStateRef.current === 'PLAYING') {
          pendingCloudSnapshotRef.current = cloud;
          return;
        }
        const { mergedScores, needsImmediateCloudPush } = applyMergedCloudSnapshot(
          cloud,
          user,
          {
            forceKeepLocalChoices: getPendingDirtyUid() === targetUid,
          }
        );
        if (needsImmediateCloudPush && getPendingDirtyUid() === targetUid) {
          lastCloudWriteStartedAtRef.current = Date.now();
          activeCloudWriteCountRef.current += 1;
          void saveCloudUserProgress(targetUid, buildCloudProgressPayload(mergedScores))
            .then(() => {
              markProfileDirtyUid(null);
              const doneAt = Date.now();
              const serverAwareTs = Math.max(
                doneAt + serverOffsetMsRef.current + 3000,
                doneAt + 3000
              );
              setLastSyncedCloudUpdatedAtMs(targetUid, serverAwareTs);
              setLastCloudSyncedAtMs(doneAt);
            })
            .catch(() => {})
            .finally(() => {
              activeCloudWriteCountRef.current = Math.max(0, activeCloudWriteCountRef.current - 1);
            });
        }
      },
      () => {
        // Ignore transient snapshot errors; foreground refresh handles retries
      }
    );
    return () => unsubCloud();
  }, [user, cloudHydratedUid, applyMergedCloudSnapshot, buildCloudProgressPayload]);

  // Apply any deferred cloud snapshot as soon as an active flight finishes
  useEffect(() => {
    if (gameState === 'PLAYING') return;
    const queued = pendingCloudSnapshotRef.current;
    if (!queued || !user || user.isGuest || cloudHydratedUid !== user.uid) return;
    pendingCloudSnapshotRef.current = null;
    applyMergedCloudSnapshot(queued, user, {
      forceKeepLocalChoices: getPendingDirtyUid() === user.uid,
    });
  }, [gameState, user, cloudHydratedUid, applyMergedCloudSnapshot]);

  const refreshCloudOnForeground = useCallback(async () => {
    const currentUser = userRef.current;
    if (!currentUser || currentUser.isGuest || cloudHydratedUidRef.current !== currentUser.uid) {
      return;
    }
    if (activeCloudWriteCountRef.current > 0) return;
    try {
      const latestCloud = await fetchCloudUserProgress(currentUser.uid);
      const isDirty = getPendingDirtyUid() === currentUser.uid;
      const { mergedScores, needsImmediateCloudPush } = applyMergedCloudSnapshot(
        latestCloud,
        currentUser,
        { forceKeepLocalChoices: isDirty }
      );
      if (needsImmediateCloudPush || isDirty || !latestCloud) {
        lastCloudWriteStartedAtRef.current = Date.now();
        activeCloudWriteCountRef.current += 1;
        try {
          await saveCloudUserProgress(currentUser.uid, buildCloudProgressPayload(mergedScores));
          markProfileDirtyUid(null);
          const doneAt = Date.now();
          const serverAwareTs = Math.max(doneAt + serverOffsetMsRef.current + 3000, doneAt + 3000);
          setLastSyncedCloudUpdatedAtMs(currentUser.uid, serverAwareTs);
          setLastCloudSyncedAtMs(doneAt);
        } finally {
          activeCloudWriteCountRef.current = Math.max(0, activeCloudWriteCountRef.current - 1);
        }
      }
    } catch {
      // Transient foreground check errors will retry cleanly later
    }
  }, [applyMergedCloudSnapshot, buildCloudProgressPayload]);

  useEffect(() => {
    const syncFlushAll = () => {
      const currentUser = userRef.current;
      const isPreHydration = Boolean(
        currentUser && !currentUser.isGuest && cloudHydratedUidRef.current !== currentUser.uid
      );
      const hasDirty = Boolean(currentUser && getPendingDirtyUid() === currentUser.uid);
      if (!isPreHydration || hasDirty) {
        flushAllLocalSaveSnapshots({
          profile: buildCurrentSavedProfile(),
          highScores: highScoresRef.current,
          dailyQuests: dailyQuestsStateRef.current,
          savedCharacters: savedCharactersRef.current,
        });
      }
      flushPendingCloudSave();
    };
    const onOnlineFlush = () => {
      if (latestCloudPayloadRef.current) {
        flushPendingCloudSave();
      }
      const currentUser = userRef.current;
      if (currentUser && !currentUser.isGuest && cloudHydratedUidRef.current === currentUser.uid) {
        void refreshCloudOnForeground();
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        syncFlushAll();
      } else if (document.visibilityState === 'visible') {
        if (latestCloudPayloadRef.current) {
          flushPendingCloudSave();
        }
        const currentUser = userRef.current;
        if (
          currentUser &&
          !currentUser.isGuest &&
          cloudHydratedUidRef.current === currentUser.uid &&
          gameStateRef.current !== 'PLAYING'
        ) {
          void refreshCloudOnForeground();
        }
      }
    };
    window.addEventListener('pagehide', syncFlushAll);
    window.addEventListener('beforeunload', syncFlushAll);
    window.addEventListener('online', onOnlineFlush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', syncFlushAll);
      window.removeEventListener('beforeunload', syncFlushAll);
      window.removeEventListener('online', onOnlineFlush);
      document.removeEventListener('visibilitychange', onVisibility);
      syncFlushAll();
    };
  }, [buildCurrentSavedProfile, flushPendingCloudSave, refreshCloudOnForeground]);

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
    setSeasonLeague((prev) => {
      const next = rolloverSeasonLeagueState(
        prev,
        res.season.seasonNumber,
        Date.now() + res.serverOffsetMs
      );
      seasonLeagueRef.current = next;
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
      secretClaimed: secretQuests.claimedIds,
      dailyLoginClaimed: dailyLogin.totalDaysClaimed,
      dailyLoginDate: dailyLogin.lastClaimDateKey,
      leagueClaimed: seasonLeague.claimedTiers,
      leagueSeason: seasonLeague.seasonNumber,
      leaguePts: seasonLeague.leaguePoints,
      streakClaimed: winStreak.claimedMilestones,
      trophyClaimed: trophyRoad.claimedNodes,
      arenaClaimed: dailyArena.claimedTimeAttackTiers,
      arenaBossDone: dailyArena.dailyBossDefeated,
      dynamicWeatherEnabled,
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
      secretQuests,
      dailyLogin,
      seasonLeague,
      winStreak,
      trophyRoad,
      dailyArena,
      dynamicWeatherEnabled,
    });
    let hasImportantChange = false;
    let hasAnyMutation = false;
    const isPreHydrationRegistered = Boolean(user && !user.isGuest && cloudHydratedUid !== user.uid);
    const isPostHydrationCommit = Boolean(
      user && !user.isGuest && justHydratedSkipEchoRef.current === user.uid && cloudHydratedUid === user.uid
    );

    if (isPreHydrationRegistered) {
      if (prevDataSignatureRef.current === null) {
        prevDataSignatureRef.current = dataSig;
        prevImportantSignatureRef.current = importantSig;
        return;
      }
      if (prevDataSignatureRef.current === dataSig) {
        return;
      }
      hasAnyMutation = true;
      prevDataSignatureRef.current = dataSig;
      profileUpdatedAtMsRef.current = Date.now();
      if (prevImportantSignatureRef.current !== importantSig) {
        hasImportantChange = true;
        prevImportantSignatureRef.current = importantSig;
      }
      if (user) {
        markProfileDirtyUid(user.uid);
      }
    } else if (prevDataSignatureRef.current === null || isPostHydrationCommit) {
      prevDataSignatureRef.current = dataSig;
      prevImportantSignatureRef.current = importantSig;
      if (isPostHydrationCommit) {
        justHydratedSkipEchoRef.current = null;
      }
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
      secretQuests,
      dailyLogin,
      seasonLeague,
      winStreak,
      trophyRoad,
      dailyArena,
      dynamicWeatherEnabled,
      updatedAtMs: profileUpdatedAtMsRef.current,
    });
    saveHighScores(highScores);
    saveDailyQuests(dailyQuestsState);
    persistSavedCharacters(savedCharacters);
    if (hasAnyMutation) {
      setLastLocalSavedAtMs(Date.now());
    }

    if (user && !user.isGuest && cloudHydratedUid === user.uid) {
      const pendingDirty = getPendingDirtyUid() === user.uid;
      if (!hasAnyMutation && !pendingDirty) {
        return;
      }
      if (hasAnyMutation) {
        lastSavedMutationAtRef.current = lastSavedMutationAtRef.current + 1;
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
          secretQuests,
          dailyLogin,
          seasonLeague,
          winStreak,
          trophyRoad,
          dailyArena,
          dynamicWeatherEnabled,
        },
      };

      if (hasImportantChange || pendingDirty) {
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
    secretQuests,
    dailyLogin,
    seasonLeague,
    winStreak,
    trophyRoad,
    dailyArena,
    dynamicWeatherEnabled,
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
      if (bestLocal > 0 || isUserCreator(user)) {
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
      }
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
    } else if (nextMode === 'league') {
      activeBodyTypeRef.current = 'normal';
      activeDifficultyRef.current = 'classic';
      activeEquippedRef.current = equippedRef.current;
      activeNameColorRef.current = equippedNameColorRef.current;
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
    if (gameModeRef.current === 'league') {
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
        const next = updater(leveledEquippedRef.current);
        leveledEquippedRef.current = next;
        activeEquippedRef.current = next;
        setLeveledEquipped(next);
      } else {
        const rawNext = updater(equippedRef.current);
        const safeSuit = COSMETIC_BY_ID[rawNext.suit]?.leveledOnly
          ? 'suit_none'
          : rawNext.suit;
        const next = { ...rawNext, suit: safeSuit };
        equippedRef.current = next;
        activeEquippedRef.current = next;
        setEquipped(next);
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
    const allIds = COSMETIC_CATALOG.filter((c) => !c.leagueOnly && !c.creatorOnly).map((c) => c.id);
    const allNameColorIds = NAME_COLOR_CATALOG.filter((n) => !n.leagueOnly).map((n) => n.id);
    const allProfileItemIds = PROFILE_ITEMS.filter(
      (p) => p.unlockSource !== 'league'
    ).map((p) => p.id);

    const nextUnlocked = Array.from(new Set([...unlockedIdsRef.current, ...allIds])).sort();
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);

    const nextNameColors = Array.from(
      new Set([...unlockedNameColorsRef.current, ...allNameColorIds])
    ).sort();
    unlockedNameColorsRef.current = nextNameColors;
    setUnlockedNameColors(nextNameColors);

    const nextProfileIds = Array.from(
      new Set([...unlockedProfileIdsRef.current, ...allProfileItemIds])
    ).sort();
    unlockedProfileIdsRef.current = nextProfileIds;
    setUnlockedProfileIds(nextProfileIds);

    const nextBank = Math.max(peanutBankRef.current, 99999);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);

    const prevCrates = crateInventoryRef.current;
    const nextCrates: CrateInventoryState = {
      standard: Math.min(9999, (prevCrates.standard || 0) + 10),
      epic: Math.min(9999, (prevCrates.epic || 0) + 10),
      mythic: Math.min(9999, (prevCrates.mythic || 0) + 10),
      outfit: Math.min(9999, (prevCrates.outfit || 0) + 10),
      leveled_outfit: Math.min(9999, (prevCrates.leveled_outfit || 0) + 10),
      special: Math.min(9999, (prevCrates.special || 0) + 10),
      toon_chaos: Math.min(9999, (prevCrates.toon_chaos || 0) + 10),
      toon_pet: Math.min(9999, (prevCrates.toon_pet || 0) + 10),
      toon_costume: Math.min(9999, (prevCrates.toon_costume || 0) + 10),
    };
    crateInventoryRef.current = nextCrates;
    setCrateInventory(nextCrates);

    const nextUpgrades: UpgradesState = {
      magnetLevel: 5,
      doublePeanutLevel: 5,
      shieldCount: 99,
    };
    upgradesRef.current = nextUpgrades;
    setUpgrades(nextUpgrades);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const unlockEverythingAllInOne = useCallback(() => {
    // Sezon Ligi ödülleri HARİÇ tüm eşyaları, renkleri ve profil öğelerini aç
    const allIds = COSMETIC_CATALOG.filter((c) => !c.leagueOnly).map((c) => c.id);
    const allNameColorIds = NAME_COLOR_CATALOG.filter((n) => !n.leagueOnly).map((n) => n.id);
    const allProfileItemIds = PROFILE_ITEMS.filter(
      (p) => p.unlockSource !== 'league'
    ).map((p) => p.id);
    const allAchievementIds = LEVELED_ACHIEVEMENTS.map((a) => a.id);

    const nextUnlocked = Array.from(new Set([...unlockedIdsRef.current, ...allIds])).sort();
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);

    const nextNameColors = Array.from(
      new Set([...unlockedNameColorsRef.current, ...allNameColorIds])
    ).sort();
    unlockedNameColorsRef.current = nextNameColors;
    setUnlockedNameColors(nextNameColors);

    const nextProfileIds = Array.from(
      new Set([...unlockedProfileIdsRef.current, ...allProfileItemIds])
    ).sort();
    unlockedProfileIdsRef.current = nextProfileIds;
    setUnlockedProfileIds(nextProfileIds);

    const nextAchievements = Array.from(
      new Set([...unlockedAchievementsRef.current, ...allAchievementIds])
    )
      .slice(0, 120)
      .sort();
    unlockedAchievementsRef.current = nextAchievements;
    setUnlockedAchievements(nextAchievements);

    const nextProg: Record<string, number> = {};
    const allQIds: string[] = [];
    for (const q of SECRET_QUESTS) {
      nextProg[q.id] = q.target;
      allQIds.push(q.id);
    }
    const nextSecret = { progress: nextProg, claimedIds: allQIds };
    secretQuestsRef.current = nextSecret;
    setSecretQuests(nextSecret);

    const nextBank = Math.max(peanutBankRef.current, 999999);
    peanutBankRef.current = nextBank;
    setPeanutBank(nextBank);

    const prevCrates = crateInventoryRef.current;
    const nextCrates: CrateInventoryState = {
      standard: Math.min(9999, (prevCrates.standard || 0) + 10),
      epic: Math.min(9999, (prevCrates.epic || 0) + 10),
      mythic: Math.min(9999, (prevCrates.mythic || 0) + 10),
      outfit: Math.min(9999, (prevCrates.outfit || 0) + 10),
      leveled_outfit: Math.min(9999, (prevCrates.leveled_outfit || 0) + 10),
      special: Math.min(9999, (prevCrates.special || 0) + 10),
      toon_chaos: Math.min(9999, (prevCrates.toon_chaos || 0) + 10),
      toon_pet: Math.min(9999, (prevCrates.toon_pet || 0) + 10),
      toon_costume: Math.min(9999, (prevCrates.toon_costume || 0) + 10),
    };
    crateInventoryRef.current = nextCrates;
    setCrateInventory(nextCrates);

    const maxUpgrades: UpgradesState = {
      magnetLevel: 5,
      doublePeanutLevel: 5,
      shieldCount: 99,
    };
    upgradesRef.current = maxUpgrades;
    setUpgrades(maxUpgrades);

    const nextBp = { ...battlePassRef.current, isPremium: true };
    battlePassRef.current = nextBp;
    setBattlePass(nextBp);

    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playAchievementUnlock();
  }, []);

  const grantSecretTuxedo = useCallback(() => {
    const next = unlockedIdsRef.current.includes('suit_tuxedo')
      ? unlockedIdsRef.current
      : [...unlockedIdsRef.current, 'suit_tuxedo'];
    unlockedIdsRef.current = next;
    setUnlockedIds(next);
    setActiveEquipped((prev) => ({ ...prev, suit: 'suit_tuxedo' }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, [setActiveEquipped]);

  const grantCreatorTonySuit = useCallback(() => {
    if (!isUserCreator(userRef.current)) return;
    const next = unlockedIdsRef.current.includes('suit_tony_montana')
      ? unlockedIdsRef.current
      : [...unlockedIdsRef.current, 'suit_tony_montana'];
    unlockedIdsRef.current = next;
    setUnlockedIds(next);
    setActiveEquipped((prev) => ({ ...prev, suit: 'suit_tony_montana' }));
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, [setActiveEquipped]);

  const grantSpecialCollection = useCallback(() => {
    const specialItems = COSMETIC_CATALOG.filter(
      (c) => c.isSpecial && !c.leagueOnly && !c.trophyRoadOnly && !c.redCrateOnly
    );
    const specialIds = specialItems.map((c) => c.id);
    const nextUnlocked = Array.from(new Set([...unlockedIdsRef.current, ...specialIds])).sort();
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);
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
    const nextUnlocked = Array.from(new Set([...unlockedIdsRef.current, ...blackIds])).sort();
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);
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
      (c) => c.category === 'suit' && !c.leveledOnly && !c.leagueOnly && !c.creatorOnly
    ).map((c) => c.id);
    const next = Array.from(new Set([...unlockedIdsRef.current, ...suitIds]));
    unlockedIdsRef.current = next;
    setUnlockedIds(next);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantAllLeveledSuits = useCallback(() => {
    const suitIds = COSMETIC_CATALOG.filter((c) => c.leveledOnly).map((c) => c.id);
    const next = Array.from(new Set([...unlockedIdsRef.current, ...suitIds]));
    unlockedIdsRef.current = next;
    setUnlockedIds(next);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantOutfitCrates = useCallback((amount: number) => {
    const prev = crateInventoryRef.current;
    const next = {
      ...prev,
      outfit: Math.min(9999, (prev.outfit || 0) + amount),
    };
    crateInventoryRef.current = next;
    setCrateInventory(next);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantLeveledSuitCrates = useCallback((amount: number) => {
    const prev = crateInventoryRef.current;
    const next = {
      ...prev,
      leveled_outfit: Math.min(9999, (prev.leveled_outfit || 0) + amount),
    };
    crateInventoryRef.current = next;
    setCrateInventory(next);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantSpecialCrates = useCallback((amount: number) => {
    const prev = crateInventoryRef.current;
    const next = {
      ...prev,
      special: Math.min(9999, (prev.special || 0) + amount),
    };
    crateInventoryRef.current = next;
    setCrateInventory(next);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantMythicCrates = useCallback((amount: number) => {
    const prev = crateInventoryRef.current;
    const next = {
      ...prev,
      mythic: Math.min(9999, (prev.mythic || 0) + amount),
    };
    crateInventoryRef.current = next;
    setCrateInventory(next);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const addCreatorTrophies = useCallback((amount: number) => {
    setTrophyRoad((prev) => {
      const next: TrophyRoadState = {
        ...prev,
        trophies: Math.max(0, Math.min(99999999, prev.trophies + Math.floor(amount))),
      };
      trophyRoadRef.current = next;
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const addCreatorStreak = useCallback((amount: number) => {
    setWinStreak((prev) => {
      const delta = Math.max(1, Math.floor(amount));
      const nextCurrent = prev.currentStreak + delta;
      const next: WinStreakState = {
        ...prev,
        currentStreak: nextCurrent,
        bestStreak: Math.max(prev.bestStreak, nextCurrent),
        totalWins: prev.totalWins + delta,
      };
      winStreakRef.current = next;
      return next;
    });
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playCrateUnlock();
  }, []);

  const grantAllTrophyRewards = useCallback(() => {
    const trophyCosmeticIds = COSMETIC_CATALOG.filter(
      (c) => !c.leagueOnly && (c.trophyRoadOnly || c.id === 'trail_streak_fire')
    ).map((c) => c.id);
    const trophyNameColorIds = NAME_COLOR_CATALOG.filter(
      (n) => !n.leagueOnly && n.trophyRoadOnly
    ).map((n) => n.id);
    const trophyProfileIds = PROFILE_ITEMS.filter(
      (p) => p.unlockSource === 'trophy_road' || p.unlockSource === 'streak'
    ).map((p) => p.id);

    const nextUnlocked = Array.from(
      new Set([...unlockedIdsRef.current, ...trophyCosmeticIds])
    ).sort();
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);

    const nextColors = Array.from(
      new Set([...unlockedNameColorsRef.current, ...trophyNameColorIds])
    ).sort();
    unlockedNameColorsRef.current = nextColors;
    setUnlockedNameColors(nextColors);

    const nextProfileIds = Array.from(
      new Set([...unlockedProfileIdsRef.current, ...trophyProfileIds])
    ).sort();
    unlockedProfileIdsRef.current = nextProfileIds;
    setUnlockedProfileIds(nextProfileIds);

    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playAchievementUnlock();
  }, []);

  const grantAllRedCrateItems = useCallback(() => {
    const redIds = COSMETIC_CATALOG.filter(
      (c) => c.redCrateOnly && !c.leagueOnly
    ).map((c) => c.id);
    const nextUnlocked = Array.from(new Set([...unlockedIdsRef.current, ...redIds])).sort();
    unlockedIdsRef.current = nextUnlocked;
    setUnlockedIds(nextUnlocked);
    profileUpdatedAtMsRef.current = Date.now();
    soundEngine.playRareDropCelebration();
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

      if (!creator) {
        setIsCreatorPanelOpen(false);
        setGodMode(false);
        setSpeedMultiplier(1);
      } else {
        setBanStatus({ banned: false });
        if (!unsubBanned) {
          unsubBanned = subscribeBannedLists(setBannedIps, setBannedUids);
        }
      }

      // Fetch cloud progress & leaderboard entries IMMEDIATELY in parallel with client IP lookup
      // so slow/blocked ipify requests on mobile WebViews/APKs never delay or stall account sync!
      const ipPromise = clientIpRef.current
        ? Promise.resolve(clientIpRef.current)
        : fetchClientIp();

      const [ipRes, existingSelfRes, existingSelfLeveledRes, cloudRes] = await Promise.allSettled([
        ipPromise,
        fetchSelfLeaderboardEntry(nextUser.uid),
        fetchSelfLeveledLeaderboardEntry(nextUser.uid),
        fetchCloudUserProgress(nextUser.uid),
      ]);
      if (epoch !== authEpoch) return;

      const ip =
        ipRes.status === 'fulfilled'
          ? ipRes.value
          : { ipRaw: 'unknown', ipKey: 'unknown_ip' };
      clientIpRef.current = ip;

      if (!creator) {
        const banResult = await checkIfBanned(ip.ipKey, nextUser.uid);
        if (epoch !== authEpoch) return;
        if (banResult.banned) {
          setBanStatus(banResult);
          return;
        }
      }

      // Record player IP privately for creator moderation
      saveUserPrivateIp(nextUser.uid, ip.ipKey, ip.ipRaw).catch(() => {});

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

      let needsImmediateCloudPush = false;
      const applied = applyMergedCloudSnapshot(cloud, nextUser, {
        existingSelf,
        existingSelfLeveled,
        isSwitchingRegisteredAccount,
        isNewDeviceForAccount,
      });
      const mergedScores = applied.mergedScores;
      needsImmediateCloudPush = applied.needsImmediateCloudPush;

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
        needsImmediateCloudPush = true;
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
        needsImmediateCloudPush = true;
      }

      flushAllLocalSaveSnapshots({
        profile: buildCurrentSavedProfile(),
        highScores: mergedScores,
        dailyQuests: dailyQuestsStateRef.current,
        savedCharacters: savedCharactersRef.current,
      });

      if (needsImmediateCloudPush) {
        markProfileDirtyUid(nextUser.uid);
      }

      justHydratedSkipEchoRef.current = nextUser.uid;
      cloudHydratedUidRef.current = nextUser.uid;
      setCloudHydratedUid(nextUser.uid);

      if (needsImmediateCloudPush) {
        lastCloudWriteStartedAtRef.current = Date.now();
        activeCloudWriteCountRef.current += 1;
        setCloudSyncStatus('syncing');
        saveCloudUserProgress(nextUser.uid, buildCloudProgressPayload(mergedScores))
          .then(() => {
            if (lastSavedMutationAtRef.current === 0) {
              markProfileDirtyUid(null);
            }
            const now = Date.now();
            const serverAwareTs = Math.max(now + serverOffsetMsRef.current + 3000, now + 3000);
            setLastSyncedCloudUpdatedAtMs(nextUser.uid, serverAwareTs);
            setLastCloudSyncedAtMs(now);
            setLastLocalSavedAtMs(now);
            setCloudSyncStatus('synced');
            setCloudSyncErrorMsg(null);
          })
          .catch(() => {
            markProfileDirtyUid(nextUser.uid);
            setCloudSyncStatus('error');
            setCloudSyncErrorMsg('Bulut eşitleme bekletildi — Ayarlar > Şimdi Kaydet dene.');
          })
          .finally(() => {
            activeCloudWriteCountRef.current = Math.max(0, activeCloudWriteCountRef.current - 1);
          });
      }

      const bestLocal = Math.max(mergedScores.easy, mergedScores.classic, mergedScores.turbo);
      const nextUnlockedLvl = unlockedLevelRef.current;
      const nextCompletedLvls = completedLevelsRef.current;
      const nextBestLvlScore = bestLevelScoreRef.current;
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
        cleanupDuplicateLeaderboardEntries(nextUser)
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
  }, [applyMergedCloudSnapshot, buildCloudProgressPayload, buildCurrentSavedProfile, grantCreatorEverything]);

  // Auto-open Daily Login Rewards calendar once on launch when today's reward is claimable
  useEffect(() => {
    if (dailyAutoPopupCheckedRef.current) return;
    if (gameState !== 'TITLE_MENU') return;
    if (banStatus.banned) return;
    if (isAuthModalOpen || isGuestNameModalOpen) return;
    if (user && !user.isGuest && cloudHydratedUid !== user.uid) return;

    const timer = window.setTimeout(() => {
      if (dailyAutoPopupCheckedRef.current) return;
      dailyAutoPopupCheckedRef.current = true;
      const todayKey = getTodayDateKey();
      if (canClaimDailyLoginToday(dailyLoginRef.current, todayKey)) {
        setIsDailyLoginOpen(true);
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [
    banStatus.banned,
    cloudHydratedUid,
    gameState,
    isAuthModalOpen,
    isGuestNameModalOpen,
    user,
  ]);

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

  // Subscribe to incoming P2P Player Gifts (crates & peanuts)
  useEffect(() => {
    if (!user?.uid) {
      setIncomingGifts([]);
      return;
    }
    const unsubGifts = subscribeIncomingPlayerGifts(
      user.uid,
      (gifts) => setIncomingGifts(gifts),
      () => {}
    );
    return () => unsubGifts();
  }, [user?.uid]);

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
        color = useSpark
          ? trailItem.accentColor || '#7DD3FC'
          : i % 2 === 0
            ? trailItem.previewColor || '#FACC15'
            : trailItem.accentColor || '#FEF08A';
        type = useSpark ? 'spark' : 'ring';
        glyph = useSpark ? undefined : 'golden_ring';
      } else if (trailItem.shape === 'black_eclipse') {
        const useSpark = i % 3 === 2;
        color = useSpark ? trailItem.accentColor || '#F43F5E' : trailItem.previewColor || '#A855F7';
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

    const nextIds = Array.from(currentSet).slice(0, 120).sort();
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
      se_league_platinum: ['#2DD4BF', '#99F6E4', '#E0F2FE'],
      se_league_diamond: ['#38BDF8', '#E0F2FE', '#FFFFFF'],
      se_league_legend: ['#F43F5E', '#FACC15', '#FB7185'],
      se_trophy_royal: ['#FACC15', '#FDE047', '#FB923C', '#FFFFFF'],
      se_trophy_galaxy: ['#C084FC', '#FACC15', '#38BDF8'],
      se_shop_sakura: ['#F472B6', '#FBCFE8', '#FFFFFF'],
      se_shop_neon_prism: ['#22D3EE', '#F43F5E', '#A855F7', '#FACC15'],
      se_shop_black_hole: ['#A855F7', '#38BDF8', '#1E1B4B'],
    };
    const colors = paletteMap[effectId] || ['#FACC15', '#FFFFFF'];
    const highImpact =
      effectId === 'se_bp_prem_35' ||
      effectId === 'se_trophy_royal' ||
      effectId === 'se_league_legend' ||
      effectId === 'se_trophy_galaxy' ||
      effectId === 'se_shop_black_hole';
    const count = highImpact
      ? 14
      : effectId.startsWith('se_bp_prem') ||
          effectId.startsWith('se_league_') ||
          effectId === 'se_shop_neon_prism'
        ? 10
        : 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const spd = 60 + Math.random() * 110;
      particlesRef.current.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        size: highImpact ? 5 : 3.5,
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

  const spawnEntryEffect = useCallback(
    (x: number, y: number, overrideId?: string, driftSpeedOverride?: number) => {
      const entryId = overrideId || profileCustomizationRef.current.entryAnimId || 'ea_none';
      const duration =
        entryId === 'ea_bp_prem_47' ||
        entryId === 'ea_trophy_legend' ||
        entryId === 'ea_league_legend' ||
        entryId === 'ea_trophy_eternal'
          ? 1.42
          : entryId === 'ea_bp_prem_30' ||
              entryId === 'ea_plasma_thunder' ||
              entryId === 'ea_league_diamond' ||
              entryId === 'ea_league_master' ||
              entryId === 'ea_shop_cosmic_rift' ||
              entryId === 'ea_shop_crimson_inferno'
            ? 1.24
            : entryId === 'ea_none'
              ? 0.62
              : 1.12;

      entryFxRef.current = {
        id: entryId,
        originX: x,
        originY: y,
        elapsed: 0,
        duration,
        driftSpeed: driftSpeedOverride ?? 128,
      };
      soundEngine.playEntryAnimation(entryId);

      if (entryId === 'ea_none') {
        for (let i = 0; i < 8; i++) {
          const spread = (i - 3.5) * 0.22;
          particlesRef.current.push({
            x: x - 12,
            y: y + (Math.random() - 0.5) * 26,
            vx: -Math.cos(spread) * (130 + Math.random() * 90),
            vy: Math.sin(spread) * 65,
            size: 2.8 + Math.random() * 1.8,
            life: 0.42,
            maxLife: 0.42,
            color: i % 2 === 0 ? '#E0F2FE' : '#7DD3FC',
            type: 'puff',
          });
        }
        return;
      }

      const palette =
        entryId === 'ea_bp_prem_15'
          ? ['#22D3EE', '#A855F7', '#E0F2FE']
          : entryId === 'ea_bp_prem_30'
            ? ['#FACC15', '#F97316', '#FEF08A', '#FFFFFF']
            : entryId === 'ea_plasma_thunder'
              ? ['#38BDF8', '#E0F2FE', '#FDE047']
              : entryId === 'ea_cloud_burst'
                ? ['#FACC15', '#34D399', '#FEF9C3']
                : entryId === 'ea_league_diamond'
                  ? ['#38BDF8', '#818CF8', '#E0F2FE', '#FFFFFF']
                  : entryId === 'ea_league_master'
                    ? ['#A855F7', '#FACC15', '#E9D5FF']
                    : entryId === 'ea_league_legend'
                      ? ['#F43F5E', '#FDE047', '#FB7185', '#FFFFFF']
                      : entryId === 'ea_trophy_legend' || entryId === 'ea_trophy_eternal'
                        ? ['#FACC15', '#22D3EE', '#F43F5E', '#FEF08A']
                        : entryId === 'ea_shop_sakura_wind'
                          ? ['#F472B6', '#FBCFE8', '#FFFFFF']
                          : entryId === 'ea_shop_crimson_inferno'
                            ? ['#EF4444', '#F97316', '#FACC15']
                            : entryId === 'ea_shop_cosmic_rift'
                              ? ['#A855F7', '#22D3EE', '#EC4899']
                              : ['#F43F5E', '#38BDF8', '#FACC15', '#A855F7'];

      const count =
        entryId === 'ea_bp_prem_47' ||
        entryId === 'ea_trophy_legend' ||
        entryId === 'ea_league_legend' ||
        entryId === 'ea_trophy_eternal'
          ? 28
          : entryId === 'ea_bp_prem_30' ||
              entryId === 'ea_league_diamond' ||
              entryId === 'ea_league_master' ||
              entryId === 'ea_shop_cosmic_rift'
            ? 24
            : 20;

      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
        const spd = 125 + Math.random() * 175;
        const glyph: Particle['glyph'] =
          entryId === 'ea_bp_prem_15' && i % 4 === 0
            ? 'binary'
            : (entryId === 'ea_plasma_thunder' ||
                  entryId === 'ea_bp_prem_30' ||
                  entryId === 'ea_shop_crimson_inferno') &&
                i % 5 === 0
              ? 'lightning_bolt'
              : (entryId === 'ea_bp_prem_47' ||
                    entryId === 'ea_trophy_legend' ||
                    entryId === 'ea_league_legend' ||
                    entryId === 'ea_trophy_eternal' ||
                    entryId === 'ea_league_master') &&
                  i % 4 === 0
                ? 'golden_ring'
                : entryId === 'ea_shop_sakura_wind' && i % 3 === 0
                  ? 'butterfly'
                  : undefined;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: glyph ? 5 + Math.random() * 2.4 : 3.5 + Math.random() * 3.2,
          life: 0.78 + Math.random() * 0.25,
          maxLife: 1.03,
          color: palette[i % palette.length],
          type: !glyph && i % 4 === 0 ? 'ring' : 'spark',
          glyph,
        });
      }
    },
    []
  );

  const spawnWinEffect = useCallback(
    (x: number, y: number) => {
      const winId = profileCustomizationRef.current.winAnimId || 'wa_default';
      spawnLevelCompleteFireworks(x, y);
      if (winId === 'wa_default') return;
      const colors =
        winId === 'wa_bp_prem_39' || winId === 'wa_trophy_eternal'
          ? ['#F43F5E', '#22D3EE', '#FDE047', '#A855F7', '#34D399']
          : winId === 'wa_league_legend'
            ? ['#F43F5E', '#FDE047', '#FB7185', '#FFFFFF']
            : winId === 'wa_shop_sakura_rain'
              ? ['#F472B6', '#FBCFE8', '#FFFFFF']
              : winId === 'wa_shop_cyber_laser'
                ? ['#22D3EE', '#EC4899', '#A855F7']
                : winId === 'wa_league_diamond' || winId === 'wa_trophy_royal'
                  ? ['#38BDF8', '#FACC15', '#E0F2FE']
                  : ['#FACC15', '#EC4899', '#FDE047', '#FFFFFF'];
      const extraCount =
        winId === 'wa_bp_prem_39' ||
        winId === 'wa_league_legend' ||
        winId === 'wa_trophy_eternal' ||
        winId === 'wa_shop_cyber_laser'
          ? 32
          : 22;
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
      const winLabelMap: Record<string, string> = {
        wa_bp_prem_39: 'SÜPERNOVA ZAFERİ!',
        wa_league_legend: 'EFSANE ŞAMPİYON ZAFERİ!',
        wa_league_diamond: 'ELMAS ZAFER YAĞMURU!',
        wa_trophy_royal: 'KRALİYET KUPA ZAFERİ!',
        wa_trophy_eternal: '1000. BASAMAK EFSANE ZAFERİ!',
        wa_shop_sakura_rain: 'SAKURA ÇİÇEK YAĞMURU!',
        wa_shop_cyber_laser: 'SİBER LAZER ŞÖLENİ!',
      };
      floatingTextsRef.current.push({
        x: WORLD_WIDTH * 0.5,
        y: 88,
        text: winLabelMap[winId] || 'ALTIN KONFETİ ŞÖLENİ!',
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
        spawnEntryEffect(el.x, el.y, undefined, 26);
      } else {
        spawnWinEffect(el.x, el.y);
        soundEngine.playLevelComplete(true);
      }
    },
    [spawnEntryEffect, spawnScoreEffect, spawnWinEffect]
  );

  const pushCelebration = useCallback((item: ProgressionCelebrationItem) => {
    setCelebrationQueue((prev) => [...prev, item].slice(-6));
  }, []);

  const dismissCurrentCelebration = useCallback(() => {
    setCelebrationQueue((prev) => prev.slice(1));
  }, []);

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
        const milestone = PLAYER_LEVEL_MILESTONE_REWARDS.filter(
          (m) => m.level > prevLevel && m.level <= nextLevel
        ).pop();
        pushCelebration({
          id: `lvl_${nextLevel}_${Date.now()}`,
          kind: 'player_level_up',
          title: 'Seviye Atladın!',
          subtitle: 'Oyuncu Seviyesi',
          fromLabel: `Sv.${prevLevel}`,
          toLabel: `Sv.${nextLevel}`,
          accentColor: '#38BDF8',
          rewardText: milestone ? milestone.label : null,
          detailText: milestone
            ? 'Ödülünü Profil > Seviye Ödülleri bölümünden alabilirsin!'
            : 'Oynadıkça yeni çerçeveler, unvanlar ve fıstıklar açılır!',
        });
      }
    },
    [pushCelebration]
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

      const nextIds = Array.from(currentSet).slice(0, 120).sort();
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

  const advanceSecretQuests = useCallback(
    (updates: Array<{ id: string; mode: 'set' | 'add'; value: number }>) => {
      if (updates.length === 0) return;
      setSecretQuests((prev) => {
        const nextProgress = { ...prev.progress };
        let changed = false;
        let completedQuestTitle: string | null = null;
        for (const u of updates) {
          const def = SECRET_QUEST_BY_ID[u.id];
          if (!def) continue;
          const oldVal = nextProgress[u.id] || 0;
          const rawNext = u.mode === 'add' ? oldVal + u.value : Math.max(oldVal, u.value);
          const nextVal = Math.min(def.target, Math.max(0, Math.floor(rawNext)));
          if (nextVal !== oldVal) {
            nextProgress[u.id] = nextVal;
            changed = true;
            if (oldVal < def.target && nextVal >= def.target) {
              completedQuestTitle = def.exactTitle;
            }
          }
        }
        if (!changed) return prev;
        const nextState: SecretQuestProgressState = {
          progress: nextProgress,
          claimedIds: prev.claimedIds,
        };
        secretQuestsRef.current = nextState;
        if (completedQuestTitle) {
          soundEngine.playAchievementUnlock();
          showBanner(
            `GİZLİ ŞİFRE ÇÖZÜLDÜ: ${completedQuestTitle}! Gizli Mahzen'den ödülünü al!`,
            4000
          );
        }
        return nextState;
      });
    },
    [showBanner]
  );

  const handleClaimSecretQuest = useCallback(
    (questId: string) => {
      const def = SECRET_QUEST_BY_ID[questId];
      if (!def) return;
      const curState = secretQuestsRef.current;
      const curVal = curState.progress[questId] || 0;
      if (curVal < def.target || curState.claimedIds.includes(questId)) return;

      const nextSecret: SecretQuestProgressState = {
        progress: curState.progress,
        claimedIds: Array.from(new Set([...curState.claimedIds, questId])).sort(),
      };
      secretQuestsRef.current = nextSecret;
      setSecretQuests(nextSecret);

      const nextUnlocked = Array.from(
        new Set([...unlockedIdsRef.current, ...def.rewardCosmeticIds])
      ).sort();
      unlockedIdsRef.current = nextUnlocked;
      setUnlockedIds(nextUnlocked);

      setPeanutBank((prev) => {
        const next = prev + def.rewardPeanuts;
        peanutBankRef.current = next;
        return next;
      });
      grantBattlePassXp(def.rewardPassXp);

      const costumeReward = def.rewardCosmeticIds
        .map((cid) => COSMETIC_BY_ID[cid])
        .find((c) => c && c.category === 'suit');
      if (costumeReward) {
        setRareExplosionIsTest(false);
        setRareExplosionItem(costumeReward);
      } else {
        soundEngine.playAchievementUnlock();
      }
      const rewardLabel = def.rewardCosmeticIds
        .map((cid) => COSMETIC_BY_ID[cid]?.name)
        .filter(Boolean)
        .join(' & ');
      showBanner(
        `Gizli Ödül Açıldı: ${rewardLabel}! (+${def.rewardPeanuts}F & +${def.rewardPassXp} Pass XP)`,
        3800
      );
    },
    [grantBattlePassXp, showBanner]
  );

  const handleClaimDailyLogin = useCallback(() => {
    const todayKey = getTodayDateKey();
    const { nextState, reward } = claimDailyLoginReward(dailyLoginRef.current, todayKey);
    if (!reward) return;

    dailyLoginRef.current = nextState;
    setDailyLogin(nextState);

    setPeanutBank((prev) => {
      const next = prev + reward.peanuts;
      peanutBankRef.current = next;
      return next;
    });
    grantBattlePassXp(reward.passXp);
    if (reward.crateTier) {
      const tier = reward.crateTier;
      const qty = reward.crateQty || 1;
      setCrateInventory((prev) => {
        const next = {
          ...prev,
          [tier]: Math.min(9999, (prev[tier] || 0) + qty),
        };
        crateInventoryRef.current = next;
        return next;
      });
    }
    soundEngine.playAchievementUnlock();
    showBanner(
      `${reward.day}. Gün Ödülü Alındı! +${reward.peanuts} Fıstık & +${reward.passXp} Pass XP${
        reward.crateTier ? ` + ${CRATE_TIER_CONFIGS[reward.crateTier].name}` : ''
      }!`,
      4000
    );
  }, [grantBattlePassXp, showBanner]);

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

  const grantLeagueRewardItem = useCallback((reward: LeagueRewardGrant) => {
    if (reward.type === 'peanuts' && reward.amount) {
      setPeanutBank((prev) => {
        const next = prev + reward.amount!;
        peanutBankRef.current = next;
        return next;
      });
    } else if (reward.type === 'crate' && reward.crateTier) {
      const tier = reward.crateTier;
      const qty = reward.amount || 1;
      setCrateInventory((prev) => {
        const next = {
          ...prev,
          [tier]: Math.min(9999, (prev[tier] || 0) + qty),
        };
        crateInventoryRef.current = next;
        return next;
      });
    } else if (reward.type === 'cosmetic' && reward.itemId) {
      const id = reward.itemId;
      setUnlockedIds((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id].sort();
        unlockedIdsRef.current = next;
        return next;
      });
    } else if (reward.type === 'profile_item' && reward.itemId && PROFILE_ITEM_BY_ID[reward.itemId]) {
      const id = reward.itemId;
      setUnlockedProfileIds((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id].sort();
        unlockedProfileIdsRef.current = next;
        return next;
      });
    } else if (reward.type === 'name_color' && reward.itemId) {
      const id = reward.itemId;
      setUnlockedNameColors((prev) => {
        const next = prev.includes(id) ? prev : [...prev, id].sort();
        unlockedNameColorsRef.current = next;
        return next;
      });
    }
  }, []);

  const handleClaimLeagueTier = useCallback(
    (tierId: LeagueTierId) => {
      const tierDef = LEAGUE_TIER_BY_ID[tierId];
      if (!tierDef) return;
      const cur = seasonLeagueRef.current;
      const highestOrder = LEAGUE_TIER_BY_ID[cur.highestLeagueReached]?.order ?? 0;
      if (tierDef.order > highestOrder || cur.claimedTiers.includes(tierId)) return;

      for (const r of tierDef.rewards) {
        grantLeagueRewardItem(r);
      }
      setSeasonLeague((prev) => {
        const next: SeasonLeagueState = {
          ...prev,
          claimedTiers: Array.from(new Set([...prev.claimedTiers, tierId])),
        };
        seasonLeagueRef.current = next;
        return next;
      });
      soundEngine.playAchievementUnlock();
      showBanner(`${tierDef.name} Ödülleri Alındı!`, 3000);
    },
    [grantLeagueRewardItem, showBanner]
  );

  const handleClaimAllLeagueTiers = useCallback(() => {
    const cur = seasonLeagueRef.current;
    const highestOrder = LEAGUE_TIER_BY_ID[cur.highestLeagueReached]?.order ?? 0;
    const claimedSet = new Set(cur.claimedTiers);
    let count = 0;

    for (const tier of LEAGUE_TIERS) {
      if (tier.order <= highestOrder && !claimedSet.has(tier.id)) {
        claimedSet.add(tier.id);
        for (const r of tier.rewards) {
          grantLeagueRewardItem(r);
        }
        count += 1;
      }
    }
    if (count === 0) return;

    setSeasonLeague((prev) => {
      const next: SeasonLeagueState = {
        ...prev,
        claimedTiers: Array.from(claimedSet),
      };
      seasonLeagueRef.current = next;
      return next;
    });
    soundEngine.playAchievementUnlock();
    showBanner(`${count} Sezon Ligi Ödül Paketi Alındı!`, 3200);
  }, [grantLeagueRewardItem, showBanner]);

  const handleClaimStreakMilestone = useCallback(
    (targetStreak: number) => {
      const m = STREAK_MILESTONES.find((item) => item.targetStreak === targetStreak);
      if (!m) return;
      const cur = winStreakRef.current;
      if (cur.bestStreak < targetStreak || cur.claimedMilestones.includes(targetStreak)) return;

      if (m.peanuts > 0) {
        setPeanutBank((prev) => {
          const next = prev + m.peanuts;
          peanutBankRef.current = next;
          return next;
        });
      }
      if (m.crateTier) {
        const tier = m.crateTier;
        const qty = m.crateCount || 1;
        setCrateInventory((prev) => {
          const next = { ...prev, [tier]: Math.min(9999, (prev[tier] || 0) + qty) };
          crateInventoryRef.current = next;
          return next;
        });
      }
      if (m.cosmeticId) {
        const cid = m.cosmeticId;
        setUnlockedIds((prev) => {
          const next = prev.includes(cid) ? prev : [...prev, cid].sort();
          unlockedIdsRef.current = next;
          return next;
        });
      }
      if (m.profileItemId && PROFILE_ITEM_BY_ID[m.profileItemId]) {
        const pid = m.profileItemId;
        setUnlockedProfileIds((prev) => {
          const next = prev.includes(pid) ? prev : [...prev, pid].sort();
          unlockedProfileIdsRef.current = next;
          return next;
        });
      }

      setWinStreak((prev) => {
        const next: WinStreakState = {
          ...prev,
          claimedMilestones: Array.from(new Set([...prev.claimedMilestones, targetStreak])).sort(
            (a, b) => a - b
          ),
        };
        winStreakRef.current = next;
        return next;
      });
      soundEngine.playAchievementUnlock();
      showBanner(`${m.targetStreak} Seri Rekor Ödülü: ${m.label}!`, 3000);
    },
    [showBanner]
  );

  const handleClaimAllStreakMilestones = useCallback(() => {
    const cur = winStreakRef.current;
    const claimedSet = new Set(cur.claimedMilestones);
    let count = 0;

    let totalPeanuts = 0;
    const crateAdds: Partial<CrateInventoryState> = {};
    const cosmeticAdds: string[] = [];
    const profileAdds: string[] = [];

    for (const m of STREAK_MILESTONES) {
      if (cur.bestStreak >= m.targetStreak && !claimedSet.has(m.targetStreak)) {
        claimedSet.add(m.targetStreak);
        totalPeanuts += m.peanuts;
        if (m.crateTier) {
          crateAdds[m.crateTier] = (crateAdds[m.crateTier] || 0) + (m.crateCount || 1);
        }
        if (m.cosmeticId) cosmeticAdds.push(m.cosmeticId);
        if (m.profileItemId && PROFILE_ITEM_BY_ID[m.profileItemId]) {
          profileAdds.push(m.profileItemId);
        }
        count += 1;
      }
    }
    if (count === 0) return;

    if (totalPeanuts > 0) {
      setPeanutBank((prev) => {
        const next = prev + totalPeanuts;
        peanutBankRef.current = next;
        return next;
      });
    }
    if (Object.keys(crateAdds).length > 0) {
      setCrateInventory((prev) => {
        const next = { ...prev };
        (Object.entries(crateAdds) as [CrateTier, number][]).forEach(([tier, qty]) => {
          next[tier] = Math.min(9999, (next[tier] || 0) + qty);
        });
        crateInventoryRef.current = next;
        return next;
      });
    }
    if (cosmeticAdds.length > 0) {
      setUnlockedIds((prev) => {
        const next = Array.from(new Set([...prev, ...cosmeticAdds])).sort();
        unlockedIdsRef.current = next;
        return next;
      });
    }
    if (profileAdds.length > 0) {
      setUnlockedProfileIds((prev) => {
        const next = Array.from(new Set([...prev, ...profileAdds])).sort();
        unlockedProfileIdsRef.current = next;
        return next;
      });
    }
    setWinStreak((prev) => {
      const next: WinStreakState = {
        ...prev,
        claimedMilestones: Array.from(claimedSet).sort((a, b) => a - b),
      };
      winStreakRef.current = next;
      return next;
    });
    soundEngine.playAchievementUnlock();
    showBanner(`${count} Seri Rekor Ödülü Toplandı!`, 3200);
  }, [showBanner]);

  const grantTrophyNodeReward = useCallback(
    (nodeNum: number) => {
      const node = TROPHY_ROAD_NODE_BY_ID[nodeNum];
      if (!node) return;
      if (node.kind === 'peanuts' && node.amount) {
        setPeanutBank((prev) => {
          const next = prev + node.amount!;
          peanutBankRef.current = next;
          return next;
        });
      } else if (node.kind === 'crate' && node.crateTier) {
        const tier = node.crateTier;
        const qty = node.amount || 1;
        setCrateInventory((prev) => {
          const next = { ...prev, [tier]: Math.min(9999, (prev[tier] || 0) + qty) };
          crateInventoryRef.current = next;
          return next;
        });
      } else if (node.kind === 'shield' && node.amount) {
        setUpgrades((prev) => {
          const next = {
            ...prev,
            shieldCount: Math.min(99, (prev.shieldCount || 0) + node.amount!),
          };
          upgradesRef.current = next;
          return next;
        });
      } else if (node.kind === 'player_xp' && node.amount) {
        grantPlayerXp(node.amount);
      } else if (node.kind === 'cosmetic' && node.itemId) {
        const id = node.itemId;
        setUnlockedIds((prev) => {
          const next = prev.includes(id) ? prev : [...prev, id].sort();
          unlockedIdsRef.current = next;
          return next;
        });
      } else if (node.kind === 'profile_item' && node.itemId && PROFILE_ITEM_BY_ID[node.itemId]) {
        const id = node.itemId;
        setUnlockedProfileIds((prev) => {
          const next = prev.includes(id) ? prev : [...prev, id].sort();
          unlockedProfileIdsRef.current = next;
          return next;
        });
      } else if (node.kind === 'name_color' && node.itemId) {
        const id = node.itemId;
        setUnlockedNameColors((prev) => {
          const next = prev.includes(id) ? prev : [...prev, id].sort();
          unlockedNameColorsRef.current = next;
          return next;
        });
      }
    },
    [grantPlayerXp]
  );

  const handleClaimTrophyNode = useCallback(
    (nodeNumber: number) => {
      const node = TROPHY_ROAD_NODE_BY_ID[nodeNumber];
      if (!node) return;
      const cur = trophyRoadRef.current;
      if (cur.trophies < node.requiredTrophies || cur.claimedNodes.includes(nodeNumber)) return;

      grantTrophyNodeReward(nodeNumber);
      setTrophyRoad((prev) => {
        const next: TrophyRoadState = {
          ...prev,
          claimedNodes: Array.from(new Set([...prev.claimedNodes, nodeNumber])).sort(
            (a, b) => a - b
          ),
        };
        trophyRoadRef.current = next;
        return next;
      });
      soundEngine.playCrateUnlock();
      showBanner(`Kupa Yolu #${nodeNumber} Alındı: ${node.label}!`, 2800);
    },
    [grantTrophyNodeReward, showBanner]
  );

  const handleClaimAllTrophyNodes = useCallback(() => {
    const cur = trophyRoadRef.current;
    const claimedSet = new Set(cur.claimedNodes);
    let count = 0;

    let totalPeanuts = 0;
    let totalXp = 0;
    let totalShields = 0;
    const crateAdds: Partial<CrateInventoryState> = {};
    const cosmeticAdds: string[] = [];
    const profileAdds: string[] = [];
    const colorAdds: string[] = [];

    for (const node of TROPHY_ROAD_NODES) {
      if (cur.trophies >= node.requiredTrophies && !claimedSet.has(node.node)) {
        claimedSet.add(node.node);
        count += 1;
        if (node.kind === 'peanuts' && node.amount) totalPeanuts += node.amount;
        else if (node.kind === 'player_xp' && node.amount) totalXp += node.amount;
        else if (node.kind === 'shield' && node.amount) totalShields += node.amount;
        else if (node.kind === 'crate' && node.crateTier) {
          crateAdds[node.crateTier] = (crateAdds[node.crateTier] || 0) + (node.amount || 1);
        } else if (node.kind === 'cosmetic' && node.itemId) cosmeticAdds.push(node.itemId);
        else if (node.kind === 'profile_item' && node.itemId && PROFILE_ITEM_BY_ID[node.itemId]) {
          profileAdds.push(node.itemId);
        } else if (node.kind === 'name_color' && node.itemId) colorAdds.push(node.itemId);
      }
    }
    if (count === 0) return;

    if (totalPeanuts > 0) {
      setPeanutBank((prev) => {
        const next = prev + totalPeanuts;
        peanutBankRef.current = next;
        return next;
      });
    }
    if (totalXp > 0) {
      grantPlayerXp(totalXp);
    }
    if (totalShields > 0) {
      setUpgrades((prev) => {
        const next = { ...prev, shieldCount: Math.min(99, (prev.shieldCount || 0) + totalShields) };
        upgradesRef.current = next;
        return next;
      });
    }
    if (Object.keys(crateAdds).length > 0) {
      setCrateInventory((prev) => {
        const next = { ...prev };
        (Object.entries(crateAdds) as [CrateTier, number][]).forEach(([tier, qty]) => {
          next[tier] = Math.min(9999, (next[tier] || 0) + qty);
        });
        crateInventoryRef.current = next;
        return next;
      });
    }
    if (cosmeticAdds.length > 0) {
      setUnlockedIds((prev) => {
        const next = Array.from(new Set([...prev, ...cosmeticAdds])).sort();
        unlockedIdsRef.current = next;
        return next;
      });
    }
    if (profileAdds.length > 0) {
      setUnlockedProfileIds((prev) => {
        const next = Array.from(new Set([...prev, ...profileAdds])).sort();
        unlockedProfileIdsRef.current = next;
        return next;
      });
    }
    if (colorAdds.length > 0) {
      setUnlockedNameColors((prev) => {
        const next = Array.from(new Set([...prev, ...colorAdds])).sort();
        unlockedNameColorsRef.current = next;
        return next;
      });
    }

    setTrophyRoad((prev) => {
      const next: TrophyRoadState = {
        ...prev,
        claimedNodes: Array.from(claimedSet).sort((a, b) => a - b),
      };
      trophyRoadRef.current = next;
      return next;
    });
    soundEngine.playAchievementUnlock();
    showBanner(`${count} Kupa Yolu Ödülü Toplandı!`, 3200);
  }, [grantPlayerXp, showBanner]);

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

  const handleCraftUpgrade = useCallback(
    (
      consumedIds: string[],
      targetRarity: Rarity
    ): {
      ok: boolean;
      craftedItem?: CosmeticItem;
      bonusPeanuts?: number;
      bonusCrate?: CrateTier;
      message: string;
    } => {
      const uniqueIds = Array.from(new Set(consumedIds));
      if (uniqueIds.length !== 3) {
        return { ok: false, message: 'Tam 3 farklı eşya seçmelisin!' };
      }
      const unlockedSet = new Set(unlockedIdsRef.current);
      const equippedSet = new Set([
        ...Object.values(equippedRef.current),
        ...Object.values(leveledEquippedRef.current),
      ]);
      for (const id of uniqueIds) {
        const item = COSMETIC_BY_ID[id];
        if (
          !item ||
          !unlockedSet.has(id) ||
          equippedSet.has(id) ||
          item.secretQuestOnly ||
          item.leagueOnly ||
          item.trophyRoadOnly
        ) {
          return { ok: false, message: 'Seçilen eşyalardan biri birleştirme için uygun değil.' };
        }
      }

      const consumeSet = new Set(uniqueIds);
      const remainingUnlocked = unlockedIdsRef.current.filter((id) => !consumeSet.has(id));
      const remainingSet = new Set(remainingUnlocked);

      const targetCandidates = COSMETIC_CATALOG.filter(
        (item) =>
          item.rarity === targetRarity &&
          !remainingSet.has(item.id) &&
          !item.secretQuestOnly &&
          !item.leagueOnly &&
          !item.trophyRoadOnly &&
          !item.creatorOnly &&
          !(item.cost === 0 && !item.dropOnly && !item.redCrateOnly)
      );

      if (targetCandidates.length > 0) {
        const craftedItem = targetCandidates[Math.floor(Math.random() * targetCandidates.length)];
        const nextUnlocked = Array.from(new Set([...remainingUnlocked, craftedItem.id])).sort();
        unlockedIdsRef.current = nextUnlocked;
        setUnlockedIds(nextUnlocked);
        profileUpdatedAtMsRef.current = Date.now();
        soundEngine.playAchievementUnlock();
        showBanner(`Atölye Başarısı: ${craftedItem.name} üretildi!`, 3000);
        return {
          ok: true,
          craftedItem,
          message: `Harika! ${craftedItem.name} koleksiyonuna eklendi!`,
        };
      }

      // All target rarity items already owned: refund generous bonus peanuts + bonus mythic crate on mythic craft
      unlockedIdsRef.current = remainingUnlocked;
      setUnlockedIds(remainingUnlocked);
      const bonusPeanuts =
        targetRarity === 'mythic'
          ? 350
          : targetRarity === 'legendary'
            ? 220
            : targetRarity === 'epic'
              ? 140
              : 80;
      const bonusCrate: CrateTier | undefined = targetRarity === 'mythic' ? 'mythic' : undefined;

      setPeanutBank((prev) => {
        const next = prev + bonusPeanuts;
        peanutBankRef.current = next;
        return next;
      });
      if (bonusCrate) {
        setCrateInventory((prev) => {
          const next = { ...prev, [bonusCrate]: Math.min(9999, (prev[bonusCrate] || 0) + 1) };
          crateInventoryRef.current = next;
          return next;
        });
      }
      profileUpdatedAtMsRef.current = Date.now();
      soundEngine.playCrateUnlock();
      showBanner(`Bu nadirlikte her şey açık! +${bonusPeanuts} Fıstık bonusu!`, 2800);
      return {
        ok: true,
        bonusPeanuts,
        bonusCrate,
        message: `Bu nadirlikteki tüm eşyalara sahipsin! +${bonusPeanuts} Fıstık${bonusCrate ? ' + 1 Mitik Kasa' : ''} verildi!`,
      };
    },
    [showBanner]
  );

  const handleSendPlayerGift = useCallback(
    async (params: {
      toUid: string;
      toDisplayName: string;
      giftType: 'crate' | 'peanuts';
      crateTier?: CrateTier;
      amount: number;
      message: string;
    }): Promise<{ ok: boolean; message: string }> => {
      const currentUser = userRef.current;
      if (!currentUser) {
        return { ok: false, message: 'Hediye göndermek için önce giriş yapmalısın.' };
      }
      if (!params.toUid || params.toUid === currentUser.uid) {
        return { ok: false, message: 'Geçerli bir alıcı seçmelisin!' };
      }
      if (params.giftType === 'crate') {
        const tier = params.crateTier || 'standard';
        if ((crateInventoryRef.current[tier] || 0) < 1) {
          return { ok: false, message: 'Envanterinde bu kasadan kalmadı.' };
        }
        try {
          await sendPlayerGift({
            fromUser: currentUser,
            fromDisplayName: customDisplayNameRef.current || currentUser.displayName,
            toUid: params.toUid,
            toDisplayName: params.toDisplayName,
            giftType: 'crate',
            crateTier: tier,
            amount: 1,
            message: params.message,
          });
          setCrateInventory((prev) => {
            const next = { ...prev, [tier]: Math.max(0, (prev[tier] || 0) - 1) };
            crateInventoryRef.current = next;
            return next;
          });
          profileUpdatedAtMsRef.current = Date.now();
          soundEngine.playCrateUnlock();
          showBanner(`${params.toDisplayName} oyuncusuna kasa gönderildi!`, 2600);
          return {
            ok: true,
            message: `${CRATE_TIER_CONFIGS[tier].name} başarıyla ${params.toDisplayName} oyuncusuna yollandı!`,
          };
        } catch (err) {
          return {
            ok: false,
            message: err instanceof Error ? err.message : 'Hediye gönderilemedi.',
          };
        }
      }

      const sendAmount = Math.max(10, Math.min(2500, Math.floor(params.amount || 0)));
      if (peanutBankRef.current < sendAmount) {
        return { ok: false, message: 'Yeterli fıstığın yok!' };
      }
      try {
        await sendPlayerGift({
          fromUser: currentUser,
          fromDisplayName: customDisplayNameRef.current || currentUser.displayName,
          toUid: params.toUid,
          toDisplayName: params.toDisplayName,
          giftType: 'peanuts',
          amount: sendAmount,
          message: params.message,
        });
        setPeanutBank((prev) => {
          const next = Math.max(0, prev - sendAmount);
          peanutBankRef.current = next;
          return next;
        });
        profileUpdatedAtMsRef.current = Date.now();
        soundEngine.playPeanut();
        showBanner(`${params.toDisplayName} oyuncusuna ${sendAmount} Fıstık gönderildi!`, 2600);
        return {
          ok: true,
          message: `${sendAmount} Fıstık başarıyla ${params.toDisplayName} oyuncusuna yollandı!`,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Fıstık gönderilemedi.',
        };
      }
    },
    [showBanner]
  );

  const handleClaimPlayerGift = useCallback(
    async (gift: PlayerGiftRecord) => {
      if (gift.status !== 'pending') return;
      await claimPlayerGiftDoc(gift.id);
      if (gift.giftType === 'crate' && gift.crateTier) {
        const tier = gift.crateTier;
        const qty = Math.max(1, gift.amount || 1);
        setCrateInventory((prev) => {
          const next = { ...prev, [tier]: Math.min(9999, (prev[tier] || 0) + qty) };
          crateInventoryRef.current = next;
          return next;
        });
        soundEngine.playAchievementUnlock();
        showBanner(
          `${gift.fromName} hediyesi alındı: +${qty} ${CRATE_TIER_CONFIGS[tier].name}!`,
          3000
        );
      } else {
        const amt = Math.max(1, gift.amount || 10);
        setPeanutBank((prev) => {
          const next = prev + amt;
          peanutBankRef.current = next;
          return next;
        });
        soundEngine.playAchievementUnlock();
        showBanner(`${gift.fromName} hediyesi alındı: +${amt} Fıstık!`, 3000);
      }
      profileUpdatedAtMsRef.current = Date.now();
    },
    [showBanner]
  );

  const handleDeleteClaimedGift = useCallback(async (giftId: string) => {
    await deleteClaimedPlayerGiftDoc(giftId);
  }, []);

  const handleClaimTimeAttackTier = useCallback(
    (targetScore: number) => {
      const tier = TIME_ATTACK_REWARD_TIERS.find((t) => t.targetScore === targetScore);
      if (!tier) return;
      const todayKey = getTodayDateKey();
      const cur = sanitizeDailyArenaState(dailyArenaRef.current, todayKey);
      if (cur.bestTimeAttackScore < targetScore || cur.claimedTimeAttackTiers.includes(targetScore)) {
        return;
      }

      if (tier.rewardPeanuts > 0) {
        setPeanutBank((prev) => {
          const next = prev + tier.rewardPeanuts;
          peanutBankRef.current = next;
          return next;
        });
      }
      if (tier.rewardCrateTier) {
        const cTier = tier.rewardCrateTier;
        setCrateInventory((prev) => {
          const next = { ...prev, [cTier]: Math.min(9999, (prev[cTier] || 0) + 1) };
          crateInventoryRef.current = next;
          return next;
        });
      }
      const nextArena: DailyArenaState = {
        ...cur,
        claimedTimeAttackTiers: [...cur.claimedTimeAttackTiers, targetScore].sort((a, b) => a - b),
      };
      dailyArenaRef.current = nextArena;
      setDailyArena(nextArena);
      soundEngine.playAchievementUnlock();
      showBanner(`${tier.label} Ödülü Alındı! (+${tier.rewardPeanuts}F)`, 2800);
    },
    [showBanner]
  );

  const unlockAndEquipCrateDrop = useCallback(
    (cx: number, cy: number) => {
      const unlockedSet = new Set(unlockedIdsRef.current);
      const tuxedoItem = COSMETIC_BY_ID['suit_tuxedo'];
      const hitTuxedo = Boolean(
        tuxedoItem && !unlockedSet.has(tuxedoItem.id) && Math.random() < 1 / 100000
      );
      // In-flight wooden crates grant only occasional common/rare/epic shop drops (35% roll) so rare/mythic items remain special
      const eligibleWorldItems = COSMETIC_CATALOG.filter(
        (item) =>
          !item.dropOnly &&
          !item.secretQuestOnly &&
          !item.leveledOnly &&
          !item.redCrateOnly &&
          !item.leagueOnly &&
          !item.trophyRoadOnly &&
          !item.creatorOnly &&
          item.category !== 'suit' &&
          item.cost > 0 &&
          (item.rarity === 'common' || item.rarity === 'rare' || item.rarity === 'epic') &&
          !unlockedSet.has(item.id)
      );

      spawnCrateParticles(cx, cy);

      let pickedWorldItem: CosmeticItem | null = null;
      if (!hitTuxedo && eligibleWorldItems.length > 0 && Math.random() < 0.35) {
        const roll = Math.random();
        const wantRarity = roll < 0.65 ? 'common' : roll < 0.93 ? 'rare' : 'epic';
        const bucket = eligibleWorldItems.filter((i) => i.rarity === wantRarity);
        const pool = bucket.length > 0 ? bucket : eligibleWorldItems;
        pickedWorldItem = pool[Math.floor(Math.random() * pool.length)];
      }

      const dropped = hitTuxedo ? tuxedoItem : pickedWorldItem;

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
        setPeanutBank((prev) => prev + 8);
        setPeanutsCollected((prev) => prev + 8);
        showBanner(`Sandıktan +8 Fıstık & +${crateScoreBonus} Skor!`);

        floatingTextsRef.current.push({
          x: cx,
          y: cy - 16,
          text: '+8 Fıstık!',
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
    isHoldingInputRef.current = false;
    pipesRef.current = [];
    thermalBarriersRef.current = [];
    swingRingsRef.current = [];
    stormCloudsRef.current = [];
    countedRingIdsRef.current.clear();
    swingStateRef.current = { activeRingId: null, surgeTimer: 0 };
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
    entryFxRef.current = null;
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
    const isDailyBoss = dailyArenaModeRef.current === 'daily_boss';
    const levelCfg = isLeveled ? getLevelConfig(selectedLevelRef.current) : null;
    const chapterInfo = getChapterInfo(selectedLevelRef.current);
    const isBossStage = Boolean(levelCfg?.isBoss) || isDailyBoss;
    const shieldAllowed = !isLeveled || chapterInfo.shieldUnlocked || isBossStage;
    const freeBossShield = isBossStage;
    freeBossShieldActiveRef.current = freeBossShield;
    const shieldReady = freeBossShield || (shieldAllowed && upgradesRef.current.shieldCount > 0);
    hasActiveShieldRef.current = shieldReady;
    setHasActiveShield(shieldReady);
    timeAttackRemainingRef.current = TIME_ATTACK_DURATION_SEC;
    setTimeAttackRemainingSec(TIME_ATTACK_DURATION_SEC);
    activeWeatherRef.current = 'clear';
    setActiveWeather('clear');
    setDailyArenaVictorySummary(null);
    setScore(0);
    setLevelPipesCleared(0);
    setBossHud(null);
    setLevelRewardSummary(null);
    setNewlyUnlockedAchievements([]);
    setPeanutsCollected(0);
    setRunDrops([]);
    setDropBanner(null);
    setRunCompetitiveSummary(null);
    setIsNewRecord(false);
  }, []);

  const flap = useCallback(() => {
    if (levelClearingRef.current?.active) return;
    const cfg = DIFFICULTY_CONFIGS[activeDifficultyRef.current];
    const bodyCfg = BODY_TYPE_CONFIGS[activeBodyTypeRef.current];
    const el = elephantRef.current;
    const activeStyle: LeveledPlayStyle =
      gameModeRef.current === 'leveled' && dailyArenaModeRef.current === 'none'
        ? leveledPlayStyleRef.current
        : 'classic';

    if (activeStyle === 'gravity_ears') {
      // Paraşüt & Gülle: holding opens parachute ears; initial tap gives gentle air-catch
      el.vy = Math.min(el.vy, -225);
      el.earFlapTimer = 0.34;
      spawnTrailParticles(el.x, el.y, 4, true);
      soundEngine.playFlap();
    } else if (activeStyle === 'trunk_swing') {
      // Hortum Sarkaçı: latch onto closest ahead/nearby SkyAnchorRing immediately if in reach
      if (swingStateRef.current.activeRingId === null) {
        let bestRing: SkyAnchorRing | null = null;
        let bestDist = 345;
        for (const ring of swingRingsRef.current) {
          if (ring.x < el.x - 45 || ring.x > el.x + 315) continue;
          const ry = ring.y + Math.sin(timeRef.current * 2.8 + ring.bobPhase) * 6;
          const dist = Math.hypot(ring.x - el.x, ry - el.y);
          if (dist < bestDist) {
            bestDist = dist;
            bestRing = ring;
          }
        }
        if (bestRing) {
          swingStateRef.current.activeRingId = bestRing.id;
          bestRing.swung = true;
          soundEngine.playFlap();
        } else if (el.vy > 35) {
          el.vy = -215;
          el.earFlapTimer = 0.24;
          spawnTrailParticles(el.x, el.y, 4, true);
          soundEngine.playFlap();
        }
      }
    } else {
      el.vy = cfg.flapVelocity * bodyCfg.flapMult;
      el.earFlapTimer = 0.28;
      spawnTrailParticles(el.x, el.y, 6, true);
      soundEngine.playFlap();
    }

    // Shoot a golden peanut bolt when battling a Boss or Mini-Boss!
    const activeBoss = bossRef.current;
    if (activeBoss && activeBoss.active && !activeBoss.defeated) {
      const nowMs = performance.now();
      if (nowMs - lastFlapShotMsRef.current >= 200) {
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
      dailyArenaModeRef.current = 'none';
      setDailyArenaMode('none');
      setIsShopOpen(false);
      setIsSellOpen(false);
      setIsLeaderboardOpen(false);
      setIsAchievementsOpen(false);
      setIsBattlePassOpen(false);
      setIsCompetitiveOpen(false);
      setIsDailyArenaOpen(false);
      setIsCraftGiftOpen(false);
      setProfileModalMode(null);
      resetWorld();
      const activeStyle: LeveledPlayStyle =
        gameModeRef.current === 'leveled' ? leveledPlayStyleRef.current : 'classic';
      const steadyWeather: DynamicWeatherType =
        activeStyle === 'gravity_ears'
          ? 'gale_thermals'
          : activeStyle === 'trunk_swing'
            ? 'sky_lanterns'
            : pickSteadyWeatherForRun(dynamicWeatherEnabledRef.current, totalGamesPlayedRef.current);
      activeWeatherRef.current = steadyWeather;
      setActiveWeather(steadyWeather);

      if (activeStyle === 'trunk_swing') {
        const levelCfg = getLevelConfig(selectedLevelRef.current);
        if (!levelCfg.isBoss && levelCfg.targetPipes > 0) {
          swingRingsRef.current.push({
            id: nextEntityIdRef.current++,
            x: 350,
            y: 122,
            radius: 22,
            bobPhase: 0,
            swung: false,
          });
          pipeSpawnCountRef.current = 1;
        }
      }

      spawnEntryEffect(elephantRef.current.x, elephantRef.current.y);
      runStartMsRef.current = performance.now();
      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
      if (activeStyle === 'trunk_swing') {
        elephantRef.current.vy = -195;
        soundEngine.playFlap();
      } else if (activeStyle === 'gravity_ears') {
        elephantRef.current.vy = -165;
        soundEngine.playFlap();
      } else {
        flap();
      }
    },
    [flap, resetWorld, spawnEntryEffect]
  );

  const recordCompetitiveRunResult = useCallback(
    (
      scoreVal: number,
      didWin: boolean,
      diff: Difficulty,
      mode: GameMode,
      leveledLvl = 1
    ) => {
      const safeScore = Math.max(0, Math.min(10000, Math.floor(scoreVal || 0)));
      const nowMs = Date.now() + serverOffsetMsRef.current;

      const streakRes = applyRunToWinStreak(winStreakRef.current, didWin, nowMs);
      winStreakRef.current = streakRes.nextState;
      setWinStreak(streakRes.nextState);

      const baseLeague = rolloverSeasonLeagueState(
        seasonLeagueRef.current,
        serverSeasonRef.current.seasonNumber,
        nowMs
      );
      const prevDivLabel = getLeagueDivisionLabel(baseLeague.leaguePoints);
      const lpRes = calculateRunLeaguePointsDelta({
        currentPoints: baseLeague.leaguePoints,
        score: safeScore,
        difficulty: diff,
        gameMode: mode,
        didWin,
        currentStreak: streakRes.previousStreak,
        leveledLevel: leveledLvl,
      });
      const nextTier = getLeagueTierForPoints(lpRes.nextPoints);
      const nextDivLabel = getLeagueDivisionLabel(lpRes.nextPoints);
      const nextLeagueState: SeasonLeagueState = {
        ...baseLeague,
        leaguePoints: lpRes.nextPoints,
        highestLeagueReached: getHigherLeagueTier(baseLeague.highestLeagueReached, nextTier.id),
        peakPoints: Math.max(baseLeague.peakPoints, lpRes.nextPoints),
        matchesPlayed: baseLeague.matchesPlayed + 1,
      };
      seasonLeagueRef.current = nextLeagueState;
      setSeasonLeague(nextLeagueState);

      const trophiesEarned = calculateTrophiesFromRunScore(safeScore);
      const prevTrophies = trophyRoadRef.current.trophies;
      const nextTrophies = Math.min(99999999, prevTrophies + trophiesEarned);
      const nextTrophyState: TrophyRoadState = {
        ...trophyRoadRef.current,
        trophies: nextTrophies,
        highestRunScore: Math.max(trophyRoadRef.current.highestRunScore, safeScore),
      };
      trophyRoadRef.current = nextTrophyState;
      setTrophyRoad(nextTrophyState);

      setRunCompetitiveSummary({
        didWin,
        lpDelta: lpRes.delta,
        newPoints: lpRes.nextPoints,
        tierName: nextTier.shortName,
        tierColor: nextTier.color,
        promotedToName: lpRes.promotedTo ? lpRes.promotedTo.name : null,
        demotedToName: lpRes.demotedTo ? lpRes.demotedTo.name : null,
        prevStreak: streakRes.previousStreak,
        nextStreak: streakRes.nextState.currentStreak,
        brokeStreak: streakRes.brokeStreak,
        trophiesEarned,
        totalTrophies: nextTrophies,
      });

      if (lpRes.promotedTo) {
        soundEngine.playLevelComplete(true);
        pushCelebration({
          id: `league_${lpRes.promotedTo.id}_${Date.now()}`,
          kind: 'league_up',
          title: `${lpRes.promotedTo.name} Açıldı!`,
          subtitle: 'Lig Yükseldin',
          fromLabel: prevDivLabel,
          toLabel: nextDivLabel,
          accentColor: lpRes.promotedTo.color,
          rewardText: `${lpRes.promotedTo.rewards.length} Yeni Lig Ödülü Hazır!`,
          detailText: lpRes.promotedTo.description,
          isMajorTier: true,
        });
      } else if (lpRes.delta > 0 && nextDivLabel !== prevDivLabel) {
        soundEngine.playAchievementUnlock();
        pushCelebration({
          id: `div_${nextDivLabel}_${Date.now()}`,
          kind: 'league_up',
          title: 'Küme Yükseldin!',
          subtitle: nextTier.name,
          fromLabel: prevDivLabel,
          toLabel: nextDivLabel,
          accentColor: nextTier.color,
          rewardText: `+${lpRes.delta} LP Kazanıldı`,
          detailText: 'Bir sonraki büyük lige adım adım yaklaşıyorsun!',
          isMajorTier: false,
        });
      }

      const crossedTrophyNodes = TROPHY_ROAD_NODES.filter(
        (n) => n.requiredTrophies > prevTrophies && n.requiredTrophies <= nextTrophies
      );
      if (crossedTrophyNodes.length > 0) {
        const firstNode = crossedTrophyNodes[0];
        const topNode = crossedTrophyNodes[crossedTrophyNodes.length - 1];
        const prevNodeNum = Math.max(0, firstNode.node - 1);
        soundEngine.playAchievementUnlock();
        pushCelebration({
          id: `trophy_${topNode.node}_${Date.now()}`,
          kind: 'trophy_road_up',
          title:
            crossedTrophyNodes.length > 1
              ? `Kupa Yolunda +${crossedTrophyNodes.length} Kademe!`
              : 'Kupa Yolu Seviye Atladın!',
          subtitle: 'Kupa Yolu İlerlemesi',
          fromLabel: `Kademe ${prevNodeNum}`,
          toLabel: `Kademe ${topNode.node}`,
          accentColor: '#FACC15',
          rewardText: topNode.label,
          detailText:
            crossedTrophyNodes.length > 1
              ? `${topNode.requiredTrophies.toLocaleString('tr-TR')} Kupa aşıldı · ${crossedTrophyNodes.length} yeni ödül açıldı!`
              : `${topNode.requiredTrophies.toLocaleString('tr-TR')} Kupa barajını geçtin! Ödülünü Kupa Yolu'ndan al.`,
        });
      }
    },
    [pushCelebration]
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
    const secretLevelUpdates: Array<{ id: string; mode: 'set' | 'add'; value: number }> = [
      { id: 'sq_level_15_voyager', mode: 'set', value: nextUnlocked },
      { id: 'sq_level_25_conqueror', mode: 'set', value: nextUnlocked },
    ];
    if (activeLevel >= 8 && !runBossShieldBrokenRef.current) {
      secretLevelUpdates.push({ id: 'sq_flawless_level_8', mode: 'set', value: 1 });
    }
    advanceSecretQuests(secretLevelUpdates);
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
    recordCompetitiveRunResult(scoreRef.current, true, diff, 'leveled', activeLevel);
    gameOverTimestampRef.current = performance.now();
    gameStateRef.current = 'LEVEL_COMPLETE';
    setGameState('LEVEL_COMPLETE');
  }, [
    advanceBattlePassQuests,
    advanceDailyQuests,
    advanceSecretQuests,
    checkAndUnlockLeveledAchievements,
    checkAndUnlockSecretAchievements,
    grantBattlePassXp,
    grantPlayerXp,
    recordCompetitiveRunResult,
    spawnCrateParticles,
    spawnWinEffect,
  ]);

  const completeTimeAttackRun = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    const el = elephantRef.current;
    const todayKey = getTodayDateKey();
    const runScore = scoreRef.current;
    const prevArena = sanitizeDailyArenaState(dailyArenaRef.current, todayKey);
    const nextBest = Math.max(prevArena.bestTimeAttackScore, runScore);
    const nextArena: DailyArenaState = {
      ...prevArena,
      bestTimeAttackScore: nextBest,
      totalTimeAttackRuns: prevArena.totalTimeAttackRuns + 1,
    };
    dailyArenaRef.current = nextArena;
    setDailyArena(nextArena);

    const sprintPeanuts = Math.max(15, runScore * 3);
    setPeanutBank((prev) => {
      const next = prev + sprintPeanuts;
      peanutBankRef.current = next;
      return next;
    });
    setPeanutsCollected((prev) => prev + sprintPeanuts);

    totalGamesPlayedRef.current += 1;
    setTotalGamesPlayed(totalGamesPlayedRef.current);

    spawnCrateParticles(el.x, el.y);
    spawnWinEffect(el.x, el.y);
    flashAlphaRef.current = 0.52;
    soundEngine.playLevelComplete(runScore >= 30);

    grantPlayerXp(40);
    grantBattlePassXp(75);
    advanceDailyQuests('run_end');
    recordCompetitiveRunResult(runScore, runScore >= 15, activeDifficultyRef.current, 'classic', 1);

    setDailyArenaVictorySummary({
      mode: 'time_attack',
      title: runScore >= 50 ? 'Mitik 60s Sprint!' : runScore >= 30 ? 'Altın 60s Sprint!' : '60s Zaman Yarışı Bitti!',
      subtitle:
        runScore > prevArena.bestTimeAttackScore
          ? `Yeni Günlük Rekor: ${runScore} Skor!`
          : `Skor: ${runScore} · Günlük Rekor: ${nextBest}`,
      rewardPeanuts: sprintPeanuts,
      rewardCrateTier: null,
    });
    gameOverTimestampRef.current = performance.now();
    gameStateRef.current = 'LEVEL_COMPLETE';
    setGameState('LEVEL_COMPLETE');
  }, [
    advanceDailyQuests,
    grantBattlePassXp,
    grantPlayerXp,
    recordCompetitiveRunResult,
    spawnCrateParticles,
    spawnWinEffect,
  ]);

  const completeDailyBossRun = useCallback(() => {
    if (gameStateRef.current !== 'PLAYING') return;
    const el = elephantRef.current;
    const todayKey = getTodayDateKey();
    const bossCfg = getTodayDailyBossConfig(todayKey);
    const clearMs = Math.max(500, Math.round(performance.now() - runStartMsRef.current));
    const prevArena = sanitizeDailyArenaState(dailyArenaRef.current, todayKey);
    const isFirstBossWin = !prevArena.dailyBossDefeated;
    const rewardPeanuts = isFirstBossWin ? bossCfg.rewardPeanuts : 120;
    const rewardCrate = isFirstBossWin ? bossCfg.rewardCrateTier : null;

    const nextArena: DailyArenaState = {
      ...prevArena,
      dailyBossDefeated: true,
      bestBossClearMs:
        prevArena.bestBossClearMs === 0 ? clearMs : Math.min(prevArena.bestBossClearMs, clearMs),
      totalBossWins: prevArena.totalBossWins + 1,
    };
    dailyArenaRef.current = nextArena;
    setDailyArena(nextArena);

    setPeanutBank((prev) => {
      const next = prev + rewardPeanuts;
      peanutBankRef.current = next;
      return next;
    });
    setPeanutsCollected((prev) => prev + rewardPeanuts);
    if (rewardCrate) {
      setCrateInventory((prev) => {
        const next = { ...prev, [rewardCrate]: Math.min(9999, (prev[rewardCrate] || 0) + 1) };
        crateInventoryRef.current = next;
        return next;
      });
    }

    totalGamesPlayedRef.current += 1;
    setTotalGamesPlayed(totalGamesPlayedRef.current);

    spawnCrateParticles(el.x, el.y);
    spawnWinEffect(el.x, el.y);
    flashAlphaRef.current = 0.6;
    soundEngine.playLevelComplete(true);

    grantPlayerXp(75);
    grantBattlePassXp(120);
    advanceDailyQuests('run_end');
    recordCompetitiveRunResult(
      Math.max(scoreRef.current, 25),
      true,
      activeDifficultyRef.current,
      gameModeRef.current,
      selectedLevelRef.current
    );

    setDailyArenaVictorySummary({
      mode: 'daily_boss',
      title: isFirstBossWin ? 'Günün Boss’u Devrildi!' : 'Boss Tekrar Yenildi!',
      subtitle: `${bossCfg.name} · ${(clearMs / 1000).toFixed(1)} sn`,
      rewardPeanuts,
      rewardCrateTier: rewardCrate,
      isFirstBossWin,
      clearTimeSec: clearMs / 1000,
    });
    gameOverTimestampRef.current = performance.now();
    gameStateRef.current = 'LEVEL_COMPLETE';
    setGameState('LEVEL_COMPLETE');
  }, [
    advanceDailyQuests,
    grantBattlePassXp,
    grantPlayerXp,
    recordCompetitiveRunResult,
    spawnCrateParticles,
    spawnWinEffect,
  ]);

  const startDailyArenaRun = useCallback(
    (mode: 'daily_boss' | 'time_attack') => {
      const todayKey = getTodayDateKey();
      const sanitized = sanitizeDailyArenaState(dailyArenaRef.current, todayKey);
      dailyArenaRef.current = sanitized;
      setDailyArena(sanitized);

      dailyArenaModeRef.current = mode;
      setDailyArenaMode(mode);
      setIsShopOpen(false);
      setIsSellOpen(false);
      setIsLeaderboardOpen(false);
      setIsAchievementsOpen(false);
      setIsBattlePassOpen(false);
      setIsCompetitiveOpen(false);
      setIsDailyArenaOpen(false);
      setIsCraftGiftOpen(false);
      setProfileModalMode(null);

      resetWorld();
      const steadyArenaWeather = pickSteadyWeatherForRun(
        dynamicWeatherEnabledRef.current,
        totalGamesPlayedRef.current
      );
      activeWeatherRef.current = steadyArenaWeather;
      setActiveWeather(steadyArenaWeather);
      spawnEntryEffect(elephantRef.current.x, elephantRef.current.y);
      runStartMsRef.current = performance.now();

      if (mode === 'daily_boss') {
        const bossCfg = getTodayDailyBossConfig(todayKey);
        const dailyBoss: BossState = {
          active: true,
          defeated: false,
          kind: 'boss',
          level: 25,
          name: bossCfg.name,
          archetype: bossCfg.archetype,
          x: WORLD_WIDTH + 95,
          y: (WORLD_HEIGHT - GROUND_HEIGHT) * 0.46,
          targetX: WORLD_WIDTH - 140,
          radius: 44,
          hp: bossCfg.maxHp,
          maxHp: bossCfg.maxHp,
          phase: 0,
          attackTimer: 1.0,
          beamCooldown: 3.4,
          beamState: 'none',
          beamTimer: 0,
          beamY: (WORLD_HEIGHT - GROUND_HEIGHT) * 0.46,
          beamHeight: 28,
          hitFlash: 0,
          enraged: false,
        };
        bossRef.current = dailyBoss;
        setBossHud({
          name: dailyBoss.name,
          kind: 'boss',
          hp: dailyBoss.hp,
          maxHp: dailyBoss.maxHp,
          enraged: false,
        });
        soundEngine.playBossWarning();
        showBanner(`GÜNLÜK BOSS: ${dailyBoss.name}!`, 2600);
      } else {
        showBanner('60s Zaman Yarışı Başladı · Hızlan ve Boruları Geç!', 2400);
      }

      gameStateRef.current = 'PLAYING';
      setGameState('PLAYING');
      flap();
    },
    [flap, resetWorld, showBanner, spawnEntryEffect]
  );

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
    const activeArenaMode = dailyArenaModeRef.current;
    if (activeArenaMode === 'time_attack') {
      const todayKey = getTodayDateKey();
      const prevArena = sanitizeDailyArenaState(dailyArenaRef.current, todayKey);
      const nextBest = isPlausible
        ? Math.max(prevArena.bestTimeAttackScore, currentScore)
        : prevArena.bestTimeAttackScore;
      const nextArena: DailyArenaState = {
        ...prevArena,
        bestTimeAttackScore: nextBest,
        totalTimeAttackRuns: prevArena.totalTimeAttackRuns + 1,
      };
      dailyArenaRef.current = nextArena;
      setDailyArena(nextArena);
      if (isPlausible && currentScore > prevArena.bestTimeAttackScore) {
        setIsNewRecord(true);
        brokeRecord = true;
      }
    } else if (activeArenaMode === 'daily_boss') {
      // Daily boss defeat is handled cleanly via Arena overlay without overwriting normal Classic/Leveled leaderboards
    } else if (gameModeRef.current === 'leveled') {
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
    } else if (gameModeRef.current === 'league') {
      // Ranked League match keeps Classic leaderboard isolated; tracks score via League LP & Trophy Road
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
    const secretRunUpdates: Array<{ id: string; mode: 'set' | 'add'; value: number }> = [];
    if (diff === 'turbo') {
      secretRunUpdates.push(
        { id: 'sq_turbo_runner', mode: 'set', value: currentScore },
        { id: 'sq_turbo_pro_36', mode: 'set', value: currentScore }
      );
    }
    if (diff === 'classic') {
      secretRunUpdates.push({ id: 'sq_classic_legend_45', mode: 'set', value: currentScore });
    }
    if (activeBodyTypeRef.current === 'slim' && (diff === 'classic' || diff === 'turbo')) {
      secretRunUpdates.push({ id: 'sq_slim_ace', mode: 'set', value: currentScore });
    }
    if (activeBodyTypeRef.current === 'chubby' && (diff === 'classic' || diff === 'turbo')) {
      secretRunUpdates.push({ id: 'sq_chubby_tank', mode: 'set', value: currentScore });
    }
    if (runElapsedSec >= 3.0) {
      secretRunUpdates.push({ id: 'sq_veteran_35_runs', mode: 'add', value: 1 });
    }
    if (secretRunUpdates.length > 0) {
      advanceSecretQuests(secretRunUpdates);
    }
    if (runElapsedSec >= 1.2) {
      advanceDailyQuests('run_end');
      grantPlayerXp(15);
      grantBattlePassXp(25);
    }
    advanceBattlePassQuests('run_end');
    if (isPlausible) {
      const leagueRules = getLeagueArenaRules(seasonLeagueRef.current.leaguePoints);
      const didWin =
        activeArenaMode === 'none' &&
        (gameModeRef.current === 'league'
          ? currentScore >= leagueRules.winTargetScore
          : gameModeRef.current === 'classic' && currentScore >= STREAK_CLASSIC_MIN_SCORE);
      if (activeArenaMode === 'none' && gameModeRef.current === 'league' && didWin) {
        setPeanutBank((prev) => {
          const next = prev + leagueRules.peanutWinBonus;
          peanutBankRef.current = next;
          return next;
        });
        setPeanutsCollected((prev) => prev + leagueRules.peanutWinBonus);
        showBanner(`LİG MAÇI ZAFERİ! +${leagueRules.peanutWinBonus} Fıstık & 1.6x LP!`, 3200);
      }
      recordCompetitiveRunResult(
        currentScore,
        didWin,
        diff,
        gameModeRef.current,
        selectedLevelRef.current
      );
    }

    gameOverTimestampRef.current = performance.now();
    setGameOverLockRemainingSec(2);
    gameStateRef.current = 'GAME_OVER';
    setGameState('GAME_OVER');
  }, [
    advanceBattlePassQuests,
    advanceDailyQuests,
    advanceSecretQuests,
    checkAndUnlockLeveledAchievements,
    checkAndUnlockSecretAchievements,
    grantBattlePassXp,
    grantPlayerXp,
    recordCompetitiveRunResult,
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
      isSecretVaultOpen ||
      isDailyLoginOpen ||
      isCompetitiveOpen ||
      isDailyArenaOpen ||
      isCraftGiftOpen ||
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
    isCompetitiveOpen,
    isCraftGiftOpen,
    isCreatorPanelOpen,
    isDailyArenaOpen,
    isDailyLoginOpen,
    isDailyQuestsOpen,
    isGuestNameModalOpen,
    isIslandsMapOpen,
    isLeaderboardOpen,
    isSavedCharsOpen,
    isSecretVaultOpen,
    isSellOpen,
    isSettingsOpen,
    isShopOpen,
    profileModalMode,
    rareExplosionItem,
    togglePause,
  ]);

  // Shop Handlers
  const handleSelectOrBuyCosmetic = (item: CosmeticItem) => {
    if (item.creatorOnly && !isUserCreator(userRef.current)) {
      return;
    }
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
    if (item.creatorOnly && !isUserCreator(userRef.current)) {
      return;
    }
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

    if (item.cost <= 0) return;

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
    // Strictly isolate redCrateOnly, leagueOnly, trophyRoadOnly, creatorOnly, and secretQuestOnly items into their designated sources
    const redCratePool = COSMETIC_CATALOG.filter(
      (c) => c.redCrateOnly && !c.secretQuestOnly && !c.creatorOnly
    );
    const normalSecretSuits = COSMETIC_CATALOG.filter(
      (c) =>
        c.category === 'suit' &&
        !c.leveledOnly &&
        !c.secretQuestOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly &&
        (c.dropRateChance ?? 0) > 0
    );
    const leveledOnlySuits = COSMETIC_CATALOG.filter(
      (c) =>
        c.leveledOnly &&
        !c.secretQuestOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly
    );
    const specialCollection = COSMETIC_CATALOG.filter(
      (c) =>
        c.isSpecial &&
        !c.secretQuestOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly
    );
    const petsPool = COSMETIC_CATALOG.filter(
      (c) =>
        c.category === 'pet' &&
        c.cost > 0 &&
        !c.dropOnly &&
        !c.secretQuestOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly
    );
    const shopSuitsPool = COSMETIC_CATALOG.filter(
      (c) =>
        c.category === 'suit' &&
        c.cost > 0 &&
        !c.dropOnly &&
        !c.leveledOnly &&
        !c.secretQuestOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly
    );
    const cartoonCatalogPool = COSMETIC_CATALOG.filter(
      (c) =>
        !c.dropOnly &&
        !c.secretQuestOnly &&
        !c.leveledOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly &&
        c.category !== 'suit' &&
        c.cost > 0 &&
        (c.isNew || c.rarity === 'epic' || c.rarity === 'legendary' || c.rarity === 'mythic')
    );
    const fullNormalPool = COSMETIC_CATALOG.filter(
      (c) =>
        c.cost > 0 &&
        !c.dropOnly &&
        !c.secretQuestOnly &&
        !c.leveledOnly &&
        !c.redCrateOnly &&
        !c.leagueOnly &&
        !c.trophyRoadOnly &&
        !c.creatorOnly &&
        c.category !== 'suit'
    );

    const pickByWeightedRarity = (
      pool: CosmeticItem[],
      weights: Record<'common' | 'rare' | 'epic' | 'legendary' | 'mythic', number>
    ): CosmeticItem => {
      const validBuckets = (['common', 'rare', 'epic', 'legendary', 'mythic'] as const)
        .map((r) => ({ rarity: r, weight: weights[r], items: pool.filter((i) => i.rarity === r) }))
        .filter((b) => b.weight > 0 && b.items.length > 0);
      if (validBuckets.length === 0) {
        return pool[Math.floor(Math.random() * pool.length)];
      }
      const totalW = validBuckets.reduce((s, b) => s + b.weight, 0);
      let cursor = Math.random() * totalW;
      for (const b of validBuckets) {
        cursor -= b.weight;
        if (cursor <= 0) {
          return b.items[Math.floor(Math.random() * b.items.length)];
        }
      }
      const last = validBuckets[validBuckets.length - 1];
      return last.items[Math.floor(Math.random() * last.items.length)];
    };

    const pickWeightedByFn = (
      items: CosmeticItem[],
      weightFn: (item: CosmeticItem) => number
    ): CosmeticItem => {
      const total = items.reduce((s, i) => s + Math.max(0.01, weightFn(i)), 0);
      let cursor = Math.random() * total;
      for (const it of items) {
        cursor -= Math.max(0.01, weightFn(it));
        if (cursor <= 0) return it;
      }
      return items[items.length - 1];
    };

    const pickedItems: CosmeticItem[] = [];
    const newlyUnlockedIds: string[] = [];
    let duplicateCount = 0;
    let hitOutfitCount = 0;
    let hitLeveledCount = 0;
    let hitSpecialCount = 0;
    let hitToonPetCount = 0;
    let hitToonSuitCount = 0;
    let hitRedExclusiveCount = 0;

    const awardCandidate = (item: CosmeticItem) => {
      pickedItems.push(item);
      if (unlockedSet.has(item.id)) {
        duplicateCount++;
      } else {
        unlockedSet.add(item.id);
        newlyUnlockedIds.push(item.id);
      }
    };

    for (let slot = 0; slot < totalSlots; slot++) {
      if (tier === 'mythic') {
        const isFirstSlotInCrate = slot % cfg.dropsPerOpen === 0;
        const redChance = isFirstSlotInCrate ? 0.22 : 0.12;
        if (redCratePool.length > 0 && Math.random() < redChance) {
          const wonRed = pickWeightedByFn(redCratePool, (r) =>
            r.rarity === 'mythic' ? 0.38 : r.rarity === 'legendary' ? 0.72 : 1.25
          );
          if (!unlockedSet.has(wonRed.id)) hitRedExclusiveCount++;
          awardCandidate(wonRed);
          continue;
        }
      }

      if (tier === 'special') {
        if (specialCollection.length > 0 && Math.random() < 0.12) {
          const wonSpecial = pickWeightedByFn(specialCollection, (s) =>
            s.category === 'suit' ? 0.25 : s.rarity === 'mythic' ? 0.45 : 1.0
          );
          if (!unlockedSet.has(wonSpecial.id)) hitSpecialCount++;
          awardCandidate(wonSpecial);
          continue;
        }
      } else if (tier === 'toon_pet') {
        if (petsPool.length > 0 && Math.random() < 0.3) {
          const wonPet = pickWeightedByFn(petsPool, (p) =>
            p.rarity === 'mythic' ? 0.28 : p.rarity === 'legendary' ? 0.48 : p.rarity === 'epic' ? 0.95 : 1.35
          );
          if (!unlockedSet.has(wonPet.id)) hitToonPetCount++;
          awardCandidate(wonPet);
          continue;
        }
      } else if (tier === 'toon_costume') {
        if (shopSuitsPool.length > 0 && Math.random() < 0.06) {
          const wonSuit = pickWeightedByFn(shopSuitsPool, (s) =>
            s.rarity === 'mythic' ? 0.28 : s.rarity === 'legendary' ? 0.65 : 1.3
          );
          if (!unlockedSet.has(wonSuit.id)) hitToonSuitCount++;
          awardCandidate(wonSuit);
          continue;
        }
        if (normalSecretSuits.length > 0 && Math.random() < 0.0025) {
          const wonSecret = normalSecretSuits[Math.floor(Math.random() * normalSecretSuits.length)];
          if (!unlockedSet.has(wonSecret.id)) hitToonSuitCount++;
          awardCandidate(wonSecret);
          continue;
        }
      } else if (tier === 'toon_chaos') {
        if (cartoonCatalogPool.length > 0 && Math.random() < 0.42) {
          const wonToon = pickWeightedByFn(cartoonCatalogPool, (c) =>
            c.rarity === 'mythic' ? 0.3 : c.rarity === 'legendary' ? 0.6 : c.isNew ? 1.25 : 0.9
          );
          awardCandidate(wonToon);
          continue;
        }
      } else if (tier === 'leveled_outfit') {
        if (leveledOnlySuits.length > 0 && Math.random() < 0.07) {
          const wonLeveled = pickWeightedByFn(leveledOnlySuits, (s) => s.dropRateChance ?? 0.2);
          if (!unlockedSet.has(wonLeveled.id)) hitLeveledCount++;
          awardCandidate(wonLeveled);
          continue;
        }
      } else if (tier === 'outfit') {
        const sortedSecret = [...normalSecretSuits].sort(
          (a, b) => (a.dropRateChance ?? 0) - (b.dropRateChance ?? 0)
        );
        const roll = Math.random();
        let cursor = 0;
        let wonSuit: CosmeticItem | null = null;
        for (const s of sortedSecret) {
          cursor += s.dropRateChance ?? 0;
          if (roll < cursor) {
            wonSuit = s;
            break;
          }
        }
        if (wonSuit) {
          if (!unlockedSet.has(wonSuit.id)) hitOutfitCount++;
          awardCandidate(wonSuit);
          continue;
        }
      } else if (tier !== 'mythic') {
        if (tuxedoItem && Math.random() < 1 / 100000) {
          awardCandidate(tuxedoItem);
          continue;
        }
      }

      const fallbackWeights: Record<'common' | 'rare' | 'epic' | 'legendary' | 'mythic', number> =
        tier === 'mythic'
          ? { common: 0, rare: 0, epic: 52, legendary: 34, mythic: 14 }
          : tier === 'special'
            ? { common: 0, rare: 16, epic: 42, legendary: 32, mythic: 10 }
            : tier === 'toon_costume'
              ? { common: 0, rare: 20, epic: 40, legendary: 28, mythic: 12 }
              : tier === 'toon_pet'
                ? { common: 12, rare: 34, epic: 34, legendary: 15, mythic: 5 }
                : tier === 'toon_chaos'
                  ? { common: 14, rare: 36, epic: 33, legendary: 13, mythic: 4 }
                  : tier === 'leveled_outfit'
                    ? { common: 10, rare: 36, epic: 36, legendary: 14, mythic: 4 }
                    : tier === 'outfit'
                      ? { common: 10, rare: 34, epic: 36, legendary: 15, mythic: 5 }
                      : tier === 'epic'
                        ? { common: 16, rare: 42, epic: 30, legendary: 10, mythic: 2 }
                        : { common: 68, rare: 23, epic: 7, legendary: 1.7, mythic: 0.3 };

      const chosen = pickByWeightedRarity(fullNormalPool, fallbackWeights);
      awardCandidate(chosen);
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
    if (tier === 'mythic') {
      const remainingRed = redCratePool.filter((r) => !unlockedSet.has(r.id)).length;
      if (hitRedExclusiveCount > 0) {
        note = `KIRMIZI MİTİK KASA! ${hitRedExclusiveCount} yeni Kırmızı Kasa Özel eşyası kazandın! (Kalan: ${remainingRed}/15)`;
      } else if (remainingRed === 0) {
        note = 'Tüm 15 Kırmızı Kasa Özel eşyası zaten açık! Yüksek nadirlik veya Fıstık iadesi verildi.';
      } else {
        note = 'KIRMIZI KASA! Bu açılışta Destansı/Efsanevi/Mitik eşya düştü (%22/%12 Özel şans).';
      }
    } else if (tier === 'special') {
      const remainingSpecial = specialCollection.filter((s) => !unlockedSet.has(s.id)).length;
      if (hitSpecialCount > 0) {
        note = `İMPARATOR ÖZEL! ${hitSpecialCount} yeni Özel Koleksiyon parçası düştü!`;
      } else if (remainingSpecial === 0) {
        note = 'Tüm Özel İmparator Koleksiyonu açık! Yüksek nadirlik & iade verildi.';
      } else {
        note = 'Bu açılışta Özel Koleksiyon denk gelmedi (%12 şans) · Nadir/Efsanevi ödül verildi.';
      }
    } else if (tier === 'toon_pet') {
      if (hitToonPetCount > 0) {
        note = `ÇİZGİ PET! ${hitToonPetCount} yeni animasyonlu pet yoldaşı açtın!`;
      } else {
        note = 'Bu tur pet yoldaşı çıkmadı (%30 şans) · Yüksek nadirlik kozmetik/iade verildi.';
      }
    } else if (tier === 'toon_costume') {
      if (hitToonSuitCount > 0) {
        note = `SÜPER KOSTÜM! ${hitToonSuitCount} yeni kostüm kazandın!`;
      } else {
        note = 'Bu tur kostüm çıkmadı (%6 nadir şans) · Nadir/Destansı kozmetik veya iade verildi.';
      }
    } else if (tier === 'toon_chaos') {
      note = 'ÇILGIN ÇİZGİ KASA! Çizgi film evreninden rastgele ödül açıldı (%42 özel havuz)!';
    } else if (tier === 'leveled_outfit') {
      if (hitLeveledCount > 0) {
        note = `SEVİYELİ ÖZEL! ${hitLeveledCount} yeni Seviyeli kostüm kazandın!`;
      } else {
        note = 'Bu açılışta Seviyeli özel kostüm çıkmadı (%7 şans) · Kozmetik/iade verildi.';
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

  // Responsive stage sizing for Portrait Full-Bleed Play, Unobscured Live Preview, and Landscape Mode
  useEffect(() => {
    const isCustomizing = gameState === 'TITLE_MENU' && (isShopOpen || isSellOpen);
    const shouldKeepIdlePortraitAspect =
      gameState === 'TITLE_MENU' && !isLandscape && !isCustomizing;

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
      if (isCustomizing || (gameState === 'TITLE_MENU' && isLandscape) || !isLandscape) {
        setFittedStageSize((prev) =>
          prev && prev.width === availW && prev.height === availH
            ? prev
            : { width: availW, height: availH }
        );
        return;
      }

      // Landscape play: preserve full 860:540 framing to fit arena height cleanly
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
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      if (ro) ro.disconnect();
      window.removeEventListener('resize', computeSize);
      window.removeEventListener('orientationchange', computeSize);
    };
  }, [gameState, isLandscape, isShopOpen, isSellOpen]);

  const handleSignOut = useCallback(() => {
    flushPendingCloudSave();
    cloudHydratedUidRef.current = null;
    setCloudHydratedUid(null);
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
    playerXpRef.current = clean.playerXp;
    totalGamesPlayedRef.current = clean.totalGamesPlayed;
    totalPipesPassedRef.current = clean.totalPipesPassed;
    totalBossesDefeatedRef.current = clean.totalBossesDefeated;
    claimedPlayerLevelRewardsRef.current = clean.claimedPlayerLevelRewards;
    profileCustomizationRef.current = clean.profileCustomization;
    unlockedProfileIdsRef.current = clean.unlockedProfileIds;
    battlePassRef.current = createInitialBattlePassState(serverSeasonRef.current.seasonNumber);
    friendsRef.current = clean.friends;
    secretQuestsRef.current = createEmptySecretQuestState();
    dailyLoginRef.current = createDefaultDailyLoginState();
    seasonLeagueRef.current = {
      ...clean.seasonLeague,
      seasonNumber: serverSeasonRef.current.seasonNumber,
    };
    winStreakRef.current = createInitialWinStreakState();
    trophyRoadRef.current = createInitialTrophyRoadState();
    dailyArenaRef.current = createDefaultDailyArenaState();
    dynamicWeatherEnabledRef.current = true;
    dailyArenaModeRef.current = 'none';
    const emptyDaily = createEmptyDailyQuestsState(getTodayDateKey());
    dailyQuestsStateRef.current = emptyDaily;
    highScoresRef.current = { easy: 0, classic: 0, turbo: 0 };
    savedCharactersRef.current = [];
    pendingCloudSnapshotRef.current = null;
    setCloudSyncStatus('idle');
    setLastCloudSyncedAtMs(0);
    setCloudSyncErrorMsg(null);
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
    setSecretQuests(secretQuestsRef.current);
    setDailyLogin(dailyLoginRef.current);
    setSeasonLeague(seasonLeagueRef.current);
    setWinStreak(winStreakRef.current);
    setTrophyRoad(trophyRoadRef.current);
    setDailyArena(dailyArenaRef.current);
    setDynamicWeatherEnabled(true);
    setDailyArenaMode('none');
    setIncomingGifts([]);
    setRunCompetitiveSummary(null);
    setSavedCharacters([]);
    setHighScores({ easy: 0, classic: 0, turbo: 0 });
    setDailyQuestsState(emptyDaily);
    signOutUser().catch(() => {});
  }, [flushPendingCloudSave]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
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
        isAuthModalOpen ||
        isCraftGiftOpen ||
        isDailyArenaOpen
      ) {
        return;
      }
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        const state = gameStateRef.current;
        if (state === 'PLAYING') {
          isHoldingInputRef.current = true;
          if (!e.repeat) {
            flap();
          }
        } else if (!e.repeat && state === 'TITLE_MENU') {
          startGame();
        } else if (!e.repeat && state === 'GAME_OVER') {
          if (performance.now() - gameOverTimestampRef.current >= 2000) {
            if (dailyArenaModeRef.current === 'daily_boss' || dailyArenaModeRef.current === 'time_attack') {
              startDailyArenaRun(dailyArenaModeRef.current);
            } else {
              startGame();
            }
          }
        } else if (!e.repeat && state === 'LEVEL_COMPLETE') {
          if (performance.now() - gameOverTimestampRef.current >= 900) {
            if (dailyArenaModeRef.current === 'daily_boss' || dailyArenaModeRef.current === 'time_attack') {
              startDailyArenaRun(dailyArenaModeRef.current);
            } else {
              startGame(selectedLevelRef.current + 1);
            }
          }
        } else if (!e.repeat && state === 'PAUSED') {
          togglePause();
        }
      } else if (!e.repeat && (e.code === 'KeyP' || e.code === 'Escape')) {
        if (gameStateRef.current === 'PLAYING' || gameStateRef.current === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
      } else if (!e.repeat && e.code === 'KeyM') {
        toggleMute();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        isHoldingInputRef.current = false;
      }
    };

    const releaseHold = () => {
      isHoldingInputRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', releaseHold);
    window.addEventListener('pointercancel', releaseHold);
    window.addEventListener('blur', releaseHold);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', releaseHold);
      window.removeEventListener('pointercancel', releaseHold);
      window.removeEventListener('blur', releaseHold);
    };
  }, [
    flap,
    isAchievementsOpen,
    isAuthModalOpen,
    isCraftGiftOpen,
    isCreatorPanelOpen,
    isDailyArenaOpen,
    isDailyQuestsOpen,
    isGuestNameModalOpen,
    isIslandsMapOpen,
    isLeaderboardOpen,
    isSavedCharsOpen,
    isSellOpen,
    isSettingsOpen,
    isShopOpen,
    startDailyArenaRun,
    startGame,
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
      if (dailyArenaModeRef.current === 'daily_boss') {
        return;
      }
      const cfg = DIFFICULTY_CONFIGS[activeDifficultyRef.current];
      const isLeveled = gameModeRef.current === 'leveled' && dailyArenaModeRef.current === 'none';
      const isLeague = gameModeRef.current === 'league' && dailyArenaModeRef.current === 'none';
      const activeStyle: LeveledPlayStyle = isLeveled ? leveledPlayStyleRef.current : 'classic';
      const levelCfg = isLeveled ? getLevelConfig(selectedLevelRef.current) : null;
      const leagueRules = isLeague ? getLeagueArenaRules(seasonLeagueRef.current.leaguePoints) : null;
      if (levelCfg && pipeSpawnCountRef.current >= levelCfg.targetPipes) {
        return;
      }

      const playableHeight = WORLD_HEIGHT - GROUND_HEIGHT;

      // Custom Mode 1: Paraşüt & Gülle (Thermal Updrafts & Shatterable Crystal Walls)
      if (activeStyle === 'gravity_ears' && levelCfg) {
        const activeGap = Math.max(146, cfg.gap - Math.round(levelCfg.gapReduction * 0.7) + 22);
        const minGapTop = 58;
        const maxGapTop = playableHeight - activeGap - 58;
        const lastGate = thermalBarriersRef.current[thermalBarriersRef.current.length - 1];
        const gapTop = lastGate
          ? Math.max(
              minGapTop,
              Math.min(maxGapTop, lastGate.gapTop + (Math.random() - 0.5) * 145)
            )
          : (minGapTop + maxGapTop) * 0.5;
        const gateWidth = 74;
        const gateX = WORLD_WIDTH + 40;
        pipeSpawnCountRef.current += 1;

        const isCrystal = pipeSpawnCountRef.current % 2 === 0;
        const isMoving = Boolean(levelCfg.movingPipeChance > 0 && Math.random() < levelCfg.movingPipeChance * 0.75);
        thermalBarriersRef.current.push({
          id: nextEntityIdRef.current++,
          x: gateX,
          width: gateWidth,
          gateKind: isCrystal ? 'crystal_wall' : 'thermal_updraft',
          gapTop,
          gapHeight: activeGap,
          crystalBroken: false,
          passed: false,
          baseGapTop: isMoving ? gapTop : undefined,
          moveAmp: isMoving ? levelCfg.movingPipeAmplitude * 0.85 : undefined,
          moveSpeed: isMoving ? levelCfg.movingPipeSpeed : undefined,
          movePhase: isMoving ? Math.random() * Math.PI * 2 : undefined,
        });

        if (!levelCfg.isBoss && pipeSpawnCountRef.current === levelCfg.targetPipes) {
          finishGateRef.current = {
            x: gateX + gateWidth + 190,
            level: levelCfg.level,
            isBoss: levelCfg.isBoss,
            crossed: false,
          };
        }

        if (pipeSpawnCountRef.current % 4 === 0) {
          cratesRef.current.push({
            id: nextEntityIdRef.current++,
            x: gateX + gateWidth * 0.5,
            y: gapTop + activeGap * 0.5,
            size: 26,
            collected: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        } else {
          peanutsRef.current.push({
            id: nextEntityIdRef.current++,
            x: gateX + gateWidth * 0.5,
            y: gapTop + activeGap * (0.32 + Math.random() * 0.36),
            radius: 13,
            collected: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
        return;
      }

      // Custom Mode 4: Hortum Sarkaçı (Sky Anchor Rings + Floating Storm Clouds)
      if (activeStyle === 'trunk_swing' && levelCfg) {
        const ringX = WORLD_WIDTH + 55;
        const ringY = 82 + Math.random() * 140;
        pipeSpawnCountRef.current += 1;

        swingRingsRef.current.push({
          id: nextEntityIdRef.current++,
          x: ringX,
          y: ringY,
          radius: 22,
          bobPhase: Math.random() * Math.PI * 2,
          swung: false,
        });

        // Place a readable Storm Cloud hazard well below or offset from the ring arc
        if (pipeSpawnCountRef.current >= 2 && (pipeSpawnCountRef.current % 2 === 0 || levelCfg.level >= 4)) {
          const hazardRadius = Math.min(27, 20 + Math.floor(levelCfg.level * 0.35));
          const placeBelow = ringY < playableHeight * 0.45;
          const hazardY = placeBelow
            ? Math.min(playableHeight - 75, ringY + 150 + Math.random() * 45)
            : Math.max(70, ringY - 125);
          if (Math.abs(hazardY - ringY) >= 100) {
            stormCloudsRef.current.push({
              id: nextEntityIdRef.current++,
              x: ringX + 95,
              y: hazardY,
              radius: hazardRadius,
              bobPhase: Math.random() * Math.PI * 2,
              driftAmp: levelCfg.level >= 3 ? 16 : 8,
            });
          }
        }

        if (!levelCfg.isBoss && pipeSpawnCountRef.current === levelCfg.targetPipes) {
          finishGateRef.current = {
            x: ringX + 210,
            level: levelCfg.level,
            isBoss: levelCfg.isBoss,
            crossed: false,
          };
        }

        if (pipeSpawnCountRef.current % 4 === 0) {
          cratesRef.current.push({
            id: nextEntityIdRef.current++,
            x: ringX + 55,
            y: Math.min(playableHeight - 85, ringY + 95),
            size: 26,
            collected: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        } else {
          peanutsRef.current.push({
            id: nextEntityIdRef.current++,
            x: ringX + 40,
            y: Math.min(playableHeight - 85, ringY + 88),
            radius: 13,
            collected: false,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }
        return;
      }

      const activeGap = levelCfg
        ? Math.max(122, cfg.gap - levelCfg.gapReduction)
        : leagueRules
          ? Math.max(126, cfg.gap - leagueRules.gapReduction)
          : cfg.gap;
      const minGapTop = 64;
      const maxGapTop = playableHeight - activeGap - 64;

      const lastPipe = pipesRef.current[pipesRef.current.length - 1];
      let gapTop: number;
      if (lastPipe) {
        const maxDelta = activeDifficultyRef.current === 'turbo' ? 165 : isLeague ? 148 : 135;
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

      const isMovingPipe = Boolean(
        (levelCfg && levelCfg.movingPipeChance > 0 && Math.random() < levelCfg.movingPipeChance) ||
          (leagueRules && pipeSpawnCountRef.current >= 3 && Math.random() < leagueRules.movingPipeChance)
      );
      const moveAmp = isMovingPipe
        ? levelCfg
          ? levelCfg.movingPipeAmplitude
          : leagueRules!.movingPipeAmp
        : 0;
      const moveSpeed = isMovingPipe
        ? levelCfg
          ? levelCfg.movingPipeSpeed
          : leagueRules!.movingPipeSpeed
        : 0;
      const isRankedGold = isLeague && pipeSpawnCountRef.current % 5 === 0;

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
        isRankedGold,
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
      const isDailyArena = dailyArenaModeRef.current !== 'none';
      const isLeveled = gameModeRef.current === 'leveled' && !isDailyArena;
      const isLeague = gameModeRef.current === 'league' && !isDailyArena;
      const activeLeveledStyle: LeveledPlayStyle = isLeveled ? leveledPlayStyleRef.current : 'classic';
      const activeLevelCfg = isLeveled ? getLevelConfig(selectedLevelRef.current) : null;
      const activeLeagueRules = isLeague
        ? getLeagueArenaRules(seasonLeagueRef.current.leaguePoints)
        : null;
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
        const levelSpeedMult = activeLevelCfg
          ? activeLevelCfg.speedMultiplier
          : activeLeagueRules
            ? activeLeagueRules.speedMultiplier *
              (1 + Math.min(0.18, Math.floor(scoreRef.current / 10) * 0.015))
            : 1;
        const timeAttackSpeedMult = dailyArenaModeRef.current === 'time_attack' ? 1.14 : 1;
        let swingSpeedMult = 1;
        if (activeLeveledStyle === 'trunk_swing') {
          if (swingStateRef.current.surgeTimer > 0) {
            swingStateRef.current.surgeTimer = Math.max(0, swingStateRef.current.surgeTimer - dt);
          }
          const surgeFactor = swingStateRef.current.surgeTimer / 0.72;
          const latchedBonus = swingStateRef.current.activeRingId !== null ? 0.14 : 0;
          swingSpeedMult = 1.44 + latchedBonus + surgeFactor * 0.42;
        }
        const activeSpeed =
          cfg.speed * levelSpeedMult * timeAttackSpeedMult * creatorSpeedMult * swingSpeedMult;

        if (!levelClearingRef.current?.active) {
          if (dailyArenaModeRef.current === 'time_attack') {
            timeAttackRemainingRef.current = Math.max(0, timeAttackRemainingRef.current - dt);
            const nextSec = Math.ceil(timeAttackRemainingRef.current);
            setTimeAttackRemainingSec((prev) => (prev === nextSec ? prev : nextSec));
            if (timeAttackRemainingRef.current <= 0) {
              completeTimeAttackRun();
            }
          }
        }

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

        if (activeLeveledStyle === 'gravity_ears') {
          const isHolding = isHoldingInputRef.current;
          const insideThermal = thermalBarriersRef.current.some(
            (g) =>
              g.gateKind === 'thermal_updraft' &&
              el.x >= g.x - 14 &&
              el.x <= g.x + g.width + 14
          );
          if (isHolding && insideThermal) {
            el.vy = Math.max(-305, el.vy - 1350 * dt);
          } else {
            const gravMult = isHolding ? 0.28 : 1.48;
            const maxFall = isHolding ? 108 : 620;
            el.vy = Math.min(maxFall, el.vy + cfg.gravity * bodyCfg.gravityMult * gravMult * dt);
          }
          el.y += el.vy * dt;
          el.earPhase += dt * (isHolding ? 12 : 4);
        } else if (activeLeveledStyle === 'trunk_swing') {
          const isHolding = isHoldingInputRef.current;
          let latchedRing: SkyAnchorRing | null = null;
          if (isHolding) {
            if (swingStateRef.current.activeRingId !== null) {
              latchedRing =
                swingRingsRef.current.find((r) => r.id === swingStateRef.current.activeRingId) || null;
              if (!latchedRing || latchedRing.x < el.x - 140) {
                if (latchedRing) {
                  el.vy = Math.min(-315, el.vy - 165);
                  swingStateRef.current.surgeTimer = 0.72;
                  spawnTrailParticles(el.x, el.y, 7, true);
                }
                swingStateRef.current.activeRingId = null;
                latchedRing = null;
              }
            }
            if (!latchedRing) {
              let best: SkyAnchorRing | null = null;
              let bestD = 345;
              for (const r of swingRingsRef.current) {
                if (r.x < el.x - 45 || r.x > el.x + 315) continue;
                const ry = r.y + Math.sin(timeRef.current * 2.8 + r.bobPhase) * 6;
                const d = Math.hypot(r.x - el.x, ry - el.y);
                if (d < bestD) {
                  bestD = d;
                  best = r;
                }
              }
              if (best) {
                swingStateRef.current.activeRingId = best.id;
                best.swung = true;
                latchedRing = best;
                soundEngine.playFlap();
              }
            }
          } else if (swingStateRef.current.activeRingId !== null) {
            // Release launch boost!
            el.vy = Math.min(-315, el.vy - 185);
            swingStateRef.current.activeRingId = null;
            swingStateRef.current.surgeTimer = 0.72;
            spawnTrailParticles(el.x, el.y, 8, true);
          }

          if (latchedRing) {
            const ry = latchedRing.y + Math.sin(timeRef.current * 2.8 + latchedRing.bobPhase) * 6;
            const targetArcY = Math.min(playableHeight - 54, ry + 84);
            const forwardBoost = el.x >= latchedRing.x - 28 ? -325 : 0;
            el.vy += ((targetArcY - el.y) * 16.5 - el.vy * 3.4 + forwardBoost) * dt;
            el.vy = Math.max(-495, Math.min(460, el.vy));
            el.earPhase += dt * 13;
          } else {
            const gravMult = isHolding ? 0.62 : 0.96;
            const maxFall = isHolding ? 310 : 475;
            el.vy = Math.min(maxFall, el.vy + cfg.gravity * gravMult * dt);
            el.earPhase += dt * 9.5;
          }
          el.y += el.vy * dt;
        } else {
          el.vy = Math.min(520, el.vy + cfg.gravity * bodyCfg.gravityMult * dt);
          el.y += el.vy * dt;
          el.earPhase += dt * 7;
        }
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

        if (
          dailyArenaModeRef.current !== 'daily_boss' &&
          (!activeLevelCfg || pipeSpawnCountRef.current < activeLevelCfg.targetPipes)
        ) {
          const swingSpawnRate = activeLeveledStyle === 'trunk_swing' ? 1.52 : 1;
          spawnTimerRef.current -=
            dt * levelSpeedMult * timeAttackSpeedMult * creatorSpeedMult * swingSpawnRate;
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
            const basePassPoints = activeDifficultyRef.current === 'turbo' ? 2 : 1;
            const rankedGoldExtra = pipe.isRankedGold ? 2 : 0;
            const pipePoints = basePassPoints + rankedGoldExtra;
            scoreRef.current += pipePoints;
            setScore(scoreRef.current);
            spawnScoreEffect(
              el.x,
              el.y - 18,
              pipe.isRankedGold ? `+${pipePoints} ★ LİG!` : `+${pipePoints}`
            );
            if (pipe.isRankedGold) {
              setPeanutBank((prev) => prev + 3);
              setPeanutsCollected((prev) => prev + 3);
              floatingTextsRef.current.push({
                x: el.x + 20,
                y: Math.max(46, el.y - 34),
                text: '+3F LİG KAPISI',
                color: '#FACC15',
                life: 0.95,
                maxLife: 0.95,
              });
            }
            const weatherCfg = WEATHER_PHASE_CONFIGS[activeWeatherRef.current];
            if (
              weatherCfg.pipeIntervalBonus > 0 &&
              weatherCfg.pipeBonusPeanuts > 0 &&
              runPipesPassedRef.current % weatherCfg.pipeIntervalBonus === 0
            ) {
              const pipeBonusF = weatherCfg.pipeBonusPeanuts;
              setPeanutBank((prev) => prev + pipeBonusF);
              setPeanutsCollected((prev) => prev + pipeBonusF);
              floatingTextsRef.current.push({
                x: el.x + 18,
                y: Math.max(46, el.y - 36),
                text: `+${pipeBonusF}F (${weatherCfg.shortLabel})`,
                color: weatherCfg.badgeColor,
                life: 0.9,
                maxLife: 0.9,
              });
            }
            grantPlayerXp(2);
            grantBattlePassXp(8);
            if (isLeveled) {
              checkAndUnlockLeveledAchievements();
            }
            checkAndUnlockSecretAchievements();
            advanceDailyQuests('pipe');
            advanceBattlePassQuests('pipe');
            advanceSecretQuests([
              { id: 'sq_pipe_master_400', mode: 'add', value: 1 },
              { id: 'sq_sky_legend_850_pipes', mode: 'add', value: 1 },
            ]);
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

        // Paraşüt & Gülle gates update & collision
        if (thermalBarriersRef.current.length > 0) {
          for (const gate of thermalBarriersRef.current) {
            gate.x -= activeSpeed * dt;
            if (gate.moveAmp && gate.baseGapTop !== undefined) {
              const osc = Math.sin(timeRef.current * (gate.moveSpeed || 2) + (gate.movePhase || 0));
              gate.gapTop = Math.max(
                44,
                Math.min(playableHeight - gate.gapHeight - 44, gate.baseGapTop + osc * gate.moveAmp)
              );
            }

            if (!gate.passed && gate.x + gate.width < el.x) {
              gate.passed = true;
              runPipesPassedRef.current += 1;
              totalPipesPassedRef.current += 1;
              setTotalPipesPassed(totalPipesPassedRef.current);
              setLevelPipesCleared(runPipesPassedRef.current);
              const pts = activeDifficultyRef.current === 'turbo' ? 2 : 1;
              scoreRef.current += pts;
              setScore(scoreRef.current);
              spawnScoreEffect(el.x, el.y - 18, `+${pts}`);
              grantPlayerXp(2);
              grantBattlePassXp(8);
              checkAndUnlockLeveledAchievements();
              checkAndUnlockSecretAchievements();
              advanceDailyQuests('pipe');
              advanceBattlePassQuests('pipe');
              soundEngine.playScore();
            }

            if (el.invincibleTimer <= 0 && !isGodActive) {
              const closestX = Math.max(gate.x, Math.min(el.x, gate.x + gate.width));
              const closestTopY = Math.max(0, Math.min(el.y, gate.gapTop));
              const distTopSq = (el.x - closestX) ** 2 + (el.y - closestTopY) ** 2;
              const bottomY = gate.gapTop + gate.gapHeight;
              const closestBotY = Math.max(bottomY, Math.min(el.y, playableHeight));
              const distBotSq = (el.x - closestX) ** 2 + (el.y - closestBotY) ** 2;

              if (distTopSq < hitboxRadius ** 2 || distBotSq < hitboxRadius ** 2) {
                if (hasActiveShieldRef.current) {
                  consumeActiveShield('Savan Kalkanı Kırıldı!');
                } else {
                  triggerGameOver();
                  break;
                }
              } else if (
                gate.gateKind === 'crystal_wall' &&
                !gate.crystalBroken &&
                el.x + hitboxRadius >= gate.x + 10 &&
                el.x - hitboxRadius <= gate.x + gate.width - 10 &&
                el.y > gate.gapTop &&
                el.y < bottomY
              ) {
                // Cannonball mode (!holding) smashes the crystal wall cleanly!
                if (!isHoldingInputRef.current) {
                  gate.crystalBroken = true;
                  flashAlphaRef.current = 0.24;
                  scoreRef.current += 2;
                  setScore(scoreRef.current);
                  setPeanutBank((prev) => prev + 1);
                  setPeanutsCollected((prev) => prev + 1);
                  spawnCrateParticles(gate.x + gate.width * 0.5, el.y);
                  floatingTextsRef.current.push({
                    x: gate.x + gate.width * 0.5,
                    y: el.y - 22,
                    text: 'KRİSTAL KIRILDI! +2',
                    color: '#67E8F9',
                    life: 0.9,
                    maxLife: 0.9,
                  });
                  soundEngine.playCrateUnlock();
                } else if (hasActiveShieldRef.current) {
                  gate.crystalBroken = true;
                  consumeActiveShield('Paraşüt Kristale Takıldı!');
                } else {
                  triggerGameOver();
                  break;
                }
              }
            }
          }
          thermalBarriersRef.current = thermalBarriersRef.current.filter((g) => g.x + g.width > -50);
        }

        // Hortum Sarkaçı rings & storm cloud hazards update
        if (swingRingsRef.current.length > 0) {
          for (const ring of swingRingsRef.current) {
            ring.x -= activeSpeed * dt;
            if (!countedRingIdsRef.current.has(ring.id) && ring.x + 12 < el.x) {
              countedRingIdsRef.current.add(ring.id);
              runPipesPassedRef.current += 1;
              totalPipesPassedRef.current += 1;
              setTotalPipesPassed(totalPipesPassedRef.current);
              setLevelPipesCleared(runPipesPassedRef.current);
              const pts = (activeDifficultyRef.current === 'turbo' ? 2 : 1) + (ring.swung ? 1 : 0);
              scoreRef.current += pts;
              setScore(scoreRef.current);
              spawnScoreEffect(el.x, el.y - 18, ring.swung ? `+${pts} SARKAÇ!` : `+${pts}`);
              grantPlayerXp(2);
              grantBattlePassXp(8);
              checkAndUnlockLeveledAchievements();
              checkAndUnlockSecretAchievements();
              advanceDailyQuests('pipe');
              advanceBattlePassQuests('pipe');
              soundEngine.playScore();
            }
          }
          swingRingsRef.current = swingRingsRef.current.filter((r) => r.x > -160);
        }

        if (stormCloudsRef.current.length > 0) {
          for (const cloudHazard of stormCloudsRef.current) {
            cloudHazard.x -= activeSpeed * dt;
            const cy = cloudHazard.y + Math.sin(timeRef.current * 2.4 + cloudHazard.bobPhase) * cloudHazard.driftAmp;
            if (el.invincibleTimer <= 0 && !isGodActive) {
              const dist = Math.hypot(el.x - cloudHazard.x, el.y - cy);
              if (dist < hitboxRadius + cloudHazard.radius - 5) {
                if (hasActiveShieldRef.current) {
                  cloudHazard.x = -999;
                  consumeActiveShield('Fırtına Bulutu Savuşturuldu!');
                } else {
                  triggerGameOver();
                  break;
                }
              }
            }
          }
          stormCloudsRef.current = stormCloudsRef.current.filter((h) => h.x > -60);
        }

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
          pipesRef.current.every((p) => p.x + p.width < el.x + 90) &&
          thermalBarriersRef.current.every((g) => g.x + g.width < el.x + 90) &&
          swingRingsRef.current.every((r) => r.x < el.x + 90)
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

          // Slide into arena then patrol vertically (engaging duel pacing)
          const levelDifficultyFactor = 1 + Math.min(1.05, (activeBoss.level - 5) * 0.032);
          const enrageFactor = activeBoss.enraged ? 1.2 : 1;
          if (activeBoss.x > activeBoss.targetX) {
            activeBoss.x = Math.max(activeBoss.targetX, activeBoss.x - 240 * dt);
          } else {
            activeBoss.phase += dt * (1.55 + Math.min(1.1, activeBoss.level * 0.032)) * enrageFactor;
            const minBossY = activeBoss.radius + 54;
            const maxBossY = playableHeight - activeBoss.radius - 46;
            const midY = (minBossY + maxBossY) * 0.5;
            const ampY = (maxBossY - minBossY) * 0.42;
            const targetPatrolY =
              midY +
              Math.sin(activeBoss.phase) * ampY * 0.72 +
              (el.y - midY) * 0.22;
            activeBoss.y += (Math.max(minBossY, Math.min(maxBossY, targetPatrolY)) - activeBoss.y) * Math.min(1, dt * 4.4);
          }

          // Auto-fire steady support bolts while fighting Boss (rewards active flapping for faster clear)
          autoFireTimerRef.current -= dt;
          if (autoFireTimerRef.current <= 0) {
            autoFireTimerRef.current = 0.42;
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
              if (!activeBoss.enraged && activeBoss.hp <= activeBoss.maxHp * 0.4) {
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
            advanceSecretQuests([
              { id: 'sq_boss_slayer_5', mode: 'add', value: 1 },
              { id: 'sq_boss_crusher_12', mode: 'add', value: 1 },
            ]);
            floatingTextsRef.current.push({
              x: activeBoss.x - 20,
              y: activeBoss.y - 24,
              text: `PATRON YENİLDİ! +${bossBonus}`,
              color: '#FACC15',
              life: 1.5,
              maxLife: 1.5,
            });
            if (dailyArenaModeRef.current === 'daily_boss') {
              completeDailyBossRun();
            } else {
              showBanner('Patron Yenildi! Bitiş Kapısından Geç!', 2400);
              finishGateRef.current = {
                x: Math.min(WORLD_WIDTH - 45, Math.max(el.x + 195, activeBoss.x - 40)),
                level: activeBoss.level,
                isBoss: true,
                crossed: false,
              };
            }
          } else if (activeBoss.x <= activeBoss.targetX + 20) {
            // Boss Projectile Attacks (readable patterns, real challenge without unfair spam)
            activeBoss.attackTimer -= dt * enrageFactor;
            if (activeBoss.attackTimer <= 0) {
              const baseInterval = Math.max(
                0.95,
                (activeBoss.kind === 'boss' ? 1.55 : 1.75) -
                  Math.min(0.55, (activeBoss.level - 5) * 0.015)
              );
              activeBoss.attackTimer = baseInterval;

              const projSpeed = Math.min(
                340,
                (205 + activeBoss.level * 3.4) * (activeBoss.enraged ? 1.15 : 1)
              );
              const aimDx = el.x - (activeBoss.x - activeBoss.radius);
              const aimDy = el.y - activeBoss.y;
              const aimAngle = Math.atan2(aimDy, aimDx);
              const spreadCount =
                activeBoss.kind === 'boss'
                  ? activeBoss.enraged || activeBoss.level >= 20
                    ? 3
                    : 2
                  : activeBoss.enraged && activeBoss.level >= 25
                    ? 3
                    : activeBoss.enraged || activeBoss.level >= 15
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
                    : (s - (spreadCount - 1) / 2) * (activeBoss.kind === 'boss' ? 0.28 : 0.25);
                const ang = aimAngle + offsetAngle;
                bossProjectilesRef.current.push({
                  id: nextEntityIdRef.current++,
                  x: activeBoss.x - activeBoss.radius - 6,
                  y: activeBoss.y + 6,
                  vx: Math.cos(ang) * projSpeed,
                  vy: Math.sin(ang) * projSpeed,
                  radius: activeBoss.kind === 'boss' ? 9 : 8,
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
                  activeBoss.beamTimer = Math.max(0.95, 1.25 - activeBoss.level * 0.005);
                  activeBoss.beamY = Math.max(
                    58,
                    Math.min(playableHeight - 58, el.y)
                  );
                }
              } else if (activeBoss.beamState === 'charging') {
                activeBoss.beamTimer -= dt;
                if (activeBoss.beamTimer <= 0) {
                  activeBoss.beamState = 'firing';
                  activeBoss.beamTimer = 0.42;
                }
              } else if (activeBoss.beamState === 'firing') {
                activeBoss.beamTimer -= dt;
                if (
                  el.invincibleTimer <= 0 &&
                  !isGodActive &&
                  Math.abs(el.y - activeBoss.beamY) <= activeBoss.beamHeight * 0.42 + hitboxRadius * 0.6 &&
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
                  activeBoss.beamCooldown = Math.max(3.6, 5.2 - activeBoss.level * 0.03) / levelDifficultyFactor;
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
              const weatherBonusF = WEATHER_PHASE_CONFIGS[activeWeatherRef.current].peanutBonus;
              const peanutGain = (isDouble ? 3 : 1) + weatherBonusF;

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
              advanceSecretQuests([
                { id: 'sq_peanut_baron_350', mode: 'add', value: 1 },
                { id: 'sq_single_run_peanuts_14', mode: 'set', value: runPeanutPickupsRef.current },
              ]);
              spawnPeanutParticles(peanut.x, peanut.y);
              floatingTextsRef.current.push({
                x: peanut.x,
                y: peanut.y - 12,
                text:
                  isDouble || weatherBonusF > 0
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
              advanceSecretQuests([{ id: 'sq_crate_hunter_12', mode: 'add', value: 1 }]);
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
        if (entryFxRef.current) {
          entryFxRef.current.elapsed += dt;
          if (entryFxRef.current.elapsed >= entryFxRef.current.duration) {
            entryFxRef.current = null;
          }
        }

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

      const leagueTierBiomeIdx =
        gameModeRef.current === 'league'
          ? getLeagueTierForPoints(seasonLeagueRef.current.leaguePoints).order * 2
          : null;
      const resolvedBiomeIdxOverride = activeLevelCfg
        ? activeLevelCfg.biomeIndex
        : leagueTierBiomeIdx;
      const styleBiomeOverride = isLeveled
        ? LEVELED_PLAY_STYLE_CONFIGS[activeLeveledStyle].biomeId || null
        : null;
      const activeBiomeIdOverride =
        (isUserCreator(userRef.current) ? creatorBiomeOverrideRef.current : null) ||
        styleBiomeOverride;
      const activeBiome = getBiomeTheme(
        scoreRef.current,
        activeBiomeIdOverride,
        resolvedBiomeIdxOverride
      );

      let nearestRingAnchor: { x: number; y: number } | null = null;
      let activeSwingAnchor: { x: number; y: number } | null = null;
      if (activeLeveledStyle === 'trunk_swing' && state === 'PLAYING') {
        if (swingStateRef.current.activeRingId !== null) {
          const r = swingRingsRef.current.find((item) => item.id === swingStateRef.current.activeRingId);
          if (r) {
            activeSwingAnchor = {
              x: r.x,
              y: r.y + Math.sin(timeRef.current * 2.8 + r.bobPhase) * 6,
            };
          }
        }
        let bestD = 300;
        for (const r of swingRingsRef.current) {
          if (r.x < el.x - 40 || r.x > el.x + 280) continue;
          const ry = r.y + Math.sin(timeRef.current * 2.8 + r.bobPhase) * 6;
          const d = Math.hypot(r.x - el.x, ry - el.y);
          if (d < bestD) {
            bestD = d;
            nearestRingAnchor = { x: r.x, y: ry };
          }
        }
      }
      const leveledPlayVisuals: LeveledPlayVisualState | null = isLeveled
        ? {
            style: activeLeveledStyle,
            parachuteOpen:
              activeLeveledStyle === 'gravity_ears' && state === 'PLAYING' && isHoldingInputRef.current,
            cannonballActive:
              activeLeveledStyle === 'gravity_ears' && state === 'PLAYING' && !isHoldingInputRef.current,
            swingAnchor: activeSwingAnchor,
            nearestAnchor: nearestRingAnchor,
            thermalBarriers: thermalBarriersRef.current,
            swingRings: swingRingsRef.current,
            stormClouds: stormCloudsRef.current,
          }
        : null;
      const previewOrPlayWeather: DynamicWeatherType =
        state === 'TITLE_MENU'
          ? isLeveled
            ? LEVELED_PLAY_STYLE_CONFIGS[activeLeveledStyle].weatherId || 'clear'
            : 'clear'
          : activeWeatherRef.current;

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
        biomeIndexOverride: resolvedBiomeIdxOverride,
        biomeIdOverride: activeBiomeIdOverride,
        time: timeRef.current,
        flashAlpha: flashAlphaRef.current,
        mobilePerf,
        entryEffect: entryFxRef.current,
        weatherPhase: previewOrPlayWeather,
        leveledPlayVisuals,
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
    advanceSecretQuests,
    checkAndUnlockLeveledAchievements,
    completeDailyBossRun,
    completeTimeAttackRun,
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
            onClick={handleSignOut}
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
  const currentLeagueRules = getLeagueArenaRules(seasonLeague.leaguePoints);
  const activeBodyType: BodyType =
    gameMode === 'leveled' || gameMode === 'league' ? 'normal' : bodyType;
  const activeDifficulty: Difficulty =
    gameMode === 'leveled'
      ? unlockedLevel > 10 && leveledDifficulty === 'turbo'
        ? 'turbo'
        : 'classic'
      : gameMode === 'league'
        ? 'classic'
        : difficulty;
  const isLeveledTurboUnlocked = unlockedLevel > 10;
  const activeEquipped = gameMode === 'leveled' ? leveledEquipped : equipped;
  const activeNameColor = gameMode === 'leveled' ? leveledNameColor : equippedNameColor;
  const leagueBiomeIdx =
    gameMode === 'league'
      ? getLeagueTierForPoints(seasonLeague.leaguePoints).order * 2
      : null;
  const currentBiome = getBiomeTheme(
    score,
    (creatorActive ? creatorBiomeOverride : null) ||
      (gameMode === 'leveled' ? LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].biomeId || null : null),
    gameMode === 'leveled' ? currentLevelConfig.biomeIndex : leagueBiomeIdx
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
  const todayDateKeyForMenu = getTodayDateKey();
  const dailyLoginClaimable = canClaimDailyLoginToday(dailyLogin, todayDateKeyForMenu);
  const dailyLoginNextDay = getNextDailyLoginDayNumber(dailyLogin, todayDateKeyForMenu);
  const secretQuestClaimableCount = getSecretQuestClaimableCount(secretQuests);
  const ownedSecretCosmeticCount = useMemo(() => {
    const unlockedSet = new Set(unlockedIds);
    return SECRET_VAULT_COSMETICS.filter((c) => unlockedSet.has(c.id)).length;
  }, [unlockedIds]);

  const leagueProgress = useMemo(
    () => getLeagueProgressDetails(seasonLeague.leaguePoints),
    [seasonLeague.leaguePoints]
  );
  const leagueClaimableCount = useMemo(() => {
    const highestOrder = LEAGUE_TIER_BY_ID[seasonLeague.highestLeagueReached]?.order ?? 0;
    const claimed = new Set(seasonLeague.claimedTiers);
    return LEAGUE_TIERS.filter((t) => t.order <= highestOrder && !claimed.has(t.id)).length;
  }, [seasonLeague]);
  const streakClaimableCount = useMemo(() => {
    const claimed = new Set(winStreak.claimedMilestones);
    return STREAK_MILESTONES.filter(
      (m) => winStreak.bestStreak >= m.targetStreak && !claimed.has(m.targetStreak)
    ).length;
  }, [winStreak]);
  const trophySummary = useMemo(() => getTrophyRoadSummary(trophyRoad), [trophyRoad]);

  const dailyArenaPendingCount = useMemo(() => {
    const todayArena = sanitizeDailyArenaState(dailyArena, todayDateKeyForMenu);
    const sprintClaimable = TIME_ATTACK_REWARD_TIERS.filter(
      (t) =>
        todayArena.bestTimeAttackScore >= t.targetScore &&
        !todayArena.claimedTimeAttackTiers.includes(t.targetScore)
    ).length;
    const bossPending = todayArena.dailyBossDefeated ? 0 : 1;
    return sprintClaimable + bossPending;
  }, [dailyArena, todayDateKeyForMenu]);

  const pendingGiftsCount = useMemo(
    () => incomingGifts.filter((g) => g.status === 'pending').length,
    [incomingGifts]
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
    isSecretVaultOpen ||
    isDailyLoginOpen ||
    isCompetitiveOpen ||
    isDailyArenaOpen ||
    isCraftGiftOpen ||
    isAuthModalOpen;
  const isCustomizing = gameState === 'TITLE_MENU' && (isShopOpen || isSellOpen);
  const showTopHeader = gameState === 'TITLE_MENU' && !isCustomizing;
  const isLandscapeMenu = gameState === 'TITLE_MENU' && isLandscape;
  const isPortraitFullBleedPlay = !isLandscape && gameState !== 'TITLE_MENU';
  const isFerahUi = uiTheme === 'ferah';

  return (
    <div
      className={`h-full w-full flex flex-col overflow-hidden select-none ${
        isFerahUi
          ? 'bg-gradient-to-b from-[#080d18] via-[#070b14] to-[#050810]'
          : 'bg-[radial-gradient(ellipse_at_top,_rgba(245,158,11,0.09),_transparent_55%),radial-gradient(ellipse_at_bottom_right,_rgba(16,185,129,0.06),_transparent_55%),#070b14]'
      }`}
    >
      {/* Compact Mobile Top App Bar (hidden during gameplay & customization so live canvas gets maximum view) */}
      {showTopHeader && (
        <header
          className={`shrink-0 ${
            isLandscape ? 'h-[44px]' : 'h-[52px]'
          } px-2.5 sm:px-3.5 flex items-center justify-between gap-1.5 sm:gap-2 z-20 ${
            isFerahUi
              ? 'bg-slate-950/60 backdrop-blur-md border-b border-white/[0.06]'
              : 'bg-slate-900/75 backdrop-blur-md border-b border-white/10'
          }`}
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight whitespace-nowrap shrink-0 bg-gradient-to-r from-amber-200 via-white to-amber-300 bg-clip-text text-transparent">
              Uçan Fil
            </h1>
            {user && (
              <button
                type="button"
                onClick={() => {
                  setInspectedPlayer(null);
                  setProfileModalMode('self');
                }}
                className="flex items-center gap-1 sm:gap-1.5 px-1.5 py-0.5 rounded-xl border cursor-pointer touch-manipulation min-w-0 transition-colors bg-white/[0.06] hover:bg-white/[0.11] border-white/10"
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
                  size={24}
                  playerLevel={playerLvlProgress.level}
                  showLevelBadge={false}
                />
                <StyledPlayerName
                  name={customDisplayName || user.displayName || 'Oyuncu'}
                  colorId={activeNameColor}
                  effectId={profileCustomization.nameEffectId}
                  className="text-[11px] sm:text-xs font-extrabold truncate max-w-[60px] sm:max-w-[96px]"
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
                className="min-h-[36px] min-w-[36px] px-1.5 sm:px-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer shrink-0 touch-manipulation"
                aria-label="Yapımcı Menüsü"
              >
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Yapımcı</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 text-[11px] sm:text-xs font-mono-num rounded-xl bg-white/[0.06] border border-white/10">
              <span
                className={
                  gameMode === 'leveled'
                    ? 'text-emerald-400 font-bold'
                    : gameMode === 'league'
                      ? 'text-sky-300 font-bold'
                      : 'text-amber-400 font-bold'
                }
              >
                {gameMode === 'leveled'
                  ? `Sv.${unlockedLevel}`
                  : gameMode === 'league'
                    ? `${leagueProgress.tier.shortName} ${seasonLeague.leaguePoints}LP`
                    : `R:${currentBest}`}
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
                className="min-h-[38px] sm:min-h-[40px] px-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] sm:text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer touch-manipulation rounded-xl shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                <span>{user?.isGuest ? 'Bağla' : 'Giriş'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignOut}
                className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center text-slate-300 cursor-pointer touch-manipulation rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10"
                aria-label="Hesaptan çıkış yap"
                title="Çıkış Yap"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleMute}
              className="min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] flex items-center justify-center text-slate-100 cursor-pointer touch-manipulation rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10"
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
              : gameState === 'TITLE_MENU'
                ? 'shrink-0 flex flex-col'
                : 'flex-1 min-h-0 flex flex-col overflow-hidden'
          }
        >
          {/* Main Stage (Live Preview in TITLE_MENU / Customization, Full-Bleed Arena during Play/Pause/GameOver) */}
          <div
            className={
              gameState === 'TITLE_MENU'
                ? isLandscape
                  ? 'flex-1 min-h-0 w-full flex flex-col p-2 pb-1.5 select-none overflow-hidden'
                  : isCustomizing
                    ? 'h-[35dvh] shrink-0 px-2 pt-2 pb-1 flex flex-col select-none overflow-hidden'
                    : isFerahUi
                      ? 'shrink-0 px-3.5 pt-3 pb-1.5 select-none'
                      : 'shrink-0 px-3 pt-2.5 pb-1 select-none'
                : 'flex-1 min-h-0 flex flex-col bg-slate-950 select-none touch-manipulation overflow-hidden'
            }
          >
            <div
              ref={arenaWrapperRef}
              onPointerDown={() => {
                if (gameStateRef.current === 'PLAYING') {
                  isHoldingInputRef.current = true;
                  handleCanvasAction();
                }
              }}
              onPointerUp={() => {
                isHoldingInputRef.current = false;
              }}
              onPointerCancel={() => {
                isHoldingInputRef.current = false;
              }}
              className={
                gameState !== 'TITLE_MENU' || isLandscape || isCustomizing
                  ? `relative flex-1 min-h-0 w-full h-full flex flex-col items-center justify-center bg-slate-950 overflow-hidden overscroll-contain ${
                      gameState === 'PLAYING' ? 'touch-none' : 'touch-manipulation'
                    }`
                  : 'relative w-full flex items-center justify-center'
              }
            >
              <div
                style={
                  (gameState !== 'TITLE_MENU' || isLandscape || isCustomizing) &&
                  fittedStageSize
                    ? { width: `${fittedStageSize.width}px`, height: `${fittedStageSize.height}px` }
                    : undefined
                }
                className={`relative shrink-0 overflow-hidden bg-slate-900 ${
                  isPortraitFullBleedPlay
                    ? 'rounded-none ring-0 shadow-none'
                    : gameState !== 'TITLE_MENU' || isLandscape || isCustomizing
                      ? fittedStageSize
                        ? 'rounded-3xl shadow-[0_18px_48px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/15'
                        : 'rounded-3xl w-full max-w-[min(100%,calc(100vh*860/540))] aspect-[860/540] shadow-[0_18px_48px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/15'
                      : 'w-full aspect-[860/540] rounded-3xl shadow-[0_18px_48px_-12px_rgba(0,0,0,0.75)] ring-1 ring-white/15'
                }`}
              >
                <canvas
                  ref={canvasRef}
                  onPointerDown={(e) => {
                    if (gameStateRef.current !== 'PLAYING') return;
                    e.stopPropagation();
                    isHoldingInputRef.current = true;
                    handleCanvasAction();
                  }}
                  onPointerUp={() => {
                    isHoldingInputRef.current = false;
                  }}
                  onPointerCancel={() => {
                    isHoldingInputRef.current = false;
                  }}
                  className={`w-full h-full block cursor-pointer ${
                    gameState === 'PLAYING' ? 'touch-none' : 'touch-manipulation'
                  }`}
                />

                {/* Preview Overlay Badges on TITLE_MENU */}
                {gameState === 'TITLE_MENU' && (
                  <>
                    <div className="pointer-events-none absolute top-2 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-white/10 text-[11px] font-bold text-slate-100">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: currentBiome.badgeColor }}
                      />
                      <span>{currentBiome.name}</span>
                    </div>
                    {!isFerahUi && (
                      <>
                        <div className="pointer-events-none absolute bottom-2 left-2.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-950/75 border border-slate-700/70 text-[11px] font-semibold text-slate-200">
                          <span>
                            {gameMode === 'leveled'
                              ? LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].label
                              : `${BODY_TYPE_CONFIGS[activeBodyType].label} Fil`}
                          </span>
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
                  </>
                )}

                {/* Active Shield Indicator during Play */}
                {(gameState === 'PLAYING' || gameState === 'PAUSED') && hasActiveShield && (
                  <div className="pointer-events-none absolute top-2.5 left-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/85 border border-sky-400/50 text-xs font-bold text-sky-300">
                    <Shield className="w-3.5 h-3.5" />
                    <span>
                      {currentLevelConfig.isBoss || dailyArenaMode === 'daily_boss'
                        ? 'Boss Kalkanı'
                        : 'Kalkan'}
                    </span>
                  </div>
                )}
                {(gameState === 'PLAYING' || gameState === 'PAUSED') &&
                  gameMode === 'leveled' &&
                  !currentLevelConfig.shieldUnlocked &&
                  !currentLevelConfig.isBoss &&
                  upgrades.shieldCount > 0 && (
                    <div className="pointer-events-none absolute top-2.5 left-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/80 border border-slate-700 text-[11px] font-semibold text-slate-400">
                      <Lock className="w-3 h-3" />
                      <span>Kalkan: 3. Bölüm+</span>
                    </div>
                  )}

                {/* Active Win Streak Indicator inside Stage (always visible during gameplay/pause, even at 0) */}
                {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
                  <div
                    className={`pointer-events-none absolute ${
                      hasActiveShield ||
                      (gameMode === 'leveled' &&
                        !currentLevelConfig.shieldUnlocked &&
                        !currentLevelConfig.isBoss &&
                        upgrades.shieldCount > 0)
                        ? 'top-11'
                        : 'top-2.5'
                    } left-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-orange-400/60 text-xs font-extrabold text-orange-300 shadow-lg`}
                  >
                    <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" />
                    <span>Seri: {winStreak.currentStreak}</span>
                  </div>
                )}

            {/* Live Score HUD */}
            {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
              <div className="pointer-events-none absolute top-2.5 left-0 right-0 flex flex-col items-center">
                {dailyArenaMode === 'time_attack' && (
                  <div
                    className={`mb-1 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-lg border text-xs font-black font-mono-num shadow ${
                      timeAttackRemainingSec <= 10
                        ? 'bg-rose-950/90 border-rose-400/75 text-rose-200 animate-pulse'
                        : 'bg-amber-950/85 border-amber-400/60 text-amber-200'
                    }`}
                  >
                    <Timer className="w-3.5 h-3.5 shrink-0" />
                    <span>60s Sprint · {timeAttackRemainingSec} sn</span>
                  </div>
                )}
                {dailyArenaMode === 'daily_boss' && (
                  <div className="mb-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-950/85 border border-rose-400/60 text-[11px] font-extrabold text-rose-200 shadow">
                    <Swords className="w-3 h-3 shrink-0" />
                    <span>Günlük Boss Arenası</span>
                  </div>
                )}
                {dailyArenaMode === 'none' && gameMode === 'leveled' && (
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
                {dailyArenaMode === 'none' && gameMode === 'league' && (
                  <div className="mb-1 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-950/85 border border-sky-400/55 text-[11px] font-extrabold text-sky-200 shadow">
                    <Crown className="w-3 h-3 shrink-0" style={{ color: leagueProgress.tier.color }} />
                    <span>
                      {leagueProgress.divisionLabel} ·{' '}
                      {score >= currentLeagueRules.winTargetScore
                        ? 'ZAFER! +1.6x LP'
                        : `Hedef: ${score}/${currentLeagueRules.winTargetScore}`}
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
                {(gameMode === 'leveled' || dailyArenaMode === 'daily_boss') && bossHud ? (
                  <div className="mt-1 w-52 rounded-xl bg-slate-950/90 border border-rose-500/60 px-2.5 py-1 shadow-lg">
                    <div className="flex items-center justify-between text-[10px] font-extrabold">
                      <span className={bossHud.kind === 'boss' ? 'text-rose-300' : 'text-amber-300'}>
                        {dailyArenaMode === 'daily_boss'
                          ? 'GÜNÜN BOSS’U'
                          : bossHud.kind === 'boss'
                            ? 'BÜYÜK PATRON'
                            : 'MİNİ PATRON'}{' '}
                        · {bossHud.name}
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
                  dailyArenaMode === 'none' &&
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

          {/* Top-right Stage Controls during Active Play */}
          {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2.5 right-2.5 z-40 flex items-center gap-1.5"
            >
              <div className="pointer-events-none inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/85 border border-slate-700/80 text-[10px] font-bold text-slate-100">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: currentBiome.badgeColor }}
                />
                <span>{currentBiome.name}</span>
              </div>
              <button
                type="button"
                onClick={togglePause}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-slate-100 transition-colors cursor-pointer touch-manipulation"
                aria-label="Duraklat"
              >
                {gameState === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            </div>
          )}

          {/* Dynamic Weather Phase Pill below top-right controls during Gameplay */}
          {(gameState === 'PLAYING' || gameState === 'PAUSED') &&
            (dynamicWeatherEnabled ||
              (gameMode === 'leveled' && dailyArenaMode === 'none' && leveledPlayStyle !== 'classic')) && (
              <div className="pointer-events-none absolute top-14 right-2.5 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-[10px] font-bold text-slate-100 shadow">
                {activeWeather === 'clear' ? (
                  <Sun className="w-3 h-3 text-sky-300 shrink-0" />
                ) : activeWeather === 'sunset_glow' ? (
                  <CloudSun className="w-3 h-3 text-orange-300 shrink-0" />
                ) : activeWeather === 'rain_storm' ? (
                  <CloudRain className="w-3 h-3 text-blue-300 shrink-0" />
                ) : activeWeather === 'starry_night' ? (
                  <Moon className="w-3 h-3 text-emerald-300 shrink-0" />
                ) : activeWeather === 'gale_thermals' ? (
                  <Wind className="w-3 h-3 text-sky-300 shrink-0" />
                ) : activeWeather === 'sky_lanterns' ? (
                  <Flame className="w-3 h-3 text-pink-300 shrink-0" />
                ) : (
                  <Sparkles className="w-3 h-3 text-pink-300 shrink-0" />
                )}
                <span>{WEATHER_PHASE_CONFIGS[activeWeather].shortLabel}</span>
                {activeWeather !== 'clear' && (
                  <span
                    className="font-mono-num font-black"
                    style={{ color: WEATHER_PHASE_CONFIGS[activeWeather].badgeColor }}
                  >
                    · {WEATHER_PHASE_CONFIGS[activeWeather].bonusLabel}
                  </span>
                )}
              </div>
            )}

          {/* Subtle non-blocking thumb / control hint during Active Play */}
          {gameState === 'PLAYING' &&
            (isPortraitFullBleedPlay ||
              (gameMode === 'leveled' && dailyArenaMode === 'none' && leveledPlayStyle !== 'classic')) && (
              <div className="pointer-events-none absolute bottom-3.5 inset-x-0 z-20 flex justify-center px-4">
                <div className="px-3.5 py-1.5 rounded-full bg-slate-950/60 border border-white/10 text-[11px] font-semibold text-slate-100/90 shadow">
                  {gameMode === 'leveled' && dailyArenaMode === 'none' && leveledPlayStyle === 'gravity_ears'
                    ? 'Basılı Tut: Kulak Paraşütü (Süzül) · Bırak: Gülle Dalışı (Kristal Kır)'
                    : gameMode === 'leveled' && dailyArenaMode === 'none' && leveledPlayStyle === 'trunk_swing'
                      ? 'Basılı Tut: Halkaya Kancalan · Bırak: Fırla!'
                      : 'Zıplamak için ekrana dokun'}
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
                    onClick={() => {
                      if (dailyArenaMode === 'daily_boss' || dailyArenaMode === 'time_attack') {
                        startDailyArenaRun(dailyArenaMode);
                      } else {
                        startGame();
                      }
                    }}
                    className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors cursor-pointer touch-manipulation"
                  >
                    Baştan Başla
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      dailyArenaModeRef.current = 'none';
                      setDailyArenaMode('none');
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
                <div
                  className={`text-xs font-semibold tracking-wide ${
                    dailyArenaMode === 'none' && gameMode === 'league'
                      ? score >= currentLeagueRules.winTargetScore
                        ? 'text-emerald-400'
                        : 'text-indigo-300'
                      : 'text-rose-400'
                  }`}
                >
                  {dailyArenaMode === 'time_attack'
                    ? '60s Zaman Yarışı'
                    : dailyArenaMode === 'daily_boss'
                      ? 'Günlük Boss Arenası'
                      : gameMode === 'league'
                        ? `${getLeagueTierForPoints(seasonLeague.leaguePoints).name} · Dereceli Lig Maçı`
                        : 'Uçuş Bitti'}
                </div>
                <h2 className="mt-0.5 text-2xl font-extrabold text-white">
                  {dailyArenaMode === 'none' && gameMode === 'league'
                    ? score >= currentLeagueRules.winTargetScore
                      ? 'Lig Zaferi!'
                      : 'Hedefe Az Kaldı!'
                    : isNewRecord
                      ? 'Yeni Rekor!'
                      : 'İyi Deneme!'}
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

                {dailyArenaMode === 'none' && gameMode === 'leveled' && newlyUnlockedAchievements.length > 0 && (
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
                      {dailyArenaMode === 'daily_boss'
                        ? 'Mod'
                        : dailyArenaMode === 'time_attack'
                          ? 'Sprint Skor'
                          : gameMode === 'leveled'
                            ? 'Seviye'
                            : 'Skor'}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-white">
                      {dailyArenaMode === 'daily_boss'
                        ? 'Boss'
                        : dailyArenaMode === 'time_attack'
                          ? score
                          : gameMode === 'leveled'
                            ? `Sv.${selectedLevel}`
                            : score}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {dailyArenaMode === 'time_attack'
                        ? 'Bugün En İyi'
                        : dailyArenaMode === 'daily_boss'
                          ? 'Boss Zafer'
                          : gameMode === 'leveled'
                            ? 'En Yüksek'
                            : gameMode === 'league'
                              ? 'Lig Hedefi'
                              : 'En İyi'}
                    </div>
                    <div
                      className={`mt-0.5 font-mono-num text-xl font-bold ${
                        dailyArenaMode === 'none' &&
                        gameMode === 'league' &&
                        score >= currentLeagueRules.winTargetScore
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {dailyArenaMode === 'time_attack'
                        ? Math.max(dailyArena.bestTimeAttackScore, score)
                        : dailyArenaMode === 'daily_boss'
                          ? dailyArena.totalBossWins
                          : gameMode === 'leveled'
                            ? `Sv.${unlockedLevel}`
                            : gameMode === 'league'
                              ? `${currentLeagueRules.winTargetScore}+`
                              : currentBest}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Fıstık</div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-yellow-300">
                      +{peanutsCollected}
                    </div>
                  </div>
                </div>

                {runCompetitiveSummary && (
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="rounded-lg bg-slate-800/75 border border-slate-700/80 px-2 py-1.5">
                      <div className="text-slate-400 font-semibold">{runCompetitiveSummary.tierName} Ligi</div>
                      <div
                        className={`font-mono-num font-black text-xs ${
                          runCompetitiveSummary.lpDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {runCompetitiveSummary.lpDelta >= 0
                          ? `+${runCompetitiveSummary.lpDelta}`
                          : runCompetitiveSummary.lpDelta}{' '}
                        LP
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-800/75 border border-slate-700/80 px-2 py-1.5">
                      <div className="text-slate-400 font-semibold">Seri Rekor</div>
                      <div
                        className={`font-mono-num font-black text-xs ${
                          runCompetitiveSummary.brokeStreak
                            ? 'text-rose-300'
                            : runCompetitiveSummary.nextStreak > 0
                              ? 'text-orange-300'
                              : 'text-slate-300'
                        }`}
                      >
                        {runCompetitiveSummary.brokeStreak
                          ? 'Seri Bitti!'
                          : `${runCompetitiveSummary.nextStreak} Seri`}
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-800/75 border border-slate-700/80 px-2 py-1.5">
                      <div className="text-slate-400 font-semibold">Kupa Yolu</div>
                      <div className="font-mono-num font-black text-xs text-amber-300">
                        +{runCompetitiveSummary.trophiesEarned} Kupa
                      </div>
                    </div>
                  </div>
                )}

                {gameOverLockRemainingSec > 0 && (
                  <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] font-bold text-amber-300/90">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Yanlışlıkla çıkış engeli ({gameOverLockRemainingSec} sn)</span>
                  </div>
                )}

                <div className={`${gameOverLockRemainingSec > 0 ? 'mt-2' : 'mt-3.5'} flex flex-row gap-2`}>
                  <button
                    type="button"
                    disabled={gameOverLockRemainingSec > 0}
                    onClick={() => {
                      if (performance.now() - gameOverTimestampRef.current < 2000) return;
                      if (dailyArenaMode === 'daily_boss' || dailyArenaMode === 'time_attack') {
                        startDailyArenaRun(dailyArenaMode);
                      } else {
                        startGame();
                      }
                    }}
                    className={`flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-display font-extrabold text-sm transition-all touch-manipulation ${
                      gameOverLockRemainingSec > 0
                        ? 'bg-amber-400/35 text-amber-200/70 cursor-not-allowed'
                        : 'bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 cursor-pointer'
                    }`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>
                      {gameOverLockRemainingSec > 0
                        ? `Tekrar Oyna (${gameOverLockRemainingSec})`
                        : 'Tekrar Oyna'}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={gameOverLockRemainingSec > 0}
                    onClick={() => {
                      if (performance.now() - gameOverTimestampRef.current < 2000) return;
                      dailyArenaModeRef.current = 'none';
                      setDailyArenaMode('none');
                      resetWorld();
                      gameStateRef.current = 'TITLE_MENU';
                      setGameState('TITLE_MENU');
                    }}
                    className={`min-h-[46px] py-3 px-4 rounded-xl font-semibold text-sm transition-colors touch-manipulation ${
                      gameOverLockRemainingSec > 0
                        ? 'bg-slate-800/50 text-slate-500 cursor-not-allowed'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer'
                    }`}
                  >
                    {gameOverLockRemainingSec > 0 ? `Menü (${gameOverLockRemainingSec})` : 'Menü'}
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
                  {dailyArenaVictorySummary?.mode === 'daily_boss' ? (
                    <Swords className="w-6 h-6 text-rose-300" />
                  ) : dailyArenaVictorySummary?.mode === 'time_attack' ? (
                    <Timer className="w-6 h-6 text-amber-300" />
                  ) : levelRewardSummary?.isChapterEnd ? (
                    <Trophy className="w-6 h-6 text-amber-300" />
                  ) : (
                    <Flag className="w-5 h-5 text-emerald-300" />
                  )}
                </div>
                {dailyArenaVictorySummary ? (
                  <>
                    <div className="text-xs font-extrabold tracking-wide text-amber-300">
                      {dailyArenaVictorySummary.subtitle}
                    </div>
                    <h2 className="mt-0.5 text-2xl font-extrabold text-white">
                      {dailyArenaVictorySummary.title}
                    </h2>
                    <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 animate-level-badge">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-yellow-400/50 bg-yellow-500/15 text-xs font-bold text-yellow-200">
                        +{dailyArenaVictorySummary.rewardPeanuts} Ödül Fıstık
                      </span>
                      {dailyArenaVictorySummary.rewardCrateTier && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-cyan-400/60 bg-cyan-500/15 text-xs font-bold text-cyan-200">
                          <Package className="w-3.5 h-3.5" />
                          <span>+1 {CRATE_TIER_CONFIGS[dailyArenaVictorySummary.rewardCrateTier].name}!</span>
                        </span>
                      )}
                    </div>
                  </>
                ) : (
                  <>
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
                  </>
                )}

                {!dailyArenaVictorySummary && newlyUnlockedAchievements.length > 0 && (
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
                    <div className="text-[11px] text-slate-400">
                      {dailyArenaVictorySummary?.mode === 'time_attack' ? 'Skor' : 'Puan'}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-white">
                      {score}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {dailyArenaVictorySummary?.mode === 'time_attack'
                        ? 'Günlük Rekor'
                        : dailyArenaVictorySummary?.mode === 'daily_boss'
                          ? 'Boss Zaferi'
                          : 'Açık Seviye'}
                    </div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-emerald-400">
                      {dailyArenaVictorySummary?.mode === 'time_attack'
                        ? dailyArena.bestTimeAttackScore
                        : dailyArenaVictorySummary?.mode === 'daily_boss'
                          ? dailyArena.totalBossWins
                          : `Sv.${unlockedLevel}`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-400">Fıstık</div>
                    <div className="mt-0.5 font-mono-num text-xl font-bold text-yellow-300">
                      +{peanutsCollected}
                    </div>
                  </div>
                </div>

                {runCompetitiveSummary && (
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-[10px]">
                    <div className="rounded-lg bg-slate-800/75 border border-slate-700/80 px-2 py-1.5">
                      <div className="text-slate-400 font-semibold">{runCompetitiveSummary.tierName} Ligi</div>
                      <div className="font-mono-num font-black text-xs text-emerald-300">
                        +{runCompetitiveSummary.lpDelta} LP
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-800/75 border border-slate-700/80 px-2 py-1.5">
                      <div className="text-slate-400 font-semibold">Seri Rekor</div>
                      <div className="font-mono-num font-black text-xs text-orange-300">
                        {runCompetitiveSummary.nextStreak} Seri
                      </div>
                    </div>
                    <div className="rounded-lg bg-slate-800/75 border border-slate-700/80 px-2 py-1.5">
                      <div className="text-slate-400 font-semibold">Kupa Yolu</div>
                      <div className="font-mono-num font-black text-xs text-amber-300">
                        +{runCompetitiveSummary.trophiesEarned} Kupa
                      </div>
                    </div>
                  </div>
                )}

                {dailyArenaVictorySummary ? (
                  <div className="mt-3.5 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => startDailyArenaRun(dailyArenaVictorySummary.mode)}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-display font-extrabold text-sm transition-all cursor-pointer touch-manipulation"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Tekrar Oyna</span>
                    </button>
                    <div className="flex flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          dailyArenaModeRef.current = 'none';
                          setDailyArenaMode('none');
                          resetWorld();
                          gameStateRef.current = 'TITLE_MENU';
                          setGameState('TITLE_MENU');
                          setIsDailyArenaOpen(true);
                        }}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-rose-500/20 border border-rose-400/50 hover:bg-rose-500/30 text-rose-200 font-bold text-xs transition-colors cursor-pointer touch-manipulation"
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>Arenaya Dön</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          dailyArenaModeRef.current = 'none';
                          setDailyArenaMode('none');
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
                ) : (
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
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Tools below Live Preview when in Landscape Idle Menu */}
      {isLandscapeMenu && !isCustomizing && (
        <div className={`shrink-0 px-2 pb-2 pt-0.5 grid gap-1.5 ${isFerahUi ? 'grid-cols-5' : 'grid-cols-4'}`}>
          {isFerahUi && (
            <button
              type="button"
              onClick={() => {
                void refreshServerSeason();
                setIsBattlePassOpen(true);
              }}
              className="relative min-h-[40px] flex items-center justify-center gap-1 py-1 px-1 text-amber-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-amber-400/50 hover:bg-white/[0.08]"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Pass</span>
              {bpUnclaimedCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setIsShopOpen(false);
              setIsSellOpen(true);
            }}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-emerald-400/50 hover:bg-white/[0.08]"
          >
            <Tag className="w-3.5 h-3.5 shrink-0" />
            <span>Satış</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSavedCharsOpen(true)}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 text-indigo-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-indigo-400/50 hover:bg-white/[0.08]"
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
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-cyan-400/50 hover:bg-white/[0.08]"
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>3D</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="min-h-[40px] flex items-center justify-center gap-1 py-1 px-1.5 text-sky-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-sky-400/50 hover:bg-white/[0.08]"
          >
            <SettingsIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Ayarlar</span>
          </button>
        </div>
      )}
    </div>

      {/* Scrollable Mobile Setup & Thumb-Zone Actions on TITLE_MENU (hidden while customizing so sheet fits unobscured) */}
      {gameState === 'TITLE_MENU' && !isCustomizing && (
        <div className={isLandscape ? 'flex-1 min-w-0 h-full flex flex-col overflow-hidden' : 'flex-1 min-h-0 flex flex-col overflow-hidden'}>
          {isFerahUi ? (
            /* FERAH ARAYÜZ: Clean, spacious & uncluttered layout while keeping all controls 1 tap away */
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-4 pt-3 pb-3 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-2.5">
                {/* Clean Mode Segmented Switcher */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
                  {(['classic', 'leveled', 'league'] as GameMode[]).map((modeKey) => {
                    const cfg = GAME_MODE_CONFIGS[modeKey];
                    const active = gameMode === modeKey;
                    return (
                      <button
                        key={modeKey}
                        type="button"
                        onClick={() => switchGameMode(modeKey)}
                        className={`min-h-[40px] py-1.5 px-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 touch-manipulation rounded-xl ${
                          active
                            ? modeKey === 'leveled'
                              ? 'bg-emerald-400 text-slate-950 shadow-sm'
                              : modeKey === 'league'
                                ? 'bg-sky-400 text-slate-950 shadow-sm'
                                : 'bg-amber-400 text-slate-950 shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{cfg.label}</span>
                        {modeKey === 'leveled' && (
                          <span
                            className={`text-[10px] font-mono-num font-extrabold px-1 py-0.5 rounded ${
                              active
                                ? 'bg-emerald-950/20 text-emerald-950'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            Sv.{unlockedLevel}
                          </span>
                        )}
                        {modeKey === 'league' && (
                          <span
                            className={`text-[10px] font-mono-num font-extrabold px-1 py-0.5 rounded ${
                              active
                                ? 'bg-sky-950/20 text-sky-950'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {leagueProgress.tier.shortName}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Compact League Arena Info Strip when League Mode is active */}
                {gameMode === 'league' && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-sky-500/12 border border-sky-400/40">
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-sky-200 truncate">
                        {leagueProgress.tier.name} ({leagueProgress.divisionLabel}) ·{' '}
                        {seasonLeague.leaguePoints} LP
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">
                        Zafer Hedefi: {currentLeagueRules.winTargetScore} Skor (+{currentLeagueRules.peanutWinBonus}F · 1.6x LP)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void refreshServerSeason();
                        setCompetitiveTab('league');
                        setIsCompetitiveOpen(true);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-sky-400/20 hover:bg-sky-400/30 border border-sky-400/50 text-sky-200 text-[11px] font-extrabold shrink-0 cursor-pointer"
                    >
                      Lig Ödülleri
                    </button>
                  </div>
                )}

                {/* Compact 1-Line Leveled Selector (with direct Map & Achievements buttons) */}
                {gameMode === 'leveled' && (
                  <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/35">
                    <button
                      type="button"
                      disabled={selectedLevel <= 1}
                      onClick={() => setSelectedLevel((prev) => Math.max(1, prev - 1))}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer touch-manipulation"
                      aria-label="Önceki Seviye"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex-1 min-w-0 text-center px-1">
                      <div className="text-[11px] font-extrabold text-emerald-300 truncate">
                        B{currentLevelConfig.chapter} · Sv.{selectedLevel} · {currentLevelConfig.title}
                      </div>
                      <div className="text-[10px] text-slate-300 truncate">
                        {currentLevelConfig.isBoss ? 'Boss Savaşı' : `${currentLevelConfig.targetPipes} Boru`} ·{' '}
                        <span className="font-mono-num font-bold text-yellow-300">
                          +{selectedLevel >= unlockedLevel ? currentLevelConfig.rewardPeanuts : currentLevelConfig.replayPeanuts}F
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={selectedLevel >= unlockedLevel}
                      onClick={() => setSelectedLevel((prev) => Math.min(unlockedLevel, prev + 1))}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer touch-manipulation"
                      aria-label="Sonraki Seviye"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsIslandsMapOpen(true)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-cyan-300 cursor-pointer touch-manipulation"
                      title="Adalar Haritası"
                      aria-label="Adalar Haritası"
                    >
                      <MapIcon className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAchievementsOpen(true)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-emerald-300 cursor-pointer touch-manipulation"
                      title={`Başarımlar (${unlockedAchievements.length}/${LEVELED_ACHIEVEMENTS.length})`}
                      aria-label="Başarımlar"
                    >
                      <Award className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Collapsible Clean Flight Setup Chip */}
                <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsFerahFlightOptsOpen((prev) => !prev)}
                    className="w-full min-h-[42px] px-3 py-2 flex items-center justify-between gap-2 text-xs text-slate-300 hover:text-white cursor-pointer touch-manipulation"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0 truncate">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="font-semibold text-slate-200 truncate">
                        {gameMode === 'league'
                          ? `Dereceli Sabit · ${BODY_TYPE_CONFIGS.normal.label} Fil`
                          : gameMode === 'leveled'
                            ? `${LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].label} · ${DIFFICULTY_CONFIGS[activeDifficulty].label}`
                            : `${BODY_TYPE_CONFIGS[activeBodyType].label} Fil · ${DIFFICULTY_CONFIGS[activeDifficulty].label}`}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 shrink-0">
                      <span>Ayarla</span>
                      {isFerahFlightOptsOpen ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {isFerahFlightOptsOpen && (
                    <div className="px-3 pb-3 pt-1 border-t border-white/[0.06] grid grid-cols-1 landscape:grid-cols-2 gap-2.5">
                      {gameMode === 'leveled' ? (
                        <div>
                          <div className="flex items-center justify-between text-[10px] font-semibold text-slate-400 mb-1">
                            <span>Seviyeli Oynanış Tarzı</span>
                            <span className="text-emerald-300">
                              {LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].subtitle}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/60 border border-white/10 rounded-xl">
                            {(['classic', 'gravity_ears', 'trunk_swing'] as LeveledPlayStyle[]).map(
                              (styleKey) => {
                                const cfg = LEVELED_PLAY_STYLE_CONFIGS[styleKey];
                                const active = leveledPlayStyle === styleKey;
                                return (
                                  <button
                                    key={styleKey}
                                    type="button"
                                    onClick={() => setLeveledPlayStyle(styleKey)}
                                    className={`min-h-[36px] py-1 px-1.5 text-[11px] font-semibold transition-all touch-manipulation rounded-lg leading-tight ${
                                      active
                                        ? 'bg-emerald-400 text-slate-950 cursor-pointer'
                                        : 'text-slate-300 hover:text-white cursor-pointer'
                                    }`}
                                  >
                                    {cfg.label}
                                  </button>
                                );
                              }
                            )}
                          </div>
                          <div className="mt-1 text-[10px] text-slate-400 leading-snug">
                            {LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].description}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="text-[10px] font-semibold text-slate-400 mb-1">Fil Yapısı</div>
                          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/60 border border-white/10 rounded-xl">
                            {(['slim', 'normal', 'chubby'] as BodyType[]).map((bt) => {
                              const cfg = BODY_TYPE_CONFIGS[bt];
                              const active = activeBodyType === bt;
                              const lockedMode = gameMode === 'league' && bt !== 'normal';
                              return (
                                <button
                                  key={bt}
                                  type="button"
                                  disabled={lockedMode}
                                  onClick={() => setActiveBodyType(bt)}
                                  className={`min-h-[36px] py-1 px-2 text-xs font-semibold transition-all touch-manipulation rounded-lg ${
                                    lockedMode
                                      ? 'text-slate-600 opacity-45 cursor-not-allowed'
                                      : active
                                        ? 'bg-sky-400 text-slate-950 cursor-pointer'
                                        : 'text-slate-300 hover:text-white cursor-pointer'
                                  }`}
                                >
                                  {cfg.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 mb-1">Zorluk</div>
                        {gameMode === 'league' ? (
                          <div className="min-h-[42px] px-3 py-1.5 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-between text-xs font-bold text-sky-200">
                            <span>Dereceli ({leagueProgress.tier.shortName})</span>
                            <span className="text-[10px] font-mono-num text-amber-300">
                              {Math.round(currentLeagueRules.speedMultiplier * 100)}% Hız
                            </span>
                          </div>
                        ) : gameMode === 'leveled' ? (
                          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950/60 border border-white/10 rounded-xl">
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
                                  className={`min-h-[36px] py-1 px-2 text-xs font-semibold transition-all inline-flex items-center justify-center gap-1 touch-manipulation rounded-lg ${
                                    isLocked
                                      ? 'text-slate-500 opacity-60 cursor-not-allowed'
                                      : active
                                        ? 'bg-emerald-400 text-slate-950 cursor-pointer'
                                        : 'text-slate-300 hover:text-white cursor-pointer'
                                  }`}
                                >
                                  {isLocked && <Lock className="w-3 h-3 shrink-0" />}
                                  <span>{cfg.label}</span>
                                  {diffKey === 'turbo' && (
                                    <span className="text-[10px] font-extrabold">
                                      {isLocked ? '10+' : '2x'}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/60 border border-white/10 rounded-xl">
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
                                  className={`min-h-[36px] py-1 px-2 text-xs font-semibold transition-all cursor-pointer touch-manipulation rounded-lg ${
                                    active
                                      ? 'bg-amber-400 text-slate-950'
                                      : 'text-slate-300 hover:text-white'
                                  }`}
                                >
                                  {cfg.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Hero Center CTA with generous breathing space */}
              <div className="my-auto flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => startGame()}
                  className={`w-full min-h-[54px] py-3.5 px-6 rounded-2xl text-slate-950 font-display font-extrabold text-base transition-all cursor-pointer touch-manipulation inline-flex items-center justify-center gap-2 ${
                    gameMode === 'leveled'
                      ? 'bg-gradient-to-b from-emerald-300 to-emerald-400 hover:from-emerald-200 hover:to-emerald-300 border-b-4 border-emerald-600 active:translate-y-0.5 active:border-b-2 shadow-[0_12px_30px_-6px_rgba(16,185,129,0.45)]'
                      : gameMode === 'league'
                        ? 'bg-gradient-to-b from-sky-300 to-indigo-400 hover:from-sky-200 hover:to-indigo-300 border-b-4 border-indigo-600 active:translate-y-0.5 active:border-b-2 shadow-[0_12px_30px_-6px_rgba(56,189,248,0.45)]'
                        : 'bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 border-b-4 border-amber-600 active:translate-y-0.5 active:border-b-2 shadow-[0_12px_30px_-6px_rgba(245,158,11,0.45)]'
                  }`}
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>
                    {gameMode === 'leveled'
                      ? `Seviye ${selectedLevel}'e Başla`
                      : gameMode === 'league'
                        ? 'Lig Maçına Başla'
                        : 'Uçuşa Başla'}
                  </span>
                </button>

                {/* Clean 2-button Daily Login & Secret Vault bar */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsDailyLoginOpen(true)}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-2xl border flex items-center justify-between gap-1.5 text-left transition-colors cursor-pointer touch-manipulation ${
                      dailyLoginClaimable
                        ? 'bg-emerald-500/15 border-emerald-400/55 hover:bg-emerald-500/25'
                        : 'bg-white/[0.035] border-white/[0.08] hover:border-amber-400/40'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Gift className={`w-3.5 h-3.5 shrink-0 ${dailyLoginClaimable ? 'text-emerald-300' : 'text-amber-300'}`} />
                      <span className="text-[11px] font-bold text-slate-200 truncate">
                        Günlük ({dailyLoginNextDay}/7)
                      </span>
                    </div>
                    {dailyLoginClaimable && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black animate-pulse shrink-0">
                        Al!
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSecretVaultOpen(true)}
                    className={`min-h-[42px] px-2.5 py-1.5 rounded-2xl border flex items-center justify-between gap-1.5 text-left transition-colors cursor-pointer touch-manipulation ${
                      secretQuestClaimableCount > 0
                        ? 'bg-violet-500/25 border-violet-400/70 hover:bg-violet-500/35'
                        : 'bg-white/[0.035] border-white/[0.08] hover:border-violet-400/45'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-200 truncate">
                        Gizli ({ownedSecretCosmeticCount}/24)
                      </span>
                    </div>
                    {secretQuestClaimableCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-violet-400 text-slate-950 text-[9px] font-black animate-pulse shrink-0">
                        {secretQuestClaimableCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Compact 3-Card Competitive Strip (League / Streak / Trophy Road) */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void refreshServerSeason();
                      setCompetitiveTab('league');
                      setIsCompetitiveOpen(true);
                    }}
                    className="relative min-h-[42px] px-2 py-1.5 rounded-2xl bg-white/[0.035] border border-white/[0.08] hover:border-amber-400/50 text-left transition-colors cursor-pointer touch-manipulation"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className="text-[10px] font-black truncate"
                        style={{ color: leagueProgress.tier.color }}
                      >
                        {leagueProgress.tier.shortName}
                      </span>
                      {leagueClaimableCount > 0 && (
                        <span className="px-1 rounded-full bg-emerald-400 text-slate-950 text-[8px] font-black shrink-0">
                          {leagueClaimableCount}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-300 truncate">
                      {seasonLeague.leaguePoints} LP
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCompetitiveTab('streak');
                      setIsCompetitiveOpen(true);
                    }}
                    className="relative min-h-[42px] px-2 py-1.5 rounded-2xl bg-white/[0.035] border border-white/[0.08] hover:border-orange-400/50 text-left transition-colors cursor-pointer touch-manipulation"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-orange-300 truncate">
                        <Flame className="w-3 h-3 shrink-0" />
                        <span>Seri</span>
                      </span>
                      {streakClaimableCount > 0 && (
                        <span className="px-1 rounded-full bg-emerald-400 text-slate-950 text-[8px] font-black shrink-0">
                          {streakClaimableCount}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-300 truncate">
                      {winStreak.currentStreak} (R:{winStreak.bestStreak})
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCompetitiveTab('trophy');
                      setIsCompetitiveOpen(true);
                    }}
                    className="relative min-h-[42px] px-2 py-1.5 rounded-2xl bg-white/[0.035] border border-white/[0.08] hover:border-cyan-400/50 text-left transition-colors cursor-pointer touch-manipulation"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-300 truncate">
                        <Trophy className="w-3 h-3 shrink-0" />
                        <span>Kupa</span>
                      </span>
                      {trophySummary.claimableCount > 0 && (
                        <span className="px-1 rounded-full bg-emerald-400 text-slate-950 text-[8px] font-black shrink-0">
                          {trophySummary.claimableCount}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-300 truncate">
                      {trophyRoad.trophies.toLocaleString('tr-TR')} 🏆
                    </div>
                  </button>
                </div>

                {/* Daily Arena (60s/Boss) & Craft/Gift Quick Row */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsDailyArenaOpen(true)}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-2xl border border-rose-400/40 bg-rose-500/12 hover:bg-rose-500/22 flex items-center justify-between gap-1.5 text-left transition-colors cursor-pointer touch-manipulation"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Swords className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-100 truncate">
                        Günlük Arena
                      </span>
                    </div>
                    {dailyArenaPendingCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-400 text-slate-950 text-[9px] font-black shrink-0">
                        {dailyArenaPendingCount}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCraftGiftTab(pendingGiftsCount > 0 ? 'inbox' : 'craft');
                      setIsCraftGiftOpen(true);
                    }}
                    className="min-h-[40px] px-2.5 py-1.5 rounded-2xl border border-fuchsia-400/40 bg-fuchsia-500/12 hover:bg-fuchsia-500/22 flex items-center justify-between gap-1.5 text-left transition-colors cursor-pointer touch-manipulation"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Hammer className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
                      <span className="text-[11px] font-bold text-slate-100 truncate">
                        Atölye & Hediye
                      </span>
                    </div>
                    {pendingGiftsCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black animate-pulse shrink-0">
                        {pendingGiftsCount}!
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Single Uncrowded Quick Tools Dock (Portrait only; Landscape has it under stage) */}
              {!isLandscape && (
                <div className="grid grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void refreshServerSeason();
                      setIsBattlePassOpen(true);
                    }}
                    className="relative min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-amber-300 text-[10px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-amber-400/50 hover:bg-white/[0.08]"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Pass {bpLevelProgress.level}</span>
                    {bpUnclaimedCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsShopOpen(false);
                      setIsSellOpen(true);
                    }}
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-emerald-300 text-[10px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-emerald-400/50 hover:bg-white/[0.08]"
                  >
                    <Tag className="w-4 h-4 shrink-0" />
                    <span>Satış</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSavedCharsOpen(true)}
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-indigo-300 text-[10px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-indigo-400/50 hover:bg-white/[0.08]"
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
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-cyan-300 text-[10px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-cyan-400/50 hover:bg-white/[0.08]"
                  >
                    <Box className="w-4 h-4 shrink-0" />
                    <span>3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(true)}
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-sky-300 text-[10px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.04] border border-white/[0.08] hover:border-sky-400/50 hover:bg-white/[0.08]"
                  >
                    <SettingsIcon className="w-4 h-4 shrink-0" />
                    <span>Ayarlar</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* NORMAL ARAYÜZ (Asıl Arayüz): Full feature panels ready on the start screen */
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-3 pt-1.5 pb-2.5 flex flex-col gap-2">
              {/* Game Mode Selector */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                  <span>Oyun Modu</span>
                  <span className="text-slate-200 font-medium truncate max-w-[65%]">
                    {GAME_MODE_CONFIGS[gameMode].description}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
                  {(['classic', 'leveled', 'league'] as GameMode[]).map((modeKey) => {
                    const cfg = GAME_MODE_CONFIGS[modeKey];
                    const active = gameMode === modeKey;
                    return (
                      <button
                        key={modeKey}
                        type="button"
                        onClick={() => switchGameMode(modeKey)}
                        className={`min-h-[40px] py-1.5 px-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1 touch-manipulation rounded-xl ${
                          active
                            ? modeKey === 'leveled'
                              ? 'bg-emerald-400 text-slate-950 shadow-md'
                              : modeKey === 'league'
                                ? 'bg-sky-400 text-slate-950 shadow-md'
                                : 'bg-amber-400 text-slate-950 shadow-md'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{cfg.label}</span>
                        {modeKey === 'leveled' && (
                          <span
                            className={`text-[10px] font-mono-num font-extrabold px-1 py-0.5 rounded ${
                              active
                                ? 'bg-emerald-950/20 text-emerald-950'
                                : 'bg-emerald-500/20 text-emerald-300'
                            }`}
                          >
                            Sv.{unlockedLevel}
                          </span>
                        )}
                        {modeKey === 'league' && (
                          <span
                            className={`text-[10px] font-mono-num font-extrabold px-1 py-0.5 rounded ${
                              active
                                ? 'bg-sky-950/20 text-sky-950'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {leagueProgress.tier.shortName}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {gameMode === 'league' && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-sky-500/12 border border-sky-400/40">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-sky-200 truncate">
                      {leagueProgress.tier.name} · {leagueProgress.divisionLabel} ({seasonLeague.leaguePoints} LP)
                    </div>
                    <div className="text-[10px] text-slate-300 truncate">
                      Hedef: {currentLeagueRules.winTargetScore} Skor (+{currentLeagueRules.peanutWinBonus}F) · Hareketli & Altın Lig Kapıları
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void refreshServerSeason();
                      setCompetitiveTab('league');
                      setIsCompetitiveOpen(true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-sky-400/20 hover:bg-sky-400/30 border border-sky-400/50 text-sky-200 text-[11px] font-extrabold shrink-0 cursor-pointer"
                  >
                    Lig Ödülleri
                  </button>
                </div>
              )}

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

              {/* Play Style / Body Type & Difficulty Row (2 columns in landscape for compact layout) */}
              <div className="grid grid-cols-1 landscape:grid-cols-2 gap-2">
                {gameMode === 'leveled' ? (
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                      <span>
                        Seviyeli Oynanış{' '}
                        <span className="text-[10px] text-emerald-300 font-semibold">(Özel Mod)</span>
                      </span>
                      <span className="text-slate-200 font-medium">
                        {LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].subtitle}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
                      {(['classic', 'gravity_ears', 'trunk_swing'] as LeveledPlayStyle[]).map(
                        (styleKey) => {
                          const cfg = LEVELED_PLAY_STYLE_CONFIGS[styleKey];
                          const active = leveledPlayStyle === styleKey;
                          return (
                            <button
                              key={styleKey}
                              type="button"
                              onClick={() => setLeveledPlayStyle(styleKey)}
                              className={`min-h-[40px] py-1.5 px-1.5 text-[11px] font-semibold transition-all touch-manipulation rounded-xl leading-tight ${
                                active
                                  ? 'bg-emerald-400 text-slate-950 shadow-sm cursor-pointer'
                                  : 'text-slate-300 hover:text-white cursor-pointer'
                              }`}
                            >
                              {cfg.label}
                            </button>
                          );
                        }
                      )}
                    </div>
                    <div className="mt-1 px-0.5 text-[10px] text-slate-400 leading-snug">
                      {LEVELED_PLAY_STYLE_CONFIGS[leveledPlayStyle].description}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                      <span>
                        Fil Yapısı{' '}
                        <span className="text-[10px] text-slate-500">
                          ({gameMode === 'league' ? 'Ligde Normal' : 'Klasik'})
                        </span>
                      </span>
                      <span className="text-slate-200 font-medium">
                        {BODY_TYPE_CONFIGS[activeBodyType].subtitle}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
                      {(['slim', 'normal', 'chubby'] as BodyType[]).map((bt) => {
                        const cfg = BODY_TYPE_CONFIGS[bt];
                        const active = activeBodyType === bt;
                        const lockedMode = gameMode === 'league' && bt !== 'normal';
                        return (
                          <button
                            key={bt}
                            type="button"
                            disabled={lockedMode}
                            onClick={() => setActiveBodyType(bt)}
                            className={`min-h-[40px] py-1.5 px-2 text-xs font-semibold transition-all touch-manipulation rounded-xl ${
                              lockedMode
                                ? 'text-slate-600 opacity-45 cursor-not-allowed'
                                : active
                                  ? 'bg-sky-400 text-slate-950 shadow-sm cursor-pointer'
                                  : 'text-slate-300 hover:text-white cursor-pointer'
                            }`}
                          >
                            {cfg.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-0.5">
                    <span>Zorluk</span>
                    <span className="text-slate-200 font-medium">
                      {gameMode === 'league'
                        ? `${leagueProgress.tier.shortName} Kuralları`
                        : gameMode === 'leveled' && !isLeveledTurboUnlocked
                          ? '10. Sv sonrası Turbo'
                          : DIFFICULTY_CONFIGS[activeDifficulty].description}
                    </span>
                  </div>
                  {gameMode === 'league' ? (
                    <div className="min-h-[48px] px-3 py-1.5 rounded-2xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-between text-xs font-bold text-sky-200">
                      <span>Dereceli ({leagueProgress.tier.shortName})</span>
                      <span className="text-[11px] font-mono-num text-amber-300">
                        {Math.round(currentLeagueRules.speedMultiplier * 100)}% Hız · {currentLeagueRules.winTargetScore}+ Kazan
                      </span>
                    </div>
                  ) : gameMode === 'leveled' ? (
                    <div className="grid grid-cols-2 gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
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
                            className={`min-h-[40px] py-1.5 px-2 text-xs font-semibold transition-all inline-flex items-center justify-center gap-1 touch-manipulation rounded-xl ${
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
                    <div className="grid grid-cols-3 gap-1 p-1 bg-white/[0.04] border border-white/10 rounded-2xl">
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
                            className={`min-h-[40px] py-1.5 px-2 text-xs font-semibold transition-all cursor-pointer touch-manipulation rounded-xl ${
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
                className={`w-full min-h-[50px] py-3 px-6 rounded-2xl text-slate-950 font-display font-extrabold text-base transition-all cursor-pointer touch-manipulation inline-flex items-center justify-center gap-2 ${
                  gameMode === 'leveled'
                    ? 'bg-gradient-to-b from-emerald-300 to-emerald-400 hover:from-emerald-200 hover:to-emerald-300 border-b-4 border-emerald-600 active:translate-y-0.5 active:border-b-2 shadow-[0_10px_28px_-6px_rgba(16,185,129,0.45)]'
                    : gameMode === 'league'
                      ? 'bg-gradient-to-b from-sky-300 to-indigo-400 hover:from-sky-200 hover:to-indigo-300 border-b-4 border-indigo-600 active:translate-y-0.5 active:border-b-2 shadow-[0_10px_28px_-6px_rgba(56,189,248,0.45)]'
                      : 'bg-gradient-to-b from-amber-300 to-amber-400 hover:from-amber-200 hover:to-amber-300 border-b-4 border-amber-600 active:translate-y-0.5 active:border-b-2 shadow-[0_10px_28px_-6px_rgba(245,158,11,0.45)]'
                }`}
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>
                  {gameMode === 'leveled'
                    ? `Seviye ${selectedLevel}'e Başla`
                    : gameMode === 'league'
                      ? 'Lig Maçına Başla'
                      : 'Uçuşa Başla'}
                </span>
              </button>

              {/* Battle Pass Season Strip */}
              <button
                type="button"
                onClick={() => {
                  void refreshServerSeason();
                  setIsBattlePassOpen(true);
                }}
                className="w-full px-3 py-2 text-left transition-colors cursor-pointer touch-manipulation rounded-2xl bg-gradient-to-r from-amber-500/12 via-slate-900/75 to-emerald-500/10 border border-amber-400/35 hover:border-amber-300/60 backdrop-blur-sm"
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

              {/* Daily Login Rewards + Secret Vault Row right below Battle Pass */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsDailyLoginOpen(true)}
                  className={`px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation flex items-center justify-between gap-1.5 ${
                    dailyLoginClaimable
                      ? 'bg-gradient-to-r from-emerald-500/20 to-amber-500/15 border-emerald-400/60 hover:border-emerald-300'
                      : 'bg-white/[0.035] border-white/10 hover:border-amber-400/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                        dailyLoginClaimable
                          ? 'bg-emerald-400/20 border-emerald-400/60 text-emerald-300'
                          : 'bg-amber-400/15 border-amber-400/40 text-amber-300'
                      }`}
                    >
                      <Gift className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-white truncate">
                        Günlük Giriş
                      </div>
                      <div className="text-[10px] font-semibold text-amber-200/85 truncate">
                        Gün {dailyLoginNextDay}/7 · {dailyLogin.streak} Seri
                      </div>
                    </div>
                  </div>
                  {dailyLoginClaimable && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black animate-pulse shrink-0">
                      Al!
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsSecretVaultOpen(true)}
                  className={`px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation flex items-center justify-between gap-1.5 ${
                    secretQuestClaimableCount > 0
                      ? 'bg-gradient-to-r from-violet-500/25 to-fuchsia-500/15 border-violet-400/70 hover:border-violet-300'
                      : 'bg-violet-950/35 border-violet-500/35 hover:border-violet-400/60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-violet-500/20 border border-violet-400/50 flex items-center justify-center shrink-0 text-violet-300">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-white truncate">
                        Gizli Mahzen
                      </div>
                      <div className="text-[10px] font-semibold text-violet-200/85 truncate font-mono-num">
                        {ownedSecretCosmeticCount}/24 Gizli
                      </div>
                    </div>
                  </div>
                  {secretQuestClaimableCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-violet-400 text-slate-950 text-[9px] font-black animate-pulse shrink-0">
                      {secretQuestClaimableCount}!
                    </span>
                  )}
                </button>
              </div>

              {/* Competitive Hub 3-Card Row: Sezon Ligleri / Seri Rekor / Kupa Yolu */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void refreshServerSeason();
                    setCompetitiveTab('league');
                    setIsCompetitiveOpen(true);
                  }}
                  className="px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation bg-white/[0.035] border-white/10 hover:border-amber-400/50"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[11px] font-extrabold truncate"
                      style={{ color: leagueProgress.tier.color }}
                    >
                      {leagueProgress.tier.shortName} Ligi
                    </span>
                    {leagueClaimableCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black shrink-0">
                        {leagueClaimableCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono-num font-bold text-slate-200 truncate">
                    {seasonLeague.leaguePoints} LP
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCompetitiveTab('streak');
                    setIsCompetitiveOpen(true);
                  }}
                  className="px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation bg-white/[0.035] border-white/10 hover:border-orange-400/50"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-orange-300 truncate">
                      <Flame className="w-3.5 h-3.5 shrink-0" />
                      <span>Seri Rekor</span>
                    </span>
                    {streakClaimableCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black shrink-0">
                        {streakClaimableCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono-num font-bold text-slate-200 truncate">
                    {winStreak.currentStreak} Seri · R:{winStreak.bestStreak}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCompetitiveTab('trophy');
                    setIsCompetitiveOpen(true);
                  }}
                  className="px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation bg-white/[0.035] border-white/10 hover:border-cyan-400/50"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-300 truncate">
                      <Trophy className="w-3.5 h-3.5 shrink-0" />
                      <span>Kupa Yolu</span>
                    </span>
                    {trophySummary.claimableCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black shrink-0">
                        {trophySummary.claimableCount}
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono-num font-bold text-slate-200 truncate">
                    {trophyRoad.trophies.toLocaleString('tr-TR')} Kupa · {trophySummary.unlockedCount}/
                    {TROPHY_ROAD_TOTAL_NODES}
                  </div>
                </button>
              </div>

              {/* Daily Arena (Boss + 60s Time Attack) & Craft / Player Gifting Row */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsDailyArenaOpen(true)}
                  className="px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation flex items-center justify-between gap-1.5 bg-gradient-to-r from-rose-500/15 to-amber-500/10 border-rose-400/45 hover:border-rose-300"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0 text-rose-300">
                      <Swords className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-white truncate">
                        Günlük Arena
                      </div>
                      <div className="text-[10px] font-semibold text-rose-200/85 truncate font-mono-num">
                        60s: {dailyArena.bestTimeAttackScore} · Boss: {dailyArena.dailyBossDefeated ? '✓' : 'Aktif'}
                      </div>
                    </div>
                  </div>
                  {dailyArenaPendingCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-rose-400 text-slate-950 text-[9px] font-black shrink-0">
                      {dailyArenaPendingCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCraftGiftTab(pendingGiftsCount > 0 ? 'inbox' : 'craft');
                    setIsCraftGiftOpen(true);
                  }}
                  className="px-2.5 py-2 rounded-2xl border text-left transition-colors cursor-pointer touch-manipulation flex items-center justify-between gap-1.5 bg-gradient-to-r from-fuchsia-500/15 to-cyan-500/10 border-fuchsia-400/45 hover:border-fuchsia-300"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-fuchsia-500/20 border border-fuchsia-400/50 flex items-center justify-center shrink-0 text-fuchsia-300">
                      <Hammer className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold text-white truncate">
                        Atölye & Hediye
                      </div>
                      <div className="text-[10px] font-semibold text-fuchsia-200/85 truncate">
                        {pendingGiftsCount > 0 ? `${pendingGiftsCount} Yeni Hediye!` : '3→1 Craft & Kutu Yolla'}
                      </div>
                    </div>
                  </div>
                  {pendingGiftsCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-slate-950 text-[9px] font-black animate-pulse shrink-0">
                      {pendingGiftsCount}!
                    </span>
                  )}
                </button>
              </div>

              {/* Owned Inventory Summary Strip */}
              <button
                type="button"
                onClick={() => {
                  setIsSellOpen(false);
                  setShopInitialTab('cosmetics');
                  setIsShopOpen(true);
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.035] border border-white/10 hover:border-amber-400/35"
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
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-emerald-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-emerald-400/50 hover:bg-white/[0.08]"
                  >
                    <Tag className="w-4 h-4 shrink-0" />
                    <span>Satış</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSavedCharsOpen(true)}
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-indigo-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-indigo-400/50 hover:bg-white/[0.08]"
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
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-cyan-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-cyan-400/50 hover:bg-white/[0.08]"
                  >
                    <Box className="w-4 h-4 shrink-0" />
                    <span>3D Market</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(true)}
                    className="min-h-[46px] flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 text-sky-300 text-[11px] font-bold transition-colors cursor-pointer touch-manipulation rounded-2xl bg-white/[0.045] border border-white/10 hover:border-sky-400/50 hover:bg-white/[0.08]"
                  >
                    <SettingsIcon className="w-4 h-4 shrink-0" />
                    <span>Ayarlar</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Native Mobile Bottom Navigation Bar */}
          <nav
            aria-label="Alt Mobil Menü"
            className={`shrink-0 grid grid-cols-5 items-center z-20 mx-2.5 mb-[max(0.45rem,env(safe-area-inset-bottom))] rounded-2xl backdrop-blur-xl px-1.5 py-1 ${
              isFerahUi
                ? 'bg-slate-900/65 border border-white/[0.07] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.75)]'
                : 'bg-slate-900/85 border border-white/10 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.8)]'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setIsShopOpen(false);
                setIsSellOpen(false);
                setIsDailyQuestsOpen(false);
                setIsLeaderboardOpen(false);
                setIsBattlePassOpen(false);
                setProfileModalMode(null);
                setIsSettingsOpen(false);
                setIsAchievementsOpen(false);
                setIsIslandsMapOpen(false);
                setIsSavedCharsOpen(false);
                setIsSecretVaultOpen(false);
                setIsDailyLoginOpen(false);
                setIsCompetitiveOpen(false);
                setIsDailyArenaOpen(false);
                setIsCraftGiftOpen(false);
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                !anyModalOpen
                  ? 'text-amber-300 bg-white/[0.08]'
                  : 'text-slate-400 hover:text-slate-200'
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
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                isShopOpen
                  ? 'text-purple-300 bg-white/[0.08]'
                  : 'text-slate-400 hover:text-slate-200'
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
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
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
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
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
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer touch-manipulation ${
                isLeaderboardOpen
                  ? 'text-amber-300 bg-white/[0.08]'
                  : 'text-slate-400 hover:text-slate-200'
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
        equippedNameEffectId={profileCustomization.nameEffectId}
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
        isCreator={creatorActive}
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
        uiTheme={uiTheme}
        onChangeUiTheme={setUiTheme}
        playerName={customDisplayName || user?.displayName || 'Misafir Fil'}
        equippedNameColor={activeNameColor}
        equippedNameEffectId={profileCustomization.nameEffectId}
        isGuest={!user || user.isGuest}
        onOpenGuestRename={() => setIsGuestNameModalOpen(true)}
        onOpenAuth={() => {
          setAuthModalMode(user?.isGuest ? 'register' : 'login');
          setIsAuthModalOpen(true);
        }}
        cloudSyncStatus={cloudSyncStatus}
        lastCloudSyncedAtMs={lastCloudSyncedAtMs}
        lastLocalSavedAtMs={lastLocalSavedAtMs}
        cloudSyncErrorMsg={cloudSyncErrorMsg}
        onSyncCloudNow={handleManualCloudSync}
        canInstallPwa={canInstallPwa}
        onInstallPwa={handleInstallPwa}
        dynamicWeatherEnabled={dynamicWeatherEnabled}
        onChangeDynamicWeather={setDynamicWeatherEnabled}
      />

      <GameIntroOverlay
        isOpen={isIntroOpen}
        bodyType={activeBodyType}
        equipped={activeEquipped}
        onFinish={() => setIsIntroOpen(false)}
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
          if (bestLocal > 0) {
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
          }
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
        currentNameEffectId={profileCustomization.nameEffectId}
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
          onUnlockEverythingAllInOne={unlockEverythingAllInOne}
          onGrantSecretTuxedo={grantSecretTuxedo}
          onGrantCreatorTonySuit={grantCreatorTonySuit}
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
          onGrantMythicCrates={grantMythicCrates}
          onGrantAllTrophyRewards={grantAllTrophyRewards}
          onGrantAllRedCrateItems={grantAllRedCrateItems}
          onAddCreatorTrophies={addCreatorTrophies}
          onAddCreatorStreak={addCreatorStreak}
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
          peanutBank={peanutBank}
          onAddPeanuts={(amount) => {
            const next = Math.max(0, Math.min(9999999, Math.floor(peanutBankRef.current + amount)));
            peanutBankRef.current = next;
            profileUpdatedAtMsRef.current = Date.now();
            setPeanutBank(next);
            soundEngine.playPeanut();
          }}
          onSetPeanutBank={(amount) => {
            const clamped = Math.max(0, Math.min(9999999, Math.floor(Number(amount) || 0)));
            peanutBankRef.current = clamped;
            profileUpdatedAtMsRef.current = Date.now();
            setPeanutBank(clamped);
            soundEngine.playPeanut();
          }}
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
          onCleanupDuplicateLeaderboards={async () => {
            if (!user) return { removedCount: 0, leveledRemovedCount: 0 };
            const res = await cleanupDuplicateLeaderboardEntries(user);
            return {
              removedCount: res.removedCount,
              leveledRemovedCount: res.leveledRemovedCount,
            };
          }}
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
            const allIds = PROFILE_ITEMS.filter((p) => p.unlockSource !== 'league').map((p) => p.id);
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
              const next = Array.from(new Set([...prev, ...secretIds])).slice(0, 120).sort();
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
            const nextSeason = await advanceServerSeasonForTest(serverSeasonRef.current.seasonNumber);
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
            setSeasonLeague((prev) => {
              const next = rolloverSeasonLeagueState(
                prev,
                nextSeason.seasonNumber,
                Date.now() + serverOffsetMsRef.current
              );
              seasonLeagueRef.current = next;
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
          secretQuestsState={secretQuests}
          unlockedIds={unlockedIds}
          onCompleteSecretQuest={(questId) => {
            const def = SECRET_QUEST_BY_ID[questId];
            if (!def) return;
            const curVal = secretQuestsRef.current.progress[questId] || 0;
            if (curVal < def.target) {
              advanceSecretQuests([{ id: questId, mode: 'set', value: def.target }]);
            } else {
              handleClaimSecretQuest(questId);
            }
          }}
          onResetSecretQuest={(questId) => {
            const def = SECRET_QUEST_BY_ID[questId];
            setSecretQuests((prev) => {
              const nextProg = { ...prev.progress };
              delete nextProg[questId];
              const nextClaimed = prev.claimedIds.filter((id) => id !== questId);
              const next = { progress: nextProg, claimedIds: nextClaimed };
              secretQuestsRef.current = next;
              return next;
            });
            if (def) {
              const lockSet = new Set(def.rewardCosmeticIds);
              setUnlockedIds((prev) => {
                const next = prev.filter((id) => !lockSet.has(id));
                unlockedIdsRef.current = next;
                return next;
              });
            }
          }}
          onUnlockAllSecretQuestsAndItems={() => {
            const nextProg: Record<string, number> = {};
            const allQIds: string[] = [];
            for (const q of SECRET_QUESTS) {
              nextProg[q.id] = q.target;
              allQIds.push(q.id);
            }
            const nextSecret = { progress: nextProg, claimedIds: allQIds };
            secretQuestsRef.current = nextSecret;
            setSecretQuests(nextSecret);
            const allSecretIds = SECRET_VAULT_COSMETICS.map((c) => c.id);
            setUnlockedIds((prev) => {
              const next = Array.from(new Set([...prev, ...allSecretIds])).sort();
              unlockedIdsRef.current = next;
              return next;
            });
            soundEngine.playAchievementUnlock();
          }}
          onLockAllSecretQuestsAndItems={() => {
            const emptySecret = createEmptySecretQuestState();
            secretQuestsRef.current = emptySecret;
            setSecretQuests(emptySecret);
            const secretIdSet = new Set(SECRET_VAULT_COSMETICS.map((c) => c.id));
            setUnlockedIds((prev) => {
              const next = prev.filter((id) => !secretIdSet.has(id));
              unlockedIdsRef.current = next;
              return next;
            });
            setActiveEquipped((prev) => ({
              ...prev,
              hat: secretIdSet.has(prev.hat) ? 'hat_none' : prev.hat,
              glasses: secretIdSet.has(prev.glasses) ? 'glasses_none' : prev.glasses,
              skin: secretIdSet.has(prev.skin) ? 'skin_classic' : prev.skin,
              suit: secretIdSet.has(prev.suit) ? 'suit_none' : prev.suit,
            }));
          }}
          onToggleSecretCosmetic={(cosmeticId) => {
            const item = COSMETIC_BY_ID[cosmeticId];
            if (!item) return;
            const currentlyUnlocked = unlockedIdsRef.current.includes(cosmeticId);
            if (currentlyUnlocked) {
              setUnlockedIds((prev) => {
                const next = prev.filter((id) => id !== cosmeticId);
                unlockedIdsRef.current = next;
                return next;
              });
              setActiveEquipped((prev) =>
                prev[item.category] === cosmeticId
                  ? { ...prev, [item.category]: DEFAULT_COSMETIC_BY_CATEGORY[item.category] }
                  : prev
              );
            } else {
              setUnlockedIds((prev) => {
                const next = Array.from(new Set([...prev, cosmeticId])).sort();
                unlockedIdsRef.current = next;
                return next;
              });
              setActiveEquipped((prev) => ({ ...prev, [item.category]: cosmeticId }));
              soundEngine.playCrateUnlock();
            }
          }}
          dailyLoginState={dailyLogin}
          onResetDailyLoginToday={() => {
            const fresh = createDefaultDailyLoginState();
            dailyLoginRef.current = fresh;
            setDailyLogin(fresh);
          }}
          onAdvanceDailyLoginDay={() => {
            const d = new Date();
            d.setDate(d.getDate() - 1);
            const yKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
              d.getDate()
            ).padStart(2, '0')}`;
            setDailyLogin((prev) => {
              const next: DailyLoginState = {
                lastClaimDateKey: yKey,
                streak: Math.max(1, prev.streak),
                totalDaysClaimed: Math.max(1, prev.totalDaysClaimed),
                cycleDay: Math.max(1, Math.min(7, prev.cycleDay || 1)),
              };
              dailyLoginRef.current = next;
              return next;
            });
          }}
          onOpenDailyLoginModal={() => setIsDailyLoginOpen(true)}
          onOpenSecretVaultModal={() => setIsSecretVaultOpen(true)}
        />
      )}

      <BattlePassModal
        isOpen={isBattlePassOpen}
        onClose={() => setIsBattlePassOpen(false)}
        battlePass={battlePass}
        serverSeason={serverSeason}
        serverOffsetMs={serverOffsetMs}
        peanutBank={peanutBank}
        dailyLogin={dailyLogin}
        onOpenDailyLogin={() => {
          setIsBattlePassOpen(false);
          setIsDailyLoginOpen(true);
        }}
        onBuyPremium={handleBuyPremiumPass}
        onClaimReward={handleClaimBattlePassReward}
        onClaimAllAvailable={handleClaimAllBattlePassRewards}
        onClaimQuest={handleClaimBattlePassQuest}
      />

      <CompetitiveHubModal
        isOpen={isCompetitiveOpen}
        onClose={() => setIsCompetitiveOpen(false)}
        initialTab={competitiveTab}
        seasonLeague={seasonLeague}
        winStreak={winStreak}
        trophyRoad={trophyRoad}
        serverSeason={serverSeason}
        serverOffsetMs={serverOffsetMs}
        onClaimLeagueTier={handleClaimLeagueTier}
        onClaimAllLeagueTiers={handleClaimAllLeagueTiers}
        onClaimStreakMilestone={handleClaimStreakMilestone}
        onClaimAllStreakMilestones={handleClaimAllStreakMilestones}
        onClaimTrophyNode={handleClaimTrophyNode}
        onClaimAllTrophyNodes={handleClaimAllTrophyNodes}
        bodyType={activeBodyType}
        equipped={activeEquipped}
        displayName={customDisplayName || user?.displayName || 'Oyuncu'}
        unlockedIds={unlockedIds}
        unlockedProfileIds={unlockedProfileIds}
        unlockedNameColors={unlockedNameColors}
        onPlayLeagueMode={() => {
          setIsCompetitiveOpen(false);
          switchGameMode('league');
          startGame();
        }}
      />

      <SecretVaultModal
        isOpen={isSecretVaultOpen}
        onClose={() => setIsSecretVaultOpen(false)}
        secretQuestsState={secretQuests}
        unlockedIds={unlockedIds}
        equipped={activeEquipped}
        bodyType={activeBodyType}
        gameMode={gameMode}
        isCreator={creatorActive}
        onClaimQuest={handleClaimSecretQuest}
        onEquipCosmetic={(item) => handleEquipCosmetic(item)}
      />

      <DailyLoginModal
        isOpen={isDailyLoginOpen}
        onClose={() => setIsDailyLoginOpen(false)}
        dailyLogin={dailyLogin}
        todayKey={todayDateKeyForMenu}
        onClaimToday={handleClaimDailyLogin}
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

      <DailyArenaModal
        isOpen={isDailyArenaOpen}
        onClose={() => setIsDailyArenaOpen(false)}
        dailyArena={sanitizeDailyArenaState(dailyArena, todayDateKeyForMenu)}
        onStartTimeAttack={() => startDailyArenaRun('time_attack')}
        onStartDailyBoss={() => startDailyArenaRun('daily_boss')}
        onClaimTimeAttackTier={handleClaimTimeAttackTier}
      />

      <CraftAndGiftModal
        key={isCraftGiftOpen ? `craft-open-${craftGiftTab}` : 'craft-closed'}
        isOpen={isCraftGiftOpen}
        initialTab={craftGiftTab}
        onClose={() => setIsCraftGiftOpen(false)}
        peanutBank={peanutBank}
        unlockedIds={unlockedIds}
        equipped={activeEquipped}
        crateInventory={crateInventory}
        friends={friends}
        leaderboardPlayers={leaderboardEntries}
        currentUserUid={user?.uid}
        incomingGifts={incomingGifts}
        onCraftUpgrade={handleCraftUpgrade}
        onEquipCrafted={(item) => handleEquipCosmetic(item)}
        onSendGift={handleSendPlayerGift}
        onClaimGift={handleClaimPlayerGift}
        onDeleteClaimedGift={handleDeleteClaimedGift}
      />

      <ProgressionCelebrationOverlay
        item={celebrationQueue[0] || null}
        remainingCount={celebrationQueue.length}
        variant={gameState === 'PLAYING' ? 'toast' : 'modal'}
        onDismiss={dismissCurrentCelebration}
      />
    </div>
  );
}
