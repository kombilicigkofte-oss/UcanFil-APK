import { CrateTier, Rarity, TrophyRoadState } from '../types/game';

export const TROPHY_ROAD_TOTAL_NODES = 1000;

export type TrophyRewardKind =
  | 'peanuts'
  | 'crate'
  | 'shield'
  | 'player_xp'
  | 'cosmetic'
  | 'profile_item'
  | 'name_color';

export interface TrophyRoadNode {
  node: number; // 1..1000
  requiredTrophies: number;
  kind: TrophyRewardKind;
  label: string;
  amount?: number;
  crateTier?: CrateTier;
  itemId?: string;
  rarity: Rarity;
  isMilestone?: boolean;
}

interface SpecialTrophyNodeSpec {
  kind: TrophyRewardKind;
  label: string;
  itemId?: string;
  crateTier?: CrateTier;
  amount?: number;
  rarity: Rarity;
}

const SPECIAL_TROPHY_NODES: Record<number, SpecialTrophyNodeSpec> = {
  // İlk 200 Basamak
  10: { kind: 'profile_item', itemId: 'frame_trophy_bronze', label: 'Çerçeve: Kupa Başlangıcı', rarity: 'rare' },
  15: { kind: 'cosmetic', itemId: 'hat_trophy_cadet', label: 'Şapka: Kupa Pilot Şapkası', rarity: 'rare' },
  25: { kind: 'profile_item', itemId: 'bg_trophy_sky', label: 'Arka Plan: Kupa Ufku', rarity: 'rare' },
  35: { kind: 'cosmetic', itemId: 'glasses_trophy_star', label: 'Gözlük: Kupa Yıldız Gözlüğü', rarity: 'epic' },
  50: { kind: 'profile_item', itemId: 'badge_trophy_50', label: 'Rozet: 50. Basamak Kupası', rarity: 'epic' },
  60: { kind: 'cosmetic', itemId: 'skin_trophy_emerald', label: 'Cilt: Zümrüt Kupa Galaksisi', rarity: 'epic' },
  75: { kind: 'profile_item', itemId: 'se_trophy_royal', label: 'Skor Efekti: Kraliyet Kupası', rarity: 'epic' },
  85: { kind: 'cosmetic', itemId: 'trail_trophy_comet', label: 'İz: Kuyruklu Kupa Yıldızı', rarity: 'legendary' },
  95: { kind: 'name_color', itemId: 'nc_trophy_champ', label: 'İsim Rengi: Kupa Altını', rarity: 'legendary' },
  100: { kind: 'profile_item', itemId: 'frame_trophy_gold', label: 'Çerçeve: 100. Kupa Tacı', rarity: 'legendary' },
  115: { kind: 'cosmetic', itemId: 'pet_trophy_owl', label: 'Pet: Kupa Anka Yavrusu', rarity: 'legendary' },
  130: { kind: 'profile_item', itemId: 'title_trophy_master', label: 'Unvan: Kupa Avcısı', rarity: 'legendary' },
  145: { kind: 'cosmetic', itemId: 'suit_trophy_champion', label: 'Kostüm: Kupa Şövalyesi', rarity: 'legendary' },
  160: { kind: 'profile_item', itemId: 'ea_trophy_legend', label: 'Giriş: Kupa Şampiyon Portalı', rarity: 'mythic' },
  175: { kind: 'cosmetic', itemId: 'hat_trophy_emperor', label: 'Şapka: Efsanevi Kupa Tacı', rarity: 'mythic' },
  185: { kind: 'name_color', itemId: 'nc_trophy_galaxy', label: 'İsim Rengi: Galaktik Kupa', rarity: 'mythic' },
  190: { kind: 'profile_item', itemId: 'title_trophy_200', label: 'Unvan: Kupa Yolunun Efendisi', rarity: 'mythic' },
  200: { kind: 'cosmetic', itemId: 'skin_trophy_astral', label: 'Cilt: Astral Kupa İmparatoru', rarity: 'mythic' },

  // 201..1000 Destansı Uzatma Basamakları
  220: { kind: 'crate', crateTier: 'mythic', amount: 1, label: '1x Kırmızı Mitik Kasa', rarity: 'mythic' },
  240: { kind: 'profile_item', itemId: 'frame_trophy_emerald', label: 'Çerçeve: Zümrüt Kupa Çerçevesi', rarity: 'legendary' },
  250: { kind: 'profile_item', itemId: 'badge_trophy_250', label: 'Rozet: 250. Basamak Kupası', rarity: 'legendary' },
  280: { kind: 'crate', crateTier: 'special', amount: 2, label: '2x Özel İmparator Kasası', rarity: 'legendary' },
  300: { kind: 'cosmetic', itemId: 'trail_trophy_300', label: 'İz: Süpernova Kupa İzi', rarity: 'legendary' },
  330: { kind: 'name_color', itemId: 'nc_trophy_solar', label: 'İsim Rengi: Güneş Kupa Patlaması', rarity: 'legendary' },
  350: { kind: 'crate', crateTier: 'mythic', amount: 2, label: '2x Kırmızı Mitik Kasa', rarity: 'mythic' },
  360: { kind: 'profile_item', itemId: 'bg_trophy_nebula', label: 'Arka Plan: Kupa Nebülası', rarity: 'legendary' },
  400: { kind: 'cosmetic', itemId: 'suit_trophy_400', label: 'Kostüm: Elmas Muhafız Zırhı', rarity: 'legendary' },
  450: { kind: 'profile_item', itemId: 'wa_trophy_royal', label: 'Kazanma: Kraliyet Kupa Zaferi', rarity: 'legendary' },
  480: { kind: 'profile_item', itemId: 'title_trophy_500', label: 'Unvan: Kupa Mareşali', rarity: 'legendary' },
  500: { kind: 'cosmetic', itemId: 'glasses_trophy_500', label: 'Gözlük: Kozmik Kupa Vizörü', rarity: 'mythic' },
  525: { kind: 'profile_item', itemId: 'badge_trophy_500', label: 'Rozet: 500. Basamak Taç Rozeti', rarity: 'mythic' },
  550: { kind: 'profile_item', itemId: 'frame_trophy_platinum', label: 'Çerçeve: Kozmik Kupa Çerçevesi', rarity: 'mythic' },
  600: { kind: 'profile_item', itemId: 'se_trophy_galaxy', label: 'Skor Efekti: Galaksi Kupa', rarity: 'mythic' },
  650: { kind: 'cosmetic', itemId: 'pet_trophy_650', label: 'Pet: Altın Siber Ejder', rarity: 'mythic' },
  700: { kind: 'profile_item', itemId: 'ne_trophy_champ', label: 'İsim Efekti: Kupa Şampiyonu Aurası', rarity: 'mythic' },
  725: { kind: 'crate', crateTier: 'mythic', amount: 3, label: '3x Kırmızı Mitik Kasa', rarity: 'mythic' },
  750: { kind: 'profile_item', itemId: 'title_trophy_750', label: 'Unvan: Kupa İmparatoru', rarity: 'mythic' },
  800: { kind: 'cosmetic', itemId: 'hat_trophy_800', label: 'Şapka: Göksel Kupa Halesi', rarity: 'mythic' },
  850: { kind: 'profile_item', itemId: 'ea_trophy_eternal', label: 'Giriş: Ebedi Kupa Yıldızı', rarity: 'mythic' },
  900: { kind: 'profile_item', itemId: 'frame_trophy_eternal', label: 'Çerçeve: Ebedi 1000. Basamak', rarity: 'mythic' },
  925: { kind: 'name_color', itemId: 'nc_trophy_eternal', label: 'İsim Rengi: Ebedi Kupa Aurası', rarity: 'mythic' },
  950: { kind: 'profile_item', itemId: 'bg_trophy_eternal', label: 'Arka Plan: Ebedi Kupa Sarayı', rarity: 'mythic' },
  960: { kind: 'profile_item', itemId: 'wa_trophy_eternal', label: 'Kazanma: 1000. Basamak Efsane Zaferi', rarity: 'mythic' },
  975: { kind: 'crate', crateTier: 'mythic', amount: 4, label: '4x Kırmızı Mitik Kasa', rarity: 'mythic' },
  980: { kind: 'profile_item', itemId: 'badge_trophy_1000', label: 'Rozet: 1000. Basamak Güneşi', rarity: 'mythic' },
  990: { kind: 'profile_item', itemId: 'title_trophy_1000', label: 'Unvan: 1000. Basamak Tanrısı', rarity: 'mythic' },
  1000: { kind: 'cosmetic', itemId: 'suit_trophy_1000', label: 'FİNAL: Ebedi Kupa İmparatoru Zırhı', rarity: 'mythic' },
};

