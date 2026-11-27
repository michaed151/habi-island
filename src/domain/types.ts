import type { AvatarKey, IconKey } from '@/ui/artKeys';

export type Role = 'owner' | 'coparent' | 'caregiver';
export type Slot = 'morning' | 'afterschool' | 'bedtime';
export type Plan = 'free' | 'trial' | 'family';
export type AgeBand = '3-5' | '6-8' | '9-12';

interface Row {
  id: string;
  familyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Family {
  id: string;
  name: string;
  inviteCode: string;
  plan: Plan;
  trialEndsAt: string | null;
  caregiverCanApprove: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Member extends Row {
  userId: string | null;
  name: string;
  role: Role;
  status: 'active' | 'invited';
}

export interface Kid extends Row {
  name: string;
  avatar: AvatarKey;
  ageBand: AgeBand;
}

export type Repeat = { kind: 'daily' } | { kind: 'weekdays'; days: number[] } | { kind: 'once'; date: string };

export interface Task extends Row {
  kidId: string;
  name: string;
  icon: IconKey;
  points: number;
  slot: Slot;
  repeat: Repeat;
  autoApprove: boolean;
  active: boolean;
}

export interface Checkin extends Row {
  kidId: string;
  taskId: string;
  date: string; // YYYY-MM-DD（裝置當地日期）
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  byMemberId: string | null; // 大人代打卡時記錄是誰
  reviewedBy: string | null;
}

export interface LedgerEntry extends Row {
  kidId: string;
  delta: number;
  reason: string;
  refId: string | null;
  byMemberId: string | null;
}

export interface Wish extends Row {
  kidId: string;
  name: string;
  cost: number;
  status: 'active' | 'proposed' | 'archived';
}

export interface WishRequest extends Row {
  kidId: string;
  wishId: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface Snapshot {
  family: Family | null;
  members: Member[];
  kids: Kid[];
  tasks: Task[];
  checkins: Checkin[];
  ledger: LedgerEntry[];
  wishes: Wish[];
  wishRequests: WishRequest[];
}

export const COLLECTIONS = ['members', 'kids', 'tasks', 'checkins', 'ledger', 'wishes', 'wishRequests'] as const;
export type CollectionName = (typeof COLLECTIONS)[number];

export const emptySnapshot = (): Snapshot => ({
  family: null,
  members: [],
  kids: [],
  tasks: [],
  checkins: [],
  ledger: [],
  wishes: [],
  wishRequests: [],
});

export interface Ctx {
  now: Date;
  id: () => string;
  memberId: string | null; // 目前操作的大人；孩子模式為 null
}

export const SLOT_LABEL: Record<Slot, string> = { morning: '早晨', afterschool: '放學', bedtime: '睡前' };
export const ROLE_LABEL: Record<Role, string> = { owner: '家長', coparent: '共同家長', caregiver: '照顧者' };
