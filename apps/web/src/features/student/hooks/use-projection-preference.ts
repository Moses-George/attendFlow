"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Map<string, Set<() => void>>();

function subscribe(key: string | null, listener: () => void) {
  if (!key) return () => {};
  const subscribers = listeners.get(key) ?? new Set<() => void>();
  subscribers.add(listener);
  listeners.set(key, subscribers);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) listener();
  };
  window.addEventListener("storage", handleStorage);

  return () => {
    subscribers.delete(listener);
    if (subscribers.size === 0) listeners.delete(key);
    window.removeEventListener("storage", handleStorage);
  };
}

function getServerSnapshot() {
  return false;
}

export function useProjectionPreference(userId: string | undefined) {
  const key = userId ? `attendflow:projections:${userId}` : null;
  const subscribeToKey = useCallback(
    (listener: () => void) => subscribe(key, listener),
    [key],
  );
  const getSnapshot = useCallback(
    () => (key ? window.localStorage.getItem(key) === "enabled" : false),
    [key],
  );
  const enabled = useSyncExternalStore(
    subscribeToKey,
    getSnapshot,
    getServerSnapshot,
  );

  const updatePreference = useCallback(
    (nextEnabled: boolean) => {
      if (key) {
        window.localStorage.setItem(
          key,
          nextEnabled ? "enabled" : "disabled",
        );
        listeners.get(key)?.forEach((listener) => listener());
      }
    },
    [key],
  );

  return [enabled, updatePreference] as const;
}
