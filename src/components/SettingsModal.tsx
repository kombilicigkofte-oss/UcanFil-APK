import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudSun,
  Download,
  Gauge,
  LayoutGrid,
  LogIn,
  Music,
  RefreshCw,
  Settings,
  Smartphone,
  Sparkles,
  UserPen,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AudioSettings,
  LEVEL_COMPLETE_SOUND_OPTIONS,
  LevelCompleteSoundStyle,
  soundEngine,
} from '../utils/sound';
import StyledPlayerName from './StyledPlayerName';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type UiTheme = 'modern' | 'ferah';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  audioSettings: AudioSettings;
  onChangeAudioSettings: (partial: Partial<AudioSettings>) => void;
  onTestSfx: () => void;
  graphicsQuality: GraphicsQuality;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  uiTheme: UiTheme;
  onChangeUiTheme: (theme: UiTheme) => void;
  playerName: string;
  equippedNameColor: string;
  equippedNameEffectId?: string;
  isGuest: boolean;
  onOpenGuestRename: () => void;
  onOpenAuth: () => void;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  lastCloudSyncedAtMs?: number;
  lastLocalSavedAtMs?: number;
  cloudSyncErrorMsg?: string | null;
  onSyncCloudNow?: () => Promise<boolean>;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  dynamicWeatherEnabled?: boolean;
  onChangeDynamicWeather?: (val: boolean) => void;
}

const GRAPHICS_OPTIONS: {
  key: GraphicsQuality;
  label: string;
  desc: string;
  badge: string;
}[] = [
  {
    key: 'low',
    label: 'Düşük',
    desc: 'Eski telefonlar için kasma önleyici (DPR 1x, hafif parçacık)',
    badge: '60 FPS Pil',
  },
  {
    key: 'medium',
    label: 'Dengeli',
    desc: 'Mobil için ideal netlik ve akıcılık (Önerilen)',
    badge: 'Önerilen',
  },
  {
    key: 'high',
    label: 'Yüksek',
    desc: 'Maksimum HD çözünürlük, yoğun efekt & 3D antialias',
    badge: 'Ultra HD',
  },
];

