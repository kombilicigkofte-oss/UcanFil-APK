import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Crown,
  Gift,
  Lock,
  Palette,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { NAME_COLOR_BY_ID } from '../data/nameColors';
import {
  PLAYER_LEVEL_MILESTONE_REWARDS,
  PROFILE_CATEGORY_LABELS,
  PROFILE_ITEMS,
  PROFILE_ITEM_BY_ID,
  PROFILE_RARITY_BADGE,
  getPlayerLevelProgress,
} from '../data/profileCustomization';
import {
  BODY_TYPE_CONFIGS,
  BodyType,
  ProfileCustomizationItem,
  ProfileCustomizationState,
  ProfileItemCategory,
} from '../types/game';
import ProfileFrameAvatar, {
  ProfileBadgePill,
  ProfileTitlePill,
} from './ProfileFrameAvatar';
import StyledPlayerName from './StyledPlayerName';

export interface InspectablePlayerProfile {
  uid: string;
  displayName: string;
  isCreator?: boolean;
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
  bestScore?: number;
  maxLevel?: number;
  completedLevels?: number;
}

interface PlayerProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'self' | 'inspect';
  inspectedPlayer?: InspectablePlayerProfile | null;
  selfUid: string;
  selfDisplayName: string;
  selfIsCreator: boolean;
  selfBodyType: BodyType;
  selfEquipped: {
    skinId: string;
    hatId: string;
    glassesId: string;
    suitId: string;
    petId: string;
    nameColorId: string;
  };
  selfPlayerXp: number;
  selfPeanutBank: number;
  selfBestClassicScore: number;
  selfMaxLeveledLevel: number;
  selfTotalGamesPlayed: number;
  selfTotalPipesPassed: number;
  selfTotalBossesDefeated: number;
  selfProfileCustomization: ProfileCustomizationState;
  selfUnlockedProfileIds: string[];
  selfClaimedLevelRewards: number[];
  isFriend: boolean;
  onAddFriend?: (uid: string, displayName: string) => Promise<void> | void;
  onRemoveFriend?: (uid: string) => Promise<void> | void;
  onEquipProfileItem: (category: ProfileItemCategory, itemId: string) => void;
  onBuyProfileItem: (item: ProfileCustomizationItem) => boolean;
  onClaimLevelMilestone: (level: number) => boolean;
  onOpenNameColorShop?: () => void;
}

const EDIT_CATEGORIES: ProfileItemCategory[] = [
  'profile_frame',
  'profile_bg',
  'profile_badge',
  'title',
  'name_effect',
  'score_effect',
  'entry_anim',
  'win_anim',
];

