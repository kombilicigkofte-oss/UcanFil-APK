import {
  BattlePassQuestDefinition,
  BattlePassReward,
  BattlePassSeasonArchive,
  BattlePassServerSeason,
  BattlePassState,
} from '../types/game';

export const BATTLE_PASS_MAX_LEVEL = 50;
export const BATTLE_PASS_SEASON_DAYS = 30;
export const BATTLE_PASS_PREMIUM_COST = 5000;

export interface SeasonThemeTemplate {
  seasonNumber: number;
  seasonName: string;
  themeSubtitle: string;
  themeColor: string;
  accentGradient: string;
}

export const SEASON_THEMES: SeasonThemeTemplate[] = [
  {
    seasonNumber: 1,
    seasonName: 'Savan Şafağı',
    themeSubtitle: 'Altın Güneş & Efsanevi Gökyüzü',
    themeColor: '#F59E0B',
    accentGradient: 'from-amber-500/30 via-orange-600/20 to-slate-900',
  },
  {
    seasonNumber: 2,
    seasonName: 'Neon Orman',
    themeSubtitle: 'Siber Zümrüt & Çizgi Prizma',
    themeColor: '#10B981',
    accentGradient: 'from-emerald-500/30 via-cyan-600/20 to-slate-900',
  },
  {
    seasonNumber: 3,
    seasonName: 'Kozmik Fırtına',
    themeSubtitle: 'Galaksi Yıldızları & Süpernova',
    themeColor: '#A855F7',
    accentGradient: 'from-purple-500/30 via-rose-600/20 to-slate-900',
  },
];

export function getSeasonTheme(seasonNumber: number): SeasonThemeTemplate {
  const safeNum = Math.max(1, Math.floor(seasonNumber || 1));
  const template = SEASON_THEMES[(safeNum - 1) % SEASON_THEMES.length];
  return {
    ...template,
    seasonNumber: safeNum,
    seasonName:
      safeNum <= SEASON_THEMES.length
        ? template.seasonName
        : `${template.seasonName} (${safeNum}. Sezon)`,
  };
}

export function createDefaultServerSeason(nowMs = Date.now()): BattlePassServerSeason {
  const theme = getSeasonTheme(1);
  return {
    seasonId: 'season_1',
    seasonNumber: 1,
    seasonName: theme.seasonName,
    themeSubtitle: theme.themeSubtitle,
    themeColor: theme.themeColor,
    startedAtMs: nowMs,
    endsAtMs: nowMs + BATTLE_PASS_SEASON_DAYS * 24 * 60 * 60 * 1000,
    premiumCost: BATTLE_PASS_PREMIUM_COST,
  };
}

// Smooth Brawl Stars / Clash Royale style XP curve across 50 levels (total 50th tier ~ 18,400 XP)
export function getXpRequiredForPassLevel(level: number): number {
  const clamped = Math.max(1, Math.min(BATTLE_PASS_MAX_LEVEL, Math.floor(level)));
  if (clamped <= 1) return 0;
  let sum = 0;
  for (let lv = 2; lv <= clamped; lv++) {
    sum += 120 + (lv - 2) * 11;
  }
  return sum;
}

export function getBattlePassLevelProgress(passXp: number): {
  level: number;
  isMax: boolean;
  currentTierStartXp: number;
  nextTierXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  percent: number;
} {
  const safeXp = Math.max(0, Math.floor(passXp || 0));
  let level = 1;
  while (
    level < BATTLE_PASS_MAX_LEVEL &&
    safeXp >= getXpRequiredForPassLevel(level + 1)
  ) {
    level++;
  }
  const isMax = level >= BATTLE_PASS_MAX_LEVEL;
  const currentTierStartXp = getXpRequiredForPassLevel(level);
  const nextTierXp = isMax
    ? currentTierStartXp
    : getXpRequiredForPassLevel(level + 1);
  const xpIntoLevel = Math.max(0, safeXp - currentTierStartXp);
  const xpNeededForNext = Math.max(1, nextTierXp - currentTierStartXp);
  const percent = isMax ? 100 : Math.min(100, Math.round((xpIntoLevel / xpNeededForNext) * 100));
  return {
    level,
    isMax,
    currentTierStartXp,
    nextTierXp,
    xpIntoLevel,
    xpNeededForNext,
    percent,
  };
}

