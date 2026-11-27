import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { localRepo } from '@/data/localRepo';
import { useStore } from '@/data/store';
import { supabase } from '@/data/supabase';
import { BigButton, Body, Card, Chip, Field, H1, H2, Row, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Join() {
  const { reload, uploadLocal } = useStore();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'coparent' | 'caregiver'>('coparent');
  const [hasLocal, setHasLocal] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    localRepo.load().then((s) => setHasLocal(!!s.family));
  }, []);

  async function join() {
    setBusy(true);
    const { error } = await supabase!.rpc('join_family', { code: code.trim(), member_name: name.trim(), member_role: role });
    if (error) {
      setBusy(false);
      return Alert.alert('無法加入', error.message);
    }
    await reload();
    setBusy(false);
    router.replace('/pick');
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <H1>登入成功</H1>
      <Card>
        <H2>建立新家庭</H2>
        <Body soft>你是第一個使用的家長。</Body>
        <BigButton title="建立家庭" onPress={() => router.replace('/onboarding')} />
      </Card>
      <Card>
        <H2>加入家人的家庭</H2>
        <Field label="邀請碼（6 碼）" value={code} onChangeText={(t) => setCode(t.toUpperCase().slice(0, 6))} autoCapitalize="characters" />
        <Field label="孩子怎麼稱呼你" value={name} onChangeText={setName} placeholder="例如：爸爸、阿嬤" />
        <Row>
          <Chip label="共同家長" active={role === 'coparent'} onPress={() => setRole('coparent')} />
          <Chip label="照顧者" active={role === 'caregiver'} onPress={() => setRole('caregiver')} />
        </Row>
        <BigButton title="加入" onPress={join} disabled={busy || code.length < 6 || !name.trim()} />
      </Card>
      {hasLocal && (
        <Card>
          <H2>這台裝置已有資料</H2>
          <Body soft>把之前在這台手機建立的家庭、孩子和紀錄上傳到雲端。</Body>
          <BigButton
            title="上傳到雲端"
            kind="plain"
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              try {
                await uploadLocal();
                router.replace('/pick');
              } catch (e) {
                Alert.alert('上傳失敗', String((e as Error)?.message ?? e));
              } finally {
                setBusy(false);
              }
            }}
          />
        </Card>
      )}
    </Screen>
  );
}
