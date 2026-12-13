// 手機版：用 expo-sqlite 提供的 localStorage
import 'expo-sqlite/localStorage/install';

export const kv: Storage = globalThis.localStorage;
