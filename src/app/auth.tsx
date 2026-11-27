import { router } from 'expo-router';
import React, { useState } from 'react';
import { Alert } from 'react-native';
import { useStore } from '@/data/store';
import { supabase } from '@/data/supabase';
import { BigButton, Body, Field, H1, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Auth() {
  const { switchMode } = useStore();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!supabase) {
    return (
      <Screen bg={colors.parentBg}>
        <H1>尚未設定雲端</H1>
        <Body>請在專案根目錄建立 .env.local，填入 Supabase 網址與 publishable key 後重新啟動。</Body>
        <BigButton title="改用這台裝置模式" onPress={() => { switchMode('local'); router.replace('/'); }} />
      </Screen>
    );
  }

  async function send() {
    setBusy(true);
    const { error } = await supabase!.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
    setBusy(false);
    if (error) return Alert.alert('寄送失敗', error.message);
    setSent(true);
  }

  async function verify() {
    setBusy(true);
    const { error } = await supabase!.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
    setBusy(false);
    if (error) return Alert.alert('驗證碼不正確', error.message);
    switchMode('cloud'); // 重新載入雲端資料
    router.replace('/');
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <H1>用 Email 登入</H1>
      <Body soft>我們會寄一組 6 位數驗證碼到你的信箱，不需要設定密碼。</Body>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@example.com" />
      {!sent ? (
        <BigButton title="寄驗證碼" onPress={send} disabled={busy || !/^\S+@\S+\.\S+$/.test(email.trim())} />
      ) : (
        <>
          <Field label="6 位數驗證碼" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" autoComplete="one-time-code" />
          <BigButton title="登入" onPress={verify} disabled={busy || code.length < 6} />
          <BigButton title="重新寄送" kind="ghost" onPress={send} disabled={busy} />
        </>
      )}
      <BigButton title="先在這台裝置使用" kind="ghost" onPress={() => { switchMode('local'); router.replace('/'); }} />
    </Screen>
  );
}
