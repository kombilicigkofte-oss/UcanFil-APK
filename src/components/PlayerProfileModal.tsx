import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Compass,
  Copy,
  Crown,
  Eye,
  Feather,
  Flame,
  Gem,
  Gift,
  Lock,
  Medal,
  Palette,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Sun,
  Trophy,
  UserCheck,
  UserPlus,
  UserX,
  X,
  Zap,
} from 'lucide-react';
import { NAME_COLOR_BY_ID } from '../data/nameColors';
import {
  PLAYER_LEVEL_MILESTONE_REWARDS,
  PROFILE_CATEGORY_LABELS,
  PROFILE_ITEMS,
  PROFILE_ITEM_BY_ID,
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
import EntryAnimationPreview from './EntryAnimationPreview';
import { soundEngine } from '../utils/sound';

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

const RARITY_DOT_COLOR: Record<ProfileCustomizationItem['rarity'], string> = {
  common: '#94A3B8',
  rare: '#38BDF8',
  epic: '#C084FC',
  legendary: '#FACC15',
  mythic: '#FB7185',
};

function ProfileItemPreviewVisual({
  item,
  selfBodyType,
  selfEquipped,
}: {
  item: ProfileCustomizationItem;
  selfBodyType: BodyType;
  selfEquipped: PlayerProfileModalProps['selfEquipped'];
}) {
  const rarityDot = RARITY_DOT_COLOR[item.rarity] || '#94A3B8';

  if (item.category === 'entry_anim') {
    const equippedPreview = {
      hat: selfEquipped.hatId || 'hat_none',
      glasses: selfEquipped.glassesId || 'glasses_none',
      skin: selfEquipped.skinId || 'skin_classic',
      trail: 'trail_none',
      suit: selfEquipped.suitId || 'suit_none',
      pet: selfEquipped.petId || 'pet_none',
    };
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.playEntryAnimation(item.id);
        }}
        title="Önizleme sesini çal"
        className="relative w-full h-16 rounded-xl bg-slate-950 border border-white/15 overflow-hidden cursor-pointer group"
      >
        <EntryAnimationPreview
          entryId={item.id}
          bodyType={selfBodyType}
          equipped={equippedPreview}
          size="card"
        />
        <span
          className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full z-10 ring-1 ring-slate-950/80"
          style={{ backgroundColor: rarityDot }}
          aria-hidden="true"
        />
        <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 border border-white/15 text-[9px] font-bold text-slate-200 opacity-85 group-hover:opacity-100">
          Canlı Önizle
        </span>
      </button>
    );
  }

  return (
    <div className="relative w-full h-16 rounded-xl bg-slate-950/75 border border-white/10 flex items-center justify-center p-2 overflow-hidden">
      <span
        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full z-10 ring-1 ring-slate-950/80"
        style={{ backgroundColor: rarityDot }}
        aria-hidden="true"
      />

      {item.category === 'profile_frame' && (
        <ProfileFrameAvatar
          bodyType={selfBodyType}
          skinId={selfEquipped.skinId}
          hatId={selfEquipped.hatId}
          glassesId={selfEquipped.glassesId}
          suitId={selfEquipped.suitId}
          petId={selfEquipped.petId}
          frameId={item.id}
          size={40}
        />
      )}

      {item.category === 'profile_bg' && (
        <div
          className={`w-full h-full rounded-lg border border-white/20 relative overflow-hidden ${
            item.animated ? 'profile-bg-animated' : ''
          }`}
          style={{ background: item.gradient || item.previewColor }}
        >
          <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-slate-950/75 to-transparent" />
          <div className="absolute bottom-1.5 left-2 right-2 flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded bg-slate-950/70 border border-white/30" />
            <span className="h-1.5 flex-1 rounded-full bg-white/50" />
          </div>
        </div>
      )}

      {item.category === 'profile_badge' && (() => {
        const IconComp = (() => {
          switch (item.badgeIcon) {
            case 'compass':
              return Compass;
            case 'star':
              return Star;
            case 'feather':
              return Feather;
            case 'shield':
              return Shield;
            case 'gem':
              return Gem;
            case 'medal':
              return Medal;
            case 'eye':
              return Eye;
            case 'flame':
              return Flame;
            case 'rocket':
              return Rocket;
            case 'sun':
              return Sun;
            case 'trophy':
              return Trophy;
            case 'zap':
              return Zap;
            case 'crown':
              return Crown;
            default:
              return Award;
          }
        })();
        return (
          <div
            className="w-11 h-11 rounded-xl bg-slate-900 border-2 flex items-center justify-center shadow"
            style={{
              borderColor: item.previewColor,
              boxShadow: `0 0 10px ${item.previewColor}40`,
            }}
          >
            <IconComp className="w-5 h-5" style={{ color: item.previewColor }} />
          </div>
        );
      })()}

      {item.category === 'title' && (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold border max-w-full ${
            item.animated ? 'avatar-frame-pulse' : ''
          }`}
          style={{
            borderColor: `${item.previewColor}88`,
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            color: item.previewColor,
          }}
        >
          <Crown className="w-3 h-3 shrink-0" />
          <span className="truncate">{item.name}</span>
        </span>
      )}

      {item.category === 'name_effect' && (
        <StyledPlayerName
          name="Uçan Fil"
          colorId="name_default"
          effectId={item.id}
          className="text-sm font-black text-white"
        />
      )}

      {item.category === 'score_effect' && (
        <div
          className="w-full h-full rounded-lg flex items-center justify-center relative overflow-hidden"
          style={{
            background: `radial-gradient(circle, ${item.previewColor}38 0%, ${item.accentColor || item.previewColor}12 52%, transparent 80%)`,
          }}
        >
          <span
            className="absolute w-10 h-10 rounded-full border border-dashed animate-spin opacity-45"
            style={{ borderColor: item.accentColor || item.previewColor, animationDuration: '5s' }}
          />
          <Sparkles
            className="w-3 h-3 absolute top-2 left-3 animate-pulse"
            style={{ color: item.accentColor || item.previewColor }}
          />
          <Sparkles
            className="w-2.5 h-2.5 absolute bottom-2 right-3 animate-pulse"
            style={{ color: item.previewColor }}
          />
          <span
            className="relative z-10 text-xl font-black font-mono-num"
            style={{ color: item.previewColor, textShadow: `0 0 12px ${item.previewColor}` }}
          >
            +1
          </span>
        </div>
      )}

      {item.category === 'win_anim' && (
        <div
          className="w-full h-full rounded-lg flex items-center justify-center relative overflow-hidden"
          style={{
            background: `radial-gradient(circle, ${item.previewColor}38 0%, ${item.accentColor || item.previewColor}14 55%, transparent 82%)`,
          }}
        >
          <span
            className="w-10 h-10 rounded-full flex items-center justify-center border shadow-inner avatar-frame-pulse"
            style={{
              borderColor: `${item.previewColor}88`,
              backgroundColor: `${item.previewColor}22`,
              boxShadow: `0 0 14px ${item.previewColor}55`,
            }}
          >
            <Trophy className="w-5 h-5" style={{ color: item.previewColor }} />
          </span>
          <Sparkles
            className="w-3 h-3 absolute top-2 left-3 animate-pulse"
            style={{ color: item.accentColor || item.previewColor }}
          />
          <Crown
            className="w-3 h-3 absolute bottom-2 right-3 animate-pulse"
            style={{ color: item.previewColor }}
          />
        </div>
      )}
    </div>
  );
}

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

  const renderHeroCard = (compact: boolean) => (
    <div
      className={`relative rounded-2xl border border-white/15 overflow-hidden shadow-md ${
        compact ? 'px-3 py-2.5' : 'p-3.5'
      } ${bgDef?.animated ? 'profile-bg-animated' : ''}`}
      style={{
        background:
          bgDef?.gradient ||
          'linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #020617 100%)',
      }}
    >
      <div className="absolute inset-0 bg-slate-950/35 pointer-events-none" />

      <div className={`relative z-10 flex items-center ${compact ? 'gap-2.5' : 'gap-3'} min-w-0`}>
        <ProfileFrameAvatar
          bodyType={target.bodyType}
          skinId={target.skinId}
          hatId={target.hatId}
          glassesId={target.glassesId}
          suitId={target.suitId}
          petId={target.petId}
          frameId={target.frameId}
          size={compact ? 46 : 58}
          playerLevel={target.levelInfo.level}
          showLevelBadge
        />

        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <StyledPlayerName
                name={target.displayName}
                colorId={target.nameColorId}
                effectId={target.nameEffectId}
                className={`${compact ? 'text-sm' : 'text-base lg:text-lg'} font-black truncate`}
              />
              {target.isCreator && (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-amber-300 bg-amber-500/25 border border-amber-400/60 px-1.5 py-0.5 rounded shrink-0">
                  <Crown className="w-2.5 h-2.5" />
                  <span>Yapımcı</span>
                </span>
              )}
            </div>

            {target.uid && (
              <button
                type="button"
                onClick={handleCopyUid}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/65 border border-white/15 text-[10px] text-slate-300 hover:text-white cursor-pointer shrink-0"
                title="Arkadaş kodu (UID) kopyala"
              >
                {copiedUid ? (
                  <Check className="w-2.5 h-2.5 text-emerald-400" />
                ) : (
                  <Copy className="w-2.5 h-2.5" />
                )}
                <span className="font-mono-num">{target.uid.slice(0, 6)}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-slate-950/75 border border-amber-400/40 text-[10px] font-mono-num font-bold text-amber-300">
              Sv.{target.levelInfo.level}
            </span>
            {!compact && (
              <span className="text-[10px] text-slate-200/85 px-1">
                {BODY_TYPE_CONFIGS[target.bodyType]?.label || 'Normal'}
              </span>
            )}
            <ProfileTitlePill titleId={target.titleId} />
            <ProfileBadgePill badgeId={target.badgeId} />
          </div>
        </div>
      </div>

      {/* Slim XP Progress Bar */}
      <div className={`relative z-10 ${compact ? 'mt-2' : 'mt-3'} flex items-center gap-2`}>
        <div className="flex-1 h-1.5 rounded-full bg-slate-950/85 border border-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-emerald-400 transition-all duration-300"
            style={{ width: `${target.levelInfo.percent}%` }}
          />
        </div>
        <span className="text-[10px] font-mono-num font-bold text-amber-300 shrink-0">
          {target.levelInfo.progressInLevel}/{target.levelInfo.neededInLevel} XP
        </span>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/88 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] landscape:max-w-[min(95vw,920px)] h-[92dvh] landscape:h-[min(90dvh,640px)] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Drag handle in portrait */}
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-900 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        {/* Slim Sticky Modal Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 py-2 border-b border-slate-800 bg-slate-900/95">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
              {isInspectingOther ? `${target.displayName} Profili` : 'Profil Özelleştirme'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInspectingOther && (
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono-num font-bold text-yellow-300">
                {selfPeanutBank.toLocaleString('tr-TR')}F
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer touch-manipulation"
              aria-label="Profili kapat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {isInspectingOther ? (
          <div className="flex-1 min-h-0 flex flex-col landscape:flex-row overflow-y-auto landscape:overflow-hidden">
            {/* Inspect Left/Top Hero */}
            <div className="shrink-0 landscape:w-[270px] lg:w-[310px] p-3.5 sm:p-4 landscape:border-r border-b landscape:border-b-0 border-slate-800 landscape:overflow-y-auto">
              {renderHeroCard(false)}
            </div>

            {/* Inspect Details */}
            <div className="flex-1 min-h-0 landscape:overflow-y-auto p-3.5 sm:p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/80 text-center">
                  <div className="text-[10px] text-slate-400">Klasik</div>
                  <div className="text-base font-black font-mono-num text-amber-300">
                    {target.bestScore}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/80 text-center">
                  <div className="text-[10px] text-slate-400">Seviyeli</div>
                  <div className="text-base font-black font-mono-num text-emerald-300">
                    Sv.{target.maxLevel}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-800/75 border border-slate-700/80 text-center">
                  <div className="text-[10px] text-slate-400">Seviye</div>
                  <div className="text-base font-black font-mono-num text-sky-300">
                    Sv.{target.levelInfo.level}
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/70 flex flex-col gap-2">
                <div className="text-xs font-extrabold text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Profil Donanımı</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="px-2.5 py-2 rounded-lg bg-slate-900/70 border border-slate-800 truncate">
                    <span className="text-slate-400">Çerçeve: </span>
                    <span className="font-bold text-white">
                      {PROFILE_ITEM_BY_ID[target.frameId]?.name || 'Klasik'}
                    </span>
                  </div>
                  <div className="px-2.5 py-2 rounded-lg bg-slate-900/70 border border-slate-800 truncate">
                    <span className="text-slate-400">Arka Plan: </span>
                    <span className="font-bold text-white">
                      {PROFILE_ITEM_BY_ID[target.bgId]?.name || 'Gece'}
                    </span>
                  </div>
                  <div className="px-2.5 py-2 rounded-lg bg-slate-900/70 border border-slate-800 truncate">
                    <span className="text-slate-400">İsim: </span>
                    <span className="font-bold text-white">
                      {NAME_COLOR_BY_ID[target.nameColorId]?.name || 'Klasik'}
                    </span>
                  </div>
                  <div className="px-2.5 py-2 rounded-lg bg-slate-900/70 border border-slate-800 truncate">
                    <span className="text-slate-400">Unvan: </span>
                    <span className="font-bold text-white">
                      {PROFILE_ITEM_BY_ID[target.titleId]?.name || 'Yok'}
                    </span>
                  </div>
                </div>
              </div>

              {(onAddFriend || onRemoveFriend) && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-800/75 border border-slate-700">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-white">
                      {isFriend ? 'Arkadaş Listende' : 'Arkadaş Olarak Ekle'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isFriend
                        ? 'Arkadaşlar sekmesinden skorlarını takip edebilirsin.'
                        : 'Özel rekabet tablosunda yarışmak için ekle!'}
                    </div>
                  </div>
                  {isFriend ? (
                    <button
                      type="button"
                      onClick={() => onRemoveFriend?.(target.uid)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-xs font-extrabold cursor-pointer"
                    >
                      <UserX className="w-4 h-4" />
                      <span>Çıkar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddFriend?.(target.uid, target.displayName)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Arkadaş Ekle</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col landscape:flex-row overflow-hidden">
            {/* Landscape Left Sidebar: Fixed Proportional Preview + Stats */}
            <div className="hidden landscape:flex landscape:w-[255px] lg:w-[295px] landscape:flex-col landscape:gap-2.5 p-3 lg:p-3.5 border-r border-slate-800 overflow-y-auto shrink-0">
              {renderHeroCard(false)}

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2 rounded-xl bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Klasik Rekor</div>
                  <div className="text-sm font-black font-mono-num text-amber-300">
                    {selfBestClassicScore}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Seviyeli</div>
                  <div className="text-sm font-black font-mono-num text-emerald-300">
                    Sv.{selfMaxLeveledLevel}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Oyun</div>
                  <div className="text-sm font-black font-mono-num text-sky-300">
                    {selfTotalGamesPlayed}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-slate-800/70 border border-slate-700/70">
                  <div className="text-[10px] text-slate-400">Boru / Boss</div>
                  <div className="text-sm font-black font-mono-num text-purple-300">
                    {selfTotalPipesPassed}/{selfTotalBossesDefeated}
                  </div>
                </div>
              </div>
            </div>

            {/* Main Content Column (Right on Landscape/Desktop, Full on Portrait) */}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
              {/* Compact Live Hero in Portrait */}
              <div className="landscape:hidden px-3.5 pt-2.5 pb-2 border-b border-slate-800/80 shrink-0">
                {renderHeroCard(true)}
              </div>

              {/* Primary Mode Switcher + Name Color Button */}
              <div className="shrink-0 px-3.5 sm:px-4 py-2 border-b border-slate-800 flex items-center gap-2 bg-slate-900/95">
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-800 rounded-xl flex-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('customize')}
                    className={`min-h-[34px] py-1 px-2 rounded-lg text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer touch-manipulation ${
                      activeTab === 'customize'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Özelleştir
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('levels')}
                    className={`min-h-[34px] py-1 px-2 rounded-lg text-[11px] sm:text-xs font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 touch-manipulation ${
                      activeTab === 'levels'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Trophy className="w-3.5 h-3.5 shrink-0" />
                    <span>Seviye Ödülleri</span>
                  </button>
                </div>

                {onOpenNameColorShop && (
                  <button
                    type="button"
                    onClick={onOpenNameColorShop}
                    className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-[11px] font-bold cursor-pointer shrink-0 touch-manipulation"
                    title="İsim Rengi Marketi"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">İsim Rengi</span>
                  </button>
                )}
              </div>

              {feedback && (
                <div className="shrink-0 mx-3.5 sm:mx-4 mt-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs font-bold text-emerald-200 flex items-center justify-between gap-2">
                  <span className="truncate">{feedback}</span>
                  <button
                    type="button"
                    onClick={() => setFeedback(null)}
                    className="text-emerald-300 hover:text-white cursor-pointer shrink-0"
                  >
                    Tamam
                  </button>
                </div>
              )}

              {activeTab === 'customize' ? (
                <>
                  {/* Category Strip: Hidden-scrollbar swipe on mobile, clean wrap on desktop */}
                  <div className="shrink-0 px-3.5 sm:px-4 pt-2.5 pb-1.5 flex md:flex-wrap items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {EDIT_CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`shrink-0 min-h-[32px] px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
                          activeCategory === cat
                            ? 'bg-amber-400 text-slate-950 shadow-sm'
                            : 'bg-slate-800 text-slate-300 hover:text-white border border-slate-700/70'
                        }`}
                      >
                        {PROFILE_CATEGORY_LABELS[cat]}
                      </button>
                    ))}
                  </div>

                  {/* Uniform Visual Grid */}
                  <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-4 pt-1.5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3">
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                      {categoryItems.map((item) => {
                        const isUnlocked = unlockedSet.has(item.id);
                        const isEquipped = currentEquippedForCat === item.id;
                        const canBuy =
                          item.unlockSource === 'shop' &&
                          !isUnlocked &&
                          selfPeanutBank >= item.cost;

                        return (
                          <div
                            key={item.id}
                            className={`p-2 rounded-2xl border flex flex-col justify-between gap-2 transition-colors ${
                              isEquipped
                                ? 'bg-emerald-500/15 border-emerald-400/75 shadow-sm'
                                : isUnlocked
                                  ? 'bg-slate-800/75 border-slate-700'
                                  : 'bg-slate-900/85 border-slate-800'
                            }`}
                          >
                            <div className="flex flex-col gap-1.5">
                              <ProfileItemPreviewVisual
                                item={item}
                                selfBodyType={selfBodyType}
                                selfEquipped={selfEquipped}
                              />

                              <div className="text-xs font-extrabold text-white text-center truncate px-0.5">
                                {item.name}
                              </div>
                            </div>

                            {isEquipped ? (
                              <div className="w-full min-h-[34px] py-1 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-extrabold flex items-center justify-center gap-1">
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Seçili</span>
                              </div>
                            ) : isUnlocked ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onEquipProfileItem(item.category, item.id);
                                  setFeedback(`${item.name} kuşanıldı!`);
                                }}
                                className="w-full min-h-[34px] py-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold cursor-pointer transition-colors touch-manipulation"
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
                                    setFeedback(`${item.name} alındı ve kuşanıldı!`);
                                  } else {
                                    setFeedback('Yeterli fıstığın yok!');
                                  }
                                }}
                                className={`w-full min-h-[34px] py-1 rounded-xl text-[11px] font-extrabold transition-colors touch-manipulation ${
                                  canBuy
                                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                Al · {item.cost}F
                              </button>
                            ) : (
                              <div className="w-full min-h-[34px] py-1 px-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[10px] font-semibold text-slate-400 flex items-center justify-center gap-1 text-center">
                                <Lock className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {item.unlockSource === 'battlepass'
                                    ? 'Battle Pass'
                                    : item.unlockSource === 'league'
                                      ? 'Sezon Ligi'
                                      : item.unlockSource === 'trophy_road'
                                        ? 'Kupa Yolu'
                                        : item.unlockSource === 'streak'
                                          ? 'Seri Rekor'
                                          : item.unlockSource === 'level'
                                            ? `Sv.${item.unlockLevelReq} Ödülü`
                                            : 'Gizli Başarım'}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Portrait-only compact stats footer */}
                    <div className="landscape:hidden grid grid-cols-4 gap-1.5 pt-1 text-center">
                      <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-800">
                        <div className="text-[10px] text-slate-400">Rekor</div>
                        <div className="text-xs font-black font-mono-num text-amber-300">
                          {selfBestClassicScore}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-800">
                        <div className="text-[10px] text-slate-400">Seviyeli</div>
                        <div className="text-xs font-black font-mono-num text-emerald-300">
                          Sv.{selfMaxLeveledLevel}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-800">
                        <div className="text-[10px] text-slate-400">Oyun</div>
                        <div className="text-xs font-black font-mono-num text-sky-300">
                          {selfTotalGamesPlayed}
                        </div>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-800">
                        <div className="text-[10px] text-slate-400">Boss</div>
                        <div className="text-xs font-black font-mono-num text-purple-300">
                          {selfTotalBossesDefeated}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex-1 min-h-0 overflow-y-auto px-3.5 sm:px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
                  <div className="text-[11px] text-slate-400 mb-0.5">
                    Boru geçtikçe ve görev yaptıkça <span className="text-amber-300 font-bold">Oyuncu XP</span> kazanır, seviye ödüllerini buradan toplarsın!
                  </div>
                  {PLAYER_LEVEL_MILESTONE_REWARDS.map((ms) => {
                    const reached = target.levelInfo.level >= ms.level;
                    const claimed = claimedSet.has(ms.level);
                    return (
                      <div
                        key={ms.level}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 ${
                          claimed
                            ? 'bg-emerald-500/10 border-emerald-500/40'
                            : reached
                              ? 'bg-amber-500/15 border-amber-400/70'
                              : 'bg-slate-800/60 border-slate-700/70'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center font-mono-num font-black text-xs shrink-0 ${
                              reached
                                ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                                : 'bg-slate-900 border-slate-700 text-slate-400'
                            }`}
                          >
                            {ms.level}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-extrabold text-white flex items-center gap-1">
                              <Award className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              <span>Seviye {ms.level}</span>
                            </div>
                            <div className="text-[11px] text-slate-300 line-clamp-1">{ms.label}</div>
                          </div>
                        </div>

                        {claimed ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-extrabold shrink-0">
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
                            className="min-h-[34px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold cursor-pointer shrink-0 touch-manipulation"
                          >
                            <Gift className="w-3.5 h-3.5" />
                            <span>Al</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-400 text-[11px] font-bold shrink-0">
                            <Lock className="w-3 h-3" />
                            <span>Sv.{ms.level}</span>
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