function getTrophiesRequiredForNode(node: number): number {
  // Smooth score-based curve across 1000 steps (nodes 1..200 preserve exact original values):
  if (node <= 1) return 10;
  let total = 0;
  for (let i = 1; i <= node; i++) {
    if (i <= 20) total += 10 + i * 2;
    else if (i <= 60) total += 45 + (i - 20) * 3;
    else if (i <= 120) total += 140 + (i - 60) * 4;
    else if (i <= 200) total += 340 + (i - 120) * 6;
    else if (i <= 500) total += 820 + Math.floor((i - 200) * 1.5);
    else if (i <= 800) total += 1280 + Math.floor((i - 500) * 2);
    else total += 1900 + Math.floor((i - 800) * 3);
  }
  return Math.round(total / 5) * 5;
}

const CRATE_ROTATION: Array<{ tier: CrateTier; label: string; rarity: Rarity }> = [
  { tier: 'standard', label: 'Standart Kasa', rarity: 'common' },
  { tier: 'epic', label: 'Destansı Kasa', rarity: 'rare' },
  { tier: 'outfit', label: 'Kıyafet Kasası', rarity: 'epic' },
  { tier: 'toon_chaos', label: 'Çılgın Çizgi Kasa', rarity: 'epic' },
  { tier: 'special', label: 'Özel İmparator Kasası', rarity: 'legendary' },
  { tier: 'toon_pet', label: 'Çizgi Pet Kasası', rarity: 'legendary' },
  { tier: 'toon_costume', label: 'Süper Kostüm Kasası', rarity: 'legendary' },
  { tier: 'mythic', label: 'Kırmızı Mitik Kasa', rarity: 'mythic' },
];

