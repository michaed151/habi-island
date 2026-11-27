// 純函式：查詢與規則。不碰儲存，方便測試，也讓本機與雲端兩種資料層共用。
import type { Checkin, Family, Kid, Role, Slot, Snapshot, Task } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function isDue(task: Task, d: Date): boolean {
  if (!task.active) return false;
  const r = task.repeat;
  if (r.kind === 'daily') return true;
  if (r.kind === 'weekdays') return r.days.includes(d.getDay());
  return r.date === dateKey(d);
}

/** 同一任務同一天最新的一筆打卡 */
export function latestCheckin(s: Snapshot, taskId: string, date: string): Checkin | undefined {
  let best: Checkin | undefined;
  for (const c of s.checkins) {
    if (c.taskId === taskId && c.date === date && (!best || c.createdAt > best.createdAt)) best = c;
  }
  return best;
}

export type TaskState = 'todo' | 'pending' | 'done';

export function taskState(s: Snapshot, task: Task, d: Date): TaskState {
  const c = latestCheckin(s, task.id, dateKey(d));
  if (!c || c.status === 'rejected') return 'todo';
  return c.status === 'approved' ? 'done' : 'pending';
}

export const SLOT_ORDER: Slot[] = ['morning', 'afterschool', 'bedtime'];

export function todayTasks(s: Snapshot, kidId: string, d: Date) {
  return s.tasks
    .filter((t) => t.kidId === kidId && isDue(t, d))
    .sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot) || a.createdAt.localeCompare(b.createdAt))
    .map((task) => ({ task, state: taskState(s, task, d), rejectedNote: rejectedNote(s, task, d) }));
}

function rejectedNote(s: Snapshot, task: Task, d: Date): string | null {
  const c = latestCheckin(s, task.id, dateKey(d));
  return c && c.status === 'rejected' ? c.note : null;
}

export const balance = (s: Snapshot, kidId: string) =>
  s.ledger.filter((l) => l.kidId === kidId).reduce((sum, l) => sum + l.delta, 0);

export const approvedCount = (s: Snapshot, kidId: string) =>
  s.checkins.filter((c) => c.kidId === kidId && c.status === 'approved').length;

export const pendingCheckins = (s: Snapshot) =>
  s.checkins.filter((c) => c.status === 'pending').sort((a, b) => a.createdAt.localeCompare(b.createdAt));

// ---------- 成長島 ----------
export const ISLAND_ITEMS = [
  { key: 'grass', label: '草地', at: 1 },
  { key: 'palm', label: '椰子樹', at: 3 },
  { key: 'flower', label: '小花', at: 6 },
  { key: 'house', label: '小屋', at: 10 },
  { key: 'turtle', label: '小海龜', at: 15 },
  { key: 'tree', label: '大樹', at: 22 },
  { key: 'boat', label: '小船', at: 30 },
  { key: 'lighthouse', label: '燈塔', at: 45 },
] as const;

export const LEVEL_TITLES = ['沙灘小島', '草地小島', '椰子樹小島', '花園小島', '小屋小島', '海龜小島', '森林小島', '港口小島', '燈塔小島'];

export function island(count: number) {
  const unlocked = ISLAND_ITEMS.filter((i) => count >= i.at).map((i) => i.key as string);
  const level = unlocked.length + 1;
  const next = ISLAND_ITEMS.find((i) => count < i.at) ?? null;
  const prevAt = [...ISLAND_ITEMS].reverse().find((i) => count >= i.at)?.at ?? 0;
  const ratio = next ? (count - prevAt) / (next.at - prevAt) : 1;
  return {
    level,
    title: LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)],
    unlocked,
    next: next ? { key: next.key as string, label: next.label, remaining: next.at - count } : null,
    upcoming: ISLAND_ITEMS.filter((i) => count < i.at).slice(0, 3).map((i) => ({ label: i.label, remaining: i.at - count })),
    ratio,
  };
}

// ---------- 方案權益（白皮書：永久免費版 1 大 1 小；7 天家庭方案試用；家庭方案不限） ----------
export const TRIAL_DAYS = 7;
export const FREE_LIMITS = { adults: 1, kids: 1 } as const;

export function entitlement(family: Family | null, now: Date) {
  if (!family) return { isFamily: false, inTrial: false, trialDaysLeft: 0 };
  const trialEnd = family.trialEndsAt ? new Date(family.trialEndsAt) : null;
  const inTrial = family.plan === 'trial' && !!trialEnd && now < trialEnd;
  const isFamily = family.plan === 'family' || inTrial;
  const trialDaysLeft = inTrial && trialEnd ? Math.ceil((trialEnd.getTime() - now.getTime()) / 86400000) : 0;
  return { isFamily, inTrial, trialDaysLeft };
}

/** 免費版只保留最早建立的 1 位孩子可操作；其餘資料保留但鎖住 */
export function kidLocked(s: Snapshot, kid: Kid, now: Date): boolean {
  if (entitlement(s.family, now).isFamily) return false;
  const first = [...s.kids].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  return !!first && first.id !== kid.id;
}

export function canAddKid(s: Snapshot, now: Date) {
  return entitlement(s.family, now).isFamily || s.kids.length < FREE_LIMITS.kids;
}

export function canAddAdult(s: Snapshot, now: Date) {
  return entitlement(s.family, now).isFamily || s.members.length < FREE_LIMITS.adults;
}

// ---------- 角色權限（白皮書：角色與權限表） ----------
export type Perm = 'editRules' | 'review' | 'adjustPoints' | 'checkinForKid' | 'manageMembers' | 'deleteFamily';

export function can(role: Role | null, perm: Perm, family: Family | null): boolean {
  if (!role) return false;
  switch (perm) {
    case 'editRules':
    case 'adjustPoints':
      return role === 'owner' || role === 'coparent';
    case 'review':
      return role !== 'caregiver' || !!family?.caregiverCanApprove;
    case 'checkinForKid':
      return true;
    case 'manageMembers':
    case 'deleteFamily':
      return role === 'owner';
  }
}

export const makeInviteCode = (rand: () => number = Math.random) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(rand() * chars.length)]).join('');
};
