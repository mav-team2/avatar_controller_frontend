import type { SessionData } from '../types';

const STORAGE_KEY = 'skku_game_session';

export interface SessionStore {
  get(): SessionData | null;
  save(data: SessionData): void;
  clear(): void;
  getDisplayName(): string | null;
  getSpriteId(): number | null;
  setDisplayName(name: string): void;
  setSpriteId(id: number): void;
}

function createSessionStore(): SessionStore {
  let current: SessionData | null = null;

  // Try to restore from localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) current = JSON.parse(raw);
  } catch {
    // ignore
  }

  function get(): SessionData | null {
    return current;
  }

  function save(data: SessionData): void {
    current = data;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // storage full, ignore
    }
  }

  function clear(): void {
    current = null;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function getDisplayName(): string | null {
    return current?.displayName ?? localStorage.getItem('skku_display_name');
  }

  function getSpriteId(): number | null {
    const stored = localStorage.getItem('skku_sprite_id');
    return current?.spriteId ?? (stored !== null ? parseInt(stored, 10) : null);
  }

  function setDisplayName(name: string): void {
    try { localStorage.setItem('skku_display_name', name); } catch { /* */ }
    if (current) current.displayName = name;
  }

  function setSpriteId(id: number): void {
    try { localStorage.setItem('skku_sprite_id', String(id)); } catch { /* */ }
    if (current) current.spriteId = id;
  }

  return { get, save, clear, getDisplayName, getSpriteId, setDisplayName, setSpriteId };
}

export const sessionStore = createSessionStore();
