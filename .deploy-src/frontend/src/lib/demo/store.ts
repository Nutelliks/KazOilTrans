import { DEMO_STORE_KEY, createSeedState } from './seed';
import type { DemoState } from './seed';

let cache: DemoState | null = null;

function readStorage(): string | null {
  try {
    return window.localStorage.getItem(DEMO_STORE_KEY);
  } catch {
    return null;
  }
}

function writeStorage(state: DemoState): void {
  try {
    window.localStorage.setItem(DEMO_STORE_KEY, JSON.stringify(state));
  } catch {
    /* storage quota exceeded — demo state stays in memory for this session */
  }
}

/** Returns the persisted demo state, seeding it from `docs/DEMO_DATA.md` on first use. */
export function getDemoState(): DemoState {
  if (cache) return cache;
  const raw = readStorage();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed && Array.isArray(parsed.services) && parsed.siteInfo) {
        cache = parsed;
        return cache;
      }
    } catch {
      /* corrupted store — fall through and reseed */
    }
  }
  cache = createSeedState();
  writeStorage(cache);
  return cache;
}

/** Applies a mutation to the demo state and persists it to localStorage. */
export function updateDemoState<T>(mutator: (state: DemoState) => T): T {
  const state = getDemoState();
  const result = mutator(state);
  writeStorage(state);
  return result;
}

/** Drops all demo mutations and restores the seed dataset. */
export function resetDemoState(): DemoState {
  cache = null;
  try {
    window.localStorage.removeItem(DEMO_STORE_KEY);
  } catch {
    /* ignore */
  }
  return getDemoState();
}
