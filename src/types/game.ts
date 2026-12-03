export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'LEVEL_COMPLETE';

export type GameMode = 'classic' | 'leveled' | 'league';

export interface GameModeConfig {
  id: GameMode;
  label: string;
  description: string;
}

export const GAME_MODE_CONFIGS: Record<GameMode, GameModeConfig> = {
  classic: {
    id: 'classic',
    label: 'Klasik',
    description: 'Sonsuz rekor koşusu',
  },
  leveled: {
    id: 'leveled',
    label: 'Seviyeli',
    description: 'Bölümleri geç, ödül ve sıralama kas',
  },
  league: {
    id: 'league',
    label: 'Lig Modu',
    description: 'Dereceli arena! Lig kademene göre zorlaşır · 1.6x LP & Zafer Fıstığı',
  },
};

export type LeveledPlayStyle = 'classic' | 'gravity_ears' | 'trunk_swing';

export interface LeveledPlayStyleConfig {
  id: LeveledPlayStyle;
  label: string;
  subtitle: string;
  description: string;
  biomeId?: string;
  weatherId?: DynamicWeatherType;
}

export const LEVELED_PLAY_STYLE_CONFIGS: Record<LeveledPlayStyle, LeveledPlayStyleConfig> = {
  classic: {
    id: 'classic',
    label: 'Klasik',
    subtitle: 'Orijinal zıplama',
    description: 'Alıştığın klasik zıplama, borular ve bölüm adaları (Orijinal Seviyeli Mod).',
  },
  gravity_ears: {
    id: 'gravity_ears',
    label: 'Paraşüt & Gülle',
    subtitle: 'Kulak Aç · Gülle Dalışı',
    description: 'Basılı tut: kulak paraşütünü açıp termal rüzgarda süzül · Bırak: gülle gibi dalıp kristal duvarları kır!',
    biomeId: 'wind_canyon_thermals',
    weatherId: 'gale_thermals',
  },
  trunk_swing: {
    id: 'trunk_swing',
    label: 'Hortum Sarkaçı',
    subtitle: 'Tutun & Savrul',
    description: 'Basılı tut: hortumunla gök halkasına kancalanıp sallan · Bırak: fırlayarak fırtına bulutlarından sıyrıl!',
    biomeId: 'cloud_canopy_lanterns',
    weatherId: 'sky_lanterns',
  },
};

export type Difficulty = 'easy' | 'classic' | 'turbo';

export type BodyType = 'slim' | 'normal' | 'chubby';

export type CosmeticCategory = 'hat' | 'glasses' | 'skin' | 'trail' | 'suit' | 'pet';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export interface CosmeticItem {
  id: string;
  category: CosmeticCategory;
  name: string;
  rarity: Rarity;
  cost: number;
  dropOnly?: boolean;
  leveledOnly?: boolean;
  dropRateChance?: number;
  dropRateLabel?: string;
  hiddenUntilUnlocked?: boolean;
  previewColor: string;
  shape: string;
  accentColor?: string;
  isNew?: boolean;
  isSpecial?: boolean;
  isBlackCollection?: boolean;
  secretQuestOnly?: boolean;
  secretQuestId?: string;
  secretHint?: string;
  redCrateOnly?: boolean;
  leagueOnly?: boolean;
  trophyRoadOnly?: boolean;
  creatorOnly?: boolean;
}

export interface EquippedCosmetics {
  hat: string;
  glasses: string;
  skin: string;
  trail: string;
  suit: string;
  pet: string;
}

export interface SavedCharacterPreset {
  id: string;
  name: string;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
  nameColorId: string;
  savedAtMs: number;
}

export interface BodyTypeConfig {
  id: BodyType;
  label: string;
  subtitle: string;
  scaleX: number;
  scaleY: number;
  gravityMult: number;
  flapMult: number;
  hitboxRadius: number;
}

export const BODY_TYPE_CONFIGS: Record<BodyType, BodyTypeConfig> = {
  slim: {
    id: 'slim',
    label: 'Zayıf',
    subtitle: 'Hafif ve çevik',
    scaleX: 0.86,
    scaleY: 0.78,
    gravityMult: 0.88,
    flapMult: 0.94,
    hitboxRadius: 12,
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    subtitle: 'Dengeli uçuş',
    scaleX: 1,
    scaleY: 1,
    gravityMult: 1,
    flapMult: 1,
    hitboxRadius: 15,
  },
  chubby: {
    id: 'chubby',
    label: 'Obez',
    subtitle: 'Tosun ve ağır',
    scaleX: 1.24,
    scaleY: 1.28,
    gravityMult: 1.14,
    flapMult: 1.07,
    hitboxRadius: 19,
  },
};

