import { initializeApp } from 'firebase/app';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  BannedIpRecord,
  BannedUidRecord,
  BattlePassServerSeason,
  BattlePassState,
  BodyType,
  CrateInventoryState,
  CrateTier,
  DailyArenaState,
  DailyLoginState,
  Difficulty,
  EquippedCosmetics,
  FriendRecord,
  GameMode,
  GameUser,
  LeaderboardEntry,
  LeveledLeaderboardEntry,
  PlayerGiftRecord,
  ProfileCustomizationState,
  SavedCharacterPreset,
  SeasonLeagueState,
  SecretQuestProgressState,
  TrophyRoadState,
  UpgradesState,
  WinStreakState,
} from './types/game';
import { sanitizeSeasonLeagueState } from './data/seasonLeagues';
import { sanitizeWinStreakState } from './data/winStreak';
import { sanitizeTrophyRoadState } from './data/trophyRoad';
import { sanitizeDailyArenaState } from './data/dailyArena';
import {
  BATTLE_PASS_PREMIUM_COST,
  BATTLE_PASS_SEASON_DAYS,
  createDefaultServerSeason,
  createInitialBattlePassState,
  getSeasonTheme,
} from './data/battlePass';
import {
  DEFAULT_PROFILE_CUSTOMIZATION,
  DEFAULT_UNLOCKED_PROFILE_IDS,
} from './data/profileCustomization';
import { sanitizeSecretQuestState } from './data/secretQuests';
import { sanitizeDailyLoginState } from './data/dailyLogin';
import {
  isReservedCreatorName,
  sanitizeFallbackName,
  validateDisplayName,
} from './utils/profanity';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const WEEKLY_RENAME_MS = 7 * 24 * 60 * 60 * 1000;
export const RENAME_PEANUT_COST = 10;

const SESSION_STORAGE_KEY = 'ucan_fil_auth_session_v2';
const GUEST_UID_STORAGE_KEY = 'ucan_fil_guest_uid_v1';
const CREATOR_UID = 'acct_kyrmaniacraft';
const CREATOR_EMAIL_HASH =
  '99540054bc7aaaa1463ccce568db96d7aea396900d6e00253cce6bf0b4f5fd7b';
const CREATOR_DEFAULT_DISPLAY_NAME = 'ObezFil';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let currentSessionUser: GameUser | null = loadStoredSession();
const authListeners = new Set<(user: GameUser | null) => void>();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentSessionUser?.uid ?? null,
      email: null,
      emailVerified: currentSessionUser ? !currentSessionUser.isGuest : false,
      isAnonymous: currentSessionUser?.isGuest ?? true,
      tenantId: null,
      providerInfo: currentSessionUser
        ? [
            {
              providerId: currentSessionUser.isGuest ? 'guest' : 'firestore-email-password',
              email: null,
            },
          ]
        : [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

function computeSessionSig(user: GameUser): string {
  const payload = `${user.uid}|${user.accountId}|${user.displayName}|${user.isGuest}|${user.isCreator}`;
  let h = 2166136261;
  const salted = `ucan_fil_session_v2:${payload}`;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function loadStoredSession(): GameUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.accountId !== 'string') {
      return null;
    }
    const candidate: GameUser = {
      uid: parsed.uid,
      accountId: parsed.accountId,
      displayName: String(parsed.displayName || 'Oyuncu'),
      isGuest: Boolean(parsed.isGuest),
      isCreator: Boolean(parsed.isCreator && parsed.uid === CREATOR_UID && !parsed.isGuest),
    };
    if (parsed.sig !== computeSessionSig(candidate)) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

function persistSession(user: GameUser | null) {
  const prev = currentSessionUser;
  const unchanged =
    prev === user ||
    (prev !== null &&
      user !== null &&
      prev.uid === user.uid &&
      prev.accountId === user.accountId &&
      prev.displayName === user.displayName &&
      prev.isGuest === user.isGuest &&
      prev.isCreator === user.isCreator);
  currentSessionUser = user;
  if (typeof window !== 'undefined') {
    try {
      if (!user) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        const sig = computeSessionSig(user);
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...user, sig }));
      }
    } catch {
      // Ignore storage errors
    }
  }
  if (!unchanged) {
    authListeners.forEach((cb) => cb(user));
  }
}

function generateSaltHex(bytes = 16): string {
  const buf = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < bytes; i++) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function sha256FallbackHex(str: string): string {
  const bytes = new TextEncoder().encode(str);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((x) => x.toString(16).padStart(8, '0'))
    .join('');
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback for non-secure contexts
    }
  }
  return sha256FallbackHex(input);
}

function validateEmail(raw: string): { valid: boolean; cleanEmail: string; reason?: string } {
  const cleanEmail = raw.trim().toLowerCase();
  if (cleanEmail.length < 5 || cleanEmail.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return {
      valid: false,
      cleanEmail,
      reason: 'Lütfen geçerli bir e-posta adresi gir (örnek: adin@gmail.com).',
    };
  }
  return { valid: true, cleanEmail };
}

export function getCurrentUser(): GameUser | null {
  return currentSessionUser;
}

export function isUserCreator(user: GameUser | null): boolean {
  if (!user || user.isGuest) return false;
  return Boolean(user.isCreator && user.uid === CREATOR_UID);
}

export async function registerWithEmailPassword(params: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<GameUser> {
  const eCheck = validateEmail(params.email);
  if (!eCheck.valid) {
    throw new Error(eCheck.reason || 'Geçersiz e-posta adresi.');
  }
  if (params.password.length < 4 || params.password.length > 64) {
    throw new Error('Şifre en az 4 karakter olmalıdır.');
  }

  const accountId = await sha256Hex(eCheck.cleanEmail);
  const isCreator = accountId === CREATOR_EMAIL_HASH;

  const fallbackLocalPart = eCheck.cleanEmail
    .split('@')[0]
    .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ _-]/g, '')
    .slice(0, 24);
  const defaultName = isCreator
    ? CREATOR_DEFAULT_DISPLAY_NAME
    : fallbackLocalPart.length >= 2
      ? fallbackLocalPart
      : 'Savan Filcisi';
  const desiredDisplay = (params.displayName || '').trim() || defaultName;

  const dCheck = validateDisplayName(desiredDisplay, { allowReservedCreatorNames: isCreator });
  if (!dCheck.valid) {
    throw new Error(dCheck.reason || 'Görünen ad uygun değil.');
  }
  const safeDisplayName = sanitizeFallbackName(desiredDisplay, {
    allowReservedCreatorNames: isCreator,
  });

  const path = `accounts/${accountId}`;
  try {
    const ref = doc(db, 'accounts', accountId);
    const existingSnap = await getDoc(ref);

    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      // Gracefully sign in if account was created earlier before code removal and password matches
      const candidateHash = await sha256Hex(`${String(existingData.salt || '')}:${params.password}`);
      if (existingData.emailVerified === false && candidateHash === String(existingData.passwordHash || '')) {
        const uid = isCreator ? CREATOR_UID : String(existingData.uid || `acct_${accountId}`);
        const user: GameUser = {
          uid,
          accountId,
          displayName: String(existingData.displayName || safeDisplayName),
          isGuest: false,
          isCreator,
        };
        persistSession(user);
        return user;
      }
      throw new Error('Bu e-posta adresiyle zaten bir hesap var. Giriş Yap sekmesini dene.');
    }

    const salt = generateSaltHex(16);
    const passwordHash = await sha256Hex(`${salt}:${params.password}`);
    const uid = isCreator ? CREATOR_UID : `acct_${accountId}`;

    await setDoc(ref, {
      uid,
      accountId,
      displayName: safeDisplayName,
      salt,
      passwordHash,
      isCreator,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const user: GameUser = {
      uid,
      accountId,
      displayName: safeDisplayName,
      isGuest: false,
      isCreator,
    };
    persistSession(user);
    return user;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('zaten bir hesap') || error.message.includes('uygun'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export async function signInWithEmailPassword(params: {
  email: string;
  password: string;
}): Promise<GameUser> {
  const eCheck = validateEmail(params.email);
  if (!eCheck.valid) {
    throw new Error(eCheck.reason || 'Geçersiz e-posta adresi.');
  }
  if (!params.password) {
    throw new Error('Lütfen şifreni gir.');
  }

  const accountId = await sha256Hex(eCheck.cleanEmail);
  const path = `accounts/${accountId}`;
  try {
    const snap = await getDoc(doc(db, 'accounts', accountId));
    if (!snap.exists()) {
      throw new Error('Bu e-posta ile kayıtlı hesap bulunamadı. Önce Kayıt Ol sekmesinden hesap oluştur.');
    }
    const data = snap.data();
    const candidateHash = await sha256Hex(`${String(data.salt || '')}:${params.password}`);
    if (candidateHash !== String(data.passwordHash || '')) {
      throw new Error('Şifre hatalı. Lütfen kontrol edip tekrar dene.');
    }

    const isCreator = Boolean(data.isCreator && accountId === CREATOR_EMAIL_HASH);
    const uid = isCreator ? CREATOR_UID : String(data.uid || `acct_${accountId}`);
    const displayName = String(data.displayName || (isCreator ? CREATOR_DEFAULT_DISPLAY_NAME : 'Oyuncu'));

    const user: GameUser = {
      uid,
      accountId,
      displayName,
      isGuest: false,
      isCreator,
    };
    persistSession(user);
    return user;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('bulunamadı') || error.message.includes('Şifre hatalı'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, path);
    throw error;
  }
}

export async function signInAsGuest(guestName?: string): Promise<GameUser> {
  const cleanName = (guestName || '').trim() || 'Misafir Fil';
  const check = validateDisplayName(cleanName, { allowReservedCreatorNames: false });
  if (!check.valid) {
    throw new Error(check.reason || 'Uygunsuz takma ad.');
  }
  const safeName = sanitizeFallbackName(cleanName, { allowReservedCreatorNames: false });

  let guestUid = '';
  if (typeof window !== 'undefined') {
    try {
      guestUid = localStorage.getItem(GUEST_UID_STORAGE_KEY) || '';
      if (!/^guest_[a-z0-9]{6,20}$/.test(guestUid)) {
        guestUid = `guest_${generateSaltHex(6)}`;
        localStorage.setItem(GUEST_UID_STORAGE_KEY, guestUid);
      }
    } catch {
      guestUid = `guest_${generateSaltHex(6)}`;
    }
  } else {
    guestUid = `guest_${generateSaltHex(6)}`;
  }

  const user: GameUser = {
    uid: guestUid,
    accountId: guestUid,
    displayName: safeName,
    isGuest: true,
    isCreator: false,
  };
  persistSession(user);
  return user;
}

export async function signOutUser(): Promise<void> {
  persistSession(null);
}

export function subscribeAuthState(callback: (user: GameUser | null) => void): () => void {
  authListeners.add(callback);

  // Re-verify persisted registered session against Firestore cleanly
  const snapshotUser = currentSessionUser;
  if (snapshotUser && !snapshotUser.isGuest) {
    getDoc(doc(db, 'accounts', snapshotUser.accountId))
      .then((snap) => {
        if (!snap.exists()) {
          persistSession(null);
          return;
        }
        const data = snap.data();
        const isCreator = Boolean(
          data.isCreator && snapshotUser.accountId === CREATOR_EMAIL_HASH
        );
        const verifiedUser: GameUser = {
          uid: isCreator ? CREATOR_UID : String(data.uid || `acct_${snapshotUser.accountId}`),
          accountId: snapshotUser.accountId,
          displayName: String(data.displayName || snapshotUser.displayName),
          isGuest: false,
          isCreator,
        };
        currentSessionUser = verifiedUser;
        if (typeof window !== 'undefined') {
          try {
            const sig = computeSessionSig(verifiedUser);
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...verifiedUser, sig }));
          } catch {
            // Ignore storage errors
          }
        }
        callback(verifiedUser);
      })
      .catch(() => {
        callback(snapshotUser);
      });
  } else {
    Promise.resolve().then(() => callback(snapshotUser));
  }

  return () => {
    authListeners.delete(callback);
  };
}

