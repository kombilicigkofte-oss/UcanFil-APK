import React, { useState } from 'react';
import { Ban, Calendar, Check, Crown, Globe, Lock, Package, ShieldAlert, ShieldOff, Shirt, Sparkles, Trash2, X, Zap } from 'lucide-react';
import { COSMETIC_BY_ID, SECRET_VAULT_COSMETICS } from '../data/cosmetics';
import { SECRET_QUESTS } from '../data/secretQuests';
import { BannedIpRecord, BannedUidRecord, DailyLoginState, LeaderboardEntry, LeveledLeaderboardEntry, SecretQuestProgressState } from '../types/game';
import { BIOME_THEMES } from '../utils/renderer';

interface CreatorPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  godMode: boolean;
  onToggleGodMode: () => void;
  speedMultiplier: number;
  onChangeSpeedMultiplier: (val: number) => void;
  onGrantAllItems: () => void;
  onUnlockEverythingAllInOne?: () => void;
  onGrantSecretTuxedo: () => void;
  onGrantCreatorTonySuit?: () => void;
  onGrantSpecialCollection?: () => void;
  onGrantBlackCollection?: () => void;
  onTestGuestPrompt?: () => void;
  onGrantAllSuits: () => void;
  onGrantAllLeveledSuits?: () => void;
  onGrantOutfitCrates: (amount: number) => void;
  onGrantLeveledSuitCrates?: (amount: number) => void;
  onGrantSpecialCrates?: (amount: number) => void;
  onGrantMythicCrates?: (amount: number) => void;
  onGrantAllTrophyRewards?: () => void;
  onGrantAllRedCrateItems?: () => void;
  onAddCreatorTrophies?: (amount: number) => void;
  onAddCreatorStreak?: (amount: number) => void;
  onTestRareDropAnimation: (suitId?: string) => void;
  peanutBank?: number;
  onAddPeanuts: (amount: number) => void;
  onSetPeanutBank?: (amount: number) => void;
  onSetCreatorLeaderboardScore: (score: number) => Promise<void>;
  onSetCreatorLevel?: (level: number) => Promise<void>;
  leaderboardEntries: LeaderboardEntry[];
  leveledEntries?: LeveledLeaderboardEntry[];
  onDeleteLeaderboardEntry: (uid: string) => Promise<void>;
  onDeleteLeveledLeaderboardEntry?: (uid: string) => Promise<void>;
  onCleanupDuplicateLeaderboards?: () => Promise<{ removedCount: number; leveledRemovedCount: number }>;
  bannedIps: BannedIpRecord[];
  bannedUids: BannedUidRecord[];
  onBanPlayer: (entry: LeaderboardEntry, reason: string) => Promise<{ ipBanned: boolean; ipRaw?: string }>;
  onBanIpManually: (ipRaw: string, reason: string) => Promise<void>;
  onUnbanIp: (ipKey: string) => Promise<void>;
  onUnbanUid: (uid: string) => Promise<void>;
  biomeOverrideId?: string | null;
  onChangeBiomeOverride?: (biomeId: string | null) => void;
  // Battle Pass, Profil, Başarım ve Arkadaşlık Test Kontrolleri
  onAddPassXp?: (amount: number) => void;
  onJumpPassLevels?: (levels: number) => void;
  onTogglePremiumPass?: () => void;
  isPremiumPassActive?: boolean;
  onAddPlayerXp?: (amount: number) => void;
  onUnlockAllProfileItems?: () => void;
  onUnlockAllSecretAchievements?: () => void;
  onPreviewFx?: (fxType: 'score' | 'entry' | 'win') => void;
  onAdvanceSeasonTest?: () => Promise<void> | void;
  onAddTestFriend?: () => void;
  // Gizli Görevler, Gizli Kostümler & Günlük Giriş Kontrolleri
  secretQuestsState?: SecretQuestProgressState;
  unlockedIds?: string[];
  onCompleteSecretQuest?: (questId: string) => void;
  onResetSecretQuest?: (questId: string) => void;
  onUnlockAllSecretQuestsAndItems?: () => void;
  onLockAllSecretQuestsAndItems?: () => void;
  onToggleSecretCosmetic?: (cosmeticId: string) => void;
  dailyLoginState?: DailyLoginState;
  onResetDailyLoginToday?: () => void;
  onAdvanceDailyLoginDay?: () => void;
  onOpenDailyLoginModal?: () => void;
  onOpenSecretVaultModal?: () => void;
}

