import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Crown,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Search,
  Sparkles,
  Trophy,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { RENAME_PEANUT_COST, WEEKLY_RENAME_MS } from '../firebase';
import {
  BODY_TYPE_CONFIGS,
  DIFFICULTY_CONFIGS,
  Difficulty,
  FriendRecord,
  GameMode,
  GameUser,
  LeaderboardEntry,
  LeveledLeaderboardEntry,
} from '../types/game';
import { validateDisplayName } from '../utils/profanity';
import { InspectablePlayerProfile } from './PlayerProfileModal';
import ProfileFrameAvatar, {
  ProfileBadgePill,
  ProfileTitlePill,
} from './ProfileFrameAvatar';
import StyledPlayerName from './StyledPlayerName';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  entries: LeaderboardEntry[];
  loading: boolean;
  errorMsg: string | null;
  leveledEntries: LeveledLeaderboardEntry[];
  leveledLoading?: boolean;
  leveledErrorMsg?: string | null;
  initialModeTab?: GameMode | 'friends';
  user: GameUser | null;
  isCreator: boolean;
  peanutBank: number;
  customDisplayName: string;
  equippedNameColor?: string;
  equippedFrameId?: string;
  equippedTitleId?: string;
  equippedBadgeId?: string;
  equippedNameEffectId?: string;
  playerLevel?: number;
  hasCustomName?: boolean;
  lastNameChangeMs?: number;
  friends?: FriendRecord[];
  onAddFriend?: (uid: string, displayName: string) => Promise<void> | void;
  onRemoveFriend?: (uid: string) => Promise<void> | void;
  onInspectPlayer?: (profile: InspectablePlayerProfile) => void;
  onOpenOwnProfile?: () => void;
  onSaveDisplayName: (newName: string) => Promise<void>;
  onOpenNameColorShop?: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export default function LeaderboardModal({
  isOpen,
  onClose,
  entries,
  loading,
  errorMsg,
  leveledEntries,
  leveledLoading = false,
  leveledErrorMsg = null,
  initialModeTab = 'classic',
  user,
  isCreator,
  peanutBank,
  customDisplayName,
  equippedNameColor = 'name_default',
  equippedFrameId = 'frame_default',
  equippedNameEffectId = 'ne_none',
  playerLevel = 1,
  hasCustomName = false,
  lastNameChangeMs,
  friends = [],
  onAddFriend,
  onRemoveFriend,
  onInspectPlayer,
  onOpenOwnProfile,
  onSaveDisplayName,
  onOpenNameColorShop,
  onSignIn,
  onSignOut,
}: LeaderboardModalProps) {
  const normalizedInitialTab = initialModeTab === 'league' ? 'classic' : initialModeTab;
  const [modeTab, setModeTab] = useState<'classic' | 'leveled' | 'friends'>(normalizedInitialTab);
  const [diffFilter, setDiffFilter] = useState<'all' | Difficulty>('all');
  const [nameInput, setNameInput] = useState<string>(customDisplayName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSavedMsg, setNameSavedMsg] = useState<string | null>(null);
  const [savingName, setSavingName] = useState<boolean>(false);
  const [friendSearch, setFriendSearch] = useState<string>('');
  const [friendFeedback, setFriendFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setModeTab(initialModeTab === 'league' ? 'classic' : initialModeTab);
    }
  }, [initialModeTab, isOpen]);

  useEffect(() => {
    setNameInput(customDisplayName);
    setNameError(null);
  }, [customDisplayName, isOpen]);

  const friendUidSet = useMemo(() => new Set(friends.map((f) => f.uid)), [friends]);

  const filteredEntries = useMemo(() => {
    if (diffFilter === 'all') return entries;
    return entries.filter((e) => e.difficulty === diffFilter);
  }, [diffFilter, entries]);

  const filteredLeveledEntries = useMemo(() => {
    if (diffFilter === 'all') return leveledEntries;
    return leveledEntries.filter((e) => e.difficulty === diffFilter);
  }, [diffFilter, leveledEntries]);

  // Combined Friend Rivalry Leaderboard (includes self + friends)
  const friendRivalryRows = useMemo(() => {
    const classicByUid = new Map(entries.map((e) => [e.uid, e]));
    const leveledByUid = new Map(leveledEntries.map((e) => [e.uid, e]));

    const uids = new Set<string>();
    if (user?.uid) uids.add(user.uid);
    friends.forEach((f) => uids.add(f.uid));

    return Array.from(uids)
      .map((uid) => {
        const c = classicByUid.get(uid);
        const l = leveledByUid.get(uid);
        const fRec = friends.find((f) => f.uid === uid);
        const isSelf = user?.uid === uid;
        return {
          uid,
          isSelf,
          displayName: c?.displayName || l?.displayName || fRec?.displayName || (isSelf ? customDisplayName : 'Oyuncu'),
          isCreator: Boolean(c?.isCreator || l?.isCreator || (isSelf && isCreator)),
          bodyType: c?.bodyType || l?.bodyType || 'normal',
          skinId: c?.skinId || l?.skinId || 'skin_classic',
          hatId: c?.hatId || l?.hatId || 'hat_none',
          glassesId: c?.glassesId || l?.glassesId || 'glasses_none',
          suitId: c?.suitId || l?.suitId || 'suit_none',
          petId: c?.petId || l?.petId || 'pet_none',
          nameColorId: c?.nameColorId || l?.nameColorId || (isSelf ? equippedNameColor : 'name_default'),
          frameId: c?.frameId || l?.frameId || (isSelf ? equippedFrameId : 'frame_default'),
          bgId: c?.bgId || l?.bgId || 'bg_default',
          badgeId: c?.badgeId || l?.badgeId || 'badge_none',
          titleId: c?.titleId || l?.titleId || 'title_none',
          nameEffectId: c?.nameEffectId || l?.nameEffectId || (isSelf ? equippedNameEffectId : 'ne_none'),
          playerLevel: c?.playerLevel || l?.playerLevel || (isSelf ? playerLevel : 1),
          playerXp: c?.playerXp || l?.playerXp || 0,
          bestScore: c?.bestScore ?? 0,
          maxLevel: l?.maxLevel ?? 1,
          completedLevels: l?.completedLevels ?? 0,
        };
      })
      .sort((a, b) => b.bestScore - a.bestScore || b.maxLevel - a.maxLevel);
  }, [
    entries,
    leveledEntries,
    friends,
    user?.uid,
    customDisplayName,
    isCreator,
    equippedNameColor,
    equippedFrameId,
    equippedNameEffectId,
    playerLevel,
  ]);

  // Search players across classic + leveled entries to add as friends
  const searchCandidates = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    if (!q) return [];
    const merged = new Map<string, InspectablePlayerProfile>();
    entries.forEach((e) => {
      if (e.uid !== user?.uid) {
        merged.set(e.uid, {
          uid: e.uid,
          displayName: e.displayName,
          isCreator: e.isCreator,
          bodyType: e.bodyType,
          skinId: e.skinId,
          hatId: e.hatId,
          glassesId: e.glassesId,
          suitId: e.suitId,
          petId: e.petId,
          nameColorId: e.nameColorId,
          frameId: e.frameId,
          bgId: e.bgId,
          badgeId: e.badgeId,
          titleId: e.titleId,
          nameEffectId: e.nameEffectId,
          playerLevel: e.playerLevel,
          playerXp: e.playerXp,
          bestScore: e.bestScore,
        });
      }
    });
    leveledEntries.forEach((e) => {
      if (e.uid !== user?.uid && !merged.has(e.uid)) {
        merged.set(e.uid, {
          uid: e.uid,
          displayName: e.displayName,
          isCreator: e.isCreator,
          bodyType: e.bodyType,
          skinId: e.skinId,
          hatId: e.hatId,
          glassesId: e.glassesId,
          suitId: e.suitId,
          petId: e.petId,
          nameColorId: e.nameColorId,
          frameId: e.frameId,
          bgId: e.bgId,
          badgeId: e.badgeId,
          titleId: e.titleId,
          nameEffectId: e.nameEffectId,
          playerLevel: e.playerLevel,
          playerXp: e.playerXp,
          maxLevel: e.maxLevel,
          completedLevels: e.completedLevels,
        });
      }
    });

    return Array.from(merged.values())
      .filter(
        (p) =>
          p.displayName.toLowerCase().includes(q) ||
          p.uid.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [friendSearch, entries, leveledEntries, user?.uid]);

  const remainingRenameMs = useMemo(() => {
    if (!hasCustomName || !lastNameChangeMs) return 0;
    const elapsed = Date.now() - lastNameChangeMs;
    return elapsed < WEEKLY_RENAME_MS ? WEEKLY_RENAME_MS - elapsed : 0;
  }, [hasCustomName, lastNameChangeMs]);

  const isRenameLocked = remainingRenameMs > 0;
  const canAffordRename = peanutBank >= RENAME_PEANUT_COST;
  const remainingDays = Math.floor(remainingRenameMs / (24 * 60 * 60 * 1000));
  const remainingHours = Math.ceil(
    (remainingRenameMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000)
  );

  if (!isOpen) return null;

  const handleNameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRenameLocked) return;
    setNameSavedMsg(null);

    const trimmed = nameInput.trim();
    if (trimmed === customDisplayName.trim()) {
      setNameError('Zaten bu ismi kullanıyorsun.');
      return;
    }

    if (!canAffordRename) {
      setNameError(`İsim değiştirmek için en az ${RENAME_PEANUT_COST} Fıstık gerekiyor.`);
      return;
    }

    const check = validateDisplayName(trimmed, { allowReservedCreatorNames: isCreator });
    if (!check.valid) {
      setNameError(check.reason || 'Uygunsuz isim.');
      return;
    }

    setNameError(null);
    setSavingName(true);
    try {
      await onSaveDisplayName(trimmed);
      setNameSavedMsg(`İsmin güncellendi (-${RENAME_PEANUT_COST} Fıstık). 1 hafta boyunca kilitlendi.`);
    } catch (err) {
      setNameError(err instanceof Error ? err.message : 'İsim kaydedilemedi.');
    } finally {
      setSavingName(false);
    }
  };

  const handleRowClick = (p: InspectablePlayerProfile) => {
    if (onInspectPlayer) {
      onInspectPlayer(p);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[540px] landscape:max-w-[min(96vw,880px)] h-[90dvh] landscape:h-[min(92dvh,640px)] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 py-2.5 landscape:py-2 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
              Savan Sıralaması & Arkadaşlar
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer touch-manipulation shrink-0"
            aria-label="Sıralamayı kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Split Container (Stacked on Portrait, Side-by-Side on Landscape) */}
        <div className="flex-1 min-h-0 flex flex-col landscape:flex-row overflow-hidden">
          {/* Controls Column */}
          <div className="shrink-0 landscape:w-[270px] lg:landscape:w-[300px] landscape:border-r landscape:border-slate-800 landscape:overflow-y-auto flex flex-col">
            {/* Auth Status & Safe Nickname Bar */}
            <div className="px-4 sm:px-5 landscape:px-3.5 py-2.5 landscape:py-3 bg-slate-800/50 border-b border-slate-800 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                {user ? (
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <StyledPlayerName
                      name={customDisplayName || user.displayName || 'Oyuncu'}
                      colorId={equippedNameColor}
                      effectId={equippedNameEffectId}
                      className="text-sm font-extrabold"
                    />
                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-amber-400/40 text-[10px] font-mono-num font-bold text-amber-300">
                  Sv.{playerLevel}
                </span>
                {isCreator && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-300 bg-amber-500/15 border border-amber-400/50 px-2 py-0.5 rounded-md">
                    <Crown className="w-3.5 h-3.5" />
                    Yapımcı
                  </span>
                )}
              </div>
            ) : (
              <div className="text-xs sm:text-sm text-slate-300">
                Skorunu sıralamaya yazdırmak için e-postanla giriş yap veya kayıt ol.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {onOpenOwnProfile && (
                <button
                  type="button"
                  onClick={onOpenOwnProfile}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/60 text-amber-200 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Profilini Düzenle</span>
                </button>
              )}

              {onOpenNameColorShop && (
                <button
                  type="button"
                  onClick={onOpenNameColorShop}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/50 text-rose-200 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>İsim Rengi Al</span>
                </button>
              )}

              {user ? (
                <>
                  {user.isGuest && (
                    <button
                      type="button"
                      onClick={onSignIn}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Kayıt Ol / Giriş Yap</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Çıkış Yap</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Giriş Yap / Kayıt Ol</span>
                </button>
              )}
            </div>
          </div>

          {user && (
            <form onSubmit={handleNameSubmit} className="flex flex-col gap-1.5">
              <div className="flex flex-col min-[380px]:flex-row items-stretch min-[380px]:items-center gap-2">
                <input
                  type="text"
                  maxLength={30}
                  disabled={isRenameLocked}
                  value={nameInput}
                  onChange={(e) => {
                    setNameInput(e.target.value);
                    setNameError(null);
                    setNameSavedMsg(null);
                  }}
                  placeholder="Sıralamada görünecek ismin..."
                  className="flex-1 min-w-0 min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled={savingName || isRenameLocked || !canAffordRename}
                  className="min-h-[38px] inline-flex items-center justify-center gap-1 px-3.5 py-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
                >
                  {isRenameLocked && <Lock className="w-3 h-3" />}
                  <span>
                    {savingName
                      ? 'Kontrol...'
                      : isRenameLocked
                        ? '1 Hafta Kilitli'
                        : `Değiştir · ${RENAME_PEANUT_COST}F`}
                  </span>
                </button>
              </div>
              {isRenameLocked ? (
                <div className="inline-flex items-center gap-1.5 text-xs text-amber-300 font-medium">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    İsmini haftada sadece 1 kez değiştirebilirsin. Kalan süre: {remainingDays} gün{' '}
                    {remainingHours} saat
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  İsim değişikliği <span className="font-mono-num text-amber-300 font-bold">{RENAME_PEANUT_COST} Fıstık</span> tutar ve 1 hafta kilitlenir. Satıra dokunarak profil incele & arkadaş ekle!
                </div>
              )}
              {nameError && (
                <div className="inline-flex items-center gap-1.5 text-xs text-rose-400 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{nameError}</span>
                </div>
              )}
              {nameSavedMsg && (
                <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>{nameSavedMsg}</span>
                </div>
              )}
            </form>
          )}
        </div>

        {/* Game Mode Tabs + Difficulty Filter */}
        <div className="px-4 sm:px-5 landscape:px-3.5 pt-2.5 pb-2 flex flex-col gap-2 border-b border-slate-800/70">
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setModeTab('classic')}
              className={`min-h-[38px] py-2 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer truncate touch-manipulation ${
                modeTab === 'classic'
                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Klasik ({entries.length})
            </button>
            <button
              type="button"
              onClick={() => setModeTab('leveled')}
              className={`min-h-[38px] py-2 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer truncate touch-manipulation ${
                modeTab === 'leveled'
                  ? 'bg-emerald-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Seviyeli ({leveledEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setModeTab('friends')}
              className={`min-h-[38px] py-2 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 truncate touch-manipulation ${
                modeTab === 'friends'
                  ? 'bg-sky-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Arkadaş ({friends.length})</span>
            </button>
          </div>

          {modeTab !== 'friends' && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'easy', 'classic', 'turbo'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDiffFilter(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    diffFilter === key
                      ? modeTab === 'leveled'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {key === 'all' ? 'Tüm Zorluklar' : DIFFICULTY_CONFIGS[key].label}
                </button>
              ))}
            </div>
          )}
        </div>
          </div>

        {/* Player List Body */}
        <div className="flex-1 min-w-0 min-h-0 overflow-y-auto px-4 sm:px-5 landscape:px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2.5 sm:pt-3">
          {modeTab === 'friends' ? (
            <div className="flex flex-col gap-4">
              {/* Friend Search / Add Box */}
              <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-2.5">
                <div className="text-xs font-extrabold text-sky-300 flex items-center gap-1.5">
                  <UserPlus className="w-4 h-4" />
                  <span>Arkadaş Ekle & Rekabet Et</span>
                </div>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={friendSearch}
                    onChange={(e) => {
                      setFriendSearch(e.target.value);
                      setFriendFeedback(null);
                    }}
                    placeholder="Oyuncu adı veya arkadaş kodu (UID) ara..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                  />
                </div>

                {friendFeedback && (
                  <div className="text-xs font-bold text-emerald-300">{friendFeedback}</div>
                )}

                {friendSearch.trim().length > 0 && (
                  <div className="flex flex-col gap-1.5 max-h-44 overflow-y-auto">
                    {searchCandidates.length === 0 ? (
                      <div className="text-xs text-slate-400 py-2">
                        Eşleşen oyuncu bulunamadı. Sıralamada oynayan bir isim veya UID dene!
                      </div>
                    ) : (
                      searchCandidates.map((cand) => {
                        const already = friendUidSet.has(cand.uid);
                        return (
                          <div
                            key={cand.uid}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-700/70"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <ProfileFrameAvatar
                                bodyType={cand.bodyType}
                                skinId={cand.skinId}
                                hatId={cand.hatId}
                                glassesId={cand.glassesId}
                                suitId={cand.suitId}
                                petId={cand.petId}
                                frameId={cand.frameId}
                                size={32}
                              />
                              <div className="min-w-0">
                                <StyledPlayerName
                                  name={cand.displayName}
                                  colorId={cand.nameColorId}
                                  effectId={cand.nameEffectId}
                                  className="text-xs font-bold truncate"
                                />
                                <div className="text-[10px] text-slate-400 font-mono-num">
                                  Rekor: {cand.bestScore ?? 0} · Sv.{cand.playerLevel ?? 1}
                                </div>
                              </div>
                            </div>

                            {already ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[11px] font-bold shrink-0">
                                <UserCheck className="w-3 h-3" />
                                Arkadaş
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  await onAddFriend?.(cand.uid, cand.displayName);
                                  setFriendFeedback(`${cand.displayName} arkadaş listene eklendi!`);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-400 hover:bg-sky-300 text-slate-950 text-[11px] font-extrabold cursor-pointer shrink-0"
                              >
                                <UserPlus className="w-3 h-3" />
                                Ekle
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Friend Rivalry Scoreboard */}
              <div className="flex flex-col gap-2">
                <div className="text-xs font-extrabold text-slate-300">
                  Arkadaş Rekabet Tablosu ({friendRivalryRows.length} Kişi)
                </div>

                {friends.length === 0 && (
                  <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-400/30 text-xs text-sky-200">
                    Henüz arkadaş eklemedin! Yukarıdan arama yapabilir veya Klasik/Seviyeli sıralamadaki herhangi bir oyuncuya dokunup arkadaş ekleyebilirsin.
                  </div>
                )}

                {friendRivalryRows.map((row, idx) => (
                  <div
                    key={row.uid}
                    onClick={() => handleRowClick(row)}
                    className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border cursor-pointer transition-colors ${
                      row.isSelf
                        ? 'bg-sky-500/15 border-sky-400/60'
                        : 'bg-slate-800/70 border-slate-700/70 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono-num text-sm font-black w-6 text-center text-amber-300 shrink-0">
                        #{idx + 1}
                      </span>
                      <ProfileFrameAvatar
                        bodyType={row.bodyType}
                        skinId={row.skinId}
                        hatId={row.hatId}
                        glassesId={row.glassesId}
                        suitId={row.suitId}
                        petId={row.petId}
                        frameId={row.frameId}
                        playerLevel={row.playerLevel}
                        showLevelBadge
                        size={42}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StyledPlayerName
                            name={row.displayName}
                            colorId={row.nameColorId}
                            effectId={row.nameEffectId}
                            className="text-sm font-bold truncate"
                          />
                          <ProfileBadgePill badgeId={row.badgeId} />
                          {row.isSelf && (
                            <span className="text-[10px] font-bold text-sky-300">(Sen)</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <ProfileTitlePill titleId={row.titleId} />
                          <span className="text-[11px] text-slate-400 font-mono-num">
                            Klasik: {row.bestScore} · Seviyeli: Sv.{row.maxLevel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <div className="font-mono-num text-base font-black text-amber-300">
                          {row.bestScore}
                        </div>
                        <div className="text-[10px] text-emerald-300 font-bold">
                          Sv.{row.maxLevel}
                        </div>
                      </div>
                      {!row.isSelf && onRemoveFriend && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFriend(row.uid);
                          }}
                          title="Arkadaşlıktan çıkar"
                          className="p-2 rounded-lg bg-slate-900 hover:bg-rose-600/30 border border-slate-700 text-slate-400 hover:text-rose-200 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : modeTab === 'classic' ? (
            errorMsg ? (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                Sıralama yüklenirken bir sorun oluştu. Lütfen biraz sonra tekrar dene.
              </div>
            ) : loading ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Sıralama yükleniyor...
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Henüz kayıtlı skor yok. İlk skoru sen yazdır!
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {filteredEntries.map((entry, idx) => {
                  const isSelf = user?.uid === entry.uid;
                  const rank = idx + 1;
                  const rankColor =
                    rank === 1
                      ? 'text-amber-300'
                      : rank === 2
                        ? 'text-slate-200'
                        : rank === 3
                          ? 'text-orange-300'
                          : 'text-slate-400';

                  return (
                    <div
                      key={entry.uid}
                      onClick={() =>
                        handleRowClick({
                          uid: entry.uid,
                          displayName: entry.displayName,
                          isCreator: entry.isCreator,
                          bodyType: entry.bodyType,
                          skinId: entry.skinId,
                          hatId: entry.hatId,
                          glassesId: entry.glassesId,
                          suitId: entry.suitId,
                          petId: entry.petId,
                          nameColorId: entry.nameColorId,
                          frameId: entry.frameId,
                          bgId: entry.bgId,
                          badgeId: entry.badgeId,
                          titleId: entry.titleId,
                          nameEffectId: entry.nameEffectId,
                          playerLevel: entry.playerLevel,
                          playerXp: entry.playerXp,
                          bestScore: entry.bestScore,
                        })
                      }
                      className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors ${
                        entry.isCreator
                          ? 'bg-amber-500/10 border-amber-400/60 hover:border-amber-300'
                          : isSelf
                            ? 'bg-sky-500/10 border-sky-400/50 hover:border-sky-300'
                            : 'bg-slate-800/60 border-slate-700/70 hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-mono-num text-base font-extrabold w-7 text-center shrink-0 ${rankColor}`}
                        >
                          #{rank}
                        </span>

                        <ProfileFrameAvatar
                          bodyType={entry.bodyType}
                          skinId={entry.skinId || 'skin_classic'}
                          hatId={entry.hatId || 'hat_none'}
                          glassesId={entry.glassesId || 'glasses_none'}
                          suitId={entry.suitId || 'suit_none'}
                          petId={entry.petId || 'pet_none'}
                          frameId={entry.frameId || (isSelf ? equippedFrameId : 'frame_default')}
                          playerLevel={entry.playerLevel || (isSelf ? playerLevel : undefined)}
                          showLevelBadge={Boolean(entry.playerLevel || isSelf)}
                          size={44}
                        />

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <StyledPlayerName
                              name={entry.displayName}
                              colorId={entry.nameColorId}
                              effectId={entry.nameEffectId}
                              className="text-sm font-bold truncate"
                            />
                            <ProfileBadgePill badgeId={entry.badgeId} />
                            {entry.isCreator && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-300 bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 rounded">
                                <Crown className="w-3 h-3" />
                                Yapımcı
                              </span>
                            )}
                            {isSelf && !entry.isCreator && (
                              <span className="text-[11px] font-semibold text-sky-300">
                                (Sen)
                              </span>
                            )}
                            {!isSelf && friendUidSet.has(entry.uid) && (
                              <span className="text-[10px] font-bold text-sky-300 bg-sky-500/15 px-1.5 py-0.5 rounded">
                                Arkadaş
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <ProfileTitlePill titleId={entry.titleId} />
                            <span className="text-xs text-slate-400">
                              {BODY_TYPE_CONFIGS[entry.bodyType]?.label || 'Normal'} Fil ·{' '}
                              {DIFFICULTY_CONFIGS[entry.difficulty]?.label || 'Klasik'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="font-mono-num text-lg font-extrabold text-white shrink-0">
                        {entry.bestScore}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : leveledErrorMsg ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
              Seviyeli sıralama yüklenirken bir sorun oluştu. Lütfen biraz sonra tekrar dene.
            </div>
          ) : leveledLoading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Seviyeli sıralama yükleniyor...
            </div>
          ) : filteredLeveledEntries.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Seviyeli modda henüz kayıtlı lider yok. İlk bölümü tamamla ve zirveye çık!
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredLeveledEntries.map((entry, idx) => {
                const isSelf = user?.uid === entry.uid;
                const rank = idx + 1;
                const rankColor =
                  rank === 1
                    ? 'text-emerald-300'
                    : rank === 2
                      ? 'text-slate-200'
                      : rank === 3
                        ? 'text-orange-300'
                        : 'text-slate-400';

                return (
                  <div
                    key={entry.uid}
                    onClick={() =>
                      handleRowClick({
                        uid: entry.uid,
                        displayName: entry.displayName,
                        isCreator: entry.isCreator,
                        bodyType: entry.bodyType,
                        skinId: entry.skinId,
                        hatId: entry.hatId,
                        glassesId: entry.glassesId,
                        suitId: entry.suitId,
                        petId: entry.petId,
                        nameColorId: entry.nameColorId,
                        frameId: entry.frameId,
                        bgId: entry.bgId,
                        badgeId: entry.badgeId,
                        titleId: entry.titleId,
                        nameEffectId: entry.nameEffectId,
                        playerLevel: entry.playerLevel,
                        playerXp: entry.playerXp,
                        maxLevel: entry.maxLevel,
                        completedLevels: entry.completedLevels,
                      })
                    }
                    className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border cursor-pointer transition-colors ${
                      entry.isCreator
                        ? 'bg-amber-500/10 border-amber-400/60 hover:border-amber-300'
                        : isSelf
                          ? 'bg-emerald-500/10 border-emerald-400/50 hover:border-emerald-300'
                          : 'bg-slate-800/60 border-slate-700/70 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`font-mono-num text-base font-extrabold w-7 text-center shrink-0 ${rankColor}`}
                      >
                        #{rank}
                      </span>

                      <ProfileFrameAvatar
                        bodyType={entry.bodyType}
                        skinId={entry.skinId || 'skin_classic'}
                        hatId={entry.hatId || 'hat_none'}
                        glassesId={entry.glassesId || 'glasses_none'}
                        suitId={entry.suitId || 'suit_none'}
                        petId={entry.petId || 'pet_none'}
                        frameId={entry.frameId || (isSelf ? equippedFrameId : 'frame_default')}
                        playerLevel={entry.playerLevel || (isSelf ? playerLevel : undefined)}
                        showLevelBadge={Boolean(entry.playerLevel || isSelf)}
                        size={44}
                      />

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StyledPlayerName
                            name={entry.displayName}
                            colorId={entry.nameColorId}
                            effectId={entry.nameEffectId}
                            className="text-sm font-bold truncate"
                          />
                          <ProfileBadgePill badgeId={entry.badgeId} />
                          {entry.isCreator && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-amber-300 bg-amber-500/20 border border-amber-400/50 px-1.5 py-0.5 rounded">
                              <Crown className="w-3 h-3" />
                              Yapımcı
                            </span>
                          )}
                          {isSelf && !entry.isCreator && (
                            <span className="text-[11px] font-semibold text-emerald-300">
                              (Sen)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <ProfileTitlePill titleId={entry.titleId} />
                          <span className="text-xs text-slate-400">
                            {BODY_TYPE_CONFIGS[entry.bodyType]?.label || 'Normal'} Fil ·{' '}
                            {entry.completedLevels} Bölüm · En İyi: {entry.bestLevelScore}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-400/15 border border-emerald-400/40 font-mono-num text-sm font-extrabold text-emerald-300">
                        Sv. {entry.maxLevel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
