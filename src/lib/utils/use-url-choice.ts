"use client";

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("popstate", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("popstate", onChange);
  };
}

/**
 * A tab or filter kept in the query string, so a view survives a refresh and can be shared.
 * Uses `replaceState`: no server round trip, and the back button still leaves the page.
 */
export function useUrlChoice<T extends string>(name: string, choices: readonly T[]): [T | null, (next: T | null) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => new URLSearchParams(window.location.search).get(name),
    () => null,
  );
  const value = choices.includes(raw as T) ? (raw as T) : null;

  const set = (next: T | null) => {
    const url = new URL(window.location.href);
    if (next === null) url.searchParams.delete(name);
    else url.searchParams.set(name, next);
    window.history.replaceState(null, "", url);
    listeners.forEach((notify) => notify());
  };

  return [value, set];
}
