import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { kidLocked, todayTasks } from '@/domain/logic';
import { useStore } from '@/data/store';
import { Avatar } from '@/ui/art';
import { BigButton, Body, H1, Screen } from '@/ui/components';
import { candyAt, colors, toyEdge } from '@/ui/theme';

export default function Pick() {
  const { snap, setDevice } = useStore();
  const now = new Date();
  return (
    <Screen padBottom={40}>
      <View style={{ alignItems: 'center', marginTop: 24, gap: 6 }}>
        <H1>今天誰要上島？</H1>
        <Body soft>點你的好朋友</Body>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, justifyContent: 'center' }}>
        {snap.kids.map((k, i) => {
          const c = candyAt(i + 1);
          const rows = todayTasks(snap, k.id, now);
          const done = rows.filter((r) => r.state !== 'todo').length;
          const locked = kidLocked(snap, k, now);
          return (
            <Pressable
              key={k.id}
              accessibilityRole="button"
              accessibilityLabel={`${k.name}${locked ? '（需升級家庭方案）' : ''}`}
              onPress={() => {
                setDevice({ kidId: k.id });
                router.replace('/(kid)/tasks');
              }}
              style={[
                { width: 168, borderRadius: 32, padding: 18, alignItems: 'center', gap: 8, backgroundColor: c.bg, opacity: locked ? 0.55 : 1 },
                toyEdge(c.edge, 7),
              ]}
            >
              <Avatar kind={k.avatar} size={110} />
              <Text style={{ fontSize: 28, fontWeight: '900', color: colors.ink }}>{k.name}</Text>
              <View style={{ backgroundColor: colors.paper, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 4 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>{locked ? '需升級' : `今天 ${done} / ${rows.length}`}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={{ alignItems: 'center', marginTop: 24, gap: 8 }}>
        <BigButton title="大人模式" kind="plain" onPress={() => router.push('/gate')} accessibilityLabel="大人模式" />
        <Body soft>需要 PIN 碼或 Face ID／指紋</Body>
      </View>
    </Screen>
  );
}
