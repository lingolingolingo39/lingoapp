import { useSyncExternalStore } from 'react';

/** Bumped after every write, so screens that read the database re-read it. */
let version = 0;
const listeners = new Set<() => void>();

export function bumpData(): void {
  version++;
  listeners.forEach((l) => l());
}

export function useDataVersion(): number {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
    () => version,
  );
}
