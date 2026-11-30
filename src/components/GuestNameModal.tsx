import React, { useEffect, useState } from 'react';
import { AlertTriangle, Cloud, Dices, Sparkles, UserCheck, X } from 'lucide-react';
import { signInAsGuest } from '../firebase';
import { GameUser } from '../types/game';
import { validateDisplayName } from '../utils/profanity';

interface GuestNameModalProps {
  isOpen: boolean;
  initialName?: string;
  canDismiss?: boolean;
  onClose: () => void;
  onSuccess: (user: GameUser) => void;
  onSwitchToAuth?: () => void;
}

const SAMPLE_FUN_NAMES = [
  'Savan Filcisi',
  'Uçan Hortum',
  'Gölge Fil',
  'Altın Fıstık',
  'Turbo Fil',
  'Kaptan Hortum',
];

export default function GuestNameModal({
  isOpen,
  initialName = '',
  canDismiss = true,
  onClose,
  onSuccess,
  onSwitchToAuth,
}: GuestNameModalProps) {
  const [nameInput, setNameInput] = useState(initialName);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNameInput(initialName && initialName !== 'Misafir Fil' ? initialName : '');
      setErrorMsg(null);
    }
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const trimmed = nameInput.trim();
  const liveValidation = trimmed
    ? validateDisplayName(trimmed, { allowReservedCreatorNames: false })
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = trimmed || 'Misafir Fil';
    const check = validateDisplayName(chosen, { allowReservedCreatorNames: false });
    if (!check.valid) {
      setErrorMsg(check.reason || 'Lütfen uygun bir takma ad gir.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);
    try {
      const guestUser = await signInAsGuest(chosen);
      onSuccess(guestUser);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'İsim kaydedilemedi.');
    } finally {
      setLoading(false);
    }
  };

  const pickRandomName = () => {
    const suffix = Math.floor(10 + Math.random() * 89);
    const base = SAMPLE_FUN_NAMES[Math.floor(Math.random() * SAMPLE_FUN_NAMES.length)];
    setNameInput(`${base} ${suffix}`);
    setErrorMsg(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={canDismiss ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[440px] max-h-[92dvh] bg-slate-900 border-t border-x landscape:border border-sky-400/50 rounded-t-3xl landscape:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-sky-500/10 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-sky-500/10">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-white truncate">
                Oyuncu İsmini Seç
              </h2>
              <p className="text-[11px] text-sky-200/80 truncate">
                Hesap açmadan sıralamada bu isimle görün!
              </p>
            </div>
          </div>
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3.5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Sıralamada Görünecek Takma Adın
              </label>
              <button
                type="button"
                onClick={pickRandomName}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-300 hover:text-sky-200 cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>Rastgele Öner</span>
              </button>
            </div>
            <input
              type="text"
              autoFocus
              maxLength={30}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Örn: Savan Kralı"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            {liveValidation && !liveValidation.valid && (
              <p className="mt-1 text-[11px] font-semibold text-rose-400">
                {liveValidation.reason}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_FUN_NAMES.slice(0, 4).map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setNameInput(sample);
                  setErrorMsg(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-400/40 flex items-start gap-2 text-[11px] text-amber-100 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <strong className="text-amber-300">Dikkat:</strong> Misafir hesap sadece bu cihazda
              kalır. Oyunu silince veya telefondan açınca eşyaların gelmez! Eşyalarının her
              cihazda kalması için <strong>Bulut Hesabı (E-posta)</strong> aç.
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs font-semibold text-rose-200">
              {errorMsg}
            </div>
          )}

          {onSwitchToAuth && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onSwitchToAuth();
              }}
              className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              <Cloud className="w-4 h-4 shrink-0" />
              <span>E-posta ile Giriş Yap / Kayıt Ol (Bulut Kayıt)</span>
            </button>
          )}

          <button
            type="submit"
            disabled={loading || Boolean(liveValidation && !liveValidation.valid)}
            className="w-full min-h-[44px] py-2.5 px-5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-sky-200 font-bold text-xs sm:text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <UserCheck className="w-4 h-4" />
            <span>{loading ? 'Kaydediliyor...' : 'Yalnızca Bu Cihazda Misafir Oyna'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