// Exact 50-Level Free Pass Track
export const FREE_PASS_REWARDS: BattlePassReward[] = [
  { level: 1, track: 'free', type: 'peanuts', amount: 100, label: '100 Fıstık', rarity: 'common' },
  { level: 2, track: 'free', type: 'pass_xp', amount: 100, label: '+100 Pass XP Bonusu', rarity: 'common' },
  { level: 3, track: 'free', type: 'profile_frame', itemId: 'frame_bp_free_3', label: 'Basit Profil Çerçevesi', rarity: 'common' },
  { level: 4, track: 'free', type: 'peanuts', amount: 150, label: '150 Fıstık', rarity: 'common' },
  { level: 5, track: 'free', type: 'peanuts', amount: 250, label: '250 Fıstık', rarity: 'rare' },
  { level: 6, track: 'free', type: 'score_effect', itemId: 'se_bp_free_6', label: 'Normal Skor Efekti', rarity: 'common' },
  { level: 7, track: 'free', type: 'peanuts', amount: 200, label: '200 Fıstık', rarity: 'common' },
  { level: 8, track: 'free', type: 'skin', itemId: 'skin_bp_free_8', label: 'Normal Fil Skini', rarity: 'rare' },
  { level: 9, track: 'free', type: 'peanuts', amount: 250, label: '250 Fıstık', rarity: 'rare' },
  { level: 10, track: 'free', type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'epic' },
  { level: 11, track: 'free', type: 'profile_badge', itemId: 'badge_bp_free_11', label: 'Profil Rozeti', rarity: 'common' },
  { level: 12, track: 'free', type: 'peanuts', amount: 200, label: '200 Fıstık', rarity: 'common' },
  { level: 13, track: 'free', type: 'trail', itemId: 'trail_bp_free_13', label: 'Normal Uçuş Efekti', rarity: 'common' },
  { level: 14, track: 'free', type: 'peanuts', amount: 250, label: '250 Fıstık', rarity: 'rare' },
  { level: 15, track: 'free', type: 'profile_badge', itemId: 'badge_bp_free_15', label: 'Özel Rozet', rarity: 'rare' },
  { level: 16, track: 'free', type: 'peanuts', amount: 300, label: '300 Fıstık', rarity: 'rare' },
  { level: 17, track: 'free', type: 'profile_bg', itemId: 'bg_bp_free_17', label: 'Profil Arka Planı', rarity: 'rare' },
  { level: 18, track: 'free', type: 'peanuts', amount: 250, label: '250 Fıstık', rarity: 'rare' },
  { level: 19, track: 'free', type: 'peanuts', amount: 350, label: '350 Fıstık', rarity: 'rare' },
  { level: 20, track: 'free', type: 'peanuts', amount: 750, label: '750 Fıstık', rarity: 'epic' },
  { level: 21, track: 'free', type: 'name_color', itemId: 'nc_bp_free_21', label: 'Normal İsim Rengi', rarity: 'epic' },
  { level: 22, track: 'free', type: 'peanuts', amount: 300, label: '300 Fıstık', rarity: 'rare' },
  { level: 23, track: 'free', type: 'score_effect', itemId: 'se_bp_free_23', label: 'Normal Skor Efekti', rarity: 'rare' },
  { level: 24, track: 'free', type: 'peanuts', amount: 350, label: '350 Fıstık', rarity: 'rare' },
  { level: 25, track: 'free', type: 'trail', itemId: 'trail_bp_free_25', label: 'Normal Uçuş Efekti', rarity: 'rare' },
  { level: 26, track: 'free', type: 'peanuts', amount: 400, label: '400 Fıstık', rarity: 'rare' },
  { level: 27, track: 'free', type: 'profile_frame', itemId: 'frame_bp_free_27', label: 'Profil Çerçevesi', rarity: 'rare' },
  { level: 28, track: 'free', type: 'peanuts', amount: 350, label: '350 Fıstık', rarity: 'rare' },
  { level: 29, track: 'free', type: 'peanuts', amount: 400, label: '400 Fıstık', rarity: 'rare' },
  { level: 30, track: 'free', type: 'peanuts', amount: 1000, label: '1.000 Fıstık', rarity: 'legendary' },
  { level: 31, track: 'free', type: 'skin', itemId: 'skin_bp_free_31', label: 'Normal Fil Skini', rarity: 'epic' },
  { level: 32, track: 'free', type: 'peanuts', amount: 400, label: '400 Fıstık', rarity: 'rare' },
  { level: 33, track: 'free', type: 'profile_badge', itemId: 'badge_bp_free_33', label: 'Profil Rozeti', rarity: 'epic' },
  { level: 34, track: 'free', type: 'peanuts', amount: 450, label: '450 Fıstık', rarity: 'epic' },
  { level: 35, track: 'free', type: 'profile_bg', itemId: 'bg_bp_free_35', label: 'Özel Profil Arka Planı', rarity: 'epic' },
  { level: 36, track: 'free', type: 'peanuts', amount: 450, label: '450 Fıstık', rarity: 'epic' },
  { level: 37, track: 'free', type: 'trail', itemId: 'trail_bp_free_37', label: 'Normal Uçuş Efekti', rarity: 'epic' },
  { level: 38, track: 'free', type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'epic' },
  { level: 39, track: 'free', type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'epic' },
  { level: 40, track: 'free', type: 'peanuts', amount: 1250, label: '1.250 Fıstık', rarity: 'legendary' },
  { level: 41, track: 'free', type: 'name_color', itemId: 'nc_bp_free_41', label: 'Özel İsim Rengi', rarity: 'legendary' },
  { level: 42, track: 'free', type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'epic' },
  { level: 43, track: 'free', type: 'profile_frame', itemId: 'frame_bp_free_43', label: 'Profil Çerçevesi', rarity: 'epic' },
  { level: 44, track: 'free', type: 'peanuts', amount: 600, label: '600 Fıstık', rarity: 'epic' },
  { level: 45, track: 'free', type: 'title', itemId: 'title_bp_free_45', label: 'Özel Unvan', rarity: 'epic' },
  { level: 46, track: 'free', type: 'peanuts', amount: 600, label: '600 Fıstık', rarity: 'epic' },
  { level: 47, track: 'free', type: 'score_effect', itemId: 'se_bp_free_47', label: 'Normal Skor Efekti', rarity: 'epic' },
  { level: 48, track: 'free', type: 'peanuts', amount: 750, label: '750 Fıstık', rarity: 'legendary' },
  { level: 49, track: 'free', type: 'profile_badge', itemId: 'badge_bp_free_49', label: 'Profil Rozeti', rarity: 'legendary' },
  { level: 50, track: 'free', type: 'skin', itemId: 'skin_bp_free_50', label: 'Sezonluk Özel Fil Skini', rarity: 'legendary' },
];