export default function CreatorPanelModal({
  isOpen,
  onClose,
  godMode,
  onToggleGodMode,
  speedMultiplier,
  onChangeSpeedMultiplier,
  onGrantAllItems,
  onUnlockEverythingAllInOne,
  onGrantSecretTuxedo,
  onGrantCreatorTonySuit,
  onGrantSpecialCollection,
  onGrantBlackCollection,
  onTestGuestPrompt,
  onGrantAllSuits,
  onGrantAllLeveledSuits,
  onGrantOutfitCrates,
  onGrantLeveledSuitCrates,
  onGrantSpecialCrates,
  onGrantMythicCrates,
  onGrantAllTrophyRewards,
  onGrantAllRedCrateItems,
  onAddCreatorTrophies,
  onAddCreatorStreak,
  onTestRareDropAnimation,
  peanutBank = 0,
  onAddPeanuts,
  onSetPeanutBank,
  onSetCreatorLeaderboardScore,
  onSetCreatorLevel,
  leaderboardEntries,
  leveledEntries = [],
  onDeleteLeaderboardEntry,
  onDeleteLeveledLeaderboardEntry,
  onCleanupDuplicateLeaderboards,
  bannedIps,
  bannedUids,
  onBanPlayer,
  onBanIpManually,
  onUnbanIp,
  onUnbanUid,
  biomeOverrideId = null,
  onChangeBiomeOverride,
  onAddPassXp,
  onJumpPassLevels,
  onTogglePremiumPass,
  isPremiumPassActive = false,
  onAddPlayerXp,
  onUnlockAllProfileItems,
  onUnlockAllSecretAchievements,
  onPreviewFx,
  onAdvanceSeasonTest,
  onAddTestFriend,
  secretQuestsState,
  unlockedIds = [],
  onCompleteSecretQuest,
  onResetSecretQuest,
  onUnlockAllSecretQuestsAndItems,
  onLockAllSecretQuestsAndItems,
  onToggleSecretCosmetic,
  dailyLoginState,
  onResetDailyLoginToday,
  onAdvanceDailyLoginDay,
  onOpenDailyLoginModal,
  onOpenSecretVaultModal,
}: CreatorPanelModalProps) {
  const [customScoreInput, setCustomScoreInput] = useState<string>('999');
  const [customLevelInput, setCustomLevelInput] = useState<string>('10');
  const [customPeanutInput, setCustomPeanutInput] = useState<string>('50000');
  const [banReasonInput, setBanReasonInput] = useState<string>('Kurallara aykırı davranış');
  const [manualIpInput, setManualIpInput] = useState<string>('');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleApplyPeanuts = () => {
    const parsed = Math.max(0, Math.min(9999999, Math.floor(Number(customPeanutInput) || 0)));
    if (onSetPeanutBank) {
      onSetPeanutBank(parsed);
    } else {
      onAddPeanuts(parsed - peanutBank);
    }
    setStatusNote(`Fıstık bakiyen ${parsed.toLocaleString('tr-TR')} F olarak ayarlandı!`);
  };

  const handleApplyScore = async () => {
    const parsed = Math.max(0, Math.min(999999, Math.floor(Number(customScoreInput) || 0)));
    await onSetCreatorLeaderboardScore(parsed);
    setStatusNote(`Klasik sıralama skorun ${parsed} olarak güncellendi.`);
  };

  const handleApplyLevel = async () => {
    if (!onSetCreatorLevel) return;
    const parsed = Math.max(1, Math.min(9999, Math.floor(Number(customLevelInput) || 1)));
    await onSetCreatorLevel(parsed);
    setStatusNote(`Seviyeli mod seviyen Sv.${parsed} olarak güncellendi.`);
  };

  const handleManualIpBan = async (e: React.FormEvent) => {
    e.preventDefault();
    const ip = manualIpInput.trim();
    if (!ip) return;
    await onBanIpManually(ip, banReasonInput);
    setManualIpInput('');
    setStatusNote(`${ip} IP adresi yasaklandı.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] landscape:max-w-[min(94vw,760px)] h-[91dvh] landscape:max-h-[92dvh] bg-slate-900 border-t border-x landscape:border border-amber-400/60 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-amber-500/10 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-amber-500/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <Crown className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-amber-200 truncate">
                Yapımcı Kontrol Paneli
              </h2>
              <p className="text-[11px] text-amber-300/80 truncate">
                Yalnızca oyunun sahibine görünür.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0 touch-manipulation"
            aria-label="Yapımcı panelini kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-5">
          {statusNote && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-semibold text-emerald-200 flex items-center justify-between">
              <span>{statusNote}</span>
              <button
                type="button"
                onClick={() => setStatusNote(null)}
                className="text-emerald-300 hover:text-white cursor-pointer"
              >
                Kapat
              </button>
            </div>
          )}

          {/* Gameplay Overrides */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 mb-2.5">
              Oyun & Fizik Kontrolleri
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onToggleGodMode}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                  godMode
                    ? 'bg-emerald-500/20 border-emerald-400 text-white'
                    : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ShieldAlert className="w-5 h-5 text-emerald-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold">Ölümsüzlük (God Mode)</div>
                    <div className="text-xs text-slate-400">
                      Borulara çarpınca ölmezsin
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold">
                  {godMode ? 'AÇIK' : 'KAPALI'}
                </span>
              </button>

              <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-amber-400" />
                    Oyun Hızı Çarpanı
                  </span>
                  <span className="font-mono-num text-amber-300 font-bold">{speedMultiplier}x</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {[0.5, 1, 1.5, 2].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => onChangeSpeedMultiplier(mult)}
                      className={`py-1.5 rounded-lg text-xs font-mono-num font-bold cursor-pointer transition-colors ${
                        speedMultiplier === mult
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      {mult}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Inventory Grants */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 mb-2.5">
              Envanter & Kaynak Yönetimi
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {onUnlockEverythingAllInOne && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockEverythingAllInOne();
                    setStatusNote(
                      'YAPIMCI PAKETİ AÇILDI: Sezon Ligi ödülleri HARİÇ tüm kozmetikler, Kırmızı Kasa eşyaları, 24 gizli eşya, tüm profil öğeleri & başarımlar ve 999.999 Fıstık eklendi!'
                    );
                  }}
                  className="sm:col-span-2 p-4 rounded-xl bg-gradient-to-r from-amber-500/35 via-fuchsia-600/30 to-emerald-500/30 hover:from-amber-500/45 hover:to-emerald-500/40 border-2 border-amber-400 text-left transition-colors cursor-pointer flex items-center gap-3 shadow-lg"
                >
                  <Crown className="w-6 h-6 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-sm sm:text-base font-black text-amber-200">
                      TEK TIKLA HER ŞEYİ AÇ (Sezon Ligi Hariç!)
                    </div>
                    <div className="text-xs text-amber-100/85">
                      Lig ödülleri hariç tüm market + Kırmızı Kasa + Gizli Mahzen + Kupa + Profil + Başarım + Bulut Kaydı
                    </div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onGrantAllItems();
                  setStatusNote('Sezon Ligi ödülleri hariç tüm kozmetikler, gizli eşyalar, kupa ödülleri, max güçlendirmeler ve 99 kalkan verildi!');
                }}
                className="p-3.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/35 border border-purple-400/60 text-left transition-colors cursor-pointer flex items-center gap-3"
              >
                <Sparkles className="w-5 h-5 text-purple-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">Bütün Eşyaları Ver (Lig Hariç)</div>
                  <div className="text-xs text-purple-200/80">
                    Lig hariç tüm Kozmetikler + Gizliler + Kupa + İsim Renkleri + Profil
                  </div>
                </div>
              </button>

              {onGrantAllTrophyRewards && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantAllTrophyRewards();
                    setStatusNote('Kupa Yolu tüm kostüm, kozmetik, isim rengi & profil ödülleri + Seri Alev İzi açıldı! (Sezon Ligi hariç)');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/25 via-yellow-600/20 to-slate-800 hover:from-amber-500/35 hover:to-yellow-600/30 border border-amber-400/75 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-amber-200">Kupa Yolu Kostüm &amp; Eşyalarını Aç</div>
                    <div className="text-xs text-amber-100/80">
                      14 Kupa kozmetiği + İsim renkleri + 20 profil ödülü + Seri izi
                    </div>
                  </div>
                </button>
              )}

              {onUnlockAllSecretQuestsAndItems && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAllSecretQuestsAndItems();
                    setStatusNote('Tüm 24 Gizli Kostüm & Eşya ve 16 Gizli Görev açıldı!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-violet-600/30 via-fuchsia-700/25 to-slate-800 hover:from-violet-600/40 hover:to-fuchsia-700/35 border border-violet-400/75 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Sparkles className="w-5 h-5 text-violet-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-violet-200">Tüm Gizli Kostüm &amp; Eşyaları Aç (24)</div>
                    <div className="text-xs text-violet-100/80">
                      Gizli Mahzen&apos;deki 24 gizli kostüm, cilt, gözlük ve şapkayı hemen aç
                    </div>
                  </div>
                </button>
              )}

              {onGrantAllRedCrateItems && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantAllRedCrateItems();
                    setStatusNote('Kırmızı Mitik Kasa’ya özel 15 efsanevi/mitik eşya doğrudan açıldı!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-rose-600/30 via-red-800/25 to-slate-800 hover:from-rose-600/40 hover:to-red-800/35 border border-rose-400/75 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Sparkles className="w-5 h-5 text-rose-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-rose-200">Kırmızı Kasa 15 Eşyasını Aç</div>
                    <div className="text-xs text-rose-100/80">
                      Kırmızı Mitik Kasadan çıkan 15 özel kozmetiği doğrudan verir
                    </div>
                  </div>
                </button>
              )}

              <div className="sm:col-span-2 p-3.5 rounded-xl bg-amber-500/15 border border-amber-400/60 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-amber-200">
                        Fıstık Hilesi · Bakiye Ayarla
                      </div>
                      <div className="text-[11px] text-amber-100/75">
                        İstediğin fıstık miktarını yaz veya hızlı ekle (0 – 9.999.999)
                      </div>
                    </div>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-amber-400/40 text-xs font-mono-num font-extrabold text-amber-300">
                    Mevcut: {peanutBank.toLocaleString('tr-TR')} F
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={9999999}
                    value={customPeanutInput}
                    onChange={(e) => setCustomPeanutInput(e.target.value)}
                    placeholder="Örn: 50000"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-amber-400/45 text-sm font-mono-num font-bold text-white focus:outline-none focus:border-amber-300"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPeanuts}
                    className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                  >
                    Fıstığı Ayarla
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { label: '+1.000 F', delta: 1000 },
                    { label: '+25.000 F', delta: 25000 },
                    { label: '+250.000 F', delta: 250000 },
                  ].map((preset) => (
                    <button
                      key={preset.delta}
                      type="button"
                      onClick={() => {
                        onAddPeanuts(preset.delta);
                        setStatusNote(
                          `Kasana +${preset.delta.toLocaleString('tr-TR')} Altın Fıstık eklendi!`
                        );
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-[11px] font-mono-num font-bold cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      if (onSetPeanutBank) {
                        onSetPeanutBank(9999999);
                      } else {
                        onAddPeanuts(9999999 - peanutBank);
                      }
                      setCustomPeanutInput('9999999');
                      setStatusNote('Fıstık bakiyen MAX (9.999.999 F) yapıldı!');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-[11px] font-mono-num font-black cursor-pointer"
                  >
                    MAX (9.999.999)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onSetPeanutBank) {
                        onSetPeanutBank(0);
                      } else {
                        onAddPeanuts(-peanutBank);
                      }
                      setCustomPeanutInput('0');
                      setStatusNote('Fıstık bakiyen 0 F olarak sıfırlandı.');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-rose-500/20 border border-slate-700 hover:border-rose-400/50 text-slate-300 hover:text-rose-200 text-[11px] font-bold cursor-pointer"
                  >
                    Sıfırla (0)
                  </button>
                </div>
              </div>

              {onGrantSpecialCollection && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantSpecialCollection();
                    setStatusNote('Özel İmparator Seti (Zırh + Vizör + İz) açıldı ve kuşanıldı!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/30 via-purple-600/30 to-sky-500/25 hover:from-amber-500/40 hover:to-sky-500/35 border border-amber-400/80 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-amber-200">Özel İmparator Seti Ver & Giy</div>
                    <div className="text-xs text-amber-100/80">
                      Sonsuz Altın Halka Vizörü, İmparator Zırhı ve Kozmik İzi açıp giyer
                    </div>
                  </div>
                </button>
              )}

              {onGrantBlackCollection && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantBlackCollection();
                    setStatusNote('Efsanevi Siyah Koleksiyon (6 parça) açıldı ve kuşanıldı!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-slate-950 via-purple-950/70 to-slate-900 hover:from-purple-950/80 hover:to-slate-900 border border-purple-400/80 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Crown className="w-5 h-5 text-purple-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-purple-200">Siyah Koleksiyonu Ver & Giy</div>
                    <div className="text-xs text-purple-100/80">
                      6 parçalık Efsanevi Siyah Koleksiyonu açar ve karakterine giydirir
                    </div>
                  </div>
                </button>
              )}

              {onTestGuestPrompt && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTestGuestPrompt();
                  }}
                  className="p-3.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/70 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Sparkles className="w-5 h-5 text-sky-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-sky-200">Misafir İsim & Sıralama Testi</div>
                    <div className="text-xs text-sky-100/80">
                      İlk girişteki Misafir İsim Seçme ekranını açıp test et
                    </div>
                  </div>
                </button>
              )}

              {onGrantSpecialCrates && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantSpecialCrates(10);
                    setStatusNote('Kutu Çantana +10 Özel İmparator Kasası eklendi!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-amber-600/25 via-purple-700/25 to-slate-800 hover:from-amber-600/35 hover:to-purple-700/35 border border-amber-400/70 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Package className="w-5 h-5 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-amber-200">+10 Özel İmparator Kasası</div>
                    <div className="text-xs text-amber-100/80">
                      Kutu Çantana 10 adet %60 Özel Koleksiyon kasası ekler
                    </div>
                  </div>
                </button>
              )}

              {onGrantMythicCrates && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantMythicCrates(10);
                    setStatusNote('Kutu Çantana +10 Kırmızı Mitik Kasa eklendi! (15 Özel Eşya)');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-rose-700/35 via-red-900/35 to-amber-900/25 hover:from-rose-600/45 hover:to-red-800/45 border border-rose-400/80 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Package className="w-5 h-5 text-rose-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-rose-200">+10 Kırmızı Mitik Kasa</div>
                    <div className="text-xs text-rose-100/80">
                      15 yeni Kırmızı Kasa Özel eşyasını düşüren Mitik Kasa
                    </div>
                  </div>
                </button>
              )}

              {onGrantCreatorTonySuit && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantCreatorTonySuit();
                    setStatusNote('Tony Montana Beyaz Takım (Yapımcı Özel) açıldı ve filine giydirildi!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-white/20 via-rose-700/35 to-amber-500/30 hover:from-white/30 hover:to-amber-500/40 border-2 border-amber-300 text-left transition-colors cursor-pointer flex items-center gap-3 shadow-lg"
                >
                  <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                  <div>
                    <div className="text-sm font-black text-white">
                      Tony Montana Beyaz Takım (Sadece Sen!)
                    </div>
                    <div className="text-xs text-rose-100/90">
                      Kızıl ipek gömlek, 24K altın zincir &amp; kırmızı güllü efsanevi beyaz takım
                    </div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onGrantSecretTuxedo();
                  setStatusNote('??? (Kraliyet Smokin) açıldı ve karakterinin üstüne giydirildi!');
                }}
                className="p-3.5 rounded-xl bg-gradient-to-r from-rose-600/25 via-slate-800/90 to-amber-500/20 hover:from-rose-600/35 hover:to-amber-500/30 border border-rose-400/70 text-left transition-colors cursor-pointer flex items-center gap-3"
              >
                <Sparkles className="w-5 h-5 text-rose-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">Kraliyet Smokin Ver & Giy (???)</div>
                  <div className="text-xs text-rose-200/85">
                    100.000&apos;de 1 smokini açar ve filinin üstüne giydirir
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onGrantAllSuits();
                  setStatusNote('Tüm 14 gizli kıyafet (???) envanterine açıldı!');
                }}
                className="p-3.5 rounded-xl bg-gradient-to-r from-teal-600/25 via-slate-800/90 to-emerald-500/20 hover:from-teal-600/35 hover:to-emerald-500/30 border border-teal-400/70 text-left transition-colors cursor-pointer flex items-center gap-3"
              >
                <Shirt className="w-5 h-5 text-teal-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">Tüm Gizli Kıyafetleri Aç (14)</div>
                  <div className="text-xs text-teal-200/85">
                    14 gizli kıyafetin tamamını dolabına ekler (??? sekmesinden seç)
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  onGrantOutfitCrates(25);
                  setStatusNote('Kutu Çantana +25 Gizli Kıyafet Kasası eklendi!');
                }}
                className="p-3.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-400/60 text-left transition-colors cursor-pointer flex items-center gap-3"
              >
                <Package className="w-5 h-5 text-cyan-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">+25 Gizli Kıyafet Kasası Ver</div>
                  <div className="text-xs text-cyan-200/85">
                    Test için Kutu Çantana 25 adet kıyafet kasası ekler
                  </div>
                </div>
              </button>

              {onGrantLeveledSuitCrates && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantLeveledSuitCrates(10);
                    setStatusNote('Kutu Çantana +10 Seviyeli Kıyafet Kasası eklendi!');
                  }}
                  className="p-3.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-400/60 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Package className="w-5 h-5 text-emerald-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-white">+10 Seviyeli Kıyafet Kasası</div>
                    <div className="text-xs text-emerald-200/85">
                      5 Seviyeli özel kostüm kasası ekler
                    </div>
                  </div>
                </button>
              )}

              {onGrantAllLeveledSuits && (
                <button
                  type="button"
                  onClick={() => {
                    onGrantAllLeveledSuits();
                    setStatusNote('5 Seviyeli özel kostümü envanterine açıldı!');
                  }}
                  className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-600/25 via-slate-800/90 to-green-500/20 hover:from-emerald-600/35 hover:to-green-500/30 border border-emerald-400/70 text-left transition-colors cursor-pointer flex items-center gap-3"
                >
                  <Shirt className="w-5 h-5 text-emerald-300 shrink-0" />
                  <div>
                    <div className="text-sm font-bold text-white">5 Seviyeli Kostümü Aç</div>
                    <div className="text-xs text-emerald-200/85">
                      Surypap, Bass, Swamp, Frind, Filyman kostümlerini açar
                    </div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => onTestRareDropAnimation()}
                className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/25 via-rose-500/25 to-amber-500/25 hover:from-amber-500/35 hover:to-rose-500/35 border border-amber-400/80 text-left transition-colors cursor-pointer flex items-center gap-3"
              >
                <Zap className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-white">CS Patlama & Müzik Dene 💥</div>
                  <div className="text-xs text-amber-200/90">
                    Aşırı nadir kıyafet çıkma efektini + müziğini anında test et
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Battle Pass, Profil & Sistem Testleri */}
          <div>
            <h3 className="text-xs font-bold text-amber-300 mb-2.5">
              Battle Pass, Profil, Başarım & Sezon Testleri
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {onAddPassXp && (
                <button
                  type="button"
                  onClick={() => {
                    onAddPassXp(500);
                    setStatusNote('Battle Pass için +500 Pass XP eklendi!');
                  }}
                  className="p-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-amber-200">+500 Battle Pass XP</div>
                  <div className="text-[11px] text-amber-100/80">Pass ilerlemesini hızlı test et</div>
                </button>
              )}

              {onJumpPassLevels && (
                <button
                  type="button"
                  onClick={() => {
                    onJumpPassLevels(5);
                    setStatusNote('Battle Pass +5 seviye ileri atlatıldı!');
                  }}
                  className="p-3 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-orange-200">Battle Pass +5 Seviye Atla</div>
                  <div className="text-[11px] text-orange-100/80">Ödül yolunu anında 5 kademe aç</div>
                </button>
              )}

              {onTogglePremiumPass && (
                <button
                  type="button"
                  onClick={() => {
                    onTogglePremiumPass();
                    setStatusNote(
                      isPremiumPassActive
                        ? 'Premium Pass test amaçlı kapatıldı.'
                        : 'Premium Pass test amaçlı ücretsiz açıldı!'
                    );
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    isPremiumPassActive
                      ? 'bg-emerald-500/20 border-emerald-400/70'
                      : 'bg-rose-500/20 hover:bg-rose-500/30 border-rose-400/60'
                  }`}
                >
                  <div className="text-xs font-extrabold text-white">
                    Premium Pass: {isPremiumPassActive ? 'AÇIK (Kapat)' : 'KAPALI (Ücretsiz Aç)'}
                  </div>
                  <div className="text-[11px] text-slate-300">5.000F harcamadan Premium yolu test et</div>
                </button>
              )}

              {onAddPlayerXp && (
                <button
                  type="button"
                  onClick={() => {
                    onAddPlayerXp(1000);
                    setStatusNote('+1.000 Oyuncu XP eklendi! Profilinden seviye ödüllerini kontrol et.');
                  }}
                  className="p-3 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-sky-200">+1.000 Oyuncu XP Ekle</div>
                  <div className="text-[11px] text-sky-100/80">Oyuncu seviyesi & milestone ödüllerini test et</div>
                </button>
              )}

              {onUnlockAllProfileItems && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAllProfileItems();
                    setStatusNote('Sezon Ligi ödülleri hariç tüm profil çerçeveleri, arka planlar, rozetler, unvanlar ve efektler açıldı!');
                  }}
                  className="p-3 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-purple-200">Tüm Profil Öğelerini Aç (Lig Hariç)</div>
                  <div className="text-[11px] text-purple-100/80">Lig hariç tüm çerçeveler, unvanlar, skor/giriş/zafer efektleri</div>
                </button>
              )}

              {onAddCreatorTrophies && (
                <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-400/60 flex flex-col gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-amber-200">Kupa Yolu Kupa Ekle</div>
                    <div className="text-[11px] text-amber-100/80">1000 basamaklı Kupa Yolunu hızlı test et</div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onAddCreatorTrophies(2500);
                        setStatusNote('+2.500 Kupa eklendi!');
                      }}
                      className="py-1.5 px-2 rounded-lg bg-amber-400/25 hover:bg-amber-400/35 border border-amber-400/50 text-[11px] font-mono-num font-extrabold text-amber-100 cursor-pointer"
                    >
                      +2.500 Kupa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onAddCreatorTrophies(150000);
                        setStatusNote('+150.000 Kupa eklendi!');
                      }}
                      className="py-1.5 px-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-[11px] font-mono-num font-black text-slate-950 cursor-pointer"
                    >
                      +150.000 Kupa
                    </button>
                  </div>
                </div>
              )}

              {onAddCreatorStreak && (
                <button
                  type="button"
                  onClick={() => {
                    onAddCreatorStreak(5);
                    setStatusNote('Aktif Serine +5 Galibiyet Serisi eklendi!');
                  }}
                  className="p-3 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-orange-200">+5 Aktif Seri Ekle</div>
                  <div className="text-[11px] text-orange-100/80">Sol üst seri sayacı ve Seri Rekor ödüllerini test et</div>
                </button>
              )}

              {onUnlockAllSecretAchievements && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlockAllSecretAchievements();
                    setStatusNote('Tüm gizli başarımlar (???) açıldı ve ödülleri verildi!');
                  }}
                  className="p-3 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-indigo-200">Tüm Gizli Başarımları Aç (???)</div>
                  <div className="text-[11px] text-indigo-100/80">Gizli başarım ödüllerini ve gizli arka planı aç</div>
                </button>
              )}

              {onPreviewFx && (
                <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 flex flex-col gap-1.5">
                  <div className="text-xs font-extrabold text-white">Efekt Önizleme (Canlı Sahne)</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewFx('entry');
                        setStatusNote('Seçili Giriş Animasyonu sahnede tetiklendi!');
                      }}
                      className="py-1.5 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/50 text-[11px] font-bold text-cyan-200 cursor-pointer"
                    >
                      Giriş
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewFx('score');
                        setStatusNote('Seçili Skor Efekti sahnede tetiklendi!');
                      }}
                      className="py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/50 text-[11px] font-bold text-amber-200 cursor-pointer"
                    >
                      Skor
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPreviewFx('win');
                        setStatusNote('Seçili Kazanma Efekti sahnede tetiklendi!');
                      }}
                      className="py-1.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-[11px] font-bold text-emerald-200 cursor-pointer"
                    >
                      Zafer
                    </button>
                  </div>
                </div>
              )}

              {onAdvanceSeasonTest && (
                <button
                  type="button"
                  onClick={async () => {
                    await onAdvanceSeasonTest();
                    setStatusNote('Yeni sezona geçildi! Eski sezon ilerlemen Arşiv sekmesine kaydedildi.');
                  }}
                  className="p-3 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/60 text-left cursor-pointer"
                >
                  <div className="text-xs font-extrabold text-teal-200">Sonraki Sezona Geç (Arşiv Testi)</div>
                  <div className="text-[11px] text-teal-100/80">Mevcut sezonu arşive taşıyıp yeni 30 günlük sezon başlatır</div>
                </button>
              )}

              {onAddTestFriend && (
                <button
                  type="button"
                  onClick={() => {
                    onAddTestFriend();
                    setStatusNote('Sıralamadan örnek bir arkadaş listene eklendi!');
                  }}
                  className="p-3 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-400/50 text-left cursor-pointer sm:col-span-2"
                >
                  <div className="text-xs font-extrabold text-sky-200">Hızlı Test Arkadaşı Ekle</div>
                  <div className="text-[11px] text-sky-100/80">Sıralamadaki bir oyuncuyu tek tıkla Arkadaşlar sekmesine ekler</div>
                </button>
              )}
            </div>
          </div>

          {/* Gizli Mahzen, Gizli Görevler & Günlük Giriş Test Kontrolleri */}
          {(secretQuestsState || dailyLoginState) && (
            <div className="p-3.5 rounded-2xl bg-violet-950/25 border border-violet-500/40 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-violet-200 inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-violet-300" />
                  <span>Gizli Görevler (16), Gizli Eşyalar (24) & Günlük Giriş</span>
                </h3>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onOpenSecretVaultModal && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSecretVaultModal();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-violet-500 hover:bg-violet-400 text-white text-[11px] font-bold cursor-pointer"
                    >
                      Mahzeni Aç
                    </button>
                  )}
                  {onUnlockAllSecretQuestsAndItems && (
                    <button
                      type="button"
                      onClick={() => {
                        onUnlockAllSecretQuestsAndItems();
                        setStatusNote('Tüm 16 gizli görev & 24 gizli eşya/kostüm açıldı!');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold cursor-pointer"
                    >
                      Hepsini Aç
                    </button>
                  )}
                  {onLockAllSecretQuestsAndItems && (
                    <button
                      type="button"
                      onClick={() => {
                        onLockAllSecretQuestsAndItems();
                        setStatusNote('Gizli görevler ve 24 gizli eşya sıfırlandı (test için kilitlendi).');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 text-[11px] font-bold cursor-pointer"
                    >
                      Sıfırla / Kilitle
                    </button>
                  )}
                </div>
              </div>

              {/* Secret Quests Exact List */}
              {secretQuestsState && (
                <div className="max-h-56 overflow-y-auto flex flex-col gap-1.5 pr-1">
                  {SECRET_QUESTS.map((q) => {
                    const cur = Math.min(q.target, secretQuestsState.progress[q.id] || 0);
                    const done = cur >= q.target;
                    const claimed = secretQuestsState.claimedIds.includes(q.id);
                    const rewardNames = q.rewardCosmeticIds
                      .map((id) => COSMETIC_BY_ID[id]?.name || id)
                      .join(', ');
                    return (
                      <div
                        key={q.id}
                        className="px-2.5 py-2 rounded-xl bg-slate-900/85 border border-slate-700/80 flex items-center justify-between gap-2 text-[11px]"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 font-extrabold text-white truncate">
                            {q.isCostumeQuest && (
                              <span className="px-1 py-0.2 rounded bg-fuchsia-500/30 text-fuchsia-200 text-[9px]">
                                KOSTÜM
                              </span>
                            )}
                            <span className="truncate">{q.exactTitle}</span>
                            <span className="font-mono-num text-amber-300 shrink-0">
                              ({cur}/{q.target})
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-300 truncate">{q.exactCondition}</div>
                          <div className="text-[10px] text-violet-300 truncate">Ödül: {rewardNames}</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onCompleteSecretQuest && (!done || !claimed) && (
                            <button
                              type="button"
                              onClick={() => {
                                onCompleteSecretQuest(q.id);
                                setStatusNote(`"${q.exactTitle}" görevi hazırlandı/verildi!`);
                              }}
                              className="px-2 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer"
                            >
                              {done ? 'Ödülü Ver' : 'Tamamla'}
                            </button>
                          )}
                          {claimed && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold inline-flex items-center gap-0.5">
                              <Check className="w-3 h-3" /> Açık
                            </span>
                          )}
                          {onResetSecretQuest && (cur > 0 || claimed) && (
                            <button
                              type="button"
                              onClick={() => {
                                onResetSecretQuest(q.id);
                                setStatusNote(`"${q.exactTitle}" görevi sıfırlandı.`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold cursor-pointer"
                            >
                              Sıfırla
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* 24 Secret Cosmetics Quick Toggle */}
              {onToggleSecretCosmetic && (
                <div>
                  <div className="text-[11px] font-bold text-amber-200 mb-1.5">
                    24 Gizli Eşya & Kostüm Hızlı Aç/Kapat:
                  </div>
                  <div className="max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 pr-1">
                    {SECRET_VAULT_COSMETICS.map((item) => {
                      const owned = unlockedIds.includes(item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onToggleSecretCosmetic(item.id);
                            setStatusNote(
                              owned
                                ? `${item.name} kilitlendi.`
                                : `${item.name} açıldı ve kuşandı!`
                            );
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-left text-[10px] font-bold cursor-pointer flex items-center justify-between gap-1 ${
                            owned
                              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                              : 'bg-slate-900/75 border-slate-700 text-slate-300 hover:border-violet-400/50'
                          }`}
                        >
                          <span className="truncate">{item.name}</span>
                          {owned ? (
                            <Check className="w-3 h-3 text-emerald-300 shrink-0" />
                          ) : (
                            <Lock className="w-3 h-3 text-slate-500 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Daily Login Debugger */}
              {dailyLoginState && (
                <div className="pt-2 border-t border-violet-500/25 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-amber-200 font-bold inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      Günlük Giriş: Gün {dailyLoginState.cycleDay}/7 · Seri {dailyLoginState.streak} · Toplam{' '}
                      {dailyLoginState.totalDaysClaimed}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {onOpenDailyLoginModal && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenDailyLoginModal();
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer"
                      >
                        Takvimi Aç
                      </button>
                    )}
                    {onResetDailyLoginToday && (
                      <button
                        type="button"
                        onClick={() => {
                          onResetDailyLoginToday();
                          setStatusNote('Bugünkü günlük ödül alınmamış duruma sıfırlandı!');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-[11px] font-bold cursor-pointer"
                      >
                        Bugünü Sıfırla
                      </button>
                    )}
                    {onAdvanceDailyLoginDay && (
                      <button
                        type="button"
                        onClick={() => {
                          onAdvanceDailyLoginDay();
                          setStatusNote('Günlük giriş +1 gün ilerletildi (yarınki ödül test edilebilir)!');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-200 text-[11px] font-bold cursor-pointer"
                      >
                        +1 Gün İlerle
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Leaderboard Overrides (Klasik & Seviyeli) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <h3 className="text-xs font-bold text-slate-400 mb-2">
                Klasik Sıralama Skoru Yaz
              </h3>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={999999}
                  value={customScoreInput}
                  onChange={(e) => setCustomScoreInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-mono-num text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleApplyScore}
                  className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                >
                  Skor Yaz
                </button>
              </div>
            </div>

            {onSetCreatorLevel && (
              <div>
                <h3 className="text-xs font-bold text-slate-400 mb-2">
                  Seviyeli Mod Seviyesi Yaz
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={customLevelInput}
                    onChange={(e) => setCustomLevelInput(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm font-mono-num text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={handleApplyLevel}
                    className="px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap"
                  >
                    Seviye Yaz
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 30 Biomes Explorer & Live Preview */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-xs font-bold text-slate-400 inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-400" />
                <span>Biyom Galerisi & Canlı Önizleme ({BIOME_THEMES.length} Biyom)</span>
              </h3>
              {onChangeBiomeOverride && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeBiomeOverride(null);
                    setStatusNote('Biyom seçimi otomatik moda döndürüldü.');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                    !biomeOverrideId
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  Otomatik (Normal)
                </button>
              )}
            </div>
            <div className="max-h-56 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 pr-1">
              {BIOME_THEMES.map((b, idx) => {
                const isSelected = biomeOverrideId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      if (!onChangeBiomeOverride) return;
                      onChangeBiomeOverride(isSelected ? null : b.id);
                      setStatusNote(
                        isSelected
                          ? 'Biyom önizlemesi kapatıldı.'
                          : `Canlı sahne #${idx + 1} ${b.name} biyomuna alındı!`
                      );
                    }}
                    className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-sky-500/20 border-sky-400 ring-1 ring-sky-400/50'
                        : 'bg-slate-800/75 border-slate-700/80 hover:border-slate-500'
                    }`}
                  >
                    <div
                      className="w-full h-5 rounded-md border border-slate-950/60 flex items-end justify-end p-0.5 overflow-hidden"
                      style={{
                        background: `linear-gradient(180deg, ${b.skyTop} 0%, ${b.skyMid} 58%, ${b.skyBottom} 100%)`,
                      }}
                    >
                      <div
                        className="w-3.5 h-3 rounded-sm border border-slate-950/70"
                        style={{ backgroundColor: b.pipeMid }}
                      />
                      <div
                        className="ml-0.5 w-3.5 h-2 rounded-sm border border-slate-950/70"
                        style={{ backgroundColor: b.groundTop }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 min-w-0">
                      <span className="text-[11px] font-bold text-white truncate">
                        #{idx + 1} {b.name}
                      </span>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: b.badgeColor }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Moderation & IP/UID Banning */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-400">
                Oyuncu Moderasyonu & Ban ({leaderboardEntries.length} Kayıt)
              </h3>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                {onCleanupDuplicateLeaderboards && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onCleanupDuplicateLeaderboards();
                      const total = res.removedCount + res.leveledRemovedCount;
                      setStatusNote(
                        total > 0
                          ? `Sıralama temizlendi: Klasik'ten ${res.removedCount}, Seviyeli'den ${res.leveledRemovedCount} çift/hayalet kayıt silindi!`
                          : 'Sıralamalarda silinecek çift veya hayalet kayıt bulunamadı ✓'
                      );
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                  >
                    Çift Kayıtları Temizle
                  </button>
                )}
                <input
                  type="text"
                  maxLength={100}
                  value={banReasonInput}
                  onChange={(e) => setBanReasonInput(e.target.value)}
                  placeholder="Ban sebebi..."
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400 flex-1 sm:w-52"
                />
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5 pr-1">
              {leaderboardEntries.map((entry) => (
                <div
                  key={entry.uid}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-800/70 border border-slate-700/70 text-xs"
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <span className="font-bold text-white truncate">{entry.displayName}</span>
                    {entry.isCreator && (
                      <span className="text-[10px] font-bold text-amber-300">(Yapımcı)</span>
                    )}
                    <span className="font-mono-num text-slate-400">· {entry.bestScore}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!entry.isCreator && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await onBanPlayer(entry, banReasonInput);
                          setStatusNote(
                            res.ipBanned
                              ? `${entry.displayName} hesabı ve IP adresi (${res.ipRaw}) yasaklandı!`
                              : `${entry.displayName} hesabı yasaklandı (IP kaydı henüz yoktu).`
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                      >
                        <Ban className="w-3 h-3" />
                        <span>Banla (UID+IP)</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        await onDeleteLeaderboardEntry(entry.uid);
                        setStatusNote(`${entry.displayName} sıralamadan silindi.`);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Sil</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {leveledEntries.length > 0 && onDeleteLeveledLeaderboardEntry && (
              <div className="pt-2 border-t border-slate-800/80">
                <div className="text-[11px] font-bold text-emerald-300 mb-1.5">
                  Seviyeli Sıralama Kayıtları ({leveledEntries.length})
                </div>
                <div className="max-h-36 overflow-y-auto flex flex-col gap-1.5 pr-1">
                  {leveledEntries.map((entry) => (
                    <div
                      key={`lvl-${entry.uid}`}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-800/70 border border-slate-700/70 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="font-bold text-white truncate">{entry.displayName}</span>
                        <span className="font-mono-num text-emerald-300">Sv.{entry.maxLevel}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteLeveledLeaderboardEntry(entry.uid);
                          setStatusNote(`${entry.displayName} Seviyeli sıralamadan silindi.`);
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Sil</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Banned IPs & UIDs Management */}
          <div className="flex flex-col gap-3 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold text-slate-400">
              Yasaklı IP & Hesaplar ({bannedIps.length} IP · {bannedUids.length} Hesap)
            </h3>

            <form onSubmit={handleManualIpBan} className="flex items-center gap-2">
              <input
                type="text"
                value={manualIpInput}
                onChange={(e) => setManualIpInput(e.target.value)}
                placeholder="Manuel IP adresi gir (örn: 192.168.1.10)"
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-rose-400"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                IP Banla
              </button>
            </form>

            {(bannedIps.length > 0 || bannedUids.length > 0) ? (
              <div className="max-h-40 overflow-y-auto flex flex-col gap-1.5 pr-1">
                {bannedIps.map((item) => (
                  <div
                    key={`ip-${item.ipKey}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono-num font-bold text-rose-200 truncate">
                        IP: {item.ipRaw}{' '}
                        {item.bannedDisplayName ? `(${item.bannedDisplayName})` : ''}
                      </div>
                      <div className="text-[11px] text-rose-300/80 truncate">{item.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await onUnbanIp(item.ipKey);
                        setStatusNote(`${item.ipRaw} IP yasağı kaldırıldı.`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold cursor-pointer shrink-0"
                    >
                      <ShieldOff className="w-3 h-3" />
                      <span>IP Kaldır</span>
                    </button>
                  </div>
                ))}

                {bannedUids.map((item) => (
                  <div
                    key={`uid-${item.uid}`}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-amber-200 truncate">
                        Hesap: {item.displayName || item.uid}
                      </div>
                      <div className="text-[11px] text-amber-300/80 truncate">{item.reason}</div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await onUnbanUid(item.uid);
                        setStatusNote(`${item.displayName || item.uid} hesap yasağı kaldırıldı.`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold cursor-pointer shrink-0"
                    >
                      <ShieldOff className="w-3 h-3" />
                      <span>Hesap Kaldır</span>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">Şu anda yasaklı IP veya hesap yok.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
