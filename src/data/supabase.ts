import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { kv } from './kv';

// 金鑰從 .env.local 讀取（EXPO_PUBLIC_ 開頭的值本來就是公開的，不可放資料庫密碼或 secret key）
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const cloudConfigured = !!url && !!key;

export const supabase: SupabaseClient | null = cloudConfigured
  ? createClient(url!, key!, {
      auth: { storage: kv, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    })
  : null;

/** 免登入模式：沒有登入狀態時自動建立一個匿名帳號（家庭資料靠邀請碼與恢復碼串起來） */
export async function ensureSession(): Promise<string> {
  if (!supabase) throw new Error('尚未設定雲端');
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return data.session.user.id;
  const { data: d2, error } = await supabase.auth.signInAnonymously();
  if (error || !d2.user) throw new Error(error?.message ?? '無法連線到雲端，請確認網路');
  return d2.user.id;
}

if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