export interface DifficultyConfig {
  id: Difficulty;
  label: string;
  description: string;
  speed: number;
  gravity: number;
  flapVelocity: number;
  gap: number;
  spawnInterval: number;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Rahat',
    description: 'Bol boşluk, süzülen hafif yerçekimi',
    speed: 175,
    gravity: 780,
    flapVelocity: -315,
    gap: 215,
    spawnInterval: 1.95,
  },
  classic: {
    id: 'classic',
    label: 'Klasik',
    description: 'Akıcı ve dengeli arcade temposu',
    speed: 225,
    gravity: 960,
    flapVelocity: -355,
    gap: 185,
    spawnInterval: 1.65,
  },
  turbo: {
    id: 'turbo',
    label: 'Turbo',
    description: 'Hızlı savan rüzgarı · +2x Skor Bonusu!',
    speed: 285,
    gravity: 1220,
    flapVelocity: -405,
    gap: 160,
    spawnInterval: 1.35,
  },
};

export interface UpgradesState {
  magnetLevel: number; // 0..5
  doublePeanutLevel: number; // 0..5
  shieldCount: number; // 0..99
}

export type CrateTier =
  | 'standard'
  | 'epic'
  | 'mythic'
  | 'outfit'
  | 'leveled_outfit'
  | 'special'
  | 'toon_chaos'
  | 'toon_pet'
  | 'toon_costume';

export interface CrateInventoryState {
  standard: number;
  epic: number;
  mythic: number;
  outfit: number;
  leveled_outfit: number;
  special?: number;
  toon_chaos?: number;
  toon_pet?: number;
  toon_costume?: number;
}

export type AchievementCategory = 'score' | 'flight' | 'level' | 'secret';
export type MedalTier = 'bronze' | 'silver' | 'gold' | 'diamond' | 'mythic';

export interface AchievementDefinition {
  id: string;
  category: AchievementCategory;
  medalTier: MedalTier;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
  rewardPeanuts: number;
  rewardCrateTier?: CrateTier;
  rewardProfileItemId?: string;
  isSecret?: boolean;
  secretHint?: string;
}

export type ProfileItemCategory =
  | 'profile_frame'
  | 'profile_bg'
  | 'profile_badge'
  | 'title'
  | 'name_effect'
  | 'score_effect'
  | 'entry_anim'
  | 'win_anim';

export interface ProfileCustomizationItem {
  id: string;
  category: ProfileItemCategory;
  name: string;
  description: string;
  rarity: Rarity;
  cost: number; // 0 if free/pass/level/achievement/league/trophy/streak exclusive
  unlockSource?:
    | 'default'
    | 'shop'
    | 'level'
    | 'battlepass'
    | 'achievement'
    | 'league'
    | 'trophy_road'
    | 'streak';
  unlockLevelReq?: number;
  previewColor: string;
  accentColor?: string;
  gradient?: string;
  animated?: boolean;
  badgeIcon?: string;
}

export type LeagueTierId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'platinum'
  | 'diamond'
  | 'master'
  | 'legend';

export interface SeasonLeagueArchive {
  seasonNumber: number;
  seasonName: string;
  highestLeague: LeagueTierId;
  peakPoints: number;
  endedAtMs: number;
}

export interface SeasonLeagueState {
  seasonNumber: number;
  leaguePoints: number;
  highestLeagueReached: LeagueTierId;
  peakPoints: number;
  claimedTiers: LeagueTierId[];
  matchesPlayed: number;
  archives: SeasonLeagueArchive[];
}

export interface WinStreakState {
  currentStreak: number;
  bestStreak: number;
  totalWins: number;
  totalLosses: number;
  lastRunOutcome: 'win' | 'loss' | 'none';
  lastRunAtMs: number;
  claimedMilestones: number[];
}

export interface TrophyRoadState {
  trophies: number;
  highestRunScore: number;
  claimedNodes: number[];
}

export interface ProfileCustomizationState {
  frameId: string;
  bgId: string;
  badgeId: string;
  titleId: string;
  nameEffectId: string;
  scoreEffectId: string;
  entryAnimId: string;
  winAnimId: string;
}

