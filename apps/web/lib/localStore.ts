"use client";

import { useSyncExternalStore } from "react";

/**
 * A string kept on this device under a key, read as React state.
 *
 * `useSyncExternalStore` instead of an effect that copies storage into state
 * (`react-hooks/set-state-in-effect`), the pattern of `FirstUseGuide`. When
 * storage refuses (private mode, full quota) the value lives in memory until
 * the page closes, so the screen still behaves; it just forgets after.
 */
const listeners = new Set<() => void>();
const memory = new Map<string, string>();

function readRaw(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useLocalString(key: string): string {
  return useSyncExternalStore(subscribe, () => readRaw(key), () => "");
}

export function writeLocalString(key: string, value: string): void {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Kept in memory only.
  }
  listeners.forEach((l) => l());
}
