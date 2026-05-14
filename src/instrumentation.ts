/**
 * Next.js instrumentation hook — runs once when the server starts.
 *
 * Problem: Node.js 22+ exposes a global `localStorage` when the process is
 * started with `--localstorage-file` (without a valid path). This broken
 * global causes Next.js's DevOverlay and next-themes to throw
 * `TypeError: localStorage.getItem is not a function` during SSR.
 *
 * Fix: Replace the broken global with a functional in-memory no-op so that
 * SSR code that reads localStorage gets safe defaults (null / undefined)
 * instead of crashing.
 */
export async function register() {
  if (typeof window === "undefined") {
    // We are on the server. Ensure localStorage is a safe no-op.
    const noopStorage: Storage = {
      length: 0,
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
      clear: () => {},
      key: () => null,
    };

    try {
      Object.defineProperty(globalThis, "localStorage", {
        get: () => noopStorage,
        configurable: true,
      });
    } catch {
      // Property may be non-configurable on some runtimes; try direct assignment.
      (globalThis as unknown as Record<string, unknown>).localStorage =
        noopStorage;
    }
  }
}