// Exact 50-Level Premium Pass Track
export const PREMIUM_PASS_REWARDS: BattlePassReward[] = [
  { level: 1, track: 'premium', type: 'profile_frame', itemId: 'frame_bp_prem_1', label: 'Premium Profil Çerçevesi', rarity: 'epic' },
  { level: 2, track: 'premium', type: 'peanuts', amount: 250, label: '250 Fıstık', rarity: 'rare' },
  { level: 3, track: 'premium', type: 'name_effect', itemId: 'ne_bp_prem_3', label: 'Özel İsim Efekti', rarity: 'epic' },
  { level: 4, track: 'premium', type: 'peanuts', amount: 300, label: '300 Fıstık', rarity: 'rare' },
  { level: 5, track: 'premium', type: 'skin', itemId: 'skin_bp_prem_5', label: 'Premium Fil Skini', rarity: 'epic' },
  { level: 6, track: 'premium', type: 'score_effect', itemId: 'se_bp_prem_6', label: 'Özel Skor Efekti', rarity: 'epic' },
  { level: 7, track: 'premium', type: 'peanuts', amount: 400, label: '400 Fıstık', rarity: 'rare' },
  { level: 8, track: 'premium', type: 'profile_bg', itemId: 'bg_bp_prem_8', label: 'Premium Profil Arka Planı', rarity: 'epic' },
  { level: 9, track: 'premium', type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'epic' },
  { level: 10, track: 'premium', type: 'peanuts', amount: 1000, label: '1.000 Fıstık', rarity: 'legendary' },
  { level: 11, track: 'premium', type: 'trail', itemId: 'trail_bp_prem_11', label: 'Özel Uçuş Efekti', rarity: 'epic' },
  { level: 12, track: 'premium', type: 'peanuts', amount: 500, label: '500 Fıstık', rarity: 'epic' },
  { level: 13, track: 'premium', type: 'profile_badge', itemId: 'badge_bp_prem_13', label: 'Premium Rozet', rarity: 'legendary' },
  { level: 14, track: 'premium', type: 'peanuts', amount: 600, label: '600 Fıstık', rarity: 'epic' },
  { level: 15, track: 'premium', type: 'entry_anim', itemId: 'ea_bp_prem_15', label: 'Özel Giriş Animasyonu', rarity: 'epic' },
  { level: 16, track: 'premium', type: 'peanuts', amount: 600, label: '600 Fıstık', rarity: 'epic' },
  { level: 17, track: 'premium', type: 'name_color', itemId: 'nc_bp_prem_17', label: 'Premium İsim Rengi', rarity: 'mythic' },
  { level: 18, track: 'premium', type: 'peanuts', amount: 750, label: '750 Fıstık', rarity: 'legendary' },
  { level: 19, track: 'premium', type: 'score_effect', itemId: 'se_bp_prem_19', label: 'Özel Skor Efekti', rarity: 'legendary' },
  { level: 20, track: 'premium', type: 'skin', itemId: 'skin_bp_prem_20', label: 'Efsanevi Fil Skini', rarity: 'legendary' },
  { level: 21, track: 'premium', type: 'peanuts', amount: 750, label: '750 Fıstık', rarity: 'legendary' },
  { level: 22, track: 'premium', type: 'profile_frame', itemId: 'frame_bp_prem_22', label: 'Premium Çerçeve', rarity: 'legendary' },
  { level: 23, track: 'premium', type: 'peanuts', amount: 800, label: '800 Fıstık', rarity: 'legendary' },
  { level: 24, track: 'premium', type: 'win_anim', itemId: 'wa_bp_prem_24', label: 'Özel Kazanma Efekti', rarity: 'legendary' },
  { level: 25, track: 'premium', type: 'peanuts', amount: 1500, label: '1.500 Fıstık', rarity: 'legendary' },
  { level: 26, track: 'premium', type: 'profile_bg', itemId: 'bg_bp_prem_26', label: 'Premium Profil Arka Planı', rarity: 'legendary' },
  { level: 27, track: 'premium', type: 'peanuts', amount: 900, label: '900 Fıstık', rarity: 'legendary' },
  { level: 28, track: 'premium', type: 'trail', itemId: 'trail_bp_prem_28', label: 'Özel Uçuş Efekti', rarity: 'legendary' },
  { level: 29, track: 'premium', type: 'peanuts', amount: 1000, label: '1.000 Fıstık', rarity: 'legendary' },
  { level: 30, track: 'premium', type: 'entry_anim', itemId: 'ea_bp_prem_30', label: 'Efsanevi Giriş Animasyonu', rarity: 'legendary' },
  { level: 31, track: 'premium', type: 'skin', itemId: 'skin_bp_prem_31', label: 'Premium Fil Skini', rarity: 'legendary' },
  { level: 32, track: 'premium', type: 'peanuts', amount: 1000, label: '1.000 Fıstık', rarity: 'legendary' },
  { level: 33, track: 'premium', type: 'profile_frame', itemId: 'frame_bp_prem_33', label: 'Özel Profil Çerçevesi', rarity: 'legendary' },
  { level: 34, track: 'premium', type: 'peanuts', amount: 1200, label: '1.200 Fıstık', rarity: 'legendary' },
  { level: 35, track: 'premium', type: 'score_effect', itemId: 'se_bp_prem_35', label: 'Efsanevi Skor Efekti', rarity: 'mythic' },
  { level: 36, track: 'premium', type: 'peanuts', amount: 1200, label: '1.200 Fıstık', rarity: 'legendary' },
  { level: 37, track: 'premium', type: 'name_effect', itemId: 'ne_bp_prem_37', label: 'Premium İsim Efekti', rarity: 'mythic' },
  { level: 38, track: 'premium', type: 'peanuts', amount: 1500, label: '1.500 Fıstık', rarity: 'mythic' },
  { level: 39, track: 'premium', type: 'win_anim', itemId: 'wa_bp_prem_39', label: 'Özel Kazanma Animasyonu', rarity: 'mythic' },
  { level: 40, track: 'premium', type: 'peanuts', amount: 2000, label: '2.000 Fıstık', rarity: 'mythic' },
  { level: 41, track: 'premium', type: 'profile_bg', itemId: 'bg_bp_prem_41', label: 'Efsanevi Profil Arka Planı', rarity: 'mythic' },
  { level: 42, track: 'premium', type: 'peanuts', amount: 1500, label: '1.500 Fıstık', rarity: 'mythic' },
  { level: 43, track: 'premium', type: 'trail', itemId: 'trail_bp_prem_43', label: 'Özel Uçuş Efekti', rarity: 'mythic' },
  { level: 44, track: 'premium', type: 'peanuts', amount: 2000, label: '2.000 Fıstık', rarity: 'mythic' },
  { level: 45, track: 'premium', type: 'title', itemId: 'title_bp_prem_45', label: 'Efsanevi Unvan', rarity: 'mythic' },
  { level: 46, track: 'premium', type: 'peanuts', amount: 2000, label: '2.000 Fıstık', rarity: 'mythic' },
  { level: 47, track: 'premium', type: 'entry_anim', itemId: 'ea_bp_prem_47', label: 'Özel Giriş Efekti', rarity: 'mythic' },
  { level: 48, track: 'premium', type: 'peanuts', amount: 2500, label: '2.500 Fıstık', rarity: 'mythic' },
  { level: 49, track: 'premium', type: 'profile_frame', itemId: 'frame_bp_prem_49', label: 'Efsanevi Profil Çerçevesi', rarity: 'mythic' },
  { level: 50, track: 'premium', type: 'skin', itemId: 'skin_bp_prem_50', label: 'Sezonun En Özel Fil Skini', rarity: 'mythic' },
];

