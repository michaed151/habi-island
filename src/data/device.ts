import 'expo-sqlite/localStorage/install';

/** 這台裝置自己的設定（不跨裝置同步）：哪位大人在用、目前選的孩子 */
export interface DeviceState {
  memberId: string | null;
  kidId: string | null;
  remindersOn: boolean;
}

const KEY = 'habi.device.v1';
const empty: DeviceState = { memberId: null, kidId: null, remindersOn: false };

export function loadDevice(): DeviceState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

export function saveDevice(d: DeviceState) {
  localStorage.setItem(KEY, JSON.stringify(d));
}

export function wipeDevice() {
  localStorage.removeItem(KEY);
}