export type BattlePassRewardType =
  | 'peanuts'
  | 'pass_xp'
  | 'profile_frame'
  | 'profile_bg'
  | 'profile_badge'
  | 'title'
  | 'score_effect'
  | 'trail'
  | 'skin'
  | 'name_color'
  | 'name_effect'
  | 'entry_anim'
  | 'win_anim';

export interface BattlePassReward {
  level: number;
  track: 'free' | 'premium';
  type: BattlePassRewardType;
  label: string;
  amount?: number;
  itemId?: string;
  rarity: Rarity;
}

export type BattlePassQuestCategory =
  | 'daily'
  | 'weekly'
  | 'seasonal'
  | 'secret'
  | 'record'
  | 'games';

export type BattlePassQuestMetric =
  | 'pipes_total'
  | 'pipes_single'
  | 'peanuts_total'
  | 'peanuts_single'
  | 'crates_total'
  | 'games_played'
  | 'classic_score_single'
  | 'turbo_score_single'
  | 'new_records'
  | 'boss_defeats'
  | 'levels_completed'
  | 'secret_zero_peanut_run'
  | 'secret_quick_crash'
  | 'secret_shield_boss_win'
  | 'secret_lucky_33';

export interface BattlePassQuestDefinition {
  id: string;
  category: BattlePassQuestCategory;
  title: string;
  description: string;
  metric: BattlePassQuestMetric;
  target: number;
  rewardXp: number;
  isSecret?: boolean;
}

export interface BattlePassClaimRecord {
  id: string;
  seasonId: string;
  seasonNumber: number;
  level: number;
  track: 'free' | 'premium';
  label: string;
  claimedAtMs: number;
}

export interface BattlePassSeasonArchive {
  seasonId: string;
  seasonNumber: number;
  seasonName: string;
  themeColor: string;
  endedAtMs: number;
  passXp: number;
  reachedLevel: number;
  isPremium: boolean;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
}

export interface BattlePassState {
  seasonId: string;
  seasonNumber: number;
  passXp: number;
  isPremium: boolean;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
  dailyKey: string;
  weeklyKey: string;
  questProgress: Record<string, number>;
  questClaimedIds: string[];
  claimHistory: BattlePassClaimRecord[];
  archives: BattlePassSeasonArchive[];
}

export interface BattlePassServerSeason {
  seasonId: string;
  seasonNumber: number;
  seasonName: string;
  themeSubtitle: string;
  themeColor: string;
  startedAtMs: number;
  endsAtMs: number;
  premiumCost: number;
}

export interface FriendRecord {
  uid: string;
  displayName: string;
  addedAtMs: number;
}

export interface GameUser {
  uid: string;
  accountId: string;
  displayName: string;
  isGuest: boolean;
  isCreator: boolean;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  bestScore: number;
  difficulty: Difficulty;
  bodyType: BodyType;
  skinId?: string;
  hatId?: string;
  glassesId?: string;
  suitId?: string;
  petId?: string;
  nameColorId?: string;
  frameId?: string;
  bgId?: string;
  badgeId?: string;
  titleId?: string;
  nameEffectId?: string;
  playerLevel?: number;
  playerXp?: number;
  isCreator: boolean;
  hasCustomName?: boolean;
  lastNameChangeMs?: number;
  updatedAt?: unknown;
}

export interface LeveledLeaderboardEntry {
  uid: string;
  displayName: string;
  maxLevel: number;
  bestLevelScore: number;
  completedLevels: number;
  difficulty: Difficulty;
  bodyType: BodyType;
  skinId?: string;
  hatId?: string;
  glassesId?: string;
  suitId?: string;
  petId?: string;
  nameColorId?: string;
  frameId?: string;
  bgId?: string;
  badgeId?: string;
  titleId?: string;
  nameEffectId?: string;
  playerLevel?: number;
  playerXp?: number;
  isCreator: boolean;
  hasCustomName?: boolean;
  lastNameChangeMs?: number;
  updatedAt?: unknown;
}

export interface BannedIpRecord {
  ipKey: string;
  ipRaw: string;
  reason: string;
  bannedDisplayName?: string;
}

export interface BannedUidRecord {
  uid: string;
  displayName?: string;
  reason: string;
}

export interface ElephantState {
  x: number;
  y: number;
  vy: number;
  rotation: number;
  earPhase: number;
  earFlapTimer: number;
  trunkPhase: number;
  scarfWave: number;
  blinkTimer: number;
  isHurt: boolean;
  invincibleTimer: number;
}

