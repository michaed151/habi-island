import 'expo-sqlite/localStorage/install';
import { emptySnapshot, Snapshot } from '@/domain/types';
import type { Repo } from './repo';

const KEY = 'habi.snapshot.v1';

export const localRepo: Repo = {
  kind: 'local',
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...emptySnapshot(), ...(JSON.parse(raw) as Snapshot) } : emptySnapshot();
    } catch {
      return emptySnapshot();
    }
  },
  async save(_prev, next) {
    localStorage.setItem(KEY, JSON.stringify(next));
  },
  subscribe() {
    return () => {};
  },
  async wipe() {
    localStorage.removeItem(KEY);
  },
};
