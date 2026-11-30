import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, LogIn, Sparkles, UserCheck, UserPlus, X } from 'lucide-react';
import {
  registerWithEmailPassword,
  signInAsGuest,
  signInWithEmailPassword,
} from '../firebase';
import { GameUser } from '../types/game';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: GameUser) => void;
  initialMode?: 'login' | 'register' | 'guest';
}

const LAST_AUTH_EMAIL_KEY = 'ucan_fil_last_email_v1';

export default function AuthModal({
  isOpen,
  onClose,
  onSuccess,
  initialMode = 'login',
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'guest'>(initialMode);
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(LAST_AUTH_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [guestName, setGuestName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg(null);
      try {
        const savedEmail = localStorage.getItem(LAST_AUTH_EMAIL_KEY);
        if (savedEmail && !email) {
          setEmail(savedEmail);
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [isOpen, initialMode, email]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      let loggedUser: GameUser;
      if (mode === 'login') {
        loggedUser = await signInWithEmailPassword({ email, password });
        try {
          localStorage.setItem(LAST_AUTH_EMAIL_KEY, email.trim().toLowerCase());
        } catch {
          // Ignore storage errors
        }
      } else if (mode === 'register') {
        if (password !== confirmPassword) {
          throw new Error('Şifreler birbiriyle eşleşmiyor.');
        }
        loggedUser = await registerWithEmailPassword({
          email,
          password,
          displayName,
        });
        try {
          localStorage.setItem(LAST_AUTH_EMAIL_KEY, email.trim().toLowerCase());
        } catch {
          // Ignore storage errors
        }
      } else {
        loggedUser = await signInAsGuest(guestName);
      }

      onSuccess?.(loggedUser);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'İşlem sırasında bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 flex items-end landscape:items-center justify-center landscape:p-3 overscroll-contain"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[480px] landscape:max-w-[min(94vw,520px)] max-h-[92dvh] bg-slate-900 border-t border-x landscape:border border-slate-700/80 rounded-t-3xl landscape:rounded-2xl shadow-2xl overflow-y-auto overscroll-contain"
      >
        <div className="shrink-0 pt-2 pb-0.5 flex justify-center bg-slate-800/40 landscape:hidden">
          <span className="w-10 h-1 rounded-full bg-slate-600" aria-hidden="true" />
        </div>
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-slate-800/40">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-white truncate">Savan Bulut Hesabı</h2>
            <p className="text-[11px] text-slate-400 truncate">
              PC ve telefonda aynı e-posta ile giriş yap; eşya ve fıstıkların otomatik eşitlensin
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0 touch-manipulation"
            aria-label="Giriş penceresini kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mode === 'login'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Giriş Yap</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mode === 'register'
                  ? 'bg-purple-500 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Kayıt Ol</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('guest');
                setErrorMsg(null);
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                mode === 'guest'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Misafir</span>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-3.5">
          {mode !== 'guest' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  E-posta Adresi
                </label>
                <input
                  type="email"
                  required
                  maxLength={120}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Oyuncu İsmi (Sıralamada Görünecek Ad)
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Örn: Savan Aslanı"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Şifre</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    maxLength={64}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="En az 4 karakter"
                    className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                    aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Şifre Tekrar
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={4}
                    maxLength={64}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Şifreni tekrar yaz"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-400"
                  />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Misafir Takma Adı
                </label>
                <input
                  type="text"
                  maxLength={30}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Misafir Fil"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>
              <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-400/35 text-xs text-amber-100 leading-relaxed">
                <strong>Dikkat:</strong> Misafir modda ilerleme sadece bu cihazdaki tarayıcıda tutulur;
                oyunu silince veya başka cihazdan (telefondan) açınca gelmez. Telefondan devam etmek
                için <strong>Kayıt Ol / Giriş Yap</strong> ile bağlan; mevcut eşyaların hesabına
                silinmeden aktarılır.
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/50 text-xs font-semibold text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className={`mt-1 w-full py-3 px-5 rounded-xl font-extrabold text-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60 ${
              mode === 'login'
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                : mode === 'register'
                  ? 'bg-purple-500 hover:bg-purple-400 text-white'
                  : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>
              {loading
                ? 'Bağlanıyor...'
                : mode === 'login'
                  ? 'Giriş Yap'
                  : mode === 'register'
                    ? 'Hesabı Oluştur ve Gir'
                    : 'Misafir Olarak Devam Et'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