// ================= BATTLE PASS QUESTS SYSTEM =================
const PASS_DAILY_POOL: BattlePassQuestDefinition[] = [
  { id: 'bp_d_pipes_15', category: 'daily', title: 'Günlük Boru Koşusu', description: 'Bugün toplam 15 boru geç', metric: 'pipes_total', target: 15, rewardXp: 160 },
  { id: 'bp_d_peanuts_10', category: 'daily', title: 'Fıstık Toplama', description: 'Bugün 10 Altın Fıstık topla', metric: 'peanuts_total', target: 10, rewardXp: 160 },
  { id: 'bp_d_games_4', category: 'daily', title: 'Günlük Isınma', description: 'Bugün 4 oyun tamamla', metric: 'games_played', target: 4, rewardXp: 150 },
  { id: 'bp_d_pipes_single_12', category: 'daily', title: 'Tek Nefeste 12', description: 'Tek oyunda 12 boru geç', metric: 'pipes_single', target: 12, rewardXp: 190 },
  { id: 'bp_d_crates_2', category: 'daily', title: 'Hava Kargosu', description: 'Havada 2 kasa yakala', metric: 'crates_total', target: 2, rewardXp: 180 },
  { id: 'bp_d_levels_2', category: 'daily', title: 'Bölüm İlerleyişi', description: 'Seviyeli modda 2 bölüm tamamla', metric: 'levels_completed', target: 2, rewardXp: 210 },
];

