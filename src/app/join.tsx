import { router } from 'expo-router';
import React, { useState } from 'react';
import { useStore } from '@/data/store';
import { ensureSession, supabase } from '@/data/supabase';
import { notice } from '@/lib/dialog';
import { BigButton, Body, Card, Chip, Field, H1, Row, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Join() {
  const { connectCloud } = useStore();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'coparent' | 'caregiver'>('coparent');
  const [busy, setBusy] = useState(false);

  async function join() {
    setBusy(true);
    try {
      await ensureSession();
      const { error } = await supabase!.rpc('join_family', { code: code.trim(), member_name: name.trim(), member_role: role });
      if (error) throw new Error(error.message);
      await connectCloud();
      router.replace('/pick');
    } catch (e) {
      notice('無法加入', String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <H1>加入家人的家庭</H1>
      <Body soft>請建立家庭的家長打開「大人模式 → 家庭」，把上面的 6 碼邀請碼告訴你。</Body>
      <Card>
        <Field label="邀請碼（6 碼）" value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} autoCapitalize="characters" />
        <Field label="孩子怎麼稱呼你" value={name} onChangeText={setName} placeholder="例如：爸爸、阿嬤" />
        <Row>
          <Chip label="共同家長" active={role === 'coparent'} onPress={() => setRole('coparent')} />
          <Chip label="照顧者" active={role === 'caregiver'} onPress={() => setRole('caregiver')} />
        </Row>
        <BigButton title="加入" onPress={join} disabled={busy || code.length < 6 || !name.trim()} />
      </Card>
      <BigButton title="返回" kind="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
