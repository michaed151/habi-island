import { expect, test } from '@jest/globals';
import { diffById, fromRow, toRow, WRITE_ORDER } from '@/data/mapping';

test('camelCase 與 snake_case 互轉', () => {
  const row = toRow({ familyId: 'f', autoApprove: true, trialEndsAt: null });
  expect(row).toEqual({ family_id: 'f', auto_approve: true, trial_ends_at: null });
  expect(fromRow(row)).toEqual({ familyId: 'f', autoApprove: true, trialEndsAt: null });
});

test('只送出有變動的資料，刪除的另外列出', () => {
  const a = { id: '1', v: 1 };
  const b = { id: '2', v: 1 };
  const { upserts, deletes } = diffById([a, b], [{ id: '1', v: 2 }, { id: '3', v: 1 }]);
  expect(upserts.map((x) => x.id)).toEqual(['1', '3']);
  expect(deletes).toEqual(['2']);
});

test('寫入順序符合外鍵：成員與孩子先於任務與打卡', () => {
  expect(WRITE_ORDER.indexOf('kids')).toBeLessThan(WRITE_ORDER.indexOf('tasks'));
  expect(WRITE_ORDER.indexOf('tasks')).toBeLessThan(WRITE_ORDER.indexOf('checkins'));
  expect(WRITE_ORDER.indexOf('wishes')).toBeLessThan(WRITE_ORDER.indexOf('wishRequests'));
});
