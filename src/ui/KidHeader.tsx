import { router } from 'expo-router';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { approvedCount, balance, island } from '@/domain/logic';
import type { Kid, Snapshot } from '@/domain/types';
import { Avatar } from './art';
import { Card, ProgressBar, ShellPill } from './components';
import { colors } from './theme';

export function KidHeader({ snap, kid }: { snap: Snapshot; kid: Kid }) {
  const isl = island(approvedCount(snap, kid.id));
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="換人" onPress={() => router.push('/pick')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
          <Avatar kind={kid.avatar} size={72} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 30, fontWeight: '900', color: colors.ink }} numberOfLines={1}>{kid.name} ▾</Text>
            <Text style={{ fontSize: 14, color: colors.inkSoft, fontWeight: '600' }}>今天也要加油喔！</Text>
          </View>
        </Pressable>
        <ShellPill value={balance(snap, kid.id)} />
      </View>
      <View style={{ borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.line, paddingTop: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontSize: 17, fontWeight: '900', color: colors.ink }}>Lv.{isl.level} {isl.title}</Text>
          <Text style={{ fontSize: 14, color: colors.inkSoft, fontWeight: '600' }}>
            {isl.next ? `再 ${isl.next.remaining} 次升級` : '已經是最高等級'}
          </Text>
        </View>
        <ProgressBar ratio={isl.ratio} />
      </View>
    </Card>
  );
}
