import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as A from '@/domain/actions';
import { can, SLOT_ORDER } from '@/domain/logic';
import { packsFor } from '@/domain/packs';
import { SLOT_LABEL, type Repeat } from '@/domain/types';
import { useStore, useWho } from '@/data/store';
import { TaskIcon } from '@/ui/art';
import { Badge, BigButton, Body, Card, Chip, H2, Row, Screen } from '@/ui/components';
import { ParentTitle } from '@/ui/ParentBits';
import { colors } from '@/ui/theme';

const DAY = ['日', '一', '二', '三', '四', '五', '六'];
export const repeatText = (r: Repeat) =>
  r.kind === 'daily' ? '每天' : r.kind === 'once' ? `只有 ${r.date}` : r.days.length === 5 && !r.days.includes(0) && !r.days.includes(6) ? '週一至週五' : `每週${r.days.map((d) => DAY[d]).join('、')}`;

export default function ParentTasks() {
  const { snap, actAsParent, device } = useStore();
  const { me } = useWho();
  const [kidId, setKidId] = useState(device.kidId ?? snap.kids[0]?.id ?? null);
  const kid = snap.kids.find((k) => k.id === kidId) ?? null;
  const mayEdit = can(me?.role ?? null, 'editRules', snap.family);
  const tasks = snap.tasks.filter((t) => t.kidId === kidId && t.active);

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <ParentTitle title="任務" family={snap.family} />
      <Row style={{ flexWrap: 'wrap' }}>
        {snap.kids.map((k) => (
          <Chip key={k.id} label={k.name} active={k.id === kidId} onPress={() => setKidId(k.id)} />
        ))}
      </Row>
      {!kid && <Body>先到「家庭」加入孩子。</Body>}

      {kid && mayEdit && (
        <Card bg="#E3EFF9" edge="#C4D9EB">
          <H2>一鍵套用任務包</H2>
          <Row style={{ flexWrap: 'wrap' }}>
            {packsFor(kid.ageBand).map((p) => (
              <BigButton key={p.id} title={p.name} kind="plain" small onPress={() => actAsParent((s, ctx) => A.applyPack(s, kid.id, p.id, ctx))} />
            ))}
          </Row>
        </Card>
      )}

      {kid &&
        SLOT_ORDER.map((slot) => {
          const list = tasks.filter((t) => t.slot === slot);
          if (!list.length) return null;
          return (
            <View key={slot} style={{ gap: 8 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: colors.inkSoft }}>{SLOT_LABEL[slot]}</Text>
              {list.map((t) => (
                <Pressable
                  key={t.id}
                  accessibilityRole="button"
                  accessibilityLabel={`編輯 ${t.name}`}
                  disabled={!mayEdit}
                  onPress={() => router.push({ pathname: '/parent/task-edit', params: { id: t.id } })}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.paper, borderRadius: 18, padding: 12 }}
                >
                  <TaskIcon icon={t.icon} size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>{t.name}</Text>
                    <Text style={{ fontSize: 13, color: colors.inkSoft }}>
                      {repeatText(t.repeat)}・+{t.points} 星貝
                    </Text>
                  </View>
                  {t.autoApprove && <Badge text="免審" />}
                </Pressable>
              ))}
            </View>
          );
        })}

      {kid && tasks.length === 0 && <Body soft>還沒有任務，可以套用任務包或自己新增。</Body>}
      {kid && mayEdit && <BigButton title="＋ 新增任務" onPress={() => router.push({ pathname: '/parent/task-edit', params: { kidId: kid.id } })} />}
      {!mayEdit && <Body soft>照顧者只能查看任務，修改請找家長。</Body>}
    </Screen>
  );
}
