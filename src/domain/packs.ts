import type { IconKey } from '@/ui/artKeys';
import type { AgeBand, Slot } from './types';

export interface PackTask {
  name: string;
  icon: IconKey;
  points: number;
  slot: Slot;
  weekdaysOnly?: boolean;
  autoApprove?: boolean;
}

export interface Pack {
  id: string;
  name: string;
  ageBands: AgeBand[];
  tasks: PackTask[];
}

// 依年齡段一鍵套用的任務包（白皮書：任務包 MVP）
export const PACKS: Pack[] = [
  {
    id: 'morning-young',
    name: '3–5 歲早晨包',
    ageBands: ['3-5'],
    tasks: [
      { name: '刷牙', icon: 'tooth', points: 5, slot: 'morning', autoApprove: true },
      { name: '穿衣服', icon: 'shirt', points: 5, slot: 'morning' },
      { name: '吃早餐', icon: 'bowl', points: 5, slot: 'morning' },
    ],
  },
  {
    id: 'bedtime-young',
    name: '3–5 歲睡前包',
    ageBands: ['3-5'],
    tasks: [
      { name: '洗澡', icon: 'bath', points: 5, slot: 'bedtime' },
      { name: '睡前刷牙', icon: 'tooth', points: 5, slot: 'bedtime' },
      { name: '收玩具', icon: 'toy', points: 10, slot: 'bedtime' },
    ],
  },
  {
    id: 'selfcare',
    name: '生活自理包',
    ageBands: ['3-5', '6-8'],
    tasks: [
      { name: '自己穿鞋', icon: 'shoe', points: 5, slot: 'morning' },
      { name: '收餐具', icon: 'bowl', points: 5, slot: 'afterschool' },
      { name: '倒垃圾', icon: 'trash', points: 10, slot: 'afterschool' },
    ],
  },
  {
    id: 'school',
    name: '小學功課包',
    ageBands: ['6-8', '9-12'],
    tasks: [
      { name: '寫功課', icon: 'book', points: 10, slot: 'afterschool', weekdaysOnly: true },
      { name: '整理書包', icon: 'book', points: 5, slot: 'bedtime', weekdaysOnly: true },
      { name: '閱讀 15 分鐘', icon: 'book', points: 10, slot: 'bedtime' },
    ],
  },
  {
    id: 'morning-school',
    name: '6–12 歲早晨包',
    ageBands: ['6-8', '9-12'],
    tasks: [
      { name: '自己起床', icon: 'bed', points: 5, slot: 'morning', weekdaysOnly: true },
      { name: '刷牙洗臉', icon: 'tooth', points: 5, slot: 'morning', autoApprove: true },
      { name: '吃完早餐', icon: 'bowl', points: 5, slot: 'morning' },
    ],
  },
];

export const packsFor = (band: AgeBand) => PACKS.filter((p) => p.ageBands.includes(band));
