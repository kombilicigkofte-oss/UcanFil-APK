import React, { useMemo, useState } from 'react';
import {
  Check,
  Crown,
  Eye,
  Gift,
  Lock,
  Shield,
  Shirt,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { COSMETIC_BY_ID, RARITY_LABELS, SECRET_VAULT_COSMETICS } from '../data/cosmetics';
import { SECRET_QUESTS, getSecretQuestClaimableCount } from '../data/secretQuests';
import {
  BodyType,
  CosmeticCategory,
  CosmeticItem,
  EquippedCosmetics,
  GameMode,
  SecretQuestProgressState,
} from '../types/game';
import { CosmeticItemCanvas, ElephantAvatarCanvas } from './CosmeticPreviewCanvas';

interface SecretVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  secretQuestsState: SecretQuestProgressState;
  unlockedIds: string[];
  equipped: EquippedCosmetics;
  bodyType: BodyType;
  gameMode: GameMode;
  isCreator?: boolean;
  onClaimQuest: (questId: string) => void;
  onEquipCosmetic: (item: CosmeticItem) => void;
  onOpenCreatorRevealHint?: () => void;
}

type VaultTab = 'quests' | 'collection';
type VaultCategoryFilter = 'all' | 'hat' | 'glasses' | 'skin' | 'suit';

const CATEGORY_LABELS: Record<VaultCategoryFilter, string> = {
  all: 'Tümü (24)',
  hat: 'Kask & Taç (6)',
  glasses: 'Gözlük (6)',
  skin: 'Renk (6)',
  suit: 'Kostüm (6)',
};

const TIER_STYLES = {
  silver: {
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    label: 'GİZLİ',
  },
  gold: {
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/45',
    label: 'NADİR SIR',
  },
  mythic: {
    badge: 'bg-fuchsia-500/25 text-fuchsia-200 border-fuchsia-400/60',
    label: 'MİTİK KOSTÜM',
  },
};