const PASS_WEEKLY_POOL: BattlePassQuestDefinition[] = [
  { id: 'bp_w_pipes_120', category: 'weekly', title: 'Haftalık Maraton', description: 'Bu hafta 120 boru geç', metric: 'pipes_total', target: 120, rewardXp: 520 },
  { id: 'bp_w_peanuts_65', category: 'weekly', title: 'Fıstık Kralı', description: 'Bu hafta 65 Altın Fıstık topla', metric: 'peanuts_total', target: 65, rewardXp: 480 },
  { id: 'bp_w_games_20', category: 'weekly', title: 'Haftalık Pilot', description: 'Bu hafta 20 oyun oyna', metric: 'games_played', target: 20, rewardXp: 460 },
  { id: 'bp_w_crates_10', category: 'weekly', title: 'Kasa Avcısı', description: 'Bu hafta havada 10 kasa yakala', metric: 'crates_total', target: 10, rewardXp: 500 },
  { id: 'bp_w_boss_2', category: 'weekly', title: 'Patron Düşmanı', description: 'Bu hafta 2 Boss veya Mini-Boss yen', metric: 'boss_defeats', target: 2, rewardXp: 650 },
  { id: 'bp_w_levels_8', category: 'weekly', title: 'Ada Fatihi', description: 'Bu hafta 8 seviye tamamla', metric: 'levels_completed', target: 8, rewardXp: 580 },
  { id: 'bp_w_turbo_20', category: 'weekly', title: 'Turbo Rüzgarı', description: 'Turbo modda tek oyunda 20 skor yap', metric: 'turbo_score_single', target: 20, rewardXp: 600 },
];

