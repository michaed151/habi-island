// 所有資料異動都經過這裡：輸入舊快照，回傳新快照。本機版直接存檔；雲端版比對差異後寫入 Supabase。
import type { AvatarKey, IconKey } from '@/ui/artKeys';
import { balance, canAddAdult, canAddKid, can, dateKey, latestCheckin, makeInviteCode, TRIAL_DAYS } from './logic';
import { PACKS } from './packs';
import type { AgeBand, Ctx, Kid, Member, Repeat, Role, Slot, Snapshot, Task, Wish } from './types';

export class RuleError extends Error {}

const stamp = (ctx: Ctx) => ctx.now.toISOString();

function base(s: Snapshot, ctx: Ctx) {
  if (!s.family) throw new RuleError('尚未建立家庭');
  return { id: ctx.id(), familyId: s.family.id, createdAt: stamp(ctx), updatedAt: stamp(ctx) };
}

function roleOf(s: Snapshot, ctx: Ctx): Role | null {
  return s.members.find((m) => m.id === ctx.memberId)?.role ?? null;
}

function requirePerm(s: Snapshot, ctx: Ctx, perm: Parameters<typeof can>[1]) {
  if (!can(roleOf(s, ctx), perm, s.family)) throw new RuleError('你的角色沒有這個權限');
}

// ---------- 家庭與成員 ----------
export function createFamily(
  s: Snapshot,
  a: { familyName: string; ownerName: string; userId: string | null },
  ctx: Ctx,
): { snap: Snapshot; ownerId: string } {
  const now = stamp(ctx);
  const trialEnds = new Date(ctx.now.getTime() + TRIAL_DAYS * 86400000).toISOString();
  const family = {
    id: ctx.id(),
    name: a.familyName.trim() || '我們家',
    inviteCode: makeInviteCode(),
    plan: 'trial' as const, // 新家庭自動開通 7 天家庭方案試用，不綁卡
    trialEndsAt: trialEnds,
    caregiverCanApprove: true,
    createdAt: now,
    updatedAt: now,
  };
  const owner: Member = {
    id: ctx.id(),
    familyId: family.id,
    userId: a.userId,
    name: a.ownerName.trim() || '家長',
    role: 'owner',
    status: 'active',
    createdAt: now,
    updatedAt: now,
  };
  return { snap: { ...s, family, members: [owner] }, ownerId: owner.id };
}

export function addMember(s: Snapshot, a: { name: string; role: Exclude<Role, 'owner'> }, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'manageMembers');
  if (!canAddAdult(s, ctx.now)) throw new RuleError('免費版只能有 1 位大人，升級家庭方案即可邀請更多家人');
  const m: Member = { ...base(s, ctx), userId: null, name: a.name.trim(), role: a.role, status: 'invited' };
  return { ...s, members: [...s.members, m] };
}

export function removeMember(s: Snapshot, memberId: string, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'manageMembers');
  const m = s.members.find((x) => x.id === memberId);
  if (!m || m.role === 'owner') throw new RuleError('不能移除建立家庭的家長');
  return { ...s, members: s.members.filter((x) => x.id !== memberId) };
}

export function setCaregiverCanApprove(s: Snapshot, value: boolean, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'manageMembers');
  return { ...s, family: { ...s.family!, caregiverCanApprove: value, updatedAt: stamp(ctx) } };
}

// ---------- 孩子 ----------
export function addKid(s: Snapshot, a: { name: string; avatar: AvatarKey; ageBand: AgeBand }, ctx: Ctx): { snap: Snapshot; kidId: string } {
  requirePerm(s, ctx, 'editRules');
  if (!canAddKid(s, ctx.now)) throw new RuleError('免費版只能有 1 位孩子，升級家庭方案即可加入更多孩子');
  const kid: Kid = { ...base(s, ctx), name: a.name.trim() || '小寶', avatar: a.avatar, ageBand: a.ageBand };
  return { snap: { ...s, kids: [...s.kids, kid] }, kidId: kid.id };
}