async function fetchWithTimeout(url: string, timeoutMs = 1500): Promise<Response> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export async function fetchClientIp(): Promise<{ ipRaw: string; ipKey: string }> {
  try {
    const res = await fetchWithTimeout('/api/client-ip', 1500);
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data?.ipRaw && data?.ipKey) {
          return { ipRaw: String(data.ipRaw), ipKey: String(data.ipKey) };
        }
      }
    }
  } catch {
    // Fallback when running on static hosting (e.g. Netlify / GitHub Pages)
  }

  try {
    const res = await fetchWithTimeout('https://api64.ipify.org?format=json', 1500);
    if (res.ok) {
      const data = await res.json();
      const raw = typeof data?.ip === 'string' ? data.ip.trim().slice(0, 64) : '';
      if (raw) {
        const ipKey = raw.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 64) || 'unknown_ip';
        return { ipRaw: raw, ipKey };
      }
    }
  } catch {
    // Fallback if offline or blocked
  }

  return { ipRaw: 'unknown', ipKey: 'unknown_ip' };
}

export async function saveUserPrivateIp(uid: string, ipKey: string, ipRaw: string): Promise<void> {
  const path = `user_ips/${uid}`;
  try {
    await setDoc(doc(db, 'user_ips', uid), {
      uid,
      ipKey: ipKey.slice(0, 64),
      ipRaw: ipRaw.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkIfBanned(
  ipKey: string,
  uid?: string
): Promise<{ banned: boolean; reason?: string }> {
  try {
    if (ipKey) {
      const ipSnap = await getDoc(doc(db, 'banned_ips', ipKey));
      if (ipSnap.exists()) {
        return {
          banned: true,
          reason: String(ipSnap.data().reason || 'IP adresin oyunun yapımcısı tarafından yasaklandı.'),
        };
      }
    }
    if (uid) {
      const uidSnap = await getDoc(doc(db, 'banned_uids', uid));
      if (uidSnap.exists()) {
        return {
          banned: true,
          reason: String(uidSnap.data().reason || 'Hesabın oyunun yapımcısı tarafından yasaklandı.'),
        };
      }
    }
  } catch {
    // Allow access on transient check error rather than false banning
  }
  return { banned: false };
}

export interface CloudUserProgress {
  peanutBank: number;
  bodyType: BodyType;
  unlockedIds: string[];
  equipped: EquippedCosmetics;
  upgrades: UpgradesState;
  dailyQuestsDate?: string;
  dailyQuestsProgress?: Record<string, number>;
  dailyQuestsClaimed?: string[];
  preferredDifficulty?: Difficulty;
  preferredGameMode?: GameMode;
  unlockedLevel?: number;
  completedLevels?: number;
  bestLevelScore?: number;
  bestEasy?: number;
  bestClassic?: number;
  bestTurbo?: number;
  unlockedNameColors?: string[];
  equippedNameColor?: string;
  leveledBodyType?: BodyType;
  leveledEquipped?: EquippedCosmetics;
  leveledEquippedNameColor?: string;
  unlockedAchievements?: string[];
  bestLeveledCleanFlightSec?: number;
  crateInventory?: CrateInventoryState;
  savedCharacters?: SavedCharacterPreset[];
  playerXp?: number;
  totalGamesPlayed?: number;
  totalPipesPassed?: number;
  totalBossesDefeated?: number;
  claimedPlayerLevelRewards?: number[];
  profileCustomization?: ProfileCustomizationState;
  unlockedProfileIds?: string[];
  battlePass?: BattlePassState;
  friends?: FriendRecord[];
  secretQuests?: SecretQuestProgressState;
  dailyLogin?: DailyLoginState;
  seasonLeague?: SeasonLeagueState;
  winStreak?: WinStreakState;
  trophyRoad?: TrophyRoadState;
  dailyArena?: DailyArenaState;
  dynamicWeatherEnabled?: boolean;
  updatedAtMs?: number;
}

function sanitizeProfileCustomization(raw: unknown): ProfileCustomizationState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    frameId: String(r.frameId || DEFAULT_PROFILE_CUSTOMIZATION.frameId).slice(0, 40),
    bgId: String(r.bgId || DEFAULT_PROFILE_CUSTOMIZATION.bgId).slice(0, 40),
    badgeId: String(r.badgeId || DEFAULT_PROFILE_CUSTOMIZATION.badgeId).slice(0, 40),
    titleId: String(r.titleId || DEFAULT_PROFILE_CUSTOMIZATION.titleId).slice(0, 40),
    nameEffectId: String(r.nameEffectId || DEFAULT_PROFILE_CUSTOMIZATION.nameEffectId).slice(0, 40),
    scoreEffectId: String(r.scoreEffectId || DEFAULT_PROFILE_CUSTOMIZATION.scoreEffectId).slice(0, 40),
    entryAnimId: String(r.entryAnimId || DEFAULT_PROFILE_CUSTOMIZATION.entryAnimId).slice(0, 40),
    winAnimId: String(r.winAnimId || DEFAULT_PROFILE_CUSTOMIZATION.winAnimId).slice(0, 40),
  };
}

function sanitizeBattlePassState(raw: unknown): BattlePassState {
  if (!raw || typeof raw !== 'object') return createInitialBattlePassState(1);
  const r = raw as Record<string, unknown>;
  const def = createInitialBattlePassState(Math.max(1, Math.floor(Number(r.seasonNumber) || 1)));
  const qProg: Record<string, number> = {};
  if (r.questProgress && typeof r.questProgress === 'object') {
    Object.entries(r.questProgress as Record<string, unknown>)
      .slice(0, 60)
      .forEach(([k, v]) => {
        qProg[String(k).slice(0, 40)] = Math.max(0, Math.min(999999, Math.floor(Number(v) || 0)));
      });
  }
  return {
    seasonId: String(r.seasonId || def.seasonId).slice(0, 40),
    seasonNumber: Math.max(1, Math.min(999, Math.floor(Number(r.seasonNumber) || 1))),
    passXp: Math.max(0, Math.min(9999999, Math.floor(Number(r.passXp) || 0))),
    isPremium: Boolean(r.isPremium),
    claimedFreeLevels: Array.isArray(r.claimedFreeLevels)
      ? Array.from(new Set(r.claimedFreeLevels.map((n) => Math.floor(Number(n) || 0)).filter((n) => n >= 1 && n <= 50))).slice(0, 50)
      : [],
    claimedPremiumLevels: Array.isArray(r.claimedPremiumLevels)
      ? Array.from(new Set(r.claimedPremiumLevels.map((n) => Math.floor(Number(n) || 0)).filter((n) => n >= 1 && n <= 50))).slice(0, 50)
      : [],
    dailyKey: String(r.dailyKey || def.dailyKey).slice(0, 20),
    weeklyKey: String(r.weeklyKey || def.weeklyKey).slice(0, 20),
    questProgress: qProg,
    questClaimedIds: Array.isArray(r.questClaimedIds)
      ? Array.from(new Set(r.questClaimedIds.map((x) => String(x).slice(0, 40)))).slice(0, 60)
      : [],
    claimHistory: Array.isArray(r.claimHistory)
      ? (r.claimHistory as unknown[]).slice(0, 120).map((item, idx) => {
          const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          const seasonNum = Math.max(1, Math.floor(Number(rec.seasonNumber) || 1));
          const lvl = Math.max(1, Math.min(50, Math.floor(Number(rec.level) || 1)));
          const trk = rec.track === 'premium' ? 'premium' : 'free';
          return {
            id: String(rec.id || `bp_${seasonNum}_${trk}_${lvl}_${idx}`).slice(0, 60),
            seasonId: String(rec.seasonId || `season_${seasonNum}`).slice(0, 40),
            seasonNumber: seasonNum,
            level: lvl,
            track: trk,
            label: String(rec.label || '').slice(0, 60),
            claimedAtMs: Math.max(0, Math.floor(Number(rec.claimedAtMs) || 0)),
          };
        })
      : [],
    archives: Array.isArray(r.archives)
      ? (r.archives as unknown[]).slice(0, 24).map((item) => {
          const arc = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
          return {
            seasonId: String(arc.seasonId || 'season_1').slice(0, 40),
            seasonNumber: Math.max(1, Math.floor(Number(arc.seasonNumber) || 1)),
            seasonName: String(arc.seasonName || 'Sezon').slice(0, 60),
            themeColor: String(arc.themeColor || '#F59E0B').slice(0, 20),
            endedAtMs: Math.max(0, Math.floor(Number(arc.endedAtMs) || 0)),
            passXp: Math.max(0, Math.floor(Number(arc.passXp) || 0)),
            reachedLevel: Math.max(1, Math.min(50, Math.floor(Number(arc.reachedLevel) || 1))),
            isPremium: Boolean(arc.isPremium),
            claimedFreeLevels: Array.isArray(arc.claimedFreeLevels)
              ? arc.claimedFreeLevels.map((n) => Math.floor(Number(n) || 0)).slice(0, 50)
              : [],
            claimedPremiumLevels: Array.isArray(arc.claimedPremiumLevels)
              ? arc.claimedPremiumLevels.map((n) => Math.floor(Number(n) || 0)).slice(0, 50)
              : [],
          };
        })
      : [],
  };
}

function parseCloudUserProgressDoc(data: Record<string, unknown>): CloudUserProgress {
  const rawProgress: Record<string, number> = {};
  if (data.dailyQuestsProgress && typeof data.dailyQuestsProgress === 'object') {
    Object.entries(data.dailyQuestsProgress as Record<string, unknown>)
      .slice(0, 10)
      .forEach(([k, v]) => {
        rawProgress[k.slice(0, 40)] = Math.max(0, Math.floor(Number(v) || 0));
      });
  }
  const updatedAtMs =
    data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : undefined;
  const crateRaw = (
    data.crateInventory && typeof data.crateInventory === 'object' ? data.crateInventory : {}
  ) as Record<string, unknown>;
  return {
    peanutBank: Number(data.peanutBank) || 0,
    bodyType:
      data.bodyType === 'slim' || data.bodyType === 'chubby' ? data.bodyType : 'normal',
    unlockedIds: Array.isArray(data.unlockedIds) ? (data.unlockedIds as string[]) : [],
    equipped: {
      hat: String(data.equippedHat || 'hat_none'),
      glasses: String(data.equippedGlasses || 'glasses_none'),
      skin: String(data.equippedSkin || 'skin_classic'),
      trail: String(data.equippedTrail || 'trail_none'),
      suit: String(data.equippedSuit || 'suit_none'),
      pet: String(data.equippedPet || 'pet_none'),
    },
    upgrades: {
      magnetLevel: Number(data.magnetLevel) || 0,
      doublePeanutLevel: Number(data.doublePeanutLevel) || 0,
      shieldCount: Number(data.shieldCount) || 0,
    },
    dailyQuestsDate:
      typeof data.dailyQuestsDate === 'string' ? data.dailyQuestsDate.slice(0, 12) : undefined,
    dailyQuestsProgress: rawProgress,
    dailyQuestsClaimed: Array.isArray(data.dailyQuestsClaimed)
      ? data.dailyQuestsClaimed.slice(0, 3).map((x) => String(x).slice(0, 40))
      : [],
    preferredDifficulty:
      data.preferredDifficulty === 'easy' || data.preferredDifficulty === 'turbo'
        ? data.preferredDifficulty
        : 'classic',
    preferredGameMode:
      data.preferredGameMode === 'leveled' || data.preferredGameMode === 'league'
        ? data.preferredGameMode
        : 'classic',
    unlockedLevel: Math.max(1, Math.min(9999, Math.floor(Number(data.unlockedLevel) || 1))),
    completedLevels: Math.max(0, Math.min(9999, Math.floor(Number(data.completedLevels) || 0))),
    bestLevelScore: Math.max(0, Math.min(999999, Math.floor(Number(data.bestLevelScore) || 0))),
    bestEasy: Math.max(0, Math.min(999999, Math.floor(Number(data.bestEasy) || 0))),
    bestClassic: Math.max(0, Math.min(999999, Math.floor(Number(data.bestClassic) || 0))),
    bestTurbo: Math.max(0, Math.min(999999, Math.floor(Number(data.bestTurbo) || 0))),
    unlockedNameColors: Array.isArray(data.unlockedNameColors)
      ? data.unlockedNameColors.slice(0, 200).map((x) => String(x).slice(0, 40))
      : ['name_default'],
    equippedNameColor:
      typeof data.equippedNameColor === 'string'
        ? data.equippedNameColor.slice(0, 40)
        : 'name_default',
    leveledBodyType:
      data.leveledBodyType === 'slim' || data.leveledBodyType === 'chubby'
        ? data.leveledBodyType
        : data.bodyType === 'slim' || data.bodyType === 'chubby'
          ? data.bodyType
          : 'normal',
    leveledEquipped: {
      hat: String(data.leveledEquippedHat || data.equippedHat || 'hat_none').slice(0, 40),
      glasses: String(data.leveledEquippedGlasses || data.equippedGlasses || 'glasses_none').slice(0, 40),
      skin: String(data.leveledEquippedSkin || data.equippedSkin || 'skin_classic').slice(0, 40),
      trail: String(data.leveledEquippedTrail || data.equippedTrail || 'trail_none').slice(0, 40),
      suit: String(data.leveledEquippedSuit || 'suit_none').slice(0, 40),
      pet: String(data.leveledEquippedPet || data.equippedPet || 'pet_none').slice(0, 40),
    },
    leveledEquippedNameColor:
      typeof data.leveledEquippedNameColor === 'string'
        ? data.leveledEquippedNameColor.slice(0, 40)
        : typeof data.equippedNameColor === 'string'
          ? data.equippedNameColor.slice(0, 40)
          : 'name_default',
    unlockedAchievements: Array.isArray(data.unlockedAchievements)
      ? data.unlockedAchievements.slice(0, 120).map((x) => String(x).slice(0, 40))
      : [],
    bestLeveledCleanFlightSec: Math.max(
      0,
      Math.min(999999, Math.floor(Number(data.bestLeveledCleanFlightSec) || 0))
    ),
    crateInventory: {
      standard: Math.max(0, Math.min(9999, Math.floor(Number(crateRaw.standard) || 0))),
      epic: Math.max(0, Math.min(9999, Math.floor(Number(crateRaw.epic) || 0))),
      mythic: Math.max(0, Math.min(9999, Math.floor(Number(crateRaw.mythic) || 0))),
      outfit: Math.max(0, Math.min(9999, Math.floor(Number(crateRaw.outfit) || 0))),
      leveled_outfit: Math.max(
        0,
        Math.min(9999, Math.floor(Number(crateRaw.leveled_outfit) || 0))
      ),
      special: Math.max(
        0,
        Math.min(9999, Math.floor(Number(crateRaw.special) || 0))
      ),
      toon_chaos: Math.max(
        0,
        Math.min(9999, Math.floor(Number(crateRaw.toon_chaos) || 0))
      ),
      toon_pet: Math.max(
        0,
        Math.min(9999, Math.floor(Number(crateRaw.toon_pet) || 0))
      ),
      toon_costume: Math.max(
        0,
        Math.min(9999, Math.floor(Number(crateRaw.toon_costume) || 0))
      ),
    },
    savedCharacters: Array.isArray(data.savedCharacters)
      ? (data.savedCharacters as unknown[]).slice(0, 12).map((raw, idx) => {
          const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          const eq = (r.equipped && typeof r.equipped === 'object' ? r.equipped : {}) as Record<string, unknown>;
          return {
            id: String(r.id || `preset_${idx}`).slice(0, 48),
            name: String(r.name || `Kombin #${idx + 1}`).slice(0, 24),
            bodyType: r.bodyType === 'slim' || r.bodyType === 'chubby' ? r.bodyType : 'normal',
            equipped: {
              hat: String(eq.hat || 'hat_none').slice(0, 40),
              glasses: String(eq.glasses || 'glasses_none').slice(0, 40),
              skin: String(eq.skin || 'skin_classic').slice(0, 40),
              trail: String(eq.trail || 'trail_none').slice(0, 40),
              suit: String(eq.suit || 'suit_none').slice(0, 40),
              pet: String(eq.pet || 'pet_none').slice(0, 40),
            },
            nameColorId: String(r.nameColorId || 'name_default').slice(0, 40),
            savedAtMs: Math.max(0, Math.floor(Number(r.savedAtMs) || Date.now())),
          };
        })
      : [],
    playerXp: Math.max(0, Math.min(9999999, Math.floor(Number(data.playerXp) || 0))),
    totalGamesPlayed: Math.max(0, Math.min(999999, Math.floor(Number(data.totalGamesPlayed) || 0))),
    totalPipesPassed: Math.max(0, Math.min(9999999, Math.floor(Number(data.totalPipesPassed) || 0))),
    totalBossesDefeated: Math.max(0, Math.min(999999, Math.floor(Number(data.totalBossesDefeated) || 0))),
    claimedPlayerLevelRewards: Array.isArray(data.claimedPlayerLevelRewards)
      ? Array.from(new Set(data.claimedPlayerLevelRewards.map((n) => Math.floor(Number(n) || 0)).filter((n) => n >= 1))).slice(0, 50)
      : [],
    profileCustomization: sanitizeProfileCustomization(data.profileCustomization),
    unlockedProfileIds: Array.isArray(data.unlockedProfileIds)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_PROFILE_IDS, ...data.unlockedProfileIds.map((x) => String(x).slice(0, 40))])).slice(0, 500)
      : [...DEFAULT_UNLOCKED_PROFILE_IDS],
    battlePass: sanitizeBattlePassState(data.battlePass),
    friends: Array.isArray(data.friends)
      ? (data.friends as unknown[]).slice(0, 50).map((raw) => {
          const f = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
          return {
            uid: String(f.uid || '').slice(0, 128),
            displayName: String(f.displayName || 'Oyuncu').slice(0, 30),
            addedAtMs: Math.max(0, Math.floor(Number(f.addedAtMs) || Date.now())),
          };
        }).filter((f) => f.uid.length > 0)
      : [],
    secretQuests: sanitizeSecretQuestState(data.secretQuests),
    dailyLogin: sanitizeDailyLoginState(data.dailyLogin),
    seasonLeague: sanitizeSeasonLeagueState(data.seasonLeague, sanitizeBattlePassState(data.battlePass).seasonNumber),
    winStreak: sanitizeWinStreakState(data.winStreak),
    trophyRoad: sanitizeTrophyRoadState(data.trophyRoad),
    dailyArena: sanitizeDailyArenaState(data.dailyArena),
    dynamicWeatherEnabled: data.dynamicWeatherEnabled !== false,
    updatedAtMs,
  };
}