export default function SecretVaultModal({
  isOpen,
  onClose,
  secretQuestsState,
  unlockedIds,
  equipped,
  bodyType,
  gameMode,
  isCreator = false,
  onClaimQuest,
  onEquipCosmetic,
}: SecretVaultModalProps) {
  const [activeTab, setActiveTab] = useState<VaultTab>('quests');
  const [catFilter, setCatFilter] = useState<VaultCategoryFilter>('all');
  const [previewItem, setPreviewItem] = useState<CosmeticItem | null>(null);
  const [creatorRevealClues, setCreatorRevealClues] = useState<boolean>(false);

  const unlockedSet = useMemo(() => new Set(unlockedIds), [unlockedIds]);
  const claimedSet = useMemo(
    () => new Set(secretQuestsState.claimedIds || []),
    [secretQuestsState.claimedIds]
  );

  const claimableCount = useMemo(
    () => getSecretQuestClaimableCount(secretQuestsState),
    [secretQuestsState]
  );

  const unlockedSecretCount = useMemo(
    () => SECRET_VAULT_COSMETICS.filter((c) => unlockedSet.has(c.id)).length,
    [unlockedSet]
  );

  const filteredCosmetics = useMemo(() => {
    const visible = SECRET_VAULT_COSMETICS.filter(
      (c) => unlockedSet.has(c.id) || (isCreator && creatorRevealClues)
    );
    if (catFilter === 'all') return visible;
    return visible.filter((c) => c.category === catFilter);
  }, [catFilter, creatorRevealClues, isCreator, unlockedSet]);

  const previewEquipped = useMemo<EquippedCosmetics>(() => {
    if (!previewItem) return equipped;
    if (!unlockedSet.has(previewItem.id) && !isCreator) return equipped;
    return {
      ...equipped,
      [previewItem.category]: previewItem.id,
    };
  }, [equipped, isCreator, previewItem, unlockedSet]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-sm flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[600px] landscape:max-w-[min(96vw,860px)] h-[92dvh] landscape:max-h-[92dvh] bg-gradient-to-b from-[#130d24] via-slate-900 to-slate-950 border-t border-x landscape:border border-violet-400/50 rounded-t-3xl landscape:rounded-2xl shadow-[0_24px_60px_-12px_rgba(139,92,246,0.45)] flex flex-col overflow-hidden"
      >
        {/* Drag Handle */}
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-transparent landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-violet-400/40" aria-hidden="true" />
        </div>

        {/* Vault Header */}
        <div className="px-4 sm:px-5 pt-3 pb-3.5 border-b border-violet-500/25 bg-gradient-to-r from-violet-950/80 via-slate-900/90 to-amber-950/35">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-400/20 border border-violet-400/50 text-violet-200 text-[10px] font-black uppercase tracking-wide">
                  <Sparkles className="w-3 h-3" />
                  Özel Mahzen
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/40 text-amber-200 text-[10px] font-extrabold font-mono-num">
                  {unlockedSecretCount}/{SECRET_VAULT_COSMETICS.length} Açıldı
                </span>
                {claimableCount > 0 && (
                  <span className="px-2 py-0.5 rounded-md bg-emerald-400 text-slate-950 text-[10px] font-black animate-pulse">
                    {claimableCount} Ödül Hazır!
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white mt-1 truncate">
                Gizli Savan Mahzeni
              </h2>
              <p className="text-[11px] text-slate-300/90 truncate">
                Markette satılmaz, sandıktan çıkmaz · Yalnızca gizli şifreleri çözenlere açılır.
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isCreator && (
                <button
                  type="button"
                  onClick={() => setCreatorRevealClues((v) => !v)}
                  className={`px-2.5 py-2 rounded-xl border text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    creatorRevealClues
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-800/90 text-amber-200 border-amber-400/40 hover:bg-slate-800'
                  }`}
                  title="Yapımcı Görünümü: Şartları & ödülleri aç/gizle"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {creatorRevealClues ? 'Şartlar Açık' : 'Şartları Göster'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-slate-200 transition-colors cursor-pointer"
                aria-label="Gizli mahzeni kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Live Elephant Preview + Vault Tabs */}
          <div className="mt-3 flex items-center gap-3 p-2.5 rounded-2xl bg-slate-950/75 border border-violet-500/30">
            <div className="w-16 h-16 rounded-xl bg-slate-900 border border-violet-400/40 flex items-center justify-center overflow-hidden shrink-0">
              <ElephantAvatarCanvas
                bodyType={bodyType}
                skinId={previewEquipped.skin}
                hatId={previewEquipped.hat}
                glassesId={previewEquipped.glasses}
                suitId={previewEquipped.suit}
                petId={previewEquipped.pet}
                size={60}
                background="savanna"
                scale={1.08}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="text-xs font-extrabold text-white truncate">
                {previewItem && (unlockedSet.has(previewItem.id) || isCreator)
                  ? `Önizleme: ${previewItem.name}`
                  : gameMode === 'leveled'
                    ? 'Seviyeli Filin · Mahzen Görünümü'
                    : gameMode === 'league'
                      ? 'Lig Filin · Mahzen Görünümü'
                      : 'Klasik Filin · Mahzen Görünümü'}
              </div>
              <div className="text-[11px] text-violet-200/85 truncate mt-0.5">
                {previewItem
                  ? previewItem.secretHint || `${RARITY_LABELS[previewItem.rarity].label} Gizli Mahzen Parçası`
                  : 'Bir görev tamamla veya açık bir gizli parçaya tıkla.'}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('quests')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    activeTab === 'quests'
                      ? 'bg-violet-500 text-white shadow'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Gizli Görevler ({SECRET_QUESTS.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('collection')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    activeTab === 'collection'
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>Gizli Koleksiyon ({unlockedSecretCount}/24)</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {activeTab === 'quests' ? (
            <div className="flex flex-col gap-2.5">
              {SECRET_QUESTS.map((q) => {
                const currentVal = Math.min(q.target, secretQuestsState.progress[q.id] || 0);
                const isComplete = currentVal >= q.target;
                const isClaimed = claimedSet.has(q.id);
                const canClaim = isComplete && !isClaimed;
                const pct = Math.min(100, Math.round((currentVal / q.target) * 100));
                const showExact = isComplete || isClaimed || (isCreator && creatorRevealClues);
                const tierStyle = TIER_STYLES[q.tier];

                return (
                  <div
                    key={q.id}
                    className={`p-3 rounded-2xl border transition-all ${
                      canClaim
                        ? 'border-emerald-400 bg-gradient-to-r from-emerald-950/50 via-slate-900 to-amber-950/35 ring-1 ring-emerald-400/50'
                        : isClaimed
                          ? 'border-violet-500/35 bg-slate-900/60'
                          : q.isCostumeQuest
                            ? 'border-fuchsia-500/35 bg-gradient-to-r from-fuchsia-950/25 via-slate-900/90 to-slate-900'
                            : 'border-slate-700/80 bg-slate-900/75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black border ${tierStyle.badge}`}
                          >
                            {tierStyle.label}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">
                            {q.codeName}
                          </span>
                          {q.isCostumeQuest && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400/15 border border-amber-400/40 text-amber-200 text-[9px] font-black">
                              <Shirt className="w-2.5 h-2.5" />
                              KOSTÜM
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-extrabold text-white mt-1 truncate">
                          {showExact ? q.exactTitle : q.clueTitle}
                        </h3>
                        <p className="text-xs text-slate-300/90 mt-0.5 leading-snug">
                          {showExact ? q.exactCondition : q.clueText}
                        </p>
                      </div>

                      {/* Claim / Status Action */}
                      <div className="shrink-0">
                        {canClaim ? (
                          <button
                            type="button"
                            onClick={() => onClaimQuest(q.id)}
                            className="px-3 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer inline-flex items-center gap-1 shadow-lg animate-pulse"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>Ödülü Al</span>
                          </button>
                        ) : isClaimed ? (
                          <span className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            <span>Alındı</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-400 text-[11px] font-mono-num font-bold inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            <span>
                              {currentVal}/{q.target}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isComplete
                              ? 'bg-gradient-to-r from-emerald-400 to-teal-300'
                              : q.isCostumeQuest
                                ? 'bg-gradient-to-r from-fuchsia-500 to-amber-400'
                                : 'bg-gradient-to-r from-violet-500 to-sky-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[10px] font-mono-num font-bold text-slate-400 shrink-0">
                        {currentVal}/{q.target} {q.unitLabel}
                      </span>
                    </div>

                    {/* Reward Preview Strip */}
                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {q.rewardCosmeticIds.map((cid) => {
                          const item = COSMETIC_BY_ID[cid];
                          if (!item) return null;
                          const itemUnlocked = unlockedSet.has(cid) || isClaimed;
                          const revealVisual = itemUnlocked || (isCreator && creatorRevealClues);
                          if (!revealVisual) {
                            return (
                              <span
                                key={cid}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border bg-slate-950/90 border-violet-500/30 text-[11px] font-bold text-violet-200/85"
                              >
                                <Lock className="w-3 h-3 text-violet-300" />
                                <span>Gizli Ödül</span>
                              </span>
                            );
                          }
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="flex items-center gap-1.5 px-2 py-1 rounded-xl border text-left transition-colors cursor-pointer bg-slate-800/90 border-amber-400/45 hover:border-amber-300"
                            >
                              <CosmeticItemCanvas item={item} size={26} />
                              <span className="text-[11px] font-bold text-slate-200">
                                {item.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] font-mono-num font-bold shrink-0">
                        <span className="text-amber-300">+{q.rewardPeanuts} Fıstık</span>
                        <span className="text-cyan-300 inline-flex items-center gap-0.5">
                          <Star className="w-3 h-3" />+{q.rewardPassXp} XP
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Category Filter Row */}
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(CATEGORY_LABELS) as VaultCategoryFilter[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCatFilter(cat)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold transition-colors cursor-pointer ${
                      catFilter === cat
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800/80 text-slate-300 hover:text-white border border-slate-700'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              {/* Unlocked Secret Cosmetics Grid (Locked secret items stay hidden until earned) */}
              {filteredCosmetics.length === 0 ? (
                <div className="p-6 rounded-2xl bg-slate-950/75 border border-violet-500/30 text-center flex flex-col items-center gap-2">
                  <Lock className="w-7 h-7 text-violet-300/80" />
                  <div className="text-sm font-extrabold text-white">
                    Henüz bu kategoride açılmış gizli eşyan yok
                  </div>
                  <p className="text-xs text-slate-400 max-w-sm">
                    Gizli karakterler, kostümler ve ekipmanlar yalnızca şifreli görevleri tamamlayınca burada görünür.
                  </p>
                </div>
              ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {filteredCosmetics.map((item) => {
                  const isOwned = unlockedSet.has(item.id);
                  const isEquipped =
                    equipped[item.category as keyof EquippedCosmetics] === item.id;
                  const canInspectArt = isOwned || (isCreator && creatorRevealClues);

                  return (
                    <div
                      key={item.id}
                      onClick={() => setPreviewItem(item)}
                      className={`p-3 rounded-2xl border flex flex-col justify-between gap-2 transition-all cursor-pointer ${
                        isEquipped
                          ? 'border-emerald-400 bg-emerald-950/25 ring-1 ring-emerald-400/50'
                          : isOwned
                            ? 'border-amber-400/55 bg-slate-800/75 hover:border-amber-300'
                            : 'border-violet-500/25 bg-slate-950/75 hover:border-violet-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-slate-900/90 text-violet-200 border border-violet-500/35">
                          {item.category === 'hat'
                            ? 'KASK'
                            : item.category === 'glasses'
                              ? 'GÖZLÜK'
                              : item.category === 'skin'
                                ? 'RENK'
                                : 'KOSTÜM'}
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase ${
                            item.rarity === 'mythic'
                              ? 'text-rose-300'
                              : item.rarity === 'legendary'
                                ? 'text-amber-300'
                                : 'text-purple-300'
                          }`}
                        >
                          {item.rarity === 'mythic'
                            ? 'MİTİK'
                            : item.rarity === 'legendary'
                              ? 'EFSANE'
                              : 'DESTANSI'}
                        </span>
                      </div>

                      <div className="flex flex-col items-center py-1">
                        {canInspectArt ? (
                          <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center shadow-inner">
                            <CosmeticItemCanvas item={item} size={56} />
                          </div>
                        ) : (
                          <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-violet-950/80 to-slate-950 border border-violet-500/35 flex flex-col items-center justify-center shadow-inner relative overflow-hidden">
                            <Lock className="w-5 h-5 text-violet-300/90" />
                            <span className="text-[10px] font-black text-violet-200/80 mt-0.5">
                              ???
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="text-center min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">
                          {canInspectArt ? item.name : 'Mühürlü Parça ???'}
                        </div>
                        <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 min-h-[28px]">
                          {canInspectArt
                            ? `${RARITY_LABELS[item.rarity].label} · ${item.secretHint || 'Gizli Mahzen Koleksiyonu'}`
                            : item.secretHint || 'Gizli görevden açılır'}
                        </div>
                      </div>

                      {isOwned ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEquipCosmetic(item);
                          }}
                          className={`w-full py-1.5 rounded-xl text-xs font-black cursor-pointer transition-colors ${
                            isEquipped
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                          }`}
                        >
                          {isEquipped ? 'Kuşanıldı ✓' : 'Kuşan'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveTab('quests');
                          }}
                          className="w-full py-1.5 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/35 text-violet-200 text-[11px] font-bold cursor-pointer"
                        >
                          Göreve Git
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