export function updateKid(s: Snapshot, kidId: string, patch: Partial<Pick<Kid, 'name' | 'avatar' | 'ageBand'>>, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'editRules');
  return { ...s, kids: s.kids.map((k) => (k.id === kidId ? { ...k, ...patch, updatedAt: stamp(ctx) } : k)) };
}

// ---------- 任務 ----------
export interface TaskInput {
  kidId: string;
  name: string;
  icon: IconKey;
  points: number;
  slot: Slot;
  repeat: Repeat;
  autoApprove: boolean;
}

export function upsertTask(s: Snapshot, a: TaskInput & { id?: string }, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'editRules');
  if (!a.name.trim()) throw new RuleError('請輸入任務名稱');
  const points = Math.max(0, Math.min(999, Math.round(a.points)));
  if (a.id) {
    return {
      ...s,
      tasks: s.tasks.map((t) => (t.id === a.id ? { ...t, ...a, name: a.name.trim(), points, updatedAt: stamp(ctx) } : t)),
    };
  }
  const t: Task = { ...base(s, ctx), ...a, name: a.name.trim(), points, active: true };
  return { ...s, tasks: [...s.tasks, t] };
}

export function archiveTask(s: Snapshot, taskId: string, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'editRules');
  return { ...s, tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, active: false, updatedAt: stamp(ctx) } : t)) };
}

export function applyPack(s: Snapshot, kidId: string, packId: string, ctx: Ctx): Snapshot {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) throw new RuleError('找不到任務包');
  let next = s;
  for (const t of pack.tasks) {
    const dup = next.tasks.some((x) => x.kidId === kidId && x.active && x.name === t.name && x.slot === t.slot);
    if (dup) continue;
    next = upsertTask(
      next,
      {
        kidId,
        name: t.name,
        icon: t.icon,
        points: t.points,
        slot: t.slot,
        repeat: t.weekdaysOnly ? { kind: 'weekdays', days: [1, 2, 3, 4, 5] } : { kind: 'daily' },
        autoApprove: !!t.autoApprove,
      },
      ctx,
    );
  }
  return next;
}

// ---------- 打卡與審核 ----------
export function checkIn(s: Snapshot, a: { kidId: string; taskId: string }, ctx: Ctx): Snapshot {
  const task = s.tasks.find((t) => t.id === a.taskId && t.kidId === a.kidId && t.active);
  if (!task) throw new RuleError('找不到這個任務');
  const date = dateKey(ctx.now);
  const last = latestCheckin(s, task.id, date);
  if (last && last.status !== 'rejected') return s; // 今天已打過卡，避免重複
  const auto = task.autoApprove;
  const c = {
    ...base(s, ctx),
    kidId: a.kidId,
    taskId: task.id,
    date,
    status: auto ? ('approved' as const) : ('pending' as const),
    note: null,
    byMemberId: ctx.memberId,
    reviewedBy: null,
  };
  const next = { ...s, checkins: [...s.checkins, c] };
  return auto ? credit(next, { kidId: a.kidId, delta: task.points, reason: `完成「${task.name}」`, refId: c.id }, ctx) : next;
}

function credit(s: Snapshot, a: { kidId: string; delta: number; reason: string; refId: string | null }, ctx: Ctx): Snapshot {
  const e = { ...base(s, ctx), ...a, byMemberId: ctx.memberId };
  return { ...s, ledger: [...s.ledger, e] };
}

export function review(s: Snapshot, a: { checkinId: string; approve: boolean; note?: string }, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'review');
  const c = s.checkins.find((x) => x.id === a.checkinId);
  if (!c || c.status !== 'pending') return s; // 已被另一位家長處理（先到者生效）
  const task = s.tasks.find((t) => t.id === c.taskId);
  const updated = {
    ...c,
    status: a.approve ? ('approved' as const) : ('rejected' as const),
    note: a.approve ? null : a.note?.trim() || null,
    reviewedBy: ctx.memberId,
    updatedAt: stamp(ctx),
  };
  let next: Snapshot = { ...s, checkins: s.checkins.map((x) => (x.id === c.id ? updated : x)) };
  if (a.approve && task) next = credit(next, { kidId: c.kidId, delta: task.points, reason: `完成「${task.name}」`, refId: c.id }, ctx);
  return next;
}