export async function fetchCloudUserProgress(uid: string): Promise<CloudUserProgress | null> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDocFromServer(ref).catch(() => getDoc(ref));
    if (!snap.exists()) return null;
    return parseCloudUserProgressDoc(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export function subscribeCloudUserProgress(
  uid: string,
  onData: (progress: CloudUserProgress | null) => void,
  onError?: (err: Error) => void
): () => void {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      // Ignore local pending write echoes from the same client
      if (snap.metadata.hasPendingWrites) return;
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(parseCloudUserProgressDoc(snap.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

interface PendingCloudSaveEntry {
  progress: CloudUserProgress;
  waiters: Array<{ resolve: () => void; reject: (err: unknown) => void }>;
}

const cloudSaveInFlight = new Set<string>();
const pendingCloudSaves = new Map<string, PendingCloudSaveEntry>();

async function writeCloudUserProgressDoc(uid: string, progress: CloudUserProgress): Promise<void> {
  const path = `users/${uid}`;
  const trimmedIds = Array.from(
    new Set(
      (progress.unlockedIds || [])
        .map((id) => String(id || '').trim().slice(0, 40))
        .filter((id) => id.length > 0)
    )
  ).slice(0, 1000);
  const safeProgress: Record<string, number> = {};
  if (progress.dailyQuestsProgress) {
    Object.entries(progress.dailyQuestsProgress)
      .slice(0, 10)
      .forEach(([k, v]) => {
        safeProgress[k.slice(0, 40)] = Math.max(0, Math.min(99999, Math.floor(Number(v) || 0)));
      });
  }
  const safeClaimed = (progress.dailyQuestsClaimed || [])
    .slice(0, 3)
    .map((id) => String(id).slice(0, 40));
  const safeNameColors = Array.from(
    new Set([
      'name_default',
      ...(progress.unlockedNameColors || []).map((id) => String(id).slice(0, 40)),
    ])
  ).slice(0, 200);
  const safeEquippedNameColor = (progress.equippedNameColor || 'name_default').slice(0, 40);
  const safeLeveledEquipped = progress.leveledEquipped || progress.equipped;
  const safeLeveledNameColor = (
    progress.leveledEquippedNameColor ||
    safeEquippedNameColor ||
    'name_default'
  ).slice(0, 40);
  const safeUnlockedAchievements = Array.from(
    new Set((progress.unlockedAchievements || []).map((id) => String(id).slice(0, 40)))
  ).slice(0, 120);

  const safeNum = (val: unknown, min: number, max: number) => {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, Math.floor(n)));
  };

  const safeProfileCustom = sanitizeProfileCustomization(progress.profileCustomization);
  const safeUnlockedProfileIds = Array.from(
    new Set([
      ...DEFAULT_UNLOCKED_PROFILE_IDS,
      ...(progress.unlockedProfileIds || []).map((id) => String(id).slice(0, 40)),
    ])
  ).slice(0, 500);
  const safeBattlePass = sanitizeBattlePassState(progress.battlePass);
  const safeFriends = (progress.friends || [])
    .slice(0, 50)
    .filter((f) => f && f.uid)
    .map((f) => ({
      uid: String(f.uid).slice(0, 128),
      displayName: String(f.displayName || 'Oyuncu').slice(0, 30),
      addedAtMs: safeNum(f.addedAtMs || Date.now(), 0, 9999999999999),
    }));

  const safeSecretQuests = sanitizeSecretQuestState(progress.secretQuests);
  const safeDailyLogin = sanitizeDailyLoginState(progress.dailyLogin);
  const safeSeasonLeague = sanitizeSeasonLeagueState(progress.seasonLeague, safeBattlePass.seasonNumber);
  const safeWinStreak = sanitizeWinStreakState(progress.winStreak);
  const safeTrophyRoad = sanitizeTrophyRoadState(progress.trophyRoad);
  const safeDailyArena = sanitizeDailyArenaState(progress.dailyArena);

  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      peanutBank: safeNum(progress.peanutBank, 0, 9999999),
      bodyType:
        progress.bodyType === 'slim' || progress.bodyType === 'chubby' ? progress.bodyType : 'normal',
      unlockedIds: trimmedIds.length > 0 ? trimmedIds : ['hat_none'],
      equippedHat: String(progress.equipped?.hat || 'hat_none').slice(0, 40),
      equippedGlasses: String(progress.equipped?.glasses || 'glasses_none').slice(0, 40),
      equippedSkin: String(progress.equipped?.skin || 'skin_classic').slice(0, 40),
      equippedTrail: String(progress.equipped?.trail || 'trail_none').slice(0, 40),
      equippedSuit: String(progress.equipped?.suit || 'suit_none').slice(0, 40),
      equippedPet: String(progress.equipped?.pet || 'pet_none').slice(0, 40),
      magnetLevel: safeNum(progress.upgrades?.magnetLevel, 0, 5),
      doublePeanutLevel: safeNum(progress.upgrades?.doublePeanutLevel, 0, 5),
      shieldCount: safeNum(progress.upgrades?.shieldCount, 0, 99),
      ...(progress.dailyQuestsDate
        ? { dailyQuestsDate: progress.dailyQuestsDate.slice(0, 12) }
        : {}),
      dailyQuestsProgress: safeProgress,
      dailyQuestsClaimed: safeClaimed,
      ...(progress.preferredDifficulty
        ? { preferredDifficulty: progress.preferredDifficulty }
        : {}),
      ...(progress.preferredGameMode
        ? { preferredGameMode: progress.preferredGameMode }
        : {}),
      unlockedLevel: safeNum(progress.unlockedLevel ?? 1, 1, 9999),
      completedLevels: safeNum(progress.completedLevels ?? 0, 0, 9999),
      bestLevelScore: safeNum(progress.bestLevelScore ?? 0, 0, 999999),
      bestEasy: safeNum(progress.bestEasy ?? 0, 0, 999999),
      bestClassic: safeNum(progress.bestClassic ?? 0, 0, 999999),
      bestTurbo: safeNum(progress.bestTurbo ?? 0, 0, 999999),
      unlockedNameColors: safeNameColors,
      equippedNameColor: safeEquippedNameColor,
      leveledBodyType:
        progress.leveledBodyType === 'slim' || progress.leveledBodyType === 'chubby'
          ? progress.leveledBodyType
          : progress.bodyType === 'slim' || progress.bodyType === 'chubby'
            ? progress.bodyType
            : 'normal',
      leveledEquippedHat: String(safeLeveledEquipped.hat || 'hat_none').slice(0, 40),
      leveledEquippedGlasses: String(safeLeveledEquipped.glasses || 'glasses_none').slice(0, 40),
      leveledEquippedSkin: String(safeLeveledEquipped.skin || 'skin_classic').slice(0, 40),
      leveledEquippedTrail: String(safeLeveledEquipped.trail || 'trail_none').slice(0, 40),
      leveledEquippedSuit: String(safeLeveledEquipped.suit || 'suit_none').slice(0, 40),
      leveledEquippedPet: String(safeLeveledEquipped.pet || 'pet_none').slice(0, 40),
      leveledEquippedNameColor: safeLeveledNameColor,
      unlockedAchievements: safeUnlockedAchievements,
      bestLeveledCleanFlightSec: safeNum(progress.bestLeveledCleanFlightSec ?? 0, 0, 999999),
      crateInventory: {
        standard: safeNum(progress.crateInventory?.standard, 0, 9999),
        epic: safeNum(progress.crateInventory?.epic, 0, 9999),
        mythic: safeNum(progress.crateInventory?.mythic, 0, 9999),
        outfit: safeNum(progress.crateInventory?.outfit, 0, 9999),
        leveled_outfit: safeNum(progress.crateInventory?.leveled_outfit, 0, 9999),
        special: safeNum(progress.crateInventory?.special, 0, 9999),
        toon_chaos: safeNum(progress.crateInventory?.toon_chaos, 0, 9999),
        toon_pet: safeNum(progress.crateInventory?.toon_pet, 0, 9999),
        toon_costume: safeNum(progress.crateInventory?.toon_costume, 0, 9999),
      },
      ...(Array.isArray(progress.savedCharacters)
        ? {
            savedCharacters: progress.savedCharacters.slice(0, 12).map((p) => ({
              id: String(p.id).slice(0, 48),
              name: String(p.name).slice(0, 24),
              bodyType: p.bodyType === 'slim' || p.bodyType === 'chubby' ? p.bodyType : 'normal',
              equipped: {
                hat: String(p.equipped.hat || 'hat_none').slice(0, 40),
                glasses: String(p.equipped.glasses || 'glasses_none').slice(0, 40),
                skin: String(p.equipped.skin || 'skin_classic').slice(0, 40),
                trail: String(p.equipped.trail || 'trail_none').slice(0, 40),
                suit: String(p.equipped.suit || 'suit_none').slice(0, 40),
                pet: String(p.equipped.pet || 'pet_none').slice(0, 40),
              },
              nameColorId: String(p.nameColorId || 'name_default').slice(0, 40),
              savedAtMs: safeNum(p.savedAtMs || Date.now(), 0, 9999999999999),
            })),
          }
        : {}),
      playerXp: safeNum(progress.playerXp ?? 0, 0, 9999999),
      totalGamesPlayed: safeNum(progress.totalGamesPlayed ?? 0, 0, 999999),
      totalPipesPassed: safeNum(progress.totalPipesPassed ?? 0, 0, 9999999),
      totalBossesDefeated: safeNum(progress.totalBossesDefeated ?? 0, 0, 999999),
      claimedPlayerLevelRewards: Array.from(
        new Set((progress.claimedPlayerLevelRewards || []).map((n) => safeNum(n, 1, 200)))
      ).slice(0, 50),
      profileCustomization: safeProfileCustom,
      unlockedProfileIds: safeUnlockedProfileIds,
      battlePass: safeBattlePass,
      friends: safeFriends,
      secretQuests: safeSecretQuests,
      dailyLogin: safeDailyLogin,
      seasonLeague: safeSeasonLeague,
      winStreak: safeWinStreak,
      trophyRoad: safeTrophyRoad,
      dailyArena: safeDailyArena,
      dynamicWeatherEnabled: progress.dynamicWeatherEnabled !== false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

async function drainCloudSaveQueue(uid: string): Promise<void> {
  if (cloudSaveInFlight.has(uid)) return;
  cloudSaveInFlight.add(uid);
  try {
    while (pendingCloudSaves.has(uid)) {
      const batch = pendingCloudSaves.get(uid)!;
      pendingCloudSaves.delete(uid);
      try {
        await writeCloudUserProgressDoc(uid, batch.progress);
        batch.waiters.forEach((w) => w.resolve());
      } catch (err) {
        batch.waiters.forEach((w) => w.reject(err));
      }
    }
  } finally {
    cloudSaveInFlight.delete(uid);
    if (pendingCloudSaves.has(uid)) {
      void drainCloudSaveQueue(uid);
    }
  }
}

export function saveCloudUserProgress(
  uid: string,
  progress: CloudUserProgress
): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = pendingCloudSaves.get(uid);
    if (existing) {
      existing.progress = progress;
      existing.waiters.push({ resolve, reject });
    } else {
      pendingCloudSaves.set(uid, {
        progress,
        waiters: [{ resolve, reject }],
      });
    }
    void drainCloudSaveQueue(uid);
  });
}

