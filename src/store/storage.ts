import { createSeedDatabase } from '../data/seedData';
import type { AppDatabase, UserProfile } from '../types';

const DB_STORAGE_KEY = 'gibrid_kimyo_db_v1';
const USER_STORAGE_KEY = 'gibrid_kimyo_user_v1';
const THEME_STORAGE_KEY = 'gibrid_kimyo_theme_v1';
const DEVICE_STORAGE_KEY = 'gibrid_kimyo_device_v1';
const CHANNEL_NAME = 'gibrid_kimyo_sync';

const channel =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;

export function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.lessons)) {
      const seed = createSeedDatabase();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    const next = { ...db, lastUpdated: new Date().toISOString() };
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(next));
    channel?.postMessage({ type: 'DB_UPDATED', updatedAt: next.lastUpdated });
  } catch {
    // storage quota fallback
  }
}

export function subscribeDatabaseUpdates(onUpdate: () => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === DB_STORAGE_KEY) onUpdate();
  };
  const onMessage = (e: MessageEvent) => {
    if (e.data?.type === 'DB_UPDATED') onUpdate();
  };
  window.addEventListener('storage', onStorage);
  channel?.addEventListener('message', onMessage);
  return () => {
    window.removeEventListener('storage', onStorage);
    channel?.removeEventListener('message', onMessage);
  };
}

export function loadSessionUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function saveSessionUser(user: UserProfile | null): void {
  if (!user) {
    localStorage.removeItem(USER_STORAGE_KEY);
    return;
  }
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function loadTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(THEME_STORAGE_KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

export function loadDeviceMode(): 'desktop' | 'mobile' {
  const saved = localStorage.getItem(DEVICE_STORAGE_KEY);
  return saved === 'mobile' ? 'mobile' : 'desktop';
}

export function saveDeviceMode(mode: 'desktop' | 'mobile'): void {
  localStorage.setItem(DEVICE_STORAGE_KEY, mode);
}
