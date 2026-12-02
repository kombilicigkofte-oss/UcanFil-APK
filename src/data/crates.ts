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
    description: 'Rulet çarkıyla rastgele 1 kozmetik çıkarır (%5 Mitik şansı!).',
  },
  epic: {
    id: 'epic',
    name: 'Efsanevi Kutu',
    unitCost: 45,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 5,
    description: 'Destansı, Efsanevi ve %18 Mitik şanslı özel kutu.',
  },
  toon_chaos: {
    id: 'toon_chaos',
    name: 'Çılgın Çizgi Kasa',
    unitCost: 165,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 25,
    isCartoon: true,
    badgeText: 'Çizgi Film Serisi!',
    description:
      'Çizgi film evreninden havalı yeni şapkalar, gözlükler, izler ve süper kostümler çıkarır (%28 Mitik!).',
  },
  toon_pet: {
    id: 'toon_pet',
    name: 'Çizgi Pet Sandığı',
    unitCost: 260,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 40,
    isCartoon: true,
    badgeText: '%85 Pet Garantisi!',
    description:
      'Açılmamış evcil hayvanın varsa %85 olasılıkla yeni animasyonlu bir Pet düşürür!',
  },
  toon_costume: {
    id: 'toon_costume',
    name: 'Süper Kostüm Sandığı',
    unitCost: 290,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 50,
    isCartoon: true,
    badgeText: 'Nadir Kostüm Havuzu (%22)',
    description:
      'Özel çizgi film ve mağaza kostümlerini (%22 şans) veya yüksek nadirlikli kozmetik düşürür!',
  },
  outfit: {
    id: 'outfit',
    name: 'Gizli Kıyafet Kasası',
    unitCost: 140,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 20,
    badgeText: 'Aşırı Nadir (1/5.000+)',
    description:
      "14 özel kıyafet düşürebilir (1/5.000+), tutmazsa %25 Mitik veya Destansı/Efsanevi verir.",
  },
  leveled_outfit: {
    id: 'leveled_outfit',
    name: 'Seviyeli Kıyafet Kasası',
    unitCost: 110,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 20,
    leveledOnly: true,
    badgeText: 'Seviyeli Özel (%22)',
    description:
      'Sadece Seviyeli moda özel 5 kostüm (Surypap, Bass, Swamp, Frind, Filyman) %22 şansla düşürebilir!',
  },
  special: {
    id: 'special',
    name: 'Özel İmparator Kasası',
    unitCost: 320,
    dropsPerOpen: 1,
    duplicateRefundPerSlot: 60,
    badgeText: 'Özel Koleksiyon (%35)',
    description:
      'Özel Altın Halka Koleksiyonu (%35 şans) veya garantili Mitik/Efsanevi kozmetik düşürür!',
  },
  mythic: {
    id: 'mythic',
    name: 'Kırmızı Mitik Kasa',
    unitCost: 1100,
    dropsPerOpen: 3,
    duplicateRefundPerSlot: 100,
    badgeText: '15 Kırmızı Kasa Özel + 3 Eşya!',
    description: 'Tek açılışta 3 eşya! Sadece bu kırmızı kutudan çıkan 15 özel efsanevi & mitik eşyayı düşürür!',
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