export async function syncBattlePassServerSeason(): Promise<{
  season: BattlePassServerSeason;
  serverOffsetMs: number;
}> {
  const ref = doc(db, 'seasons', 'current');
  try {
    let snap = await getDocFromServer(ref).catch(() => getDoc(ref));
    if (!snap.exists()) {
      const def = createDefaultServerSeason(Date.now());
      await setDoc(ref, {
        ...def,
        serverNow: serverTimestamp(),
      }).catch(() => {});
      snap = await getDocFromServer(ref).catch(() => snap);
    }

    if (snap.exists()) {
      const d = snap.data();
      const serverTs = d.serverNow instanceof Timestamp ? d.serverNow.toMillis() : Date.now();
      const serverOffsetMs = serverTs - Date.now();
      let seasonNumber = Math.max(1, Math.floor(Number(d.seasonNumber) || 1));
      let startedAtMs = Math.max(1, Math.floor(Number(d.startedAtMs) || serverTs));
      let endsAtMs = Math.max(
        startedAtMs + 60000,
        Math.floor(Number(d.endsAtMs) || serverTs + BATTLE_PASS_SEASON_DAYS * 86400000)
      );
      const premiumCost = Math.max(
        BATTLE_PASS_PREMIUM_COST,
        Math.floor(Number(d.premiumCost) || BATTLE_PASS_PREMIUM_COST)
      );

      // Server-time 30-day automatic season rollover
      if (serverTs >= endsAtMs) {
        const nextNum = seasonNumber + 1;
        const theme = getSeasonTheme(nextNum);
        startedAtMs = serverTs;
        endsAtMs = serverTs + BATTLE_PASS_SEASON_DAYS * 86400000;
        const nextSeason: BattlePassServerSeason = {
          seasonId: `season_${nextNum}`,
          seasonNumber: nextNum,
          seasonName: theme.seasonName,
          themeSubtitle: theme.themeSubtitle,
          themeColor: theme.themeColor,
          startedAtMs,
          endsAtMs,
          premiumCost,
        };
        await setDoc(ref, {
          ...nextSeason,
          serverNow: serverTimestamp(),
        }).catch(() => {});
        return { season: nextSeason, serverOffsetMs };
      }

      const theme = getSeasonTheme(seasonNumber);
      return {
        season: {
          seasonId: String(d.seasonId || `season_${seasonNumber}`),
          seasonNumber,
          seasonName: String(d.seasonName || theme.seasonName),
          themeSubtitle: String(d.themeSubtitle || theme.themeSubtitle),
          themeColor: String(d.themeColor || theme.themeColor),
          startedAtMs,
          endsAtMs,
          premiumCost,
        },
        serverOffsetMs,
      };
    }
  } catch {
    // Fallback cleanly if offline
  }
  return {
    season: createDefaultServerSeason(Date.now()),
    serverOffsetMs: 0,
  };
}