export default function PlayerProfileModal({
  isOpen,
  onClose,
  mode,
  inspectedPlayer,
  selfUid,
  selfDisplayName,
  selfIsCreator,
  selfBodyType,
  selfEquipped,
  selfPlayerXp,
  selfPeanutBank,
  selfBestClassicScore,
  selfMaxLeveledLevel,
  selfTotalGamesPlayed,
  selfTotalPipesPassed,
  selfTotalBossesDefeated,
  selfProfileCustomization,
  selfUnlockedProfileIds,
  selfClaimedLevelRewards,
  isFriend,
  onAddFriend,
  onRemoveFriend,
  onEquipProfileItem,
  onBuyProfileItem,
  onClaimLevelMilestone,
  onOpenNameColorShop,
}: PlayerProfileModalProps) {
  const [activeTab, setActiveTab] = useState<'customize' | 'levels'>('customize');
  const [activeCategory, setActiveCategory] = useState<ProfileItemCategory>('profile_frame');
  const [copiedUid, setCopiedUid] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isInspectingOther =
    mode === 'inspect' && inspectedPlayer && inspectedPlayer.uid !== selfUid;

  const target = useMemo(() => {
    if (isInspectingOther && inspectedPlayer) {
      const xp = inspectedPlayer.playerXp || 0;
      const lvlInfo =
        xp > 0
          ? getPlayerLevelProgress(xp)
          : {
              level: Math.max(1, inspectedPlayer.playerLevel || 1),
              progressInLevel: 0,
              neededInLevel: 100,
              percent: 0,
            };
      return {
        uid: inspectedPlayer.uid,
        displayName: inspectedPlayer.displayName,
        isCreator: Boolean(inspectedPlayer.isCreator),
        bodyType: inspectedPlayer.bodyType || 'normal',
        skinId: inspectedPlayer.skinId || 'skin_classic',
        hatId: inspectedPlayer.hatId || 'hat_none',
        glassesId: inspectedPlayer.glassesId || 'glasses_none',
        suitId: inspectedPlayer.suitId || 'suit_none',
        petId: inspectedPlayer.petId || 'pet_none',
        nameColorId: inspectedPlayer.nameColorId || 'name_default',
        frameId: inspectedPlayer.frameId || 'frame_default',
        bgId: inspectedPlayer.bgId || 'bg_default',
        badgeId: inspectedPlayer.badgeId || 'badge_none',
        titleId: inspectedPlayer.titleId || 'title_none',
        nameEffectId: inspectedPlayer.nameEffectId || 'ne_none',
        levelInfo: lvlInfo,
        bestScore: inspectedPlayer.bestScore ?? 0,
        maxLevel: inspectedPlayer.maxLevel ?? 1,
        completedLevels: inspectedPlayer.completedLevels ?? 0,
      };
    }

    const lvlInfo = getPlayerLevelProgress(selfPlayerXp);
    return {
      uid: selfUid,
      displayName: selfDisplayName || 'Oyuncu',
      isCreator: selfIsCreator,
      bodyType: selfBodyType,
      skinId: selfEquipped.skinId,
      hatId: selfEquipped.hatId,
      glassesId: selfEquipped.glassesId,
      suitId: selfEquipped.suitId,
      petId: selfEquipped.petId,
      nameColorId: selfEquipped.nameColorId,
      frameId: selfProfileCustomization.frameId,
      bgId: selfProfileCustomization.bgId,
      badgeId: selfProfileCustomization.badgeId,
      titleId: selfProfileCustomization.titleId,
      nameEffectId: selfProfileCustomization.nameEffectId,
      levelInfo: lvlInfo,
      bestScore: selfBestClassicScore,
      maxLevel: selfMaxLeveledLevel,
      completedLevels: Math.max(0, selfMaxLeveledLevel - 1),
    };
  }, [
    isInspectingOther,
    inspectedPlayer,
    selfPlayerXp,
    selfUid,
    selfDisplayName,
    selfIsCreator,
    selfBodyType,
    selfEquipped,
    selfProfileCustomization,
    selfBestClassicScore,
    selfMaxLeveledLevel,
  ]);

  const unlockedSet = useMemo(() => new Set(selfUnlockedProfileIds), [selfUnlockedProfileIds]);
  const claimedSet = useMemo(() => new Set(selfClaimedLevelRewards), [selfClaimedLevelRewards]);
  const categoryItems = useMemo(
    () => PROFILE_ITEMS.filter((item) => item.category === activeCategory),
    [activeCategory]
  );

  const bgDef = PROFILE_ITEM_BY_ID[target.bgId] || PROFILE_ITEM_BY_ID['bg_default'];
  const currentEquippedForCat = (() => {
    switch (activeCategory) {
      case 'profile_frame':
        return selfProfileCustomization.frameId;
      case 'profile_bg':
        return selfProfileCustomization.bgId;
      case 'profile_badge':
        return selfProfileCustomization.badgeId;
      case 'title':
        return selfProfileCustomization.titleId;
      case 'name_effect':
        return selfProfileCustomization.nameEffectId;
      case 'score_effect':
        return selfProfileCustomization.scoreEffectId;
      case 'entry_anim':
        return selfProfileCustomization.entryAnimId;
      case 'win_anim':
        return selfProfileCustomization.winAnimId;
    }
  })();

  if (!isOpen) return null;

  const handleCopyUid = () => {
    if (!target.uid) return;
    navigator.clipboard?.writeText(target.uid).catch(() => {});
    setCopiedUid(true);
    setTimeout(() => setCopiedUid(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] landscape:max-w-[min(95vw,760px)] h-[91dvh] landscape:max-h-[92dvh] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-900 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        {/* Profile Hero Banner with Custom Animated Background + Steam Frame */}
        <div
          className={`relative px-5 pt-4 pb-5 border-b border-slate-800 overflow-hidden ${
            bgDef?.animated ? 'profile-bg-animated' : ''
          }`}
          style={{
            background:
              bgDef?.gradient ||
              'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #020617 100%)',
          }}
        >
          <div className="absolute inset-0 bg-slate-950/35 pointer-events-none" />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <ProfileFrameAvatar
                bodyType={target.bodyType}
                skinId={target.skinId}
                hatId={target.hatId}
                glassesId={target.glassesId}
                suitId={target.suitId}
                petId={target.petId}
                frameId={target.frameId}
                size={68}
                playerLevel={target.levelInfo.level}
                showLevelBadge
              />

              <div className="min-w-0 flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StyledPlayerName
                    name={target.displayName}
                    colorId={target.nameColorId}
                    effectId={target.nameEffectId}
                    className="text-lg font-black truncate"
                  />
                  {target.isCreator && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-300 bg-amber-500/25 border border-amber-400/60 px-2 py-0.5 rounded-md">
                      <Crown className="w-3 h-3" />
                      Yapımcı
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <ProfileTitlePill titleId={target.titleId} />
                  <ProfileBadgePill badgeId={target.badgeId} />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-200/90 mt-0.5">
                  <span className="px-2 py-0.5 rounded-md bg-slate-950/75 border border-amber-400/40 font-mono-num font-bold text-amber-300">
                    Oyuncu Sv. {target.levelInfo.level}
                  </span>
                  <span className="text-slate-200/80">
                    {BODY_TYPE_CONFIGS[target.bodyType]?.label || 'Normal'} Fil
                  </span>
                  {target.uid && (
                    <button
                      type="button"
                      onClick={handleCopyUid}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/65 border border-slate-700/80 text-[10px] text-slate-300 hover:text-white cursor-pointer"
                      title="Arkadaş kodu (UID) kopyala"
                    >
                      {copiedUid ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                      <span className="font-mono-num">{target.uid.slice(0, 8)}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-950/70 hover:bg-slate-800 text-slate-200 transition-colors cursor-pointer shrink-0"
              aria-label="Profili kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* XP Progress Bar */}
          <div className="relative z-10 mt-3.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-200 mb-1">
              <span>Seviye İlerlemesi</span>
              <span className="font-mono-num text-amber-300">
                {target.levelInfo.progressInLevel} / {target.levelInfo.neededInLevel} XP
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-950/80 border border-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
                style={{ width: `${target.levelInfo.percent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Inspect Mode vs Self Edit Mode */}
        {isInspectingOther ? (
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
            {/* Stat Comparison Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-800/75 border border-slate-700/80">
                <div className="text-[11px] text-slate-400 font-semibold">Klasik En İyi Skor</div>
                <div className="text-xl font-black font-mono-num text-amber-300 mt-0.5">
                  {target.bestScore}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Senin Rekorun: <span className="font-mono-num text-white">{selfBestClassicScore}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/75 border border-slate-700/80">
                <div className="text-[11px] text-slate-400 font-semibold">Seviyeli Mod</div>
                <div className="text-xl font-black font-mono-num text-emerald-300 mt-0.5">
                  Sv. {target.maxLevel}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Senin Seviyen: <span className="font-mono-num text-white">Sv. {selfMaxLeveledLevel}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-800/75 border border-slate-700/80 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-400 font-semibold">Oyuncu Seviyesi</div>
                <div className="text-xl font-black font-mono-num text-sky-300 mt-0.5">
                  Sv. {target.levelInfo.level}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Senin Seviyen:{' '}
                  <span className="font-mono-num text-white">
                    Sv. {getPlayerLevelProgress(selfPlayerXp).level}
                  </span>
                </div>
              </div>
            </div>

            {/* Active Cosmetic Loadout Summary */}
            <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/70 flex flex-col gap-2">
              <div className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Profil Donanımı</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800">
                  <span className="text-slate-400">Çerçeve: </span>
                  <span className="font-bold text-white">
                    {PROFILE_ITEM_BY_ID[target.frameId]?.name || 'Klasik'}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800">
                  <span className="text-slate-400">Arka Plan: </span>
                  <span className="font-bold text-white">
                    {PROFILE_ITEM_BY_ID[target.bgId]?.name || 'Gece Gökyüzü'}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800">
                  <span className="text-slate-400">İsim Rengi: </span>
                  <span className="font-bold text-white">
                    {NAME_COLOR_BY_ID[target.nameColorId]?.name || 'Klasik Beyaz'}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800">
                  <span className="text-slate-400">Unvan: </span>
                  <span className="font-bold text-white">
                    {PROFILE_ITEM_BY_ID[target.titleId]?.name || 'Yok'}
                  </span>
                </div>
              </div>
            </div>

            {/* Friend Action */}
            {(onAddFriend || onRemoveFriend) && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-800/75 border border-slate-700">
                <div>
                  <div className="text-sm font-extrabold text-white">
                    {isFriend ? 'Arkadaş Listende' : 'Arkadaş Olarak Ekle'}
                  </div>
                  <div className="text-xs text-slate-400">
                    {isFriend
                      ? 'Sıralamadaki Arkadaşlar sekmesinde skorlarını karşılaştırabilirsin.'
                      : 'Arkadaş ekleyerek özel rekabet tablosunda yarış!'}
                  </div>
                </div>

                {isFriend ? (
                  <button
                    type="button"
                    onClick={() => onRemoveFriend?.(target.uid)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-xs font-extrabold cursor-pointer"
                  >
                    <UserX className="w-4 h-4" />
                    <span>Arkadaşlıktan Çıkar</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddFriend?.(target.uid, target.displayName)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Arkadaş Ekle</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Self Stats Strip + Mode Tabs */}
            <div className="px-5 pt-3 pb-2 border-b border-slate-800 flex flex-col gap-2.5 bg-slate-900/95">
              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Klasik Rekor</div>
                  <div className="text-sm font-black font-mono-num text-amber-300">{selfBestClassicScore}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Seviyeli</div>
                  <div className="text-sm font-black font-mono-num text-emerald-300">Sv.{selfMaxLeveledLevel}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Toplam Oyun</div>
                  <div className="text-sm font-black font-mono-num text-sky-300">{selfTotalGamesPlayed}</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Boru / Boss</div>
                  <div className="text-sm font-black font-mono-num text-purple-300">
                    {selfTotalPipesPassed}/{selfTotalBossesDefeated}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-800 rounded-xl flex-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('customize')}
                    className={`py-1.5 px-3 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                      activeTab === 'customize'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Profil & Steam Çerçeveleri
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('levels')}
                    className={`py-1.5 px-3 rounded-lg text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 ${
                      activeTab === 'levels'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Seviye Ödülleri</span>
                  </button>
                </div>

                {onOpenNameColorShop && (
                  <button
                    type="button"
                    onClick={onOpenNameColorShop}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-xs font-bold cursor-pointer shrink-0"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">İsim Rengi</span>
                  </button>
                )}
              </div>

              {feedback && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs font-bold text-emerald-200 flex items-center justify-between">
                  <span>{feedback}</span>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    className="text-emerald-300 hover:text-white cursor-pointer"
                  >
                    Tamam
                  </button>
                </div>
              )}
            </div>

            {activeTab === 'customize' ? (
              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-3.5">
                {/* Category Pills */}
                <div className="flex flex-wrap gap-1.5">
                  {EDIT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition-colors cursor-pointer ${
                        activeCategory === cat
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/70'
                      }`}
                    >
                      {PROFILE_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>

                {/* Items Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {categoryItems.map((item) => {
                    const isUnlocked = unlockedSet.has(item.id);
                    const isEquipped = currentEquippedForCat === item.id;
                    const canBuy = item.unlockSource === 'shop' && !isUnlocked && selfPeanutBank >= item.cost;

                    return (
                      <div
                        key={item.id}
                        className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 ${
                          isEquipped
                            ? 'bg-emerald-500/15 border-emerald-400/70'
                            : isUnlocked
                              ? 'bg-slate-800/75 border-slate-700'
                              : 'bg-slate-900/80 border-slate-800/90 opacity-90'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {item.category === 'profile_frame' ? (
                            <ProfileFrameAvatar
                              bodyType={selfBodyType}
                              skinId={selfEquipped.skinId}
                              hatId={selfEquipped.hatId}
                              glassesId={selfEquipped.glassesId}
                              suitId={selfEquipped.suitId}
                              petId={selfEquipped.petId}
                              frameId={item.id}
                              size={42}
                            />
                          ) : item.category === 'profile_bg' ? (
                            <div
                              className={`w-12 h-12 rounded-xl border border-white/25 shrink-0 ${
                                item.animated ? 'profile-bg-animated' : ''
                              }`}
                              style={{ background: item.gradient || item.previewColor }}
                            />
                          ) : (
                            <div
                              className="w-11 h-11 rounded-xl border border-slate-700 flex items-center justify-center shrink-0 bg-slate-950"
                              style={{ borderColor: `${item.previewColor}88` }}
                            >
                              <Sparkles className="w-5 h-5" style={{ color: item.previewColor }} />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-extrabold text-white truncate">
                                {item.name}
                              </span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                                  PROFILE_RARITY_BADGE[item.rarity]
                                }`}
                              >
                                {item.rarity.toUpperCase()}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        {isEquipped ? (
                          <div className="w-full py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-extrabold flex items-center justify-center gap-1">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Seçili</span>
                          </div>
                        ) : isUnlocked ? (
                          <button
                            type="button"
                            onClick={() => {
                              onEquipProfileItem(item.category, item.id);
                              setFeedback(`${item.name} profiline kuşanıldı!`);
                            }}
                            className="w-full py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            Kuşan
                          </button>
                        ) : item.unlockSource === 'shop' ? (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => {
                              const ok = onBuyProfileItem(item);
                              if (ok) {
                                setFeedback(`${item.name} satın alındı ve kuşanıldı!`);
                              } else {
                                setFeedback('Yeterli fıstığın yok!');
                              }
                            }}
                            className={`w-full py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                              canBuy
                                ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            Satın Al · {item.cost} Fıstık
                          </button>
                        ) : (
                          <div className="w-full py-1.5 px-2 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] font-semibold text-slate-400 flex items-center justify-center gap-1">
                            <Lock className="w-3 h-3 shrink-0" />
                            <span>
                              {item.unlockSource === 'battlepass'
                                ? 'Battle Pass Ödülü'
                                : item.unlockSource === 'level'
                                  ? `Oyuncu Sv.${item.unlockLevelReq} Ödülü`
                                  : 'Gizli Başarım Ödülü'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-2.5">
                <div className="text-xs text-slate-400 mb-1">
                  Oyun oynadıkça, boru geçtikçe ve görev yaptıkça <span className="text-amber-300 font-bold">Oyuncu XP</span> kazanırsın. Seviye atladıkça özel ödüllerini buradan al!
                </div>
                {PLAYER_LEVEL_MILESTONE_REWARDS.map((ms) => {
                  const reached = target.levelInfo.level >= ms.level;
                  const claimed = claimedSet.has(ms.level);
                  return (
                    <div
                      key={ms.level}
                      className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                        claimed
                          ? 'bg-emerald-500/10 border-emerald-500/40'
                          : reached
                            ? 'bg-amber-500/15 border-amber-400/70'
                            : 'bg-slate-800/60 border-slate-700/70'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center font-mono-num font-black text-sm shrink-0 ${
                            reached
                              ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {ms.level}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                            <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                            <span>Oyuncu Seviye {ms.level}</span>
                          </div>
                          <div className="text-xs text-slate-300 truncate">{ms.label}</div>
                        </div>
                      </div>

                      {claimed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-extrabold shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Alındı
                        </span>
                      ) : reached ? (
                        <button
                          type="button"
                          onClick={() => {
                            const ok = onClaimLevelMilestone(ms.level);
                            if (ok) {
                              setFeedback(`Sv.${ms.level} ödülü alındı: ${ms.label}!`);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
                        >
                          <Gift className="w-3.5 h-3.5" />
                          <span>Al</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 text-xs font-bold shrink-0">
                          <Lock className="w-3 h-3" />
                          <span>Sv.{ms.level}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
