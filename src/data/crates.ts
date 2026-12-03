import { CrateInventoryState, CrateTier } from '../types/game';

export interface CrateTierConfig {
  id: CrateTier;
  name: string;
  unitCost: number;
  dropsPerOpen: number;
  duplicateRefundPerSlot: number;
  description: string;
  badgeText?: string;
  accentColor?: string;
  leveledOnly?: boolean;
  isCartoon?: boolean;
}

export const CRATE_TIER_CONFIGS: Record<CrateTier, CrateTierConfig> = {
  standard: {
    id: 'standard',
    name: 'Sürpriz Kutu',
    unitCost: 18,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 5,
    description: 'Rulet çarkıyla rastgele 1 kozmetik çıkarır (Tekrarlarda +5F iade, %0.3 Mitik).',
  },
  epic: {
    id: 'epic',
    name: 'Efsanevi Kutu',
    unitCost: 45,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 5,
    description: 'Nadir, Destansı (%30), Efsanevi (%10) ve Mitik (%2) şanslı özel kutu.',
  },
  toon_chaos: {
    id: 'toon_chaos',
    name: 'Çılgın Çizgi Kasa',
    unitCost: 165,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 25,
    isCartoon: true,
    badgeText: 'Çizgi Film Serisi (%42)!',
    description:
      'Çizgi film serisinden şapka, gözlük ve izler düşürür (%42 çizgi havuz · tekrar iadeli).',
  },
  toon_pet: {
    id: 'toon_pet',
    name: 'Çizgi Pet Sandığı',
    unitCost: 260,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 40,
    isCartoon: true,
    badgeText: '%30 Pet Düşüşü!',
    description:
      '%30 olasılıkla animasyonlu Pet Yoldaş, aksi halde nadir/destansı kozmetik çıkarır.',
  },
  toon_costume: {
    id: 'toon_costume',
    name: 'Süper Kostüm Sandığı',
    unitCost: 290,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 50,
    isCartoon: true,
    badgeText: 'Nadir Kostüm (%6)',
    description:
      'Özel kostüm (%6 şans) veya nadir-mitik kozmetik düşürür (%0.25 Gizli Kostüm!).',
  },
  outfit: {
    id: 'outfit',
    name: 'Gizli Kıyafet Kasası',
    unitCost: 140,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 20,
    badgeText: 'Aşırı Nadir (1/5.000+)',
    description:
      "14 efsane kıyafeti düşürebilir (1/5.000+), tutmazsa nadir/destansı kozmetik verir.",
  },
  leveled_outfit: {
    id: 'leveled_outfit',
    name: 'Seviyeli Kıyafet Kasası',
    unitCost: 110,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 20,
    leveledOnly: true,
    badgeText: 'Seviyeli Özel (%7)',
    description:
      'Seviyeli moda özel 5 kostüm (Surypap, Bass, Swamp, Frind, Filyman) %7 şansla düşer!',
  },
  special: {
    id: 'special',
    name: 'Özel İmparator Kasası',
    unitCost: 320,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 60,
    badgeText: 'Özel Koleksiyon (%12)',
    description:
      'Özel Altın Halka Koleksiyonu (%12 şans) veya yüksek nadirlikli kozmetik düşürür!',
  },
  mythic: {
    id: 'mythic',
    name: 'Kırmızı Mitik Kasa',
    unitCost: 1100,
    dropsPerOpen: 3,
    duplicateRefundPerSlot: 120,
    badgeText: 'Kırmızı Özel (%22/%12) + 3 Eşya',
    description: 'Tek açılışta 3 eşya! İlk slotta %22, diğerlerinde %12 Kırmızı Kasa Özel şansı!',
  },
};

export const CRATE_TIER_ORDER: CrateTier[] = [
  'standard',
  'epic',
  'toon_chaos',
  'toon_pet',
  'toon_costume',
  'outfit',
  'leveled_outfit',
  'special',
  'mythic',
];

export const CRATE_BY_TIER = CRATE_TIER_CONFIGS;

export const DEFAULT_CRATE_INVENTORY: CrateInventoryState = {
  standard: 0,
  epic: 0,
  mythic: 0,
  outfit: 0,
  leveled_outfit: 0,
  special: 0,
  toon_chaos: 0,
  toon_pet: 0,
  toon_costume: 0,
};

export function getTotalCrateCount(inventory: CrateInventoryState): number {
  return (
    (inventory.standard || 0) +
    (inventory.epic || 0) +
    (inventory.toon_chaos || 0) +
    (inventory.toon_pet || 0) +
    (inventory.toon_costume || 0) +
    (inventory.outfit || 0) +
    (inventory.leveled_outfit || 0) +
    (inventory.special || 0) +
    (inventory.mythic || 0)
  );
}