// 10 Sezonluk Görev (Always active across the 30-day season)
export const PASS_SEASONAL_QUESTS: BattlePassQuestDefinition[] = [
  { id: 'bp_s_pipes_300', category: 'seasonal', title: 'Savan Yolcusu I', description: 'Sezon boyunca 300 boru geç', metric: 'pipes_total', target: 300, rewardXp: 900 },
  { id: 'bp_s_pipes_750', category: 'seasonal', title: 'Savan Yolcusu II', description: 'Sezon boyunca 750 boru geç', metric: 'pipes_total', target: 750, rewardXp: 1400 },
  { id: 'bp_s_peanuts_150', category: 'seasonal', title: 'Fıstık Koleksiyoncusu', description: 'Sezon boyunca 150 Altın Fıstık topla', metric: 'peanuts_total', target: 150, rewardXp: 850 },
  { id: 'bp_s_peanuts_400', category: 'seasonal', title: 'Altın Hazine Avcısı', description: 'Sezon boyunca 400 Altın Fıstık topla', metric: 'peanuts_total', target: 400, rewardXp: 1350 },
  { id: 'bp_s_crates_25', category: 'seasonal', title: 'Gökyüzü Kargocusu', description: 'Sezon boyunca 25 kasa yakala', metric: 'crates_total', target: 25, rewardXp: 950 },
  { id: 'bp_s_levels_10', category: 'seasonal', title: 'Harita Kaşifi I', description: 'Seviyeli modda 10 bölüm tamamla', metric: 'levels_completed', target: 10, rewardXp: 1000 },
  { id: 'bp_s_levels_25', category: 'seasonal', title: 'Harita Kaşifi II', description: 'Seviyeli modda 25 bölüm tamamla', metric: 'levels_completed', target: 25, rewardXp: 1500 },
  { id: 'bp_s_boss_5', category: 'seasonal', title: 'Efsanevi Patron Avcısı', description: 'Sezon boyunca 5 Boss yen', metric: 'boss_defeats', target: 5, rewardXp: 1400 },
  { id: 'bp_s_classic_45', category: 'seasonal', title: 'Klasik Usta', description: 'Tek uçuşta 45 puana ulaş', metric: 'classic_score_single', target: 45, rewardXp: 1200 },
  { id: 'bp_s_turbo_35', category: 'seasonal', title: 'Turbo Şampiyonu', description: 'Turbo zorlukta tek uçuşta 35 skor yap', metric: 'turbo_score_single', target: 35, rewardXp: 1600 },
];

