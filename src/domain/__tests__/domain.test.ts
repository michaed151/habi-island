import { expect, test } from '@jest/globals';
import * as A from '../actions';
import { balance, entitlement, island, kidLocked, todayTasks, canAddKid } from '../logic';
import { emptySnapshot, Ctx, Snapshot } from '../types';

let n = 0;
const mk = (now: Date, memberId: string | null): Ctx => ({ now, id: () => `id${++n}`, memberId });
const T0 = new Date('2026-12-01T08:00:00'); // 週二

function setup() {
  const { snap, ownerId } = A.createFamily(emptySnapshot(), { familyName: '林家', ownerName: '媽媽', userId: null }, mk(T0, null));
  const parent = mk(T0, ownerId);
  const { snap: s2, kidId } = A.addKid(snap, { name: '小米', avatar: 'turtle', ageBand: '3-5' }, parent);
  const s3 = A.applyPack(s2, kidId, 'morning-young', parent);
  return { s: s3, kidId, ownerId, parent };
}

test('新家庭自動開通 7 天試用，第 8 天回到免費版', () => {
  const { s } = setup();
  expect(entitlement(s.family, T0)).toMatchObject({ isFamily: true, inTrial: true, trialDaysLeft: 7 });
  const day8 = new Date(T0.getTime() + 7 * 86400000 + 1000);
  expect(entitlement(s.family, day8).isFamily).toBe(false);
});

test('任務包一鍵套用 3 個任務，且重複套用不會重複建立', () => {
  const { s, kidId, parent } = setup();
  expect(todayTasks(s, kidId, T0)).toHaveLength(3);
  expect(todayTasks(A.applyPack(s, kidId, 'morning-young', parent), kidId, T0)).toHaveLength(3);
});

test('孩子打卡 → 待審 → 家長通過後星貝入帳；免審任務直接入帳', () => {
  const { s, kidId, parent } = setup();
  const kid = mk(T0, null);
  const [tooth, shirt] = todayTasks(s, kidId, T0).map((x) => x.task);
  let x = A.checkIn(s, { kidId, taskId: tooth.id }, kid); // 刷牙是免審
  expect(balance(x, kidId)).toBe(5);
  x = A.checkIn(x, { kidId, taskId: shirt.id }, kid);
  expect(todayTasks(x, kidId, T0).find((t) => t.task.id === shirt.id)?.state).toBe('pending');
  x = A.checkIn(x, { kidId, taskId: shirt.id }, kid); // 重複打卡無效
  expect(x.checkins.filter((c) => c.taskId === shirt.id)).toHaveLength(1);
  x = A.approveAll(x, parent);
  expect(balance(x, kidId)).toBe(10);
});

test('退回後可以重做，退回附註會顯示給孩子', () => {
  const { s, kidId, parent } = setup();
  const shirt = todayTasks(s, kidId, T0)[1].task;
  let x = A.checkIn(s, { kidId, taskId: shirt.id }, mk(T0, null));
  const id = x.checkins[x.checkins.length - 1].id;
  x = A.review(x, { checkinId: id, approve: false, note: '釦子再扣好' }, parent);
  const row = todayTasks(x, kidId, T0).find((t) => t.task.id === shirt.id)!;
  expect(row.state).toBe('todo');
  expect(row.rejectedNote).toBe('釦子再扣好');
});

test('願望：星貝不足不能申請；核准後扣除星貝', () => {
  const { s, kidId, parent } = setup();
  let x = A.upsertWish(s, { kidId, name: '看卡通', cost: 8 }, parent);
  const wishId = x.wishes[0].id;
  expect(() => A.requestWish(x, { kidId, wishId }, mk(T0, null))).toThrow('星貝還不夠');
  x = A.adjustPoints(x, { kidId, delta: 10, reason: '幫忙買菜' }, parent);
  x = A.requestWish(x, { kidId, wishId }, mk(T0, null));
  x = A.reviewWishRequest(x, { requestId: x.wishRequests[0].id, approve: true }, parent);
  expect(balance(x, kidId)).toBe(2);
});

test('照顧者不能改規則；家長可關閉照顧者審核權', () => {
  const { s, parent, kidId } = setup();
  let x = A.addMember(s, { name: '阿嬤', role: 'caregiver' }, parent);
  const grandma = mk(T0, x.members[1].id);
  expect(() => A.upsertTask(x, { kidId, name: 'x', icon: 'star', points: 1, slot: 'morning', repeat: { kind: 'daily' }, autoApprove: false }, grandma)).toThrow('權限');
  x = A.setCaregiverCanApprove(x, false, parent);
  expect(() => A.review(x, { checkinId: 'none', approve: true }, grandma)).toThrow('權限');
});

test('免費版：第 2 個孩子鎖住、不能新增；成長島等級隨完成次數成長', () => {
  const { s, parent } = setup();
  const { snap } = A.addKid(s, { name: '小安', avatar: 'crab', ageBand: '6-8' }, parent);
  const later = new Date(T0.getTime() + 8 * 86400000);
  expect(kidLocked(snap, snap.kids[1], later)).toBe(true);
  expect(kidLocked(snap, snap.kids[0], later)).toBe(false);
  expect(canAddKid(snap, later)).toBe(false);
  expect(island(0)).toMatchObject({ level: 1, next: { label: '草地', remaining: 1 } });
  expect(island(10).unlocked).toEqual(['grass', 'palm', 'flower', 'house']);
});
