import * as Crypto from 'expo-crypto';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

// 家長閘門：PIN 只存雜湊值在系統安全儲存區（iOS Keychain／Android Keystore），不上傳雲端
const PIN_KEY = 'habi_parent_pin_v1';
const SALT = 'habi-island';

const hash = (pin: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${SALT}:${pin}`);

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);

export async function setPin(pin: string) {
  if (!isValidPin(pin)) throw new Error('PIN 需為 4 位數字');
  await SecureStore.setItemAsync(PIN_KEY, await hash(pin));
}

export async function hasPin() {
  return !!(await SecureStore.getItemAsync(PIN_KEY));
}

export async function verifyPin(pin: string) {
  const saved = await SecureStore.getItemAsync(PIN_KEY);
  return !!saved && saved === (await hash(pin));
}

export async function clearPin() {
  await SecureStore.deleteItemAsync(PIN_KEY);
}

export async function biometricAvailable() {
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
