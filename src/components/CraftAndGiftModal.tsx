import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Gift,
  Hammer,
  Inbox,
  Package,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { COSMETIC_CATALOG, RARITY_LABELS } from '../data/cosmetics';
import { CRATE_TIER_CONFIGS, CRATE_TIER_ORDER } from '../data/crates';
import {
  CosmeticItem,
  CrateInventoryState,
  CrateTier,
  EquippedCosmetics,
  FriendRecord,
  LeaderboardEntry,
  PlayerGiftRecord,
  Rarity,
} from '../types/game';
import { CartoonCrateVisual } from './CartoonCrateVisual';
import { CosmeticItemCanvas } from './CosmeticPreviewCanvas';

export type CraftRecipeKey = 'common' | 'rare' | 'epic' | 'legendary';

interface CraftRecipeInfo {
  sourceRarity: CraftRecipeKey;
  targetRarity: Rarity;
  label: string;
  desc: string;
}

const CRAFT_RECIPES: CraftRecipeInfo[] = [
  {
    sourceRarity: 'common',
    targetRarity: 'rare',
    label: '3 Yaygın → 1 Nadir',
    desc: 'Kullanmadığın 3 Yaygın eşyayı eritip yeni bir Nadir eşya üret!',
  },
  {
    sourceRarity: 'rare',
    targetRarity: 'epic',
    label: '3 Nadir → 1 Destansı',
    desc: '3 Nadir eşyadan 1 yeni Destansı eşya çıkar!',
  },
  {
    sourceRarity: 'epic',
    targetRarity: 'legendary',
    label: '3 Destansı → 1 Efsanevi',
    desc: '3 Destansı eşyayı birleştirip Efsanevi hazine aç!',
  },
  {
    sourceRarity: 'legendary',
    targetRarity: 'mythic',
    label: '3 Efsanevi → 1 Mitik',
    desc: '3 Efsanevi eşyayla şanssızlığa son ver, garantili Mitik elde et!',
  },
];

interface CraftAndGiftModalProps {
  isOpen: boolean;
  initialTab?: 'craft' | 'send' | 'inbox';
  onClose: () => void;
  peanutBank: number;
  unlockedIds: string[];
  equipped: EquippedCosmetics;
  crateInventory: CrateInventoryState;
  friends: FriendRecord[];
  leaderboardPlayers: LeaderboardEntry[];
  currentUserUid?: string;
  incomingGifts: PlayerGiftRecord[];
  onCraftUpgrade: (
    consumedIds: string[],
    targetRarity: Rarity
  ) => { ok: boolean; craftedItem?: CosmeticItem; bonusPeanuts?: number; bonusCrate?: CrateTier; message: string };
  onEquipCrafted: (item: CosmeticItem) => void;
  onSendGift: (params: {
    toUid: string;
    toDisplayName: string;
    giftType: 'crate' | 'peanuts';
    crateTier?: CrateTier;
    amount: number;
    message: string;
  }) => Promise<{ ok: boolean; message: string }>;
  onClaimGift: (gift: PlayerGiftRecord) => Promise<void>;
  onDeleteClaimedGift: (giftId: string) => Promise<void>;
}