export async function advanceServerSeasonForTest(
  currentSeasonNumber: number
): Promise<BattlePassServerSeason> {
  const nextNum = Math.max(1, currentSeasonNumber) + 1;
  const nowMs = Date.now();
  const theme = getSeasonTheme(nextNum);
  const nextSeason: BattlePassServerSeason = {
    seasonId: `season_${nextNum}`,
    seasonNumber: nextNum,
    seasonName: theme.seasonName,
    themeSubtitle: theme.themeSubtitle,
    themeColor: theme.themeColor,
    startedAtMs: nowMs,
    endsAtMs: nowMs + BATTLE_PASS_SEASON_DAYS * 86400000,
    premiumCost: BATTLE_PASS_PREMIUM_COST,
  };
  await setDoc(doc(db, 'seasons', 'current'), {
    ...nextSeason,
    serverNow: serverTimestamp(),
  }).catch(() => {});
  return nextSeason;
}

export async function fetchSelfLeaderboardEntry(uid: string): Promise<LeaderboardEntry | null> {
  const path = `leaderboard/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'leaderboard', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const lastChange =
      data.lastNameChangeAt instanceof Timestamp ? data.lastNameChangeAt.toMillis() : undefined;
    return {
      uid: String(data.uid || snap.id),
      displayName: String(data.displayName || 'Uçan Fil'),
      bestScore: Number(data.bestScore) || 0,
      difficulty:
        data.difficulty === 'easy' || data.difficulty === 'turbo' ? data.difficulty : 'classic',
      bodyType:
        data.bodyType === 'slim' || data.bodyType === 'chubby' ? data.bodyType : 'normal',
      skinId: typeof data.skinId === 'string' ? data.skinId : undefined,
      hatId: typeof data.hatId === 'string' ? data.hatId : undefined,
      glassesId: typeof data.glassesId === 'string' ? data.glassesId : undefined,
      suitId: typeof data.suitId === 'string' ? data.suitId : undefined,
      petId: typeof data.petId === 'string' ? data.petId : undefined,
      nameColorId: typeof data.nameColorId === 'string' ? data.nameColorId : undefined,
      frameId: typeof data.frameId === 'string' ? data.frameId : undefined,
      bgId: typeof data.bgId === 'string' ? data.bgId : undefined,
      badgeId: typeof data.badgeId === 'string' ? data.badgeId : undefined,
      titleId: typeof data.titleId === 'string' ? data.titleId : undefined,
      nameEffectId: typeof data.nameEffectId === 'string' ? data.nameEffectId : undefined,
      playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : undefined,
      playerXp: typeof data.playerXp === 'number' ? data.playerXp : undefined,
      isCreator: Boolean(data.isCreator),
      hasCustomName: Boolean(data.hasCustomName),
      lastNameChangeMs: lastChange,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

const LEADERBOARD_WRITE_COOLDOWN_MS = 2300;
const lastClassicLbWriteAt = new Map<string, number>();
const lastLeveledLbWriteAt = new Map<string, number>();

async function waitForLeaderboardCooldown(map: Map<string, number>, uid: string) {
  const prev = map.get(uid) || 0;
  const elapsed = Date.now() - prev;
  if (elapsed < LEADERBOARD_WRITE_COOLDOWN_MS) {
    await new Promise((resolve) => setTimeout(resolve, LEADERBOARD_WRITE_COOLDOWN_MS - elapsed));
  }
}

export async function submitLeaderboardScore(params: {
  user: GameUser;
  score: number;
  difficulty: Difficulty;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
  nameColorId?: string;
  profileCustomization?: ProfileCustomizationState;
  playerLevel?: number;
  playerXp?: number;
  customDisplayName?: string;
  forceWrite?: boolean;
  syncOutfitOnly?: boolean;
}): Promise<{
  renamed: boolean;
  displayName: string;
  hasCustomName: boolean;
  lastNameChangeMs?: number;
}> {
  const {
    user,
    score,
    difficulty,
    bodyType,
    equipped,
    nameColorId,
    profileCustomization,
    playerLevel,
    playerXp,
    customDisplayName,
    forceWrite,
    syncOutfitOnly,
  } = params;
  const safeNameColorId = (nameColorId || 'name_default').slice(0, 40);
  const publicExtras = {
    frameId: (profileCustomization?.frameId || 'frame_default').slice(0, 40),
    bgId: (profileCustomization?.bgId || 'bg_default').slice(0, 40),
    badgeId: (profileCustomization?.badgeId || 'badge_none').slice(0, 40),
    titleId: (profileCustomization?.titleId || 'title_none').slice(0, 40),
    nameEffectId: (profileCustomization?.nameEffectId || 'ne_none').slice(0, 40),
    playerLevel: Math.max(1, Math.min(200, Math.floor(playerLevel || 1))),
    playerXp: Math.max(0, Math.min(9999999, Math.floor(playerXp || 0))),
  };

  const path = `leaderboard/${user.uid}`;
  const creatorFlag = isUserCreator(user);
  const candidateName = (customDisplayName || user.displayName || (creatorFlag ? CREATOR_DEFAULT_DISPLAY_NAME : 'Uçan Fil')).trim();

  if (customDisplayName !== undefined) {
    const check = validateDisplayName(candidateName, { allowReservedCreatorNames: creatorFlag });
    if (!check.valid) {
      throw new Error(check.reason || 'Uygunsuz isim');
    }
  }

  const safeCandidateName = sanitizeFallbackName(candidateName, {
    allowReservedCreatorNames: creatorFlag,
  });

  try {
    const ref = doc(db, 'leaderboard', user.uid);
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;
    const prevBest = existingData ? Number(existingData.bestScore) || 0 : -1;

    if (existingSnap.exists() && existingData) {
      const existingName = String(existingData.displayName || safeCandidateName);
      const hadCustomName = Boolean(existingData.hasCustomName);
      const hasValidTs = existingData.lastNameChangeAt instanceof Timestamp;
      const existingChangeMs = hasValidTs
        ? (existingData.lastNameChangeAt as Timestamp).toMillis()
        : undefined;

      if (customDisplayName !== undefined) {
        if (safeCandidateName === existingName) {
          return {
            renamed: false,
            displayName: existingName,
            hasCustomName: hadCustomName,
            lastNameChangeMs: existingChangeMs,
          };
        }

        if (hadCustomName && existingChangeMs !== undefined) {
          const elapsed = Date.now() - existingChangeMs;
          if (elapsed < WEEKLY_RENAME_MS) {
            const remainingMs = WEEKLY_RENAME_MS - elapsed;
            const days = Math.floor(remainingMs / (24 * 60 * 60 * 1000));
            const hours = Math.ceil((remainingMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
            throw new Error(
              `İsmini haftada sadece 1 kez değiştirebilirsin. Kalan süre: ${days} gün ${hours} saat.`
            );
          }
        }

        const nextBest = Math.max(prevBest, score, 0);
        await waitForLeaderboardCooldown(lastClassicLbWriteAt, user.uid);
        await setDoc(ref, {
          uid: user.uid,
          displayName: safeCandidateName,
          bestScore: Math.min(999999, Math.floor(nextBest)),
          difficulty,
          bodyType,
          skinId: equipped.skin.slice(0, 40),
          hatId: equipped.hat.slice(0, 40),
          glassesId: equipped.glasses.slice(0, 40),
          suitId: (equipped.suit || 'suit_none').slice(0, 40),
          petId: (equipped.pet || 'pet_none').slice(0, 40),
          nameColorId: safeNameColorId,
          ...publicExtras,
          isCreator: creatorFlag,
          hasCustomName: true,
          lastNameChangeAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        lastClassicLbWriteAt.set(user.uid, Date.now());

        if (user.accountId && !user.isGuest) {
          updateDoc(doc(db, 'accounts', user.accountId), {
            displayName: safeCandidateName,
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        persistSession({ ...user, displayName: safeCandidateName });
        updateDoc(doc(db, 'leveled_leaderboard', user.uid), {
          displayName: safeCandidateName,
          hasCustomName: true,
          lastNameChangeAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {});

        return {
          renamed: true,
          displayName: safeCandidateName,
          hasCustomName: true,
          lastNameChangeMs: Date.now(),
        };
      }

      if (score > prevBest || forceWrite || syncOutfitOnly || !hasValidTs) {
        const nextBest =
          forceWrite && !syncOutfitOnly ? Math.max(score, 0) : Math.max(prevBest, score, 0);
        await waitForLeaderboardCooldown(lastClassicLbWriteAt, user.uid);
        await setDoc(ref, {
          uid: user.uid,
          displayName: existingName,
          bestScore: Math.min(999999, Math.floor(nextBest)),
          difficulty,
          bodyType,
          skinId: equipped.skin.slice(0, 40),
          hatId: equipped.hat.slice(0, 40),
          glassesId: equipped.glasses.slice(0, 40),
          suitId: (equipped.suit || 'suit_none').slice(0, 40),
          petId: (equipped.pet || 'pet_none').slice(0, 40),
          nameColorId: safeNameColorId,
          ...publicExtras,
          isCreator: creatorFlag,
          hasCustomName: hadCustomName,
          lastNameChangeAt: hasValidTs ? existingData.lastNameChangeAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        lastClassicLbWriteAt.set(user.uid, Date.now());
      }

      return {
        renamed: false,
        displayName: existingName,
        hasCustomName: hadCustomName,
        lastNameChangeMs: existingChangeMs,
      };
    }

    const isManualRename = customDisplayName !== undefined;
    await setDoc(ref, {
      uid: user.uid,
      displayName: safeCandidateName,
      bestScore: Math.min(999999, Math.max(0, Math.floor(score))),
      difficulty,
      bodyType,
      skinId: equipped.skin.slice(0, 40),
      hatId: equipped.hat.slice(0, 40),
      glassesId: equipped.glasses.slice(0, 40),
      suitId: (equipped.suit || 'suit_none').slice(0, 40),
      petId: (equipped.pet || 'pet_none').slice(0, 40),
      nameColorId: safeNameColorId,
      ...publicExtras,
      isCreator: creatorFlag,
      hasCustomName: isManualRename,
      lastNameChangeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    lastClassicLbWriteAt.set(user.uid, Date.now());

    return {
      renamed: isManualRename,
      displayName: safeCandidateName,
      hasCustomName: isManualRename,
      lastNameChangeMs: Date.now(),
    };
  } catch (error) {
    if (error instanceof Error && error.message.includes('haftada')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
    return { renamed: false, displayName: safeCandidateName, hasCustomName: false };
  }
}

export async function deleteLeaderboardEntry(targetUid: string): Promise<void> {
  const path = `leaderboard/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'leaderboard', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function banPlayerByUidAndIp(params: {
  targetUid: string;
  displayName: string;
  reason: string;
}): Promise<{ ipBanned: boolean; ipRaw?: string }> {
  const { targetUid, displayName, reason } = params;
  const safeReason = (reason.trim() || 'Kurallara aykırı davranış').slice(0, 120);
  const safeName = (displayName.trim() || 'Oyuncu').slice(0, 40);

  try {
    await setDoc(doc(db, 'banned_uids', targetUid), {
      uid: targetUid,
      displayName: safeName,
      reason: safeReason,
      bannedAt: serverTimestamp(),
    });

    let ipBanned = false;
    let ipRawFound: string | undefined;
    try {
      const ipDoc = await getDoc(doc(db, 'user_ips', targetUid));
      if (ipDoc.exists()) {
        const ipData = ipDoc.data();
        const ipKey = String(ipData.ipKey || '');
        const ipRaw = String(ipData.ipRaw || '');
        if (ipKey && ipRaw) {
          await setDoc(doc(db, 'banned_ips', ipKey), {
            ipKey,
            ipRaw,
            reason: safeReason,
            bannedDisplayName: safeName,
            bannedAt: serverTimestamp(),
          });
          ipBanned = true;
          ipRawFound = ipRaw;
        }
      }
    } catch {
      // Ignore if user_ips missing
    }

    await deleteDoc(doc(db, 'leaderboard', targetUid)).catch(() => {});
    await deleteDoc(doc(db, 'leveled_leaderboard', targetUid)).catch(() => {});
    return { ipBanned, ipRaw: ipRawFound };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `banned_uids/${targetUid}`);
    return { ipBanned: false };
  }
}