export default function SettingsModal({
  isOpen,
  onClose,
  audioSettings,
  onChangeAudioSettings,
  onTestSfx,
  graphicsQuality,
  onChangeGraphicsQuality,
  uiTheme,
  onChangeUiTheme,
  playerName,
  equippedNameColor,
  equippedNameEffectId,
  isGuest,
  onOpenGuestRename,
  onOpenAuth,
  cloudSyncStatus = 'idle',
  lastCloudSyncedAtMs = 0,
  lastLocalSavedAtMs = 0,
  cloudSyncErrorMsg = null,
  onSyncCloudNow,
  canInstallPwa = false,
  onInstallPwa,
  dynamicWeatherEnabled = true,
  onChangeDynamicWeather,
}: SettingsModalProps) {
  const [backupNotice, setBackupNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const effectiveLastSavedMs = Math.max(lastCloudSyncedAtMs || 0, lastLocalSavedAtMs || 0);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] landscape:max-w-[min(94vw,560px)] max-h-[90dvh] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-800/40 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-800/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Settings className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white truncate">Oyun Ayarları</h2>
              <p className="text-[11px] text-slate-400 truncate">
                Müzik, ses efektleri ve telefon performans ayarları
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer touch-manipulation"
            aria-label="Ayarları kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-4">
          {/* UI Layout Style Switcher (Normal / Ferah Arayüz) */}
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-amber-400" />
                <span className="text-sm font-bold text-white">Arayüz Görünümü</span>
              </div>
              <span className="text-[10px] font-bold text-amber-300 bg-amber-400/15 border border-amber-400/35 px-2 py-0.5 rounded-md">
                {uiTheme === 'ferah' ? 'Ferah Arayüz' : 'Normal Arayüz'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeUiTheme('modern')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer touch-manipulation flex flex-col gap-0.5 ${
                  uiTheme === 'modern'
                    ? 'bg-amber-400/20 border-amber-400 text-white shadow-sm'
                    : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <LayoutGrid className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Normal Arayüz</span>
                </div>
                <span className="text-[10px] text-slate-400">Tüm paneller elinin altında</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeUiTheme('ferah')}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer touch-manipulation flex flex-col gap-0.5 ${
                  uiTheme === 'ferah'
                    ? 'bg-emerald-400/20 border-emerald-400 text-white shadow-sm'
                    : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Ferah Arayüz</span>
                </div>
                <span className="text-[10px] text-slate-400">Az kalabalık, temiz &amp; sade</span>
              </button>
            </div>
          </div>

          {/* Music Control */}
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-purple-500/20 text-purple-300">
                  <Music className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Arka Plan Müziği</div>
                  <div className="text-[11px] text-slate-400">Savan marimba melodisi</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChangeAudioSettings({ musicEnabled: !audioSettings.musicEnabled })}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer touch-manipulation ${
                  audioSettings.musicEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {audioSettings.musicEnabled ? 'AÇIK' : 'KAPALI'}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold text-slate-400 w-16 shrink-0">
                Ses: %{Math.round(audioSettings.musicVolume * 100)}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.musicVolume * 100)}
                disabled={!audioSettings.musicEnabled}
                onChange={(e) =>
                  onChangeAudioSettings({ musicVolume: Number(e.target.value) / 100 })
                }
                className="flex-1 accent-purple-400 cursor-pointer disabled:opacity-40"
              />
            </div>
          </div>

          {/* SFX Control */}
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300">
                  {audioSettings.sfxEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">Ses Efektleri</div>
                  <div className="text-[11px] text-slate-400">Zıplama, fıstık, kasa ve boss sesleri</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTestSfx}
                  disabled={!audioSettings.sfxEnabled}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px] font-bold cursor-pointer disabled:opacity-40"
                >
                  Dene
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAudioSettings({ sfxEnabled: !audioSettings.sfxEnabled })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer touch-manipulation ${
                    audioSettings.sfxEnabled
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-slate-700 text-slate-300'
                  }`}
                >
                  {audioSettings.sfxEnabled ? 'AÇIK' : 'KAPALI'}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-[11px] font-semibold text-slate-400 w-16 shrink-0">
                Ses: %{Math.round(audioSettings.sfxVolume * 100)}
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.sfxVolume * 100)}
                disabled={!audioSettings.sfxEnabled}
                onChange={(e) =>
                  onChangeAudioSettings({ sfxVolume: Number(e.target.value) / 100 })
                }
                className="flex-1 accent-amber-400 cursor-pointer disabled:opacity-40"
              />
            </div>

            <div className="pt-2 border-t border-slate-700/70">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-bold text-slate-200">
                  Bölüm Sonu Zafer Sesi (5 Farklı Tema)
                </span>
                <span className="text-[10px] text-amber-300 font-semibold">Dokun &amp; Dinle</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {LEVEL_COMPLETE_SOUND_OPTIONS.map((opt) => {
                  const active = (audioSettings.levelCompleteStyle || 'random') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!audioSettings.sfxEnabled}
                      onClick={() => {
                        onChangeAudioSettings({ levelCompleteStyle: opt.id });
                        soundEngine.playLevelComplete(
                          false,
                          opt.id === 'random'
                            ? undefined
                            : (opt.id as Exclude<LevelCompleteSoundStyle, 'random'>)
                        );
                      }}
                      className={`px-2 py-1.5 rounded-lg border text-left transition-all cursor-pointer disabled:opacity-40 touch-manipulation ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold leading-tight truncate">
                        {opt.label}
                      </div>
                      <div className="text-[9px] text-slate-400 leading-tight truncate mt-0.5">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Graphics Quality */}
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-cyan-400" />
              <span className="text-sm font-bold text-white">Grafik Kalitesi</span>
            </div>
            <p className="text-[11px] text-slate-400">
              Telefonunda kasma veya ısınma olursa Düşük modu seç; görüntü hafifler, FPS uçar.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {GRAPHICS_OPTIONS.map((opt) => {
                const active = graphicsQuality === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => onChangeGraphicsQuality(opt.key)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer touch-manipulation flex flex-col gap-1 ${
                      active
                        ? 'bg-cyan-400/20 border-cyan-400 text-white'
                        : 'bg-slate-900/70 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-extrabold">{opt.label}</span>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded w-fit ${
                        active ? 'bg-cyan-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] text-cyan-200/90 bg-cyan-500/10 border border-cyan-500/25 rounded-lg px-2.5 py-1.5">
              {GRAPHICS_OPTIONS.find((o) => o.key === graphicsQuality)?.desc}
            </div>
          </div>

          {/* Dynamic Weather & Day-Night Cycle */}
          {onChangeDynamicWeather && (
            <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300 shrink-0">
                  <CloudSun className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">Dinamik Hava Durumu &amp; Gece-Gündüz</div>
                  <div className="text-[11px] text-slate-400">
                    Gün batımı, yağmur fırtınası, yıldızlı gece ve meteor yağmuruyla ekstra fıstık kazan!
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChangeDynamicWeather(!dynamicWeatherEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-colors cursor-pointer touch-manipulation shrink-0 ${
                  dynamicWeatherEnabled
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-700 text-slate-300'
                }`}
              >
                {dynamicWeatherEnabled ? 'AÇIK' : 'KAPALI'}
              </button>
            </div>
          )}

          {/* Player Name & Account Quick Actions */}
          <div className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/80 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400">
                  {isGuest ? 'Misafir Oyuncu (Sadece Bu Cihaz)' : 'Kayıtlı Bulut Hesabın'}
                </div>
                <StyledPlayerName
                  name={playerName || 'Misafir Fil'}
                  colorId={equippedNameColor}
                  effectId={equippedNameEffectId}
                  className="text-sm font-extrabold truncate block"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isGuest && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGuestRename();
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-extrabold cursor-pointer touch-manipulation"
                  >
                    <UserPen className="w-3.5 h-3.5" />
                    <span>İsim Seç</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer touch-manipulation"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isGuest ? 'Buluta Bağla' : 'Hesap'}</span>
                </button>
              </div>
            </div>

            {/* Auto-Save Status & Manual Save Controls (Both Guest & Cloud Accounts) */}
            <div className="pt-2.5 border-t border-slate-700/70 flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900/75 border border-slate-700/70">
                <div className="flex items-center gap-2 min-w-0 text-[11px]">
                  {!isGuest && cloudSyncStatus === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : !isGuest && cloudSyncStatus === 'syncing' ? (
                    <RefreshCw className="w-4 h-4 text-sky-400 animate-spin shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {isGuest
                        ? 'Otomatik Cihaz Kaydı Aktif'
                        : cloudSyncStatus === 'error'
                          ? 'Bulut Kayıt Bekliyor (Cihaza Kaydedildi)'
                          : cloudSyncStatus === 'syncing'
                            ? 'Buluta ve Cihaza Kaydediliyor...'
                            : 'Otomatik Bulut + Cihaz Kaydı Aktif'}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {!isGuest && cloudSyncErrorMsg
                        ? cloudSyncErrorMsg
                        : effectiveLastSavedMs > 0
                          ? `Son kayıt: ${new Date(effectiveLastSavedMs).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`
                          : isGuest
                            ? 'Değişikliklerin bu cihaza anında kaydedilir'
                            : 'PC & telefon arası anlık eşitleme açık'}
                    </div>
                  </div>
                </div>
                {onSyncCloudNow && (
                  <button
                    type="button"
                    disabled={!isGuest && cloudSyncStatus === 'syncing'}
                    onClick={async () => {
                      const ok = await onSyncCloudNow();
                      setBackupNotice(
                        ok
                          ? {
                              ok: true,
                              text: isGuest
                                ? 'İlerlemen bu cihaza kaydedildi ✓ (Telefon ↔ PC eşitleme için Buluta Bağla)'
                                : 'Tüm eşya, fıstık ve ilerlemen buluta ve cihaza kaydedildi ✓',
                            }
                          : {
                              ok: false,
                              text:
                                cloudSyncErrorMsg ||
                                'Cihazına kaydedildi ama buluta ulaşılamadı; internetini kontrol edip tekrar dene.',
                            }
                      );
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black cursor-pointer disabled:opacity-50 shrink-0 touch-manipulation"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>Şimdi Kaydet</span>
                  </button>
                )}
              </div>

              {isGuest && (
                <div className="p-2.5 rounded-lg bg-amber-500/12 border border-amber-400/35 flex items-start gap-2 text-[11px] text-amber-100">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    Misafir hesapta kayıt sadece bu cihazda tutulur! Telefonda da eşyalarının
                    gelmesi için yukarıdan <strong>Buluta Bağla</strong>&apos;ya basıp e-posta hesabı aç.
                  </span>
                </div>
              )}

              {backupNotice && (
                <div
                  className={`text-[11px] font-semibold rounded-lg px-2.5 py-1.5 border ${
                    backupNotice.ok
                      ? 'text-emerald-300 bg-emerald-500/10 border-emerald-400/30'
                      : 'text-amber-200 bg-amber-500/12 border-amber-400/35'
                  }`}
                >
                  {backupNotice.text}
                </div>
              )}
            </div>
          </div>

          {/* Mobile App Install / APK Compatibility Info */}
          <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-white">Telefona Yükle (PWA / Offline)</div>
                <div className="text-[11px] text-slate-400 truncate">
                  Android & iPhone cihazlarda ana ekrana kur, internet yokken bile aç.
                </div>
              </div>
            </div>
            {canInstallPwa && onInstallPwa && (
              <button
                type="button"
                onClick={onInstallPwa}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0 touch-manipulation"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Yükle</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
