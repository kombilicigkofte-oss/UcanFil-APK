import { SecretQuestProgressState } from '../types/game';

export type SecretQuestTier = 'silver' | 'gold' | 'mythic';

export interface SecretQuestDefinition {
  id: string;
  codeName: string;
  tier: SecretQuestTier;
  clueTitle: string;
  clueText: string;
  exactTitle: string;
  exactCondition: string;
  target: number;
  unitLabel: string;
  rewardCosmeticIds: string[];
  rewardPeanuts: number;
  rewardPassXp: number;
  isCostumeQuest?: boolean;
}

export const SECRET_QUESTS: SecretQuestDefinition[] = [
  {
    id: 'sq_turbo_runner',
    codeName: 'GİZLİ ŞİFRE #01',
    tier: 'silver',
    clueTitle: 'Rüzgarı Yaran Vizör',
    clueText: 'En hızlı rüzgarda tempoyu bozmadan 22 puanı aşan gözlere görünür.',
    exactTitle: 'Turbo Rüzgar Avcısı',
    exactCondition: 'Turbo zorlukta tek seferde 22+ skor yap.',
    target: 22,
    unitLabel: 'Skor',
    rewardCosmeticIds: ['glasses_secret_emerald_cyber'],
    rewardPeanuts: 120,
    rewardPassXp: 80,
  },
  {
    id: 'sq_slim_ace',
    codeName: 'GİZLİ ŞİFRE #02',
    tier: 'silver',
    clueTitle: 'Zaman Kadranı',
    clueText: 'İnce ve çevik gövdeyle 20 sınırını geçen zarif uçucuların ödülü.',
    exactTitle: 'Çevik Fil Ustası',
    exactCondition: 'Zayıf fil yapısıyla Klasik veya Turbo modda 20+ skor yap.',
    target: 20,
    unitLabel: 'Skor',
    rewardCosmeticIds: ['glasses_secret_chrono_monocle'],
    rewardPeanuts: 130,
    rewardPassXp: 85,
  },
  {
    id: 'sq_chubby_tank',
    codeName: 'GİZLİ ŞİFRE #03',
    tier: 'silver',
    clueTitle: 'Sedef Ayışığı',
    clueText: 'En ağır ve tosun gövdeyle yerçekimine meydan okuyup 16 skora ulaş.',
    exactTitle: 'Ağır Siklet Pilot',
    exactCondition: 'Obez fil yapısıyla Klasik veya Turbo modda 16+ skor yap.',
    target: 16,
    unitLabel: 'Skor',
    rewardCosmeticIds: ['skin_secret_moonlight_pearl'],
    rewardPeanuts: 140,
    rewardPassXp: 90,
  },
  {
    id: 'sq_pipe_master_400',
    codeName: 'GİZLİ ŞİFRE #04',
    tier: 'gold',
    clueTitle: 'Buz ve Korun Dengesi',
    clueText: 'Yüzlerce yeşil geçidi geride bırakan sabırlı yolculara çifte yadigar.',
    exactTitle: 'Boru Gezgini (400)',
    exactCondition: 'Tüm modlarda toplam 400 borudan geç.',
    target: 400,
    unitLabel: 'Boru',
    rewardCosmeticIds: ['hat_secret_frost_phoenix', 'skin_secret_twilight_flame'],
    rewardPeanuts: 180,
    rewardPassXp: 110,
  },
  {
    id: 'sq_peanut_baron_350',
    codeName: 'GİZLİ ŞİFRE #05',
    tier: 'silver',
    clueTitle: 'Nebula Hasadı',
    clueText: 'Uçuşlar boyunca yüzlerce altın fıstığı göklerden toplayanlara açılır.',
    exactTitle: 'Fıstık Koleksiyoneri',
    exactCondition: 'Uçuşlar sırasında toplam 350 fıstık topla.',
    target: 350,
    unitLabel: 'Fıstık',
    rewardCosmeticIds: ['glasses_secret_galaxy_mirror'],
    rewardPeanuts: 160,
    rewardPassXp: 100,
  },
  {
    id: 'sq_single_run_peanuts_14',
    codeName: 'GİZLİ ŞİFRE #06',
    tier: 'gold',
    clueTitle: 'Valkyrie Hasadı',
    clueText: 'Tek bir nefeste en az 14 fıstığı sepete indiren keskin nişancıya.',
    exactTitle: 'Tek Uçuşta 14 Fıstık',
    exactCondition: 'Tek bir uçuşta en az 14 fıstık ikonu topla.',
    target: 14,
    unitLabel: 'Fıstık',
    rewardCosmeticIds: ['hat_secret_solar_valkyrie'],
    rewardPeanuts: 170,
    rewardPassXp: 105,
  },
  {
    id: 'sq_crate_hunter_12',
    codeName: 'GİZLİ ŞİFRE #07',
    tier: 'gold',
    clueTitle: 'Zümrüt Pul Sırrı',
    clueText: 'Gökyüzünde süzülen 12 gizemli sandığı havada kapan şanslı avcıya.',
    exactTitle: 'Sandık Avcısı (12)',
    exactCondition: 'Uçuş sırasında toplam 12 gizemli sandık topla.',
    target: 12,
    unitLabel: 'Kutu',
    rewardCosmeticIds: ['skin_secret_emerald_dragon'],
    rewardPeanuts: 185,
    rewardPassXp: 115,
  },
  {
    id: 'sq_boss_slayer_5',
    codeName: 'GİZLİ ŞİFRE #08',
    tier: 'gold',
    clueTitle: 'Şogun İntikamı',
    clueText: 'Savanın 5 dev muhafızını dize getiren savaşçının miğfer ve vizörü.',
    exactTitle: 'Patron Avcısı (5)',
    exactCondition: 'Seviyeli modda toplam 5 Boss veya Mini Patron yen.',
    target: 5,
    unitLabel: 'Boss',
    rewardCosmeticIds: ['hat_secret_shadow_samurai', 'glasses_secret_dragon_visor'],
    rewardPeanuts: 220,
    rewardPassXp: 130,
  },
  {
    id: 'sq_level_15_voyager',
    codeName: 'GİZLİ ŞİFRE #09',
    tier: 'gold',
    clueTitle: 'Safir Adalar Ufku',
    clueText: 'Seviyeli yolculukta 15. basamağın kapısını aralayan kaşiflerin sırrı.',
    exactTitle: '15. Seviye Kaşifi',
    exactCondition: 'Seviyeli modda 15. Seviyeyi aç.',
    target: 15,
    unitLabel: 'Seviye',
    rewardCosmeticIds: ['skin_secret_cosmic_sapphire', 'glasses_secret_plasma_holo'],
    rewardPeanuts: 240,
    rewardPassXp: 145,
  },
  {
    id: 'sq_flawless_level_8',
    codeName: 'GİZLİ ŞİFRE #10',
    tier: 'gold',
    clueTitle: 'Kusursuz Ejder Ateşi',
    clueText: '8. seviye ve sonrasında tek bir kalkan bile kırmadan bitişe süzül.',
    exactTitle: 'Hasarsız Bölüm Ustası',
    exactCondition: 'Seviye 8 veya üzerini kalkan kırmadan tamamla.',
    target: 1,
    unitLabel: 'Zafer',
    rewardCosmeticIds: ['hat_secret_dragon_helm', 'glasses_secret_sun_mask'],
    rewardPeanuts: 260,
    rewardPassXp: 155,
  },
  {
    id: 'sq_veteran_35_runs',
    codeName: 'GİZLİ ŞİFRE #11',
    tier: 'gold',
    clueTitle: 'Kuzey Işığının Sabrı',
    clueText: 'En az 3 saniye süren 35 gerçek uçuş tecrübesi biriktiren kıdemliye.',
    exactTitle: 'Kıdemli Savan Pilotu',
    exactCondition: 'En az 3 saniye süren toplam 35 uçuş tamamla.',
    target: 35,
    unitLabel: 'Uçuş',
    rewardCosmeticIds: ['hat_secret_aurora_crown', 'skin_secret_platinum_lightning'],
    rewardPeanuts: 250,
    rewardPassXp: 150,
  },
  // ========== COSTUME-BEARING HARDER SECRET QUESTS (#12 - #16) ==========
  {
    id: 'sq_classic_legend_45',
    codeName: 'EFSANE ŞİFRE #12 · KOSTÜM',
    tier: 'mythic',
    isCostumeQuest: true,
    clueTitle: 'Aurora Şövalyesinin Sınavı',
    clueText: 'Klasik modda 45 skorluk ustalık eşiğini tek seferde aşanlara kostüm açılır.',
    exactTitle: 'Klasik Efsanesi (45)',
    exactCondition: 'Klasik zorlukta tek seferde 45+ skor yap.',
    target: 45,
    unitLabel: 'Skor',
    rewardCosmeticIds: ['suit_secret_aurora_cloak', 'skin_secret_royal_marble'],
    rewardPeanuts: 350,
    rewardPassXp: 210,
  },
  {
    id: 'sq_turbo_pro_36',
    codeName: 'EFSANE ŞİFRE #13 · KOSTÜM',
    tier: 'mythic',
    isCostumeQuest: true,
    clueTitle: 'Gölge Suikastçının Hızı',
    clueText: 'Turbo fırtınasında soğukkanlılığını koruyup 36 skor yapan gölgeye.',
    exactTitle: 'Turbo Refleks Ustası (36)',
    exactCondition: 'Turbo zorlukta tek seferde 36+ skor yap.',
    target: 36,
    unitLabel: 'Skor',
    rewardCosmeticIds: ['suit_secret_shadow_assassin'],
    rewardPeanuts: 380,
    rewardPassXp: 230,
  },
  {
    id: 'sq_boss_crusher_12',
    codeName: 'EFSANE ŞİFRE #14 · KOSTÜM',
    tier: 'mythic',
    isCostumeQuest: true,
    clueTitle: 'Kadim Ejderha Arması',
    clueText: '12 bölüm muhafızını göklerden silen gerçek boss avcısına zırh verilir.',
    exactTitle: 'Kadim Patron Avcısı (12)',
    exactCondition: 'Seviyeli modda toplam 12 Boss veya Mini Patron yen.',
    target: 12,
    unitLabel: 'Boss',
    rewardCosmeticIds: ['suit_secret_ancient_dragon'],
    rewardPeanuts: 420,
    rewardPassXp: 250,
  },
  {
    id: 'sq_level_25_conqueror',
    codeName: 'EFSANE ŞİFRE #15 · KOSTÜM',
    tier: 'mythic',
    isCostumeQuest: true,
    clueTitle: 'Güneş Firavunu Tahtı',
    clueText: 'Seviyeli adalarda 25. basamağa ulaşan savan fatihine özel zırh & miğfer.',
    exactTitle: '25. Seviye Fatihi',
    exactCondition: 'Seviyeli modda 25. Seviyeyi aç.',
    target: 25,
    unitLabel: 'Seviye',
    rewardCosmeticIds: ['suit_secret_solar_pharaoh', 'hat_secret_void_emperor'],
    rewardPeanuts: 480,
    rewardPassXp: 280,
  },
  {
    id: 'sq_sky_legend_850_pipes',
    codeName: 'EFSANE ŞİFRE #16 · ÇİFT KOSTÜM',
    tier: 'mythic',
    isCostumeQuest: true,
    clueTitle: 'Hiçlik ve Yıldızların Hakimi',
    clueText: 'Toplam 850 boruyu geride bırakan mutlak gökyüzü efsanesine 2 mitik kostüm.',
    exactTitle: 'Gökyüzü Hakimi (850)',
    exactCondition: 'Tüm modlarda toplam 850 borudan geç.',
    target: 850,
    unitLabel: 'Boru',
    rewardCosmeticIds: ['suit_secret_star_guardian', 'suit_secret_void_runes'],
    rewardPeanuts: 650,
    rewardPassXp: 380,
  },
];