export default function CraftAndGiftModal({
  isOpen,
  initialTab = 'craft',
  onClose,
  peanutBank,
  unlockedIds,
  equipped,
  crateInventory,
  friends,
  leaderboardPlayers,
  currentUserUid,
  incomingGifts,
  onCraftUpgrade,
  onEquipCrafted,
  onSendGift,
  onClaimGift,
  onDeleteClaimedGift,
}: CraftAndGiftModalProps) {
  const [activeTab, setActiveTab] = useState<'craft' | 'send' | 'inbox'>(initialTab);
  const [recipeKey, setRecipeKey] = useState<CraftRecipeKey>('common');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [craftResult, setCraftResult] = useState<{
    craftedItem?: CosmeticItem;
    bonusPeanuts?: number;
    bonusCrate?: CrateTier;
    message: string;
  } | null>(null);

  // Gift sending state
  const [recipientUid, setRecipientUid] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('');
  const [playerSearch, setPlayerSearch] = useState<string>('');
  const [giftType, setGiftType] = useState<'crate' | 'peanuts'>('crate');
  const [selectedCrateTier, setSelectedCrateTier] = useState<CrateTier>('standard');
  const [peanutGiftAmount, setPeanutGiftAmount] = useState<number>(100);
  const [giftMessage, setGiftMessage] = useState<string>('İyi uçuşlar! 🐘');
  const [sendingGift, setSendingGift] = useState<boolean>(false);
  const [giftFeedback, setGiftFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [claimingGiftId, setClaimingGiftId] = useState<string | null>(null);

  const unlockedSet = useMemo(() => new Set(unlockedIds), [unlockedIds]);
  const equippedSet = useMemo(() => new Set(Object.values(equipped)), [equipped]);

  const activeRecipe = useMemo(
    () => CRAFT_RECIPES.find((r) => r.sourceRarity === recipeKey) || CRAFT_RECIPES[0],
    [recipeKey]
  );

  // Eligible items for crafting: unlocked, matching rarity, not equipped, not free default, not league/secret/trophy exclusive
  const eligibleItems = useMemo(() => {
    return COSMETIC_CATALOG.filter(
      (item) =>
        unlockedSet.has(item.id) &&
        item.rarity === recipeKey &&
        !equippedSet.has(item.id) &&
        !(item.cost === 0 && !item.dropOnly && !item.redCrateOnly) &&
        !item.secretQuestOnly &&
        !item.leagueOnly &&
        !item.trophyRoadOnly &&
        !item.creatorOnly
    );
  }, [equippedSet, recipeKey, unlockedSet]);

  const ownedCratesList = useMemo(() => {
    return CRATE_TIER_ORDER.filter((tier) => (crateInventory[tier] || 0) > 0);
  }, [crateInventory]);

  const recipientCandidates = useMemo(() => {
    const map = new Map<string, { uid: string; displayName: string; isFriend: boolean }>();
    friends.forEach((f) => {
      if (f.uid && f.uid !== currentUserUid) {
        map.set(f.uid, { uid: f.uid, displayName: f.displayName, isFriend: true });
      }
    });
    leaderboardPlayers.forEach((p) => {
      if (p.uid && p.uid !== currentUserUid && !map.has(p.uid)) {
        map.set(p.uid, { uid: p.uid, displayName: p.displayName, isFriend: false });
      }
    });
    const list = Array.from(map.values());
    const q = playerSearch.trim().toLowerCase();
    if (!q) return list.slice(0, 18);
    return list
      .filter(
        (c) => c.displayName.toLowerCase().includes(q) || c.uid.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [currentUserUid, friends, leaderboardPlayers, playerSearch]);

  const pendingGifts = useMemo(
    () => incomingGifts.filter((g) => g.status === 'pending'),
    [incomingGifts]
  );

  if (!isOpen) return null;

  const toggleSelectItem = (id: string) => {
    setCraftResult(null);
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleAutoPickThree = () => {
    setCraftResult(null);
    setSelectedIds(eligibleItems.slice(0, 3).map((i) => i.id));
  };

  const handleCraftNow = () => {
    if (selectedIds.length !== 3) return;
    const res = onCraftUpgrade(selectedIds, activeRecipe.targetRarity);
    if (res.ok) {
      setSelectedIds([]);
      setCraftResult(res);
    }
  };

  const handleSendGiftSubmit = async () => {
    if (!recipientUid || sendingGift) return;
    setSendingGift(true);
    setGiftFeedback(null);
    try {
      const res = await onSendGift({
        toUid: recipientUid,
        toDisplayName: recipientName || 'Oyuncu',
        giftType,
        crateTier: giftType === 'crate' ? selectedCrateTier : undefined,
        amount: giftType === 'crate' ? 1 : peanutGiftAmount,
        message: giftMessage,
      });
      setGiftFeedback({ ok: res.ok, text: res.message });
    } finally {
      setSendingGift(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] landscape:max-w-[min(95vw,680px)] max-h-[90dvh] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-800/40 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-800/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-fuchsia-500/20 border border-fuchsia-400/50 flex items-center justify-center text-fuchsia-300 shrink-0">
              <Hammer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white truncate">
                Atölye & Hediye Merkezi
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                3 eşyayı birleştirip nadirlik yükselt · Arkadaşına kasa/fıstık gönder!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer touch-manipulation"
            aria-label="Atölye ve Hediye Merkezini kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 pt-3 pb-2 border-b border-slate-800/80 grid grid-cols-3 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('craft')}
            className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
              activeTab === 'craft'
                ? 'bg-fuchsia-400 text-slate-950 shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700'
            }`}
          >
            <Hammer className="w-3.5 h-3.5 shrink-0" />
            <span>Birleştir</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('send')}
            className={`min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
              activeTab === 'send'
                ? 'bg-cyan-400 text-slate-950 shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700'
            }`}
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span>Hediye Yolla</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`relative min-h-[40px] px-2 py-1.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer touch-manipulation ${
              activeTab === 'inbox'
                ? 'bg-emerald-400 text-slate-950 shadow-sm'
                : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700'
            }`}
          >
            <Inbox className="w-3.5 h-3.5 shrink-0" />
            <span>Hediye Kutum</span>
            {pendingGifts.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black">
                {pendingGifts.length}
              </span>
            )}
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3.5">
          {activeTab === 'craft' && (
            <>
              {/* Recipe Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {CRAFT_RECIPES.map((rec) => {
                  const active = rec.sourceRarity === recipeKey;
                  const tMeta = RARITY_LABELS[rec.targetRarity];
                  return (
                    <button
                      key={rec.sourceRarity}
                      type="button"
                      onClick={() => {
                        setRecipeKey(rec.sourceRarity);
                        setSelectedIds([]);
                        setCraftResult(null);
                      }}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer touch-manipulation ${
                        active
                          ? 'bg-fuchsia-500/20 border-fuchsia-400 text-white shadow-sm'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-[11px] font-black leading-tight">{rec.label}</div>
                      <div className={`text-[10px] font-bold mt-0.5 ${tMeta.textClass}`}>
                        Hedef: {tMeta.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Craft Banner & Result */}
              <div className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs text-slate-200 font-semibold">{activeRecipe.desc}</div>
                  {eligibleItems.length >= 3 && (
                    <button
                      type="button"
                      onClick={handleAutoPickThree}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold text-slate-100 cursor-pointer shrink-0"
                    >
                      3 Eşya Seç
                    </button>
                  )}
                </div>

                {/* 3 Slots Preview */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    {[0, 1, 2].map((idx) => {
                      const id = selectedIds[idx];
                      const item = id ? eligibleItems.find((i) => i.id === id) : undefined;
                      return (
                        <div
                          key={idx}
                          className={`w-12 h-12 rounded-xl border flex items-center justify-center ${
                            item
                              ? 'bg-fuchsia-500/15 border-fuchsia-400'
                              : 'bg-slate-950/80 border-dashed border-slate-700'
                          }`}
                        >
                          {item ? (
                            <CosmeticItemCanvas item={item} size={38} />
                          ) : (
                            <span className="text-xs font-bold text-slate-600">{idx + 1}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={selectedIds.length !== 3}
                    onClick={handleCraftNow}
                    className={`min-h-[44px] px-4 py-2 rounded-xl font-extrabold text-xs inline-flex items-center gap-1.5 transition-all touch-manipulation ${
                      selectedIds.length === 3
                        ? 'bg-gradient-to-r from-fuchsia-400 to-amber-300 text-slate-950 cursor-pointer shadow-md hover:brightness-105'
                        : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Birleştir ({selectedIds.length}/3)</span>
                  </button>
                </div>

                {craftResult && (
                  <div className="mt-1 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/60 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {craftResult.craftedItem ? (
                        <div className="w-11 h-11 rounded-lg bg-slate-950 border border-emerald-400/50 flex items-center justify-center shrink-0">
                          <CosmeticItemCanvas item={craftResult.craftedItem} size={36} />
                        </div>
                      ) : craftResult.bonusCrate ? (
                        <CartoonCrateVisual tier={craftResult.bonusCrate} size={38} />
                      ) : (
                        <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-black text-emerald-200">Üretim Başarılı!</div>
                        <div className="text-xs text-white font-semibold truncate">
                          {craftResult.message}
                        </div>
                      </div>
                    </div>
                    {craftResult.craftedItem && (
                      <button
                        type="button"
                        onClick={() => onEquipCrafted(craftResult.craftedItem!)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
                      >
                        Tak!
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Eligible Items Grid */}
              <div className="text-[11px] font-bold text-slate-400">
                Uygun Eşyalar ({eligibleItems.length} adet · Takılı ve özel lig/gizli eşyalar korunur)
              </div>
              {eligibleItems.length < 3 ? (
                <div className="p-6 rounded-xl bg-slate-950/70 border border-slate-800 text-center text-xs text-slate-400">
                  Bu nadirlikte takılı olmayan en az 3 eşyan olmalı ({eligibleItems.length}/3 mevcut). Kasa açarak veya marketten daha fazla kozmetik toplayabilirsin!
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {eligibleItems.map((item) => {
                    const selected = selectedIds.includes(item.id);
                    const rMeta = RARITY_LABELS[item.rarity];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSelectItem(item.id)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 touch-manipulation ${
                          selected
                            ? 'bg-fuchsia-500/20 border-fuchsia-400 ring-1 ring-fuchsia-300'
                            : 'bg-slate-800/70 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        <div className="w-10 h-10 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center shrink-0">
                          <CosmeticItemCanvas item={item} size={34} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[11px] font-bold text-white truncate">
                            {item.name}
                          </div>
                          <div className={`text-[10px] font-semibold ${rMeta.textClass}`}>
                            {rMeta.label}
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 text-fuchsia-300 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'send' && (
            <>
              {/* Recipient Picker */}
              <div className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-2.5">
                <div className="text-xs font-extrabold text-cyan-300">
                  1. Kime Hediye Göndereceksin?
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={playerSearch}
                    onChange={(e) => setPlayerSearch(e.target.value)}
                    placeholder="Arkadaş veya sıralama oyuncusu ara..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {recipientCandidates.length === 0 ? (
                  <div className="text-xs text-slate-400 py-2">
                    Henüz listede oyuncu yok. Sıralama açıldığında veya arkadaş eklediğinde burada görünürler!
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {recipientCandidates.map((cand) => {
                      const active = recipientUid === cand.uid;
                      return (
                        <button
                          key={cand.uid}
                          type="button"
                          onClick={() => {
                            setRecipientUid(cand.uid);
                            setRecipientName(cand.displayName);
                            setGiftFeedback(null);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                            active
                              ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                              : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-cyan-400/50'
                          }`}
                        >
                          {cand.isFriend && <UserCheck className="w-3 h-3 shrink-0" />}
                          <span className="truncate max-w-[130px]">{cand.displayName}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Gift Type & Payload */}
              <div className="p-3.5 rounded-2xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-3">
                <div className="text-xs font-extrabold text-cyan-300">2. Ne Göndermek İstersin?</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setGiftType('crate')}
                    className={`min-h-[40px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer border ${
                      giftType === 'crate'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    <Package className="w-4 h-4" />
                    <span>Kasa Gönder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setGiftType('peanuts')}
                    className={`min-h-[40px] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer border ${
                      giftType === 'peanuts'
                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                    <span>Fıstık Gönder ({peanutBank}F)</span>
                  </button>
                </div>

                {giftType === 'crate' ? (
                  ownedCratesList.length === 0 ? (
                    <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400">
                      Envanterinde gönderebileceğin kasa yok. Kasa biriktirip buradan gönderebilirsin!
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {ownedCratesList.map((tier) => {
                        const cfg = CRATE_TIER_CONFIGS[tier];
                        const qty = crateInventory[tier] || 0;
                        const active = selectedCrateTier === tier;
                        return (
                          <button
                            key={tier}
                            type="button"
                            onClick={() => setSelectedCrateTier(tier)}
                            className={`p-2 rounded-xl border flex items-center gap-2 text-left cursor-pointer ${
                              active
                                ? 'bg-amber-400/20 border-amber-400 text-white'
                                : 'bg-slate-900 border-slate-700 text-slate-300'
                            }`}
                          >
                            <CartoonCrateVisual tier={tier} size={28} />
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold truncate">{cfg.name}</div>
                              <div className="text-[10px] font-mono-num text-cyan-300">
                                Stok: {qty}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-5 gap-1.5">
                    {[25, 50, 100, 250, 500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={peanutBank < amt}
                        onClick={() => setPeanutGiftAmount(amt)}
                        className={`py-2 rounded-xl text-xs font-black font-mono-num border ${
                          peanutBank < amt
                            ? 'bg-slate-900/50 border-slate-800 text-slate-600 cursor-not-allowed'
                            : peanutGiftAmount === amt
                              ? 'bg-yellow-400 text-slate-950 border-yellow-300 cursor-pointer'
                              : 'bg-slate-900 text-yellow-300 border-slate-700 cursor-pointer'
                        }`}
                      >
                        {amt}F
                      </button>
                    ))}
                  </div>
                )}

                <input
                  type="text"
                  maxLength={70}
                  value={giftMessage}
                  onChange={(e) => setGiftMessage(e.target.value)}
                  placeholder="Kısa hediye notu (isteğe bağlı)..."
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />

                {giftFeedback && (
                  <div
                    className={`p-2.5 rounded-xl text-xs font-bold ${
                      giftFeedback.ok
                        ? 'bg-emerald-500/20 border border-emerald-400/60 text-emerald-200'
                        : 'bg-rose-500/20 border border-rose-400/60 text-rose-200'
                    }`}
                  >
                    {giftFeedback.text}
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    !recipientUid ||
                    sendingGift ||
                    (giftType === 'crate'
                      ? (crateInventory[selectedCrateTier] || 0) < 1
                      : peanutBank < peanutGiftAmount)
                  }
                  onClick={handleSendGiftSubmit}
                  className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-extrabold text-xs inline-flex items-center justify-center gap-2 cursor-pointer touch-manipulation"
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {sendingGift
                      ? 'Gönderiliyor...'
                      : recipientName
                        ? `${recipientName} Oyuncusuna Gönder`
                        : 'Önce Oyuncu Seç'}
                  </span>
                </button>
              </div>
            </>
          )}

          {activeTab === 'inbox' && (
            <div className="flex flex-col gap-2.5">
              {incomingGifts.length === 0 ? (
                <div className="p-8 rounded-2xl bg-slate-950/75 border border-slate-800 text-center flex flex-col items-center gap-2">
                  <Inbox className="w-8 h-8 text-slate-600" />
                  <div className="text-sm font-bold text-slate-300">Hediye kutun şimdilik boş</div>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Arkadaşların sana kasa veya fıstık gönderdiğinde anında burada belirir!
                  </p>
                </div>
              ) : (
                incomingGifts.map((g) => {
                  const crateCfg = g.crateTier ? CRATE_TIER_CONFIGS[g.crateTier] : null;
                  const isPending = g.status === 'pending';
                  return (
                    <div
                      key={g.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        isPending
                          ? 'bg-emerald-500/15 border-emerald-400/60'
                          : 'bg-slate-800/50 border-slate-700/60 opacity-80'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {g.giftType === 'crate' && g.crateTier ? (
                          <CartoonCrateVisual tier={g.crateTier} size={38} />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-lg shrink-0">
                            🥜
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white truncate">
                            {g.fromName}{' '}
                            <span className="text-amber-300">
                              {g.giftType === 'crate'
                                ? `${g.amount}x ${crateCfg?.name || 'Kasa'}`
                                : `+${g.amount} Fıstık`}
                            </span>{' '}
                            gönderdi!
                          </div>
                          {g.message && (
                            <div className="text-[11px] text-slate-300 italic truncate">
                              &ldquo;{g.message}&rdquo;
                            </div>
                          )}
                        </div>
                      </div>

                      {isPending ? (
                        <button
                          type="button"
                          disabled={claimingGiftId === g.id}
                          onClick={async () => {
                            setClaimingGiftId(g.id);
                            try {
                              await onClaimGift(g);
                            } finally {
                              setClaimingGiftId(null);
                            }
                          }}
                          className="px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer shrink-0"
                        >
                          {claimingGiftId === g.id ? 'Alınıyor...' : 'Hediyeyi Al'}
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Alındı
                          </span>
                          <button
                            type="button"
                            onClick={() => void onDeleteClaimedGift(g.id)}
                            title="Bildirimi sil"
                            className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/30 text-slate-400 hover:text-rose-200 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