export interface PipePair {
  id: number;
  x: number;
  gapTop: number;
  gapHeight: number;
  width: number;
  passed: boolean;
  baseGapTop?: number;
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  isRankedGold?: boolean;
}

export type BossKind = 'none' | 'miniboss' | 'boss';

export type BossArchetype = 'iron_golem' | 'cyber_drone' | 'lava_wyrm' | 'cosmic_titan';

export interface BossState {
  active: boolean;
  defeated: boolean;
  kind: 'miniboss' | 'boss';
  level: number;
  name: string;
  archetype: BossArchetype;
  x: number;
  y: number;
  targetX: number;
  radius: number;
  hp: number;
  maxHp: number;
  phase: number;
  attackTimer: number;
  beamCooldown: number;
  beamState: 'none' | 'charging' | 'firing';
  beamTimer: number;
  beamY: number;
  beamHeight: number;
  hitFlash: number;
  enraged: boolean;
}

export interface BossProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  coreColor: string;
  style: 'orb' | 'spike' | 'flame';
}

export interface PlayerBolt {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
}

export interface FinishGate {
  x: number;
  level: number;
  isBoss: boolean;
  crossed: boolean;
}

export interface PeanutBonus {
  id: number;
  x: number;
  y: number;
  radius: number;
  collected: boolean;
  bobPhase: number;
}

export interface CosmeticCrate {
  id: number;
  x: number;
  y: number;
  size: number;
  collected: boolean;
  bobPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  type: 'puff' | 'spark' | 'dust' | 'ring';
  glyph?: 'note' | 'binary' | 'butterfly' | 'moon' | 'golden_ring' | 'bubble' | 'fish' | 'black_eclipse' | 'retro_vhs' | 'lightning_bolt';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Cloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  opacity: number;
}

export const WORLD_WIDTH = 860;
export const WORLD_HEIGHT = 540;
export const GROUND_HEIGHT = 76;
export const ELEPHANT_RADIUS = 22;

export interface SecretQuestProgressState {
  progress: Record<string, number>;
  claimedIds: string[];
}

export interface DailyLoginState {
  lastClaimDateKey: string;
  streak: number;
  totalDaysClaimed: number;
  cycleDay: number;
}

export interface EntryEffectState {
  id: string;
  originX: number;
  originY: number;
  elapsed: number;
  duration: number;
  driftSpeed?: number;
}

export interface ThermalBarrierGate {
  id: number;
  x: number;
  width: number;
  gateKind: 'thermal_updraft' | 'crystal_wall';
  gapTop: number;
  gapHeight: number;
  crystalBroken: boolean;
  passed: boolean;
  baseGapTop?: number;
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
}

export interface SkyAnchorRing {
  id: number;
  x: number;
  y: number;
  radius: number;
  bobPhase: number;
  swung: boolean;
}

export interface StormCloudHazard {
  id: number;
  x: number;
  y: number;
  radius: number;
  bobPhase: number;
  driftAmp: number;
}

export interface LeveledPlayVisualState {
  style: LeveledPlayStyle;
  parachuteOpen?: boolean;
  cannonballActive?: boolean;
  swingAnchor?: { x: number; y: number } | null;
  nearestAnchor?: { x: number; y: number } | null;
  thermalBarriers?: ThermalBarrierGate[];
  swingRings?: SkyAnchorRing[];
  stormClouds?: StormCloudHazard[];
}

export type DynamicWeatherType =
  | 'clear'
  | 'sunset_glow'
  | 'rain_storm'
  | 'starry_night'
  | 'meteor_shower'
  | 'gale_thermals'
  | 'sky_lanterns';

export type DailyArenaMode = 'none' | 'daily_boss' | 'time_attack';

export interface DailyArenaState {
  dateKey: string;
  bestTimeAttackScore: number;
  claimedTimeAttackTiers: number[];
  dailyBossDefeated: boolean;
  bestBossClearMs: number;
  totalBossWins: number;
  totalTimeAttackRuns: number;
}

export interface PlayerGiftRecord {
  id: string;
  fromUid: string;
  fromName: string;
  toUid: string;
  toName: string;
  giftType: 'crate' | 'peanuts';
  crateTier?: CrateTier;
  amount: number;
  message: string;
  status: 'pending' | 'claimed';
  createdAtMs: number;
}


