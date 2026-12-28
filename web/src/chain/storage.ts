/**
 * Some browsers throw on any use of localStorage, and RainbowKit reads it while drawing.
 * Give the page a memory-only one instead, so it works and simply forgets on reload.
 */
if (typeof window !== "undefined") {
  try {
    window.localStorage.getItem("plumbline");
  } catch {
    const kept = new Map<string, string>();
    const memory: Storage = {
      get length() { return kept.size; },
      key: (index) => [...kept.keys()][index] ?? null,
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => void kept.set(key, String(value)),
      removeItem: (key) => void kept.delete(key),
      clear: () => kept.clear(),
    };
    Object.defineProperty(window, "localStorage", { configurable: true, value: memory });
  }
}

export {};