function buildTrophyRoadNodes(): TrophyRoadNode[] {
  const nodes: TrophyRoadNode[] = [];

  for (let n = 1; n <= TROPHY_ROAD_TOTAL_NODES; n++) {
    const requiredTrophies = getTrophiesRequiredForNode(n);
    const special = SPECIAL_TROPHY_NODES[n];
    if (special) {
      nodes.push({
        node: n,
        requiredTrophies,
        kind: special.kind,
        label: special.label,
        amount: special.amount,
        crateTier: special.crateTier,
        itemId: special.itemId,
        rarity: special.rarity,
        isMilestone: true,
      });
      continue;
    }

    // Crate rewards every 5th node (excluding special overrides)
    if (n % 5 === 0) {
      const isDeepMythic = n >= 220 && n % 25 === 0;
      const crateTierIdx = isDeepMythic
        ? CRATE_ROTATION.length - 1
        : Math.min(
            CRATE_ROTATION.length - 1,
            Math.floor((Math.min(n, 600) / 600) * CRATE_ROTATION.length) + (n % 20 === 0 ? 1 : 0)
          );
      const picked = CRATE_ROTATION[Math.min(CRATE_ROTATION.length - 1, crateTierIdx)];
      const qty =
        picked.tier === 'mythic'
          ? n >= 700
            ? 2
            : 1
          : n >= 500 && n % 20 === 0
            ? 3
            : n >= 160 && n % 20 === 0
              ? 2
              : 1;
      nodes.push({
        node: n,
        requiredTrophies,
        kind: 'crate',
        crateTier: picked.tier,
        amount: qty,
        label: `${qty}x ${picked.label}`,
        rarity: picked.rarity,
        isMilestone: n % 25 === 0 || n % 20 === 0,
      });
      continue;
    }

    // Shield charges every 12th node
    if (n % 12 === 0) {
      const qty = n >= 400 ? 4 : n >= 120 ? 3 : n >= 60 ? 2 : 1;
      nodes.push({
        node: n,
        requiredTrophies,
        kind: 'shield',
        amount: qty,
        label: `+${qty} Kalkan Hakkı`,
        rarity: n >= 400 ? 'legendary' : n >= 120 ? 'epic' : 'rare',
      });
      continue;
    }

    // Player XP boost every 7th node
    if (n % 7 === 0) {
      const xpAmt = 80 + Math.floor(n * 5);
      nodes.push({
        node: n,
        requiredTrophies,
        kind: 'player_xp',
        amount: xpAmt,
        label: `+${xpAmt.toLocaleString('tr-TR')} Oyuncu XP`,
        rarity: n >= 500 ? 'epic' : n >= 100 ? 'rare' : 'common',
      });
      continue;
    }

    // Peanuts scaling steadily across all 1000 nodes
    const peanutAmt =
      Math.round(
        (40 + Math.min(200, n) * 12 + Math.max(0, n - 200) * 18 + (n % 10 === 0 ? 500 : 0)) / 10
      ) * 10;
    nodes.push({
      node: n,
      requiredTrophies,
      kind: 'peanuts',
      amount: peanutAmt,
      label: `${peanutAmt.toLocaleString('tr-TR')} Fıstık`,
      rarity:
        peanutAmt >= 6000
          ? 'mythic'
          : peanutAmt >= 2500
            ? 'legendary'
            : peanutAmt >= 900
              ? 'epic'
              : peanutAmt >= 300
                ? 'rare'
                : 'common',
    });
  }

  return nodes;
}

