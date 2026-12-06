import { useState, useCallback, useEffect } from 'react';

const CACHE_PREFIX = 'smartwallet-cache:';

function readCachedValue<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function clearCachedPrefix(prefix = ''): void {
  try {
    const fullPrefix = `${CACHE_PREFIX}${prefix}`;
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(fullPrefix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

/**
 * Persists UI/filter state in localStorage under `smartwallet-cache:<key>`.
 * Falls back gracefully if storage is unavailable or corrupted.
 */
export function useCachedState<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const [state, setState] = useState<T>(() => readCachedValue(key, initialValue));

  useEffect(() => {
    try {
      localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(state));
    } catch {
      // ignore quota/private mode errors
    }
  }, [key, state]);

  const reset = useCallback(() => {
    setState(initialValue);
    try {
      localStorage.removeItem(`${CACHE_PREFIX}${key}`);
    } catch {
      // ignore storage errors
    }
  }, [key, initialValue]);

  return [state, setState, reset];
}
