// 網頁版：直接用瀏覽器的 localStorage（Expo 會自動挑 .web.ts）
const memory = new Map<string, string>();
const fallback = {
  getItem: (k: string) => memory.get(k) ?? null,
  setItem: (k: string, v: string) => void memory.set(k, v),
  removeItem: (k: string) => void memory.delete(k),
  clear: () => memory.clear(),
  key: (i: number) => Array.from(memory.keys())[i] ?? null,
  get length() {
    return memory.size;
  },
} as Storage;

export const kv: Storage = typeof window !== 'undefined' && window.localStorage ? window.localStorage : fallback;
