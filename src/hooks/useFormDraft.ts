import { useCallback } from 'react';

const DRAFT_PREFIX = 'smartwallet-cache:draft:';

function readDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${key}`);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function useFormDraft<T extends Record<string, unknown>>(key: string) {
  const loadDraft = useCallback((): T | null => readDraft<T>(key), [key]);

  const saveDraft = useCallback(
    (data: T, isMeaningful: boolean) => {
      try {
        if (!isMeaningful) {
          localStorage.removeItem(`${DRAFT_PREFIX}${key}`);
          return;
        }
        localStorage.setItem(`${DRAFT_PREFIX}${key}`, JSON.stringify(data));
      } catch {
        // ignore storage errors
      }
    },
    [key]
  );

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(`${DRAFT_PREFIX}${key}`);
    } catch {
      // ignore storage errors
    }
  }, [key]);

  return { loadDraft, saveDraft, clearDraft };
}