// Gizli, Rekor Kırma ve Oyun Oynama Görevleri
export const PASS_SPECIAL_QUESTS: BattlePassQuestDefinition[] = [
  // Rekor Kırma Görevleri
  { id: 'bp_r_record_1', category: 'record', title: 'İlk Rekor', description: 'Kendi rekorunu 1 kez kır', metric: 'new_records', target: 1, rewardXp: 450 },
  { id: 'bp_r_record_3', category: 'record', title: 'Sınırları Aş', description: 'Toplam 3 kez yeni rekor kır', metric: 'new_records', target: 3, rewardXp: 950 },
  { id: 'bp_r_pipes_30', category: 'record', title: 'Uzun Soluk', description: 'Tek uçuşta 30 boru geç', metric: 'pipes_single', target: 30, rewardXp: 800 },

  // Belirli Sayıda Oyun Oynama Görevleri
  { id: 'bp_g_5', category: 'games', title: '5 Oyun Tamamla', description: 'Toplam 5 uçuş gerçekleştir', metric: 'games_played', target: 5, rewardXp: 300 },
  { id: 'bp_g_15', category: 'games', title: '15 Oyun Tamamla', description: 'Toplam 15 uçuş gerçekleştir', metric: 'games_played', target: 15, rewardXp: 550 },
  { id: 'bp_g_35', category: 'games', title: '35 Oyun Tamamla', description: 'Toplam 35 uçuş gerçekleştir', metric: 'games_played', target: 35, rewardXp: 900 },
  { id: 'bp_g_75', category: 'games', title: '75 Oyun Tamamla', description: 'Toplam 75 uçuş gerçekleştir', metric: 'games_played', target: 75, rewardXp: 1450 },

  // Gizli Görevler
  { id: 'bp_sec_zero_peanut', category: 'secret', title: 'Gizli: Fıstıksız Uçuş', description: 'Hiç fıstık almadan tek oyunda 12 boru geç', metric: 'secret_zero_peanut_run', target: 1, rewardXp: 650, isSecret: true },
  { id: 'bp_sec_quick_crash', category: 'secret', title: 'Gizli: Hızlı İniş', description: 'Kalkıştan sonra 2 saniye dolmadan çarp', metric: 'secret_quick_crash', target: 1, rewardXp: 350, isSecret: true },
  { id: 'bp_sec_shield_boss', category: 'secret', title: 'Gizli: Çiziksiz Zafer', description: 'Kalkanını kırmadan bir Boss yen', metric: 'secret_shield_boss_win', target: 1, rewardXp: 850, isSecret: true },
  { id: 'bp_sec_lucky_33', category: 'secret', title: 'Gizli: Sihirli Sayı 33', description: 'Bir oyunu tam 33 skorda bitir', metric: 'secret_lucky_33', target: 1, rewardXp: 750, isSecret: true },
];

export function getServerDateKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getServerWeekKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const weekNum = Math.floor(d.getTime() / (7 * 24 * 60 * 60 * 1000));
  return `w_${weekNum}`;
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyPassQuests(dailyKey: string): BattlePassQuestDefinition[] {
  const seed = hashStr(dailyKey);
  const picked: BattlePassQuestDefinition[] = [];
  for (let i = 0; i < 3; i++) {
    const idx = (seed + i * 2) % PASS_DAILY_POOL.length;
    const candidate = PASS_DAILY_POOL[idx];
    if (!picked.some((p) => p.id === candidate.id)) {
      picked.push(candidate);
    } else {
      picked.push(PASS_DAILY_POOL[(idx + 1) % PASS_DAILY_POOL.length]);
    }
  }
  return picked;
}

export function getWeeklyPassQuests(weeklyKey: string): BattlePassQuestDefinition[] {
  const seed = hashStr(weeklyKey);
  const picked: BattlePassQuestDefinition[] = [];
  for (let i = 0; i < PASS_WEEKLY_POOL.length && picked.length < 5; i++) {
    const idx = (seed + i * 3) % PASS_WEEKLY_POOL.length;
    const candidate = PASS_WEEKLY_POOL[idx];
    if (!picked.some((p) => p.id === candidate.id)) {
      picked.push(candidate);
    }
  }
  for (const q of PASS_WEEKLY_POOL) {
    if (picked.length >= 5) break;
    if (!picked.some((p) => p.id === q.id)) picked.push(q);
  }
  return picked;
}

