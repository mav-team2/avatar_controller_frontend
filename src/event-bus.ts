import type { EventBus, EventMap, EventHandler } from './types';

export function createEventBus(): EventBus {
  const listeners = new Map<string, Set<Function>>();

  function on<K extends keyof EventMap>(event: K, fn: EventHandler<K>): () => void {
    const key = event as string;
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key)!.add(fn);
    return () => off(event, fn);
  }

  function off<K extends keyof EventMap>(event: K, fn: EventHandler<K>): void {
    const key = event as string;
    const set = listeners.get(key);
    if (set) {
      set.delete(fn);
      if (set.size === 0) listeners.delete(key);
    }
  }

  function emit<K extends keyof EventMap>(event: K, data: EventMap[K]): void {
    const key = event as string;
    const set = listeners.get(key);
    if (set) {
      for (const fn of set) {
        try {
          (fn as EventHandler<K>)(data);
        } catch (err) {
          console.error(`[EventBus] Error in handler for "${key}":`, err);
        }
      }
    }
  }

  return { on, off, emit };
}
