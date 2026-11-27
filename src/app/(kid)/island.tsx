import React from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { approvedCount, island } from '@/domain/logic';
import { useStore, useWho } from '@/data/store';
import { IslandArt } from '@/ui/art';
import { Body, Card, H1, H2, Row, Screen } from '@/ui/components';
import { colors, toyEdge } from '@/ui/theme';

export default function KidIsland() {
  const { snap } = useStore();
  const { kid } = useWho();
  const { width } = useWindowDimensions();
  if (!kid) return <Screen><Body>還沒有孩子。</Body></Screen>;
  const count = approvedCount(snap, kid.id);
  const isl = island(count);
  const artW = Math.min(width - 32, 520);
  const segments = 10;
  const filled = Math.round(isl.ratio * segments);

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>{kid.name}的島</H1>
        <View style={[{ backgroundColor: colors.paper, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 }, toyEdge(colors.creamEdge, 4)]}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>完成 {count} 次</Text>
        </View>
      </Row>

      <View style={[{ borderRadius: 36, overflow: 'hidden' }, toyEdge('#5DB3DF', 6)]}>
        <IslandArt unlocked={isl.unlocked} width={artW} height={(artW * 300) / 358} />
        <View style={{ position: 'absolute', left: 16, top: 16, backgroundColor: colors.paper, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 6 }}>
          <Text style={{ fontSize: 16, fontWeight: '900', color: colors.ink }}>
            Lv.{isl.level} {isl.title}
          </Text>
        </View>
      </View>

      <Card>
        <H2>{isl.next ? `再 ${isl.next.remaining} 次長出${isl.next.label}！` : '小島全部蓋好了！'}</H2>
        <Body soft>小島只會長大，不會變小</Body>
        <View style={{ flexDirection: 'row', gap: 6 }} accessibilityLabel={`進度 ${filled} / ${segments}`}>
          {Array.from({ length: segments }, (_, i) => (
            <View key={i} style={{ flex: 1, height: 18, borderRadius: 9, backgroundColor: i < filled ? colors.green : colors.line }} />
          ))}
        </View>
      </Card>

      {isl.upcoming.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {isl.upcoming.map((u) => (
            <View key={u.label} style={[{ flex: 1, backgroundColor: colors.paper, borderRadius: 24, padding: 12, alignItems: 'center' }, toyEdge(colors.creamEdge, 5)]}>
              <Text style={{ fontSize: 16, fontWeight: '900', color: colors.ink }}>{u.label}</Text>
              <Text style={{ fontSize: 14, color: colors.inkSoft, fontWeight: '600' }}>再 {u.remaining} 次</Text>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
