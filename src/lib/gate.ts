import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { kv } from '@/data/kv';

// 家長閘門：PIN 只存雜湊值，不上傳雲端。手機版存在系統安全儲存區（Keychain／Keystore），網頁版存在瀏覽器
const isWeb = Platform.OS === 'web';
const store = {
  get: (k: string) => (isWeb ? Promise.resolve(kv.getItem(k)) : SecureStore.getItemAsync(k)),
  set: (k: string, v: string) => (isWeb ? Promise.resolve(kv.setItem(k, v)) : SecureStore.setItemAsync(k, v)),
  del: (k: string) => (isWeb ? Promise.resolve(kv.removeItem(k)) : SecureStore.deleteItemAsync(k)),
};
const PIN_KEY = 'habi_parent_pin_v1';
const SALT = 'habi-island';

const hash = (pin: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}:${pin}`);

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);

export async function setPin(pin: string) {
  if (!isValidPin(pin)) throw new Error('PIN 需為 4 位數字');
  await store.set(PIN_KEY, await hash(pin));
}

export async function hasPin() {
  return !!(await store.get(PIN_KEY));
}

export async function verifyPin(pin: string) {
  const saved = await store.get(PIN_KEY);
  return !!saved && saved === (await hash(pin));
}

export async function clearPin() {
  await store.del(PIN_KEY);
}

export async function biometricAvailable() {
  if (isWeb) return false;
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

export async function unlockWithBiometric() {
  try {
    const r = await LocalAuthentication.authenticateAsync({ promptMessage: '進入大人模式', cancelLabel: '改用 PIN 碼' });
    return r.success;
  } catch {
    return false;
  }
}