export function approveAll(s: Snapshot, ctx: Ctx): Snapshot {
  return s.checkins.filter((c) => c.status === 'pending').reduce((acc, c) => review(acc, { checkinId: c.id, approve: true }, ctx), s);
}

export function adjustPoints(s: Snapshot, a: { kidId: string; delta: number; reason: string }, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'adjustPoints');
  if (!a.reason.trim()) throw new RuleError('請寫下加減星貝的原因');
  if (!Number.isFinite(a.delta) || a.delta === 0) throw new RuleError('請輸入要加或減的數量');
  return credit(s, { kidId: a.kidId, delta: Math.round(a.delta), reason: a.reason.trim(), refId: null }, ctx);
}

// ---------- 願望 ----------
export function upsertWish(s: Snapshot, a: { id?: string; kidId: string; name: string; cost: number }, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'editRules');
  if (!a.name.trim()) throw new RuleError('請輸入願望名稱');
  const cost = Math.max(1, Math.round(a.cost));
  if (a.id) {
    return {
      ...s,
      wishes: s.wishes.map((w) => (w.id === a.id ? { ...w, name: a.name.trim(), cost, status: 'active', updatedAt: stamp(ctx) } : w)),
    };
  }
  const w: Wish = { ...base(s, ctx), kidId: a.kidId, name: a.name.trim(), cost, status: 'active' };
  return { ...s, wishes: [...s.wishes, w] };
}

/** 孩子提出新願望，等家長訂價核准 */
export function proposeWish(s: Snapshot, a: { kidId: string; name: string }, ctx: Ctx): Snapshot {
  if (!a.name.trim()) throw new RuleError('請說說你的願望');
  const w: Wish = { ...base(s, ctx), kidId: a.kidId, name: a.name.trim(), cost: 0, status: 'proposed' };
  return { ...s, wishes: [...s.wishes, w] };
}

export function archiveWish(s: Snapshot, wishId: string, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'editRules');
  return { ...s, wishes: s.wishes.map((w) => (w.id === wishId ? { ...w, status: 'archived', updatedAt: stamp(ctx) } : w)) };
}

export function requestWish(s: Snapshot, a: { kidId: string; wishId: string }, ctx: Ctx): Snapshot {
  const w = s.wishes.find((x) => x.id === a.wishId && x.kidId === a.kidId && x.status === 'active');
  if (!w) throw new RuleError('找不到這個願望');
  if (s.wishRequests.some((r) => r.wishId === w.id && r.status === 'pending')) return s;
  if (balance(s, a.kidId) < w.cost) throw new RuleError('星貝還不夠喔');
  const r = { ...base(s, ctx), kidId: a.kidId, wishId: w.id, status: 'pending' as const };
  return { ...s, wishRequests: [...s.wishRequests, r] };
}

export function reviewWishRequest(s: Snapshot, a: { requestId: string; approve: boolean }, ctx: Ctx): Snapshot {
  requirePerm(s, ctx, 'adjustPoints');
  const r = s.wishRequests.find((x) => x.id === a.requestId);
  if (!r || r.status !== 'pending') return s;
  const w = s.wishes.find((x) => x.id === r.wishId);
  if (a.approve && w && balance(s, r.kidId) < w.cost) throw new RuleError('星貝不足，無法兌換');
  let next: Snapshot = {
    ...s,
    wishRequests: s.wishRequests.map((x) =>
      x.id === r.id ? { ...x, status: a.approve ? 'approved' : 'rejected', updatedAt: stamp(ctx) } : x,
    ),
  };
  if (a.approve && w) next = credit(next, { kidId: r.kidId, delta: -w.cost, reason: `兌換「${w.name}」`, refId: r.id }, ctx);
  return next;
}

// ---------- 方案 ----------
export function setPlan(s: Snapshot, plan: 'free' | 'family', ctx: Ctx): Snapshot {
  if (!s.family) throw new RuleError('尚未建立家庭');
  return { ...s, family: { ...s.family, plan, updatedAt: stamp(ctx) } };
}
