import { router } from 'expo-router';
import React, { useState } from 'react';
import { useStore } from '@/data/store';
import { ensureSession, supabase } from '@/data/supabase';
import { notice } from '@/lib/dialog';
import { BigButton, Body, Card, Field, H1, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Recover() {
  const { connectCloud } = useStore();
  const [code, setCode] = useState('');
  const [recovery, setRecovery] = useState('');
  const [busy, setBusy] = useState(false);

  async function recover() {
    setBusy(true);
    try {
      await ensureSession();
      const { error } = await supabase!.rpc('recover_family', { code: code.trim(), recovery: recovery.trim() });
      if (error) throw new Error(error.message);
      await connectCloud();
      notice('已找回家庭', '第一次進入大人模式時，請在這支手機重新設定 PIN 碼。');
      router.replace('/pick');
    } catch (e) {
      notice('找回失敗', String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <H1>用恢復碼找回家庭</H1>
      <Body soft>輸入建立家庭時保存的「家庭代碼」與「恢復碼」。找回後這支手機會成為家長，舊手機的家長身分會失效。</Body>
      <Card>
        <Field label="家庭代碼（6 碼）" value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} autoCapitalize="characters" />
        <Field label="恢復碼（XXXX-XXXX）" value={recovery} onChangeText={(t) => setRecovery(t.toUpperCase())} autoCapitalize="characters" />
        <BigButton title="找回家庭" onPress={recover} disabled={busy || code.length < 6 || recovery.replace('-', '').length < 8} />
      </Card>
      <BigButton title="返回" kind="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
