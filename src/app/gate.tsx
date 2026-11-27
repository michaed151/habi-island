import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ROLE_LABEL } from '@/domain/types';
import { useStore } from '@/data/store';
import { biometricAvailable, hasPin, setPin as savePin, unlockWithBiometric, verifyPin } from '@/lib/gate';
import { BigButton, Body, Chip, H1, Row, Screen } from '@/ui/components';
import { colors, toyEdge } from '@/ui/theme';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

export default function Gate() {
  const { snap, device, setDevice, unlockParent, repoKind } = useStore();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [bio, setBio] = useState(false);
  const [pinSet, setPinSet] = useState(true);
  const members = snap.members;
  const [who, setWho] = useState(device.memberId ?? members.find((m) => m.role === 'owner')?.id ?? null);

  function enter() {
    if (who && who !== device.memberId) setDevice({ memberId: who });
    unlockParent();
    router.replace('/parent/today');
  }

  useEffect(() => {
    (async () => {
      setPinSet(await hasPin());
      const ok = await biometricAvailable();
      setBio(ok);
      if (ok && (await unlockWithBiometric())) enter();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function press(k: string) {
    if (k === '⌫') return setPin(pin.slice(0, -1));
    if (!k || pin.length >= 4) return;
    const next = pin + k;
    setPin(next);
    if (next.length === 4) {
      if (!pinSet) {
        // 這台裝置第一次進大人模式（例如家人用邀請碼加入後）：直接設定 PIN
        await savePin(next);
        return enter();
      }
      if (await verifyPin(next)) enter();
      else {
        setError('PIN 碼不對，再試一次');
        setPin('');
      }
    }
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <View style={{ alignItems: 'center', gap: 6, marginTop: 12 }}>
        <H1>大人模式</H1>
        <Body soft>{pinSet ? '輸入 4 位數 PIN 碼' : '第一次在這台裝置使用：請設定 4 位數 PIN 碼'}</Body>
      </View>
      {/* 同一台裝置多位大人輪流用時選身分；雲端模式身分由登入帳號決定 */}
      {repoKind === 'local' && members.length > 1 && (
        <Row style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {members.map((m) => (
            <Chip key={m.id} label={`${m.name}（${ROLE_LABEL[m.role]}）`} active={who === m.id} onPress={() => setWho(m.id)} />
          ))}
        </Row>
      )}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16, marginVertical: 8 }} accessibilityLabel={`已輸入 ${pin.length} 位`}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: i < pin.length ? colors.ink : colors.line }} />
        ))}
      </View>
      {!!error && <Text style={{ color: colors.danger, textAlign: 'center', fontWeight: '700' }}>{error}</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14, paddingHorizontal: 20 }}>
        {KEYS.map((k, i) =>
          k ? (
            <Pressable
              key={i}
              accessibilityRole="button"
              accessibilityLabel={k === '⌫' ? '刪除' : k}
              onPress={() => press(k)}
              style={[{ width: 84, height: 72, borderRadius: 24, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' }, toyEdge(colors.creamEdge, 5)]}
            >
              <Text style={{ fontSize: 28, fontWeight: '800', color: colors.ink }}>{k}</Text>
            </Pressable>
          ) : (
            <View key={i} style={{ width: 84, height: 72 }} />
          ),
        )}
      </View>
      {bio && <BigButton title="使用 Face ID／指紋" kind="plain" onPress={async () => (await unlockWithBiometric()) && enter()} />}
      <BigButton title="回孩子模式" kind="ghost" onPress={() => router.replace('/pick')} />
    </Screen>
  );
}