export function getAllActivePassQuests(
  dailyKey: string,
  weeklyKey: string
): BattlePassQuestDefinition[] {
  return [
    ...getDailyPassQuests(dailyKey),
    ...getWeeklyPassQuests(weeklyKey),
    ...PASS_SEASONAL_QUESTS,
    ...PASS_SPECIAL_QUESTS,
  ];
}

export function createInitialBattlePassState(
  seasonNumber = 1,
  nowMs = Date.now()
): BattlePassState {
  return {
    seasonId: `season_${seasonNumber}`,
    seasonNumber,
    passXp: 0,
    isPremium: false,
    claimedFreeLevels: [],
    claimedPremiumLevels: [],
    dailyKey: getServerDateKey(nowMs),
    weeklyKey: getServerWeekKey(nowMs),
    questProgress: {},
    questClaimedIds: [],
    claimHistory: [],
    archives: [],
  };
}

export function rolloverBattlePassToSeason(
  current: BattlePassState,
  targetSeason: BattlePassServerSeason,
  nowMs = Date.now()
): BattlePassState {
  const dailyKey = getServerDateKey(nowMs);
  const weeklyKey = getServerWeekKey(nowMs);

  let next: BattlePassState = { ...current };

  // Archive if seasonNumber advanced
  if (current.seasonNumber !== targetSeason.seasonNumber) {
    const prevTheme = getSeasonTheme(current.seasonNumber);
    const { level: reachedLevel } = getBattlePassLevelProgress(current.passXp);
    const archiveEntry: BattlePassSeasonArchive = {
      seasonId: current.seasonId || `season_${current.seasonNumber}`,
      seasonNumber: current.seasonNumber,
      seasonName: prevTheme.seasonName,
      themeColor: prevTheme.themeColor,
      endedAtMs: nowMs,
      passXp: current.passXp,
      reachedLevel,
      isPremium: current.isPremium,
      claimedFreeLevels: [...current.claimedFreeLevels],
      claimedPremiumLevels: [...current.claimedPremiumLevels],
    };

    const existingArchives = current.archives || [];
    const dedupedArchives = existingArchives.some(
      (a) => a.seasonNumber === archiveEntry.seasonNumber
    )
      ? existingArchives
      : [archiveEntry, ...existingArchives].slice(0, 24);

    next = {
      seasonId: targetSeason.seasonId,
      seasonNumber: targetSeason.seasonNumber,
      passXp: 0,
      isPremium: false,
      claimedFreeLevels: [],
      claimedPremiumLevels: [],
      dailyKey,
      weeklyKey,
      questProgress: {},
      questClaimedIds: [],
      claimHistory: current.claimHistory || [],
      archives: dedupedArchives,
    };
    return next;
  }

  // Daily or Weekly key refresh without touching Seasonal/Special progress
  const nextProgress = { ...(next.questProgress || {}) };
  let nextClaimed = [...(next.questClaimedIds || [])];
  let dirty = false;

  if (next.dailyKey !== dailyKey) {
    dirty = true;
    for (const q of PASS_DAILY_POOL) {
      delete nextProgress[q.id];
    }
    const dailySet = new Set(PASS_DAILY_POOL.map((q) => q.id));
    nextClaimed = nextClaimed.filter((id) => !dailySet.has(id));
  }

  if (next.weeklyKey !== weeklyKey) {
    dirty = true;
    for (const q of PASS_WEEKLY_POOL) {
      delete nextProgress[q.id];
    }
    const weeklySet = new Set(PASS_WEEKLY_POOL.map((q) => q.id));
    nextClaimed = nextClaimed.filter((id) => !weeklySet.has(id));
  }

  if (!dirty) return current;
  return {
    ...next,
    dailyKey,
    weeklyKey,
    questProgress: nextProgress,
    questClaimedIds: nextClaimed,
  };
}
