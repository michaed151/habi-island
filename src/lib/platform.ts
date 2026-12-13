import { Platform } from 'react-native';

const ua = () => (Platform.OS === 'web' && typeof navigator !== 'undefined' ? navigator.userAgent : '');

/** iPhone／iPad 用 Safari 等瀏覽器開啟（還沒加入主畫面） */
export function isIosBrowserTab() {
  if (Platform.OS !== 'web') return false;
  const iOS = /iPhone|iPad|iPod/.test(ua()) || (/Macintosh/.test(ua()) && typeof document !== 'undefined' && 'ontouchend' in document);
  const standalone =
    (typeof navigator !== 'undefined' && (navigator as any).standalone === true) ||
    (typeof window !== 'undefined' && window.matchMedia?.('(display-mode: standalone)').matches);
  return iOS && !standalone;
}

export const isAndroidWeb = () => Platform.OS === 'web' && /Android/.test(ua());

/** GitHub 自動產生的 APK 固定下載網址（建置時寫入） */
export const APK_URL = process.env.EXPO_PUBLIC_APK_URL ?? '';

export function newRecoveryCode(rand: () => number = Math.random) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = () => Array.from({ length: 4 }, () => chars[Math.floor(rand() * chars.length)]).join('');
  return `${pick()}-${pick()}`;
}
