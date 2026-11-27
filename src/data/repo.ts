import type { Snapshot } from '@/domain/types';

/** 資料層介面：本機版與雲端版（Supabase）實作同一組方法，畫面不需知道差別 */
export interface Repo {
  kind: 'local' | 'cloud';
  load(): Promise<Snapshot>;
  save(prev: Snapshot, next: Snapshot): Promise<void>;
  /** 其他裝置改了資料時通知（雲端版用即時同步；本機版不會觸發） */
  subscribe(onChange: (s: Snapshot) => void): () => void;
  wipe(): Promise<void>;
}