export const SECRET_QUEST_BY_ID: Record<string, SecretQuestDefinition> = Object.fromEntries(
  SECRET_QUESTS.map((q) => [q.id, q])
);

export function createEmptySecretQuestState(): SecretQuestProgressState {
  return {
    progress: {},
    claimedIds: [],
  };
}

export function sanitizeSecretQuestState(raw: unknown): SecretQuestProgressState {
  if (!raw || typeof raw !== 'object') return createEmptySecretQuestState();
  const obj = raw as { progress?: unknown; claimedIds?: unknown };
  const validIds = new Set(SECRET_QUESTS.map((q) => q.id));

  const progress: Record<string, number> = {};
  if (obj.progress && typeof obj.progress === 'object') {
    for (const [k, v] of Object.entries(obj.progress as Record<string, unknown>)) {
      if (validIds.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        progress[k] = Math.min(999999, Math.floor(v));
      }
    }
  }

  const claimedSet = new Set<string>();
  if (Array.isArray(obj.claimedIds)) {
    for (const id of obj.claimedIds) {
      if (typeof id === 'string' && validIds.has(id)) {
        claimedSet.add(id);
      }
    }
  }

  return {
    progress,
    claimedIds: Array.from(claimedSet),
  };
}

export function getSecretQuestClaimableCount(state: SecretQuestProgressState): number {
  const claimedSet = new Set(state.claimedIds || []);
  let count = 0;
  for (const q of SECRET_QUESTS) {
    if (!claimedSet.has(q.id) && (state.progress[q.id] || 0) >= q.target) {
      count += 1;
    }
  }
  return count;
}