export async function banIpManually(ipRaw: string, reason: string): Promise<void> {
  const cleanIp = ipRaw.trim().slice(0, 64);
  const ipKey = cleanIp.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 64);
  if (!cleanIp || !ipKey) return;
  const path = `banned_ips/${ipKey}`;
  try {
    await setDoc(doc(db, 'banned_ips', ipKey), {
      ipKey,
      ipRaw: cleanIp,
      reason: (reason.trim() || 'IP Yasaklandı').slice(0, 120),
      bannedDisplayName: 'Manuel IP Ban',
      bannedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unbanIp(ipKey: string): Promise<void> {
  const path = `banned_ips/${ipKey}`;
  try {
    await deleteDoc(doc(db, 'banned_ips', ipKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function unbanUid(uid: string): Promise<void> {
  const path = `banned_uids/${uid}`;
  try {
    await deleteDoc(doc(db, 'banned_uids', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeBannedLists(
  onIps: (ips: BannedIpRecord[]) => void,
  onUids: (uids: BannedUidRecord[]) => void
) {
  const unsubIps = onSnapshot(
    collection(db, 'banned_ips'),
    (snap) => {
      onIps(
        snap.docs.map((d) => ({
          ipKey: String(d.data().ipKey || d.id),
          ipRaw: String(d.data().ipRaw || d.id),
          reason: String(d.data().reason || 'Yasaklı'),
          bannedDisplayName: d.data().bannedDisplayName
            ? String(d.data().bannedDisplayName)
            : undefined,
        }))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'banned_ips');
      } catch {
        // Ignore if unauthorized
      }
    }
  );

  const unsubUids = onSnapshot(
    collection(db, 'banned_uids'),
    (snap) => {
      onUids(
        snap.docs.map((d) => ({
          uid: String(d.data().uid || d.id),
          displayName: d.data().displayName ? String(d.data().displayName) : undefined,
          reason: String(d.data().reason || 'Yasaklı'),
        }))
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'banned_uids');
      } catch {
        // Ignore if unauthorized
      }
    }
  );

  return () => {
    unsubIps();
    unsubUids();
  };
}

function normalizeLeaderboardKey(name: string): string {
  return name.trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
}

function isRegisteredUidString(uid: string): boolean {
  return uid.startsWith('acct_');
}

export function deduplicateLeaderboardEntries(entries: LeaderboardEntry[]): LeaderboardEntry[] {
  const creatorCandidates = entries.filter(
    (e) => e.uid === CREATOR_UID || e.isCreator || isReservedCreatorName(e.displayName)
  );
  const rawNonCreators: LeaderboardEntry[] = [];
  const seenUids = new Set<string>();

  for (const entry of entries) {
    if (entry.uid === CREATOR_UID || entry.isCreator || isReservedCreatorName(entry.displayName)) {
      continue;
    }
    if (seenUids.has(entry.uid)) continue;
    seenUids.add(entry.uid);
    rawNonCreators.push(entry);
  }

  // Collapse duplicate guest/legacy entries sharing the exact same display name (including guest rows matching a registered acct_ account).
  // Distinct registered acct_... accounts remain separate.
  const registeredByName = new Map<string, LeaderboardEntry>();
  for (const e of rawNonCreators) {
    if (isRegisteredUidString(e.uid)) {
      const key = normalizeLeaderboardKey(e.displayName);
      if (key && !registeredByName.has(key)) {
        registeredByName.set(key, e);
      }
    }
  }

  const bestGuestByName = new Map<string, LeaderboardEntry>();
  const dedupedNonCreators: LeaderboardEntry[] = [];
  for (const e of rawNonCreators) {
    const key = normalizeLeaderboardKey(e.displayName);
    if (isRegisteredUidString(e.uid)) {
      dedupedNonCreators.push(e);
      continue;
    }
    if (key && registeredByName.has(key)) {
      // Drop orphaned guest/legacy row that shares its name with a registered account
      continue;
    }
    if (!key) {
      dedupedNonCreators.push(e);
      continue;
    }
    const existing = bestGuestByName.get(key);
    if (!existing) {
      bestGuestByName.set(key, e);
    } else if (
      e.bestScore > existing.bestScore ||
      (e.bestScore === existing.bestScore && Boolean(e.hasCustomName) && !existing.hasCustomName)
    ) {
      bestGuestByName.set(key, e);
    }
  }
  bestGuestByName.forEach((guestEntry) => dedupedNonCreators.push(guestEntry));

  if (creatorCandidates.length === 0) {
    return dedupedNonCreators.sort((a, b) => b.bestScore - a.bestScore);
  }

  // Prefer the canonical acct_kyrmaniacraft doc; collapse duplicate creator docs (e.g. old Google Auth UID) into one row
  const canonical =
    creatorCandidates.find((e) => e.uid === CREATOR_UID) ||
    creatorCandidates.find((e) => e.isCreator) ||
    creatorCandidates[0];
  const highestCreatorScore = creatorCandidates.reduce(
    (max, e) => (e.isCreator || e.uid === CREATOR_UID ? Math.max(max, e.bestScore) : max),
    canonical.bestScore
  );

  const collapsedCreator: LeaderboardEntry = {
    ...canonical,
    bestScore: highestCreatorScore,
    isCreator: true,
  };

  return [collapsedCreator, ...dedupedNonCreators].sort((a, b) => b.bestScore - a.bestScore);
}

export async function cleanupDuplicateLeaderboardEntries(
  user: GameUser
): Promise<{ removedCount: number; leveledRemovedCount: number; highestMergedScore: number }> {
  if (!isUserCreator(user)) {
    return { removedCount: 0, leveledRemovedCount: 0, highestMergedScore: 0 };
  }

  let removedCount = 0;
  let leveledRemovedCount = 0;
  let highestMergedScore = 0;

  try {
    const snap = await getDocs(
      query(collection(db, 'leaderboard'), orderBy('bestScore', 'desc'), limit(200))
    );
    const docsList = snap.docs.map((d) => ({
      id: d.id,
      uid: String(d.data().uid || d.id),
      displayName: String(d.data().displayName || ''),
      bestScore: Number(d.data().bestScore) || 0,
      isCreator: Boolean(d.data().isCreator),
      hasCustomName: Boolean(d.data().hasCustomName),
    }));

    const toDeleteIds = new Set<string>();

    // 1. Collapse duplicate creator docs
    const creatorDups = docsList.filter(
      (d) => d.id !== CREATOR_UID && (d.isCreator || isReservedCreatorName(d.displayName))
    );
    const canonicalDoc = docsList.find((d) => d.id === CREATOR_UID);
    highestMergedScore = creatorDups.reduce(
      (max, d) => (d.isCreator ? Math.max(max, d.bestScore) : max),
      canonicalDoc?.bestScore ?? 0
    );
    if (canonicalDoc && highestMergedScore > canonicalDoc.bestScore) {
      await updateDoc(doc(db, 'leaderboard', CREATOR_UID), {
        bestScore: Math.min(999999, Math.floor(highestMergedScore)),
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    creatorDups.forEach((d) => toDeleteIds.add(d.id));

    // 2. Collapse duplicate guest / legacy rows sharing same display name
    const registeredNames = new Set(
      docsList
        .filter((d) => isRegisteredUidString(d.id))
        .map((d) => normalizeLeaderboardKey(d.displayName))
        .filter(Boolean)
    );
    const nonRegisteredByName = new Map<string, (typeof docsList)[number][]>();
    for (const d of docsList) {
      if (toDeleteIds.has(d.id) || isRegisteredUidString(d.id)) continue;
      const key = normalizeLeaderboardKey(d.displayName);
      if (!key) continue;
      if (registeredNames.has(key)) {
        toDeleteIds.add(d.id);
        continue;
      }
      const list = nonRegisteredByName.get(key) || [];
      list.push(d);
      nonRegisteredByName.set(key, list);
    }
    nonRegisteredByName.forEach((group) => {
      if (group.length <= 1) return;
      group.sort((a, b) => {
        if (b.bestScore !== a.bestScore) return b.bestScore - a.bestScore;
        return Number(b.hasCustomName) - Number(a.hasCustomName);
      });
      for (let i = 1; i < group.length; i++) {
        toDeleteIds.add(group[i].id);
      }
    });

    if (toDeleteIds.size > 0) {
      await Promise.all(
        Array.from(toDeleteIds).map((id) => deleteDoc(doc(db, 'leaderboard', id)).catch(() => {}))
      );
      removedCount = toDeleteIds.size;
    }
  } catch {
    // Ignore classic cleanup errors and still clean leveled
  }

  try {
    const lvlSnap = await getDocs(
      query(collection(db, 'leveled_leaderboard'), orderBy('maxLevel', 'desc'), limit(200))
    );
    const lvlList = lvlSnap.docs.map((d) => ({
      id: d.id,
      uid: String(d.data().uid || d.id),
      displayName: String(d.data().displayName || ''),
      maxLevel: Math.max(1, Number(d.data().maxLevel) || 1),
      completedLevels: Math.max(0, Number(d.data().completedLevels) || 0),
      bestLevelScore: Math.max(0, Number(d.data().bestLevelScore) || 0),
      isCreator: Boolean(d.data().isCreator),
      hasCustomName: Boolean(d.data().hasCustomName),
    }));

    const toDeleteLvlIds = new Set<string>();
    const creatorLvlDups = lvlList.filter(
      (d) => d.id !== CREATOR_UID && (d.isCreator || isReservedCreatorName(d.displayName))
    );
    const canonicalLvlDoc = lvlList.find((d) => d.id === CREATOR_UID);
    if (canonicalLvlDoc && creatorLvlDups.length > 0) {
      const mergedMaxLvl = creatorLvlDups.reduce(
        (m, d) => (d.isCreator ? Math.max(m, d.maxLevel) : m),
        canonicalLvlDoc.maxLevel
      );
      const mergedCompleted = creatorLvlDups.reduce(
        (m, d) => (d.isCreator ? Math.max(m, d.completedLevels) : m),
        canonicalLvlDoc.completedLevels
      );
      const mergedBestScore = creatorLvlDups.reduce(
        (m, d) => (d.isCreator ? Math.max(m, d.bestLevelScore) : m),
        canonicalLvlDoc.bestLevelScore
      );
      if (
        mergedMaxLvl > canonicalLvlDoc.maxLevel ||
        mergedCompleted > canonicalLvlDoc.completedLevels ||
        mergedBestScore > canonicalLvlDoc.bestLevelScore
      ) {
        await updateDoc(doc(db, 'leveled_leaderboard', CREATOR_UID), {
          maxLevel: mergedMaxLvl,
          completedLevels: mergedCompleted,
          bestLevelScore: mergedBestScore,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    }
    creatorLvlDups.forEach((d) => toDeleteLvlIds.add(d.id));

    const registeredLvlNames = new Set(
      lvlList
        .filter((d) => isRegisteredUidString(d.id))
        .map((d) => normalizeLeaderboardKey(d.displayName))
        .filter(Boolean)
    );
    const nonRegisteredLvlByName = new Map<string, (typeof lvlList)[number][]>();
    for (const d of lvlList) {
      if (toDeleteLvlIds.has(d.id) || isRegisteredUidString(d.id)) continue;
      const key = normalizeLeaderboardKey(d.displayName);
      if (!key) continue;
      if (registeredLvlNames.has(key)) {
        toDeleteLvlIds.add(d.id);
        continue;
      }
      const list = nonRegisteredLvlByName.get(key) || [];
      list.push(d);
      nonRegisteredLvlByName.set(key, list);
    }
    nonRegisteredLvlByName.forEach((group) => {
      if (group.length <= 1) return;
      group.sort((a, b) => {
        if (b.maxLevel !== a.maxLevel) return b.maxLevel - a.maxLevel;
        if (b.completedLevels !== a.completedLevels) return b.completedLevels - a.completedLevels;
        return b.bestLevelScore - a.bestLevelScore;
      });
      for (let i = 1; i < group.length; i++) {
        toDeleteLvlIds.add(group[i].id);
      }
    });

    if (toDeleteLvlIds.size > 0) {
      await Promise.all(
        Array.from(toDeleteLvlIds).map((id) =>
          deleteDoc(doc(db, 'leveled_leaderboard', id)).catch(() => {})
        )
      );
      leveledRemovedCount = toDeleteLvlIds.size;
    }
  } catch {
    // Ignore leveled cleanup errors
  }

  return { removedCount, leveledRemovedCount, highestMergedScore };
}

export const cleanupDuplicateCreatorLeaderboardEntries = cleanupDuplicateLeaderboardEntries;

export function subscribeLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'leaderboard';
  const q = query(collection(db, path), orderBy('bestScore', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const lastChange =
          data.lastNameChangeAt instanceof Timestamp
            ? data.lastNameChangeAt.toMillis()
            : undefined;
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Oyuncu'),
          bestScore: Number(data.bestScore) || 0,
          difficulty:
            data.difficulty === 'easy' || data.difficulty === 'turbo' ? data.difficulty : 'classic',
          bodyType:
            data.bodyType === 'slim' || data.bodyType === 'chubby' ? data.bodyType : 'normal',
          skinId: typeof data.skinId === 'string' ? data.skinId : undefined,
          hatId: typeof data.hatId === 'string' ? data.hatId : undefined,
          glassesId: typeof data.glassesId === 'string' ? data.glassesId : undefined,
          suitId: typeof data.suitId === 'string' ? data.suitId : undefined,
          petId: typeof data.petId === 'string' ? data.petId : undefined,
          nameColorId: typeof data.nameColorId === 'string' ? data.nameColorId : undefined,
          frameId: typeof data.frameId === 'string' ? data.frameId : undefined,
          bgId: typeof data.bgId === 'string' ? data.bgId : undefined,
          badgeId: typeof data.badgeId === 'string' ? data.badgeId : undefined,
          titleId: typeof data.titleId === 'string' ? data.titleId : undefined,
          nameEffectId: typeof data.nameEffectId === 'string' ? data.nameEffectId : undefined,
          playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : undefined,
          playerXp: typeof data.playerXp === 'number' ? data.playerXp : undefined,
          isCreator: Boolean(data.isCreator),
          hasCustomName: Boolean(data.hasCustomName),
          lastNameChangeMs: lastChange,
          updatedAt: data.updatedAt,
        };
      });
      onData(deduplicateLeaderboardEntries(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function fetchSelfLeveledLeaderboardEntry(
  uid: string
): Promise<LeveledLeaderboardEntry | null> {
  const path = `leveled_leaderboard/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'leveled_leaderboard', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const lastChange =
      data.lastNameChangeAt instanceof Timestamp ? data.lastNameChangeAt.toMillis() : undefined;
    return {
      uid: String(data.uid || snap.id),
      displayName: String(data.displayName || 'Uçan Fil'),
      maxLevel: Math.max(1, Number(data.maxLevel) || 1),
      bestLevelScore: Math.max(0, Number(data.bestLevelScore) || 0),
      completedLevels: Math.max(0, Number(data.completedLevels) || 0),
      difficulty:
        data.difficulty === 'easy' || data.difficulty === 'turbo' ? data.difficulty : 'classic',
      bodyType:
        data.bodyType === 'slim' || data.bodyType === 'chubby' ? data.bodyType : 'normal',
      skinId: typeof data.skinId === 'string' ? data.skinId : undefined,
      hatId: typeof data.hatId === 'string' ? data.hatId : undefined,
      glassesId: typeof data.glassesId === 'string' ? data.glassesId : undefined,
      suitId: typeof data.suitId === 'string' ? data.suitId : undefined,
      petId: typeof data.petId === 'string' ? data.petId : undefined,
      nameColorId: typeof data.nameColorId === 'string' ? data.nameColorId : undefined,
      frameId: typeof data.frameId === 'string' ? data.frameId : undefined,
      bgId: typeof data.bgId === 'string' ? data.bgId : undefined,
      badgeId: typeof data.badgeId === 'string' ? data.badgeId : undefined,
      titleId: typeof data.titleId === 'string' ? data.titleId : undefined,
      nameEffectId: typeof data.nameEffectId === 'string' ? data.nameEffectId : undefined,
      playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : undefined,
      playerXp: typeof data.playerXp === 'number' ? data.playerXp : undefined,
      isCreator: Boolean(data.isCreator),
      hasCustomName: Boolean(data.hasCustomName),
      lastNameChangeMs: lastChange,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function submitLeveledLeaderboardScore(params: {
  user: GameUser;
  maxLevel: number;
  bestLevelScore: number;
  completedLevels: number;
  difficulty: Difficulty;
  bodyType: BodyType;
  equipped: EquippedCosmetics;
  nameColorId?: string;
  profileCustomization?: ProfileCustomizationState;
  playerLevel?: number;
  playerXp?: number;
  customDisplayName?: string;
  forceWrite?: boolean;
  syncOutfitOnly?: boolean;
}): Promise<void> {
  const {
    user,
    maxLevel,
    bestLevelScore,
    completedLevels,
    difficulty,
    bodyType,
    equipped,
    nameColorId,
    profileCustomization,
    playerLevel,
    playerXp,
    customDisplayName,
    forceWrite,
    syncOutfitOnly,
  } = params;

  const path = `leveled_leaderboard/${user.uid}`;
  const creatorFlag = isUserCreator(user);
  const safeNameColorId = (nameColorId || 'name_default').slice(0, 40);
  const publicExtras = {
    frameId: (profileCustomization?.frameId || 'frame_default').slice(0, 40),
    bgId: (profileCustomization?.bgId || 'bg_default').slice(0, 40),
    badgeId: (profileCustomization?.badgeId || 'badge_none').slice(0, 40),
    titleId: (profileCustomization?.titleId || 'title_none').slice(0, 40),
    nameEffectId: (profileCustomization?.nameEffectId || 'ne_none').slice(0, 40),
    playerLevel: Math.max(1, Math.min(200, Math.floor(playerLevel || 1))),
    playerXp: Math.max(0, Math.min(9999999, Math.floor(playerXp || 0))),
  };
  const candidateName = (
    customDisplayName ||
    user.displayName ||
    (creatorFlag ? CREATOR_DEFAULT_DISPLAY_NAME : 'Uçan Fil')
  ).trim();
  const safeCandidateName = sanitizeFallbackName(candidateName, {
    allowReservedCreatorNames: creatorFlag,
  });

  const safeLevel = Math.max(1, Math.min(9999, Math.floor(maxLevel)));
  const safeBestScore = Math.max(0, Math.min(999999, Math.floor(bestLevelScore)));
  const safeCompleted = Math.max(0, Math.min(9999, Math.floor(completedLevels)));

  try {
    const ref = doc(db, 'leveled_leaderboard', user.uid);
    const existingSnap = await getDoc(ref);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;

    if (existingSnap.exists() && existingData) {
      const existingName = String(existingData.displayName || safeCandidateName);
      const hadCustomName = Boolean(existingData.hasCustomName);
      const hasValidTs = existingData.lastNameChangeAt instanceof Timestamp;
      const prevLevel = Math.max(1, Number(existingData.maxLevel) || 1);
      const prevScore = Math.max(0, Number(existingData.bestLevelScore) || 0);
      const prevCompleted = Math.max(0, Number(existingData.completedLevels) || 0);

      const improved =
        safeLevel > prevLevel || safeBestScore > prevScore || safeCompleted > prevCompleted;

      if (improved || forceWrite || syncOutfitOnly || !hasValidTs) {
        const nextLevel =
          forceWrite && !syncOutfitOnly ? safeLevel : Math.max(prevLevel, safeLevel);
        const nextScore =
          forceWrite && !syncOutfitOnly ? safeBestScore : Math.max(prevScore, safeBestScore);
        const nextCompleted =
          forceWrite && !syncOutfitOnly ? safeCompleted : Math.max(prevCompleted, safeCompleted);

        await waitForLeaderboardCooldown(lastLeveledLbWriteAt, user.uid);
        await setDoc(ref, {
          uid: user.uid,
          displayName: existingName,
          maxLevel: nextLevel,
          bestLevelScore: nextScore,
          completedLevels: nextCompleted,
          difficulty,
          bodyType,
          skinId: equipped.skin.slice(0, 40),
          hatId: equipped.hat.slice(0, 40),
          glassesId: equipped.glasses.slice(0, 40),
          suitId: (equipped.suit || 'suit_none').slice(0, 40),
          petId: (equipped.pet || 'pet_none').slice(0, 40),
          nameColorId: safeNameColorId,
          ...publicExtras,
          isCreator: creatorFlag,
          hasCustomName: hadCustomName,
          lastNameChangeAt: hasValidTs ? existingData.lastNameChangeAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        lastLeveledLbWriteAt.set(user.uid, Date.now());
      }
      return;
    }

    await setDoc(ref, {
      uid: user.uid,
      displayName: safeCandidateName,
      maxLevel: safeLevel,
      bestLevelScore: safeBestScore,
      completedLevels: safeCompleted,
      difficulty,
      bodyType,
      skinId: equipped.skin.slice(0, 40),
      hatId: equipped.hat.slice(0, 40),
      glassesId: equipped.glasses.slice(0, 40),
      suitId: (equipped.suit || 'suit_none').slice(0, 40),
      petId: (equipped.pet || 'pet_none').slice(0, 40),
      nameColorId: safeNameColorId,
      ...publicExtras,
      isCreator: creatorFlag,
      hasCustomName: false,
      lastNameChangeAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    lastLeveledLbWriteAt.set(user.uid, Date.now());
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLeveledLeaderboardEntry(targetUid: string): Promise<void> {
  const path = `leveled_leaderboard/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'leveled_leaderboard', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function deduplicateLeveledLeaderboardEntries(
  entries: LeveledLeaderboardEntry[]
): LeveledLeaderboardEntry[] {
  const sortFn = (a: LeveledLeaderboardEntry, b: LeveledLeaderboardEntry) => {
    if (b.maxLevel !== a.maxLevel) return b.maxLevel - a.maxLevel;
    if (b.completedLevels !== a.completedLevels) return b.completedLevels - a.completedLevels;
    return b.bestLevelScore - a.bestLevelScore;
  };
  const creatorCandidates = entries.filter(
    (e) => e.uid === CREATOR_UID || e.isCreator || isReservedCreatorName(e.displayName)
  );
  const rawNonCreators: LeveledLeaderboardEntry[] = [];
  const seenUids = new Set<string>();

  for (const entry of entries) {
    if (entry.uid === CREATOR_UID || entry.isCreator || isReservedCreatorName(entry.displayName)) {
      continue;
    }
    if (seenUids.has(entry.uid)) continue;
    seenUids.add(entry.uid);
    rawNonCreators.push(entry);
  }

  const registeredByName = new Map<string, LeveledLeaderboardEntry>();
  for (const e of rawNonCreators) {
    if (isRegisteredUidString(e.uid)) {
      const key = normalizeLeaderboardKey(e.displayName);
      if (key && !registeredByName.has(key)) {
        registeredByName.set(key, e);
      }
    }
  }

  const bestGuestByName = new Map<string, LeveledLeaderboardEntry>();
  const dedupedNonCreators: LeveledLeaderboardEntry[] = [];
  for (const e of rawNonCreators) {
    const key = normalizeLeaderboardKey(e.displayName);
    if (isRegisteredUidString(e.uid)) {
      dedupedNonCreators.push(e);
      continue;
    }
    if (key && registeredByName.has(key)) {
      continue;
    }
    if (!key) {
      dedupedNonCreators.push(e);
      continue;
    }
    const existing = bestGuestByName.get(key);
    if (!existing) {
      bestGuestByName.set(key, e);
    } else if (sortFn(e, existing) < 0) {
      bestGuestByName.set(key, e);
    }
  }
  bestGuestByName.forEach((guestEntry) => dedupedNonCreators.push(guestEntry));

  if (creatorCandidates.length === 0) {
    return dedupedNonCreators.sort(sortFn);
  }

  const canonical =
    creatorCandidates.find((e) => e.uid === CREATOR_UID) ||
    creatorCandidates.find((e) => e.isCreator) ||
    creatorCandidates[0];
  const highestLevel = creatorCandidates.reduce(
    (max, e) => (e.isCreator || e.uid === CREATOR_UID ? Math.max(max, e.maxLevel) : max),
    canonical.maxLevel
  );
  const highestCompleted = creatorCandidates.reduce(
    (max, e) => (e.isCreator || e.uid === CREATOR_UID ? Math.max(max, e.completedLevels) : max),
    canonical.completedLevels
  );
  const highestScore = creatorCandidates.reduce(
    (max, e) => (e.isCreator || e.uid === CREATOR_UID ? Math.max(max, e.bestLevelScore) : max),
    canonical.bestLevelScore
  );

  const collapsedCreator: LeveledLeaderboardEntry = {
    ...canonical,
    maxLevel: highestLevel,
    completedLevels: highestCompleted,
    bestLevelScore: highestScore,
    isCreator: true,
  };

  return [collapsedCreator, ...dedupedNonCreators].sort(sortFn);
}

export function subscribeLeveledLeaderboard(
  onData: (entries: LeveledLeaderboardEntry[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'leveled_leaderboard';
  const q = query(collection(db, path), orderBy('maxLevel', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: LeveledLeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const lastChange =
          data.lastNameChangeAt instanceof Timestamp
            ? data.lastNameChangeAt.toMillis()
            : undefined;
        return {
          uid: String(data.uid || d.id),
          displayName: String(data.displayName || 'Oyuncu'),
          maxLevel: Math.max(1, Number(data.maxLevel) || 1),
          bestLevelScore: Math.max(0, Number(data.bestLevelScore) || 0),
          completedLevels: Math.max(0, Number(data.completedLevels) || 0),
          difficulty:
            data.difficulty === 'easy' || data.difficulty === 'turbo' ? data.difficulty : 'classic',
          bodyType:
            data.bodyType === 'slim' || data.bodyType === 'chubby' ? data.bodyType : 'normal',
          skinId: typeof data.skinId === 'string' ? data.skinId : undefined,
          hatId: typeof data.hatId === 'string' ? data.hatId : undefined,
          glassesId: typeof data.glassesId === 'string' ? data.glassesId : undefined,
          suitId: typeof data.suitId === 'string' ? data.suitId : undefined,
          petId: typeof data.petId === 'string' ? data.petId : undefined,
          nameColorId: typeof data.nameColorId === 'string' ? data.nameColorId : undefined,
          frameId: typeof data.frameId === 'string' ? data.frameId : undefined,
          bgId: typeof data.bgId === 'string' ? data.bgId : undefined,
          badgeId: typeof data.badgeId === 'string' ? data.badgeId : undefined,
          titleId: typeof data.titleId === 'string' ? data.titleId : undefined,
          nameEffectId: typeof data.nameEffectId === 'string' ? data.nameEffectId : undefined,
          playerLevel: typeof data.playerLevel === 'number' ? data.playerLevel : undefined,
          playerXp: typeof data.playerXp === 'number' ? data.playerXp : undefined,
          isCreator: Boolean(data.isCreator),
          hasCustomName: Boolean(data.hasCustomName),
          lastNameChangeMs: lastChange,
          updatedAt: data.updatedAt,
        };
      });
      onData(deduplicateLeveledLeaderboardEntries(items));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

const VALID_CRATE_TIERS: CrateTier[] = [
  'standard',
  'epic',
  'mythic',
  'outfit',
  'leveled_outfit',
  'special',
  'toon_chaos',
  'toon_pet',
  'toon_costume',
];

export async function sendPlayerGift(params: {
  fromUser: GameUser;
  fromDisplayName: string;
  toUid: string;
  toDisplayName: string;
  giftType: 'crate' | 'peanuts';
  crateTier?: CrateTier;
  amount: number;
  message?: string;
}): Promise<PlayerGiftRecord> {
  const fromUid = params.fromUser.uid;
  const toUid = String(params.toUid || '').trim();
  if (!toUid || toUid === fromUid) {
    throw new Error('Kendine hediye gönderemezsin!');
  }

  const cleanFromName = sanitizeFallbackName(
    params.fromDisplayName || params.fromUser.displayName || 'Oyuncu',
    { allowReservedCreatorNames: isUserCreator(params.fromUser) }
  );
  const cleanToName = sanitizeFallbackName(params.toDisplayName || 'Oyuncu', {
    allowReservedCreatorNames: true,
  });
  const safeMsg = String(params.message || 'İyi uçuşlar!')
    .trim()
    .slice(0, 80);

  const safeAmount =
    params.giftType === 'peanuts'
      ? Math.max(10, Math.min(2500, Math.floor(params.amount || 10)))
      : Math.max(1, Math.min(5, Math.floor(params.amount || 1)));
  const safeCrateTier: CrateTier | undefined =
    params.giftType === 'crate'
      ? VALID_CRATE_TIERS.includes(params.crateTier as CrateTier)
        ? params.crateTier
        : 'standard'
      : undefined;

  const giftId = `gift_${Date.now().toString(36)}_${generateSaltHex(4)}`;
  const path = `player_gifts/${giftId}`;

  try {
    await setDoc(doc(db, 'player_gifts', giftId), {
      id: giftId,
      fromUid,
      fromName: cleanFromName,
      toUid,
      toName: cleanToName,
      giftType: params.giftType,
      ...(safeCrateTier ? { crateTier: safeCrateTier } : {}),
      amount: safeAmount,
      message: safeMsg || 'İyi uçuşlar!',
      status: 'pending',
      createdAt: serverTimestamp(),
    });
    return {
      id: giftId,
      fromUid,
      fromName: cleanFromName,
      toUid,
      toName: cleanToName,
      giftType: params.giftType,
      crateTier: safeCrateTier,
      amount: safeAmount,
      message: safeMsg || 'İyi uçuşlar!',
      status: 'pending',
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

export function subscribeIncomingPlayerGifts(
  toUid: string,
  onData: (gifts: PlayerGiftRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'player_gifts';
  const q = query(collection(db, 'player_gifts'), where('toUid', '==', toUid), limit(40));
  return onSnapshot(
    q,
    (snap) => {
      const list: PlayerGiftRecord[] = snap.docs
        .map((d) => {
          const data = d.data();
          const createdMs =
            data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
          const rawTier = String(data.crateTier || '');
          const crateTier = VALID_CRATE_TIERS.includes(rawTier as CrateTier)
            ? (rawTier as CrateTier)
            : undefined;
          return {
            id: String(data.id || d.id),
            fromUid: String(data.fromUid || ''),
            fromName: String(data.fromName || 'Oyuncu'),
            toUid: String(data.toUid || ''),
            toName: String(data.toName || 'Oyuncu'),
            giftType: data.giftType === 'crate' ? ('crate' as const) : ('peanuts' as const),
            crateTier,
            amount: Math.max(1, Math.floor(Number(data.amount) || 1)),
            message: String(data.message || ''),
            status: data.status === 'claimed' ? ('claimed' as const) : ('pending' as const),
            createdAtMs: createdMs,
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function claimPlayerGiftDoc(giftId: string): Promise<void> {
  const path = `player_gifts/${giftId}`;
  try {
    await updateDoc(doc(db, 'player_gifts', giftId), {
      status: 'claimed',
      claimedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClaimedPlayerGiftDoc(giftId: string): Promise<void> {
  const path = `player_gifts/${giftId}`;
  try {
    await deleteDoc(doc(db, 'player_gifts', giftId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


