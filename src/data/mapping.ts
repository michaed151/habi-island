import type { CollectionName } from '@/domain/types';

// App 用 camelCase，資料庫用 snake_case
export const TABLE: Record<CollectionName, string> = {
  members: 'members',
  kids: 'kids',
  tasks: 'tasks',
  checkins: 'checkins',
  ledger: 'ledger',
  wishes: 'wishes',
  wishRequests: 'wish_requests',
};

// 寫入順序要符合外鍵（先家庭、成員，再孩子、任務…）
export const WRITE_ORDER: CollectionName[] = ['members', 'kids', 'tasks', 'wishes', 'checkins', 'ledger', 'wishRequests'];

const snake = (k: string) => k.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
const camel = (k: string) => k.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

export function toRow(obj: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) out[snake(k)] = v;
  return out;
}

export function fromRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) out[camel(k)] = v;
  return out as T;
}

/** 比對新舊兩份清單，找出要新增／更新與要刪除的資料 */
export function diffById<T extends { id: string }>(prev: T[], next: T[]) {
  const before = new Map(prev.map((x) => [x.id, x]));
  const after = new Set(next.map((x) => x.id));
  const upserts = next.filter((x) => {
    const old = before.get(x.id);
    return !old || JSON.stringify(old) !== JSON.stringify(x);
  });
  const deletes = prev.filter((x) => !after.has(x.id)).map((x) => x.id);
  return { upserts, deletes };
}