export const TROPHY_ROAD_NODES: TrophyRoadNode[] = buildTrophyRoadNodes();

export const TROPHY_ROAD_NODE_BY_ID: Record<number, TrophyRoadNode> = Object.fromEntries(
  TROPHY_ROAD_NODES.map((n) => [n.node, n])
);

export function createInitialTrophyRoadState(): TrophyRoadState {
  return {
    trophies: 0,
    highestRunScore: 0,
    claimedNodes: [],
  };
}

export function sanitizeTrophyRoadState(raw: unknown): TrophyRoadState {
  const def = createInitialTrophyRoadState();
  if (!raw || typeof raw !== 'object') return def;
  const r = raw as Record<string, unknown>;
  return {
    trophies: Math.max(0, Math.min(99999999, Math.floor(Number(r.trophies) || 0))),
    highestRunScore: Math.max(0, Math.min(999999, Math.floor(Number(r.highestRunScore) || 0))),
    claimedNodes: Array.isArray(r.claimedNodes)
      ? Array.from(
          new Set(
            r.claimedNodes
              .map((n) => Math.floor(Number(n) || 0))
              .filter((n) => n >= 1 && n <= TROPHY_ROAD_TOTAL_NODES)
          )
        ).sort((a, b) => a - b)
      : [],
  };
}

// Pure score-driven progression: every point scored in-game translates directly to Trophies!
export function calculateTrophiesFromRunScore(score: number): number {
  return Math.max(0, Math.min(10000, Math.floor(score || 0)));
}

export function getTrophyRoadSummary(state: TrophyRoadState): {
  unlockedCount: number;
  claimableCount: number;
  nextNode: TrophyRoadNode | null;
  progressToNextPercent: number;
} {
  const claimedSet = new Set(state.claimedNodes);
  let unlockedCount = 0;
  let claimableCount = 0;
  let nextNode: TrophyRoadNode | null = null;
  let prevTarget = 0;

  for (const node of TROPHY_ROAD_NODES) {
    if (state.trophies >= node.requiredTrophies) {
      unlockedCount += 1;
      prevTarget = node.requiredTrophies;
      if (!claimedSet.has(node.node)) {
        claimableCount += 1;
      }
    } else if (!nextNode) {
      nextNode = node;
    }
  }

  const progressToNextPercent = nextNode
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((state.trophies - prevTarget) / Math.max(1, nextNode.requiredTrophies - prevTarget)) *
              100
          )
        )
      )
    : 100;

  return {
    unlockedCount,
    claimableCount,
    nextNode,
    progressToNextPercent,
  };
}
