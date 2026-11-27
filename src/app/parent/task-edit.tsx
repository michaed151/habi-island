import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, Switch, Text, View } from 'react-native';
import * as A from '@/domain/actions';
import { dateKey } from '@/domain/logic';
import { SLOT_LABEL, type Repeat, type Slot } from '@/domain/types';
import { useStore } from '@/data/store';
import { ICONS, TaskIcon, type IconKey } from '@/ui/art';
import { BigButton, Body, Chip, Field, H1, Row, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

const DAY = ['日', '一', '二', '三', '四', '五', '六'];

export default function TaskEdit() {
  const params = useLocalSearchParams<{ id?: string; kidId?: string }>();
  const { snap, actAsParent } = useStore();
  const existing = snap.tasks.find((t) => t.id === params.id);
  const kidId = existing?.kidId ?? params.kidId ?? snap.kids[0]?.id;
  const [name, setName] = useState(existing?.name ?? '');
  const [icon, setIcon] = useState<IconKey>(existing?.icon ?? 'star');
  const [points, setPoints] = useState(existing?.points ?? 5);
  const [slot, setSlot] = useState<Slot>(existing?.slot ?? 'morning');
  const [repeat, setRepeat] = useState<Repeat>(existing?.repeat ?? { kind: 'daily' });
  const [autoApprove, setAutoApprove] = useState(existing?.autoApprove ?? false);

  if (!kidId) return <Screen bg={colors.parentBg}><Body>請先加入孩子。</Body></Screen>;

  const days = repeat.kind === 'weekdays' ? repeat.days : [];
  const toggleDay = (d: number) => {
    const next = days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort();
    setRepeat({ kind: 'weekdays', days: next });
  };

  function save() {
    if (repeat.kind === 'weekdays' && repeat.days.length === 0) return Alert.alert('提醒', '請至少選一天');
    const ok = actAsParent((s, ctx) => A.upsertTask(s, { id: existing?.id, kidId: kidId!, name, icon, points, slot, repeat, autoApprove }, ctx));
    if (ok) router.back();
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <H1>{existing ? '編輯任務' : '新增任務'}</H1>
      <Field label="任務名稱" value={name} onChangeText={setName} placeholder="例如：自己收碗" />
      <Text style={{ fontWeight: '800', fontSize: 15, color: colors.ink }}>圖示</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        {ICONS.map((i) => (
          <Pressable
            key={i.key}
            accessibilityRole="button"
            accessibilityLabel={i.label}
            accessibilityState={{ selected: icon === i.key }}
            onPress={() => setIcon(i.key)}
            style={{ borderRadius: 30, borderWidth: 3, borderColor: icon === i.key ? colors.blue : 'transparent' }}
          >
            <TaskIcon icon={i.key} size={52} />
          </Pressable>
        ))}
      </Row>
      <Text style={{ fontWeight: '800', fontSize: 15, color: colors.ink }}>星貝</Text>
      <Row>
        <BigButton title="－" kind="plain" small onPress={() => setPoints(Math.max(1, points - 1))} accessibilityLabel="減少星貝" />
        <Text style={{ fontSize: 28, fontWeight: '900', color: colors.ink, minWidth: 56, textAlign: 'center' }}>{points}</Text>
        <BigButton title="＋" kind="plain" small onPress={() => setPoints(Math.min(999, points + 1))} accessibilityLabel="增加星貝" />
      </Row>
      <Text style={{ fontWeight: '800', fontSize: 15, color: colors.ink }}>時段</Text>
      <Row>
        {(['morning', 'afterschool', 'bedtime'] as Slot[]).map((s) => (
          <Chip key={s} label={SLOT_LABEL[s]} active={slot === s} onPress={() => setSlot(s)} />
        ))}
      </Row>
      <Text style={{ fontWeight: '800', fontSize: 15, color: colors.ink }}>重複</Text>
      <Row style={{ flexWrap: 'wrap' }}>
        <Chip label="每天" active={repeat.kind === 'daily'} onPress={() => setRepeat({ kind: 'daily' })} />
        <Chip label="指定星期" active={repeat.kind === 'weekdays'} onPress={() => setRepeat({ kind: 'weekdays', days: [1, 2, 3, 4, 5] })} />
        <Chip label="只有今天" active={repeat.kind === 'once'} onPress={() => setRepeat({ kind: 'once', date: dateKey(new Date()) })} />
      </Row>
      {repeat.kind === 'weekdays' && (
        <Row style={{ flexWrap: 'wrap' }}>
          {DAY.map((d, i) => (
            <Chip key={d} label={d} active={days.includes(i)} onPress={() => toggleDay(i)} />
          ))}
        </Row>
      )}
      <Row style={{ justifyContent: 'space-between', backgroundColor: colors.paper, borderRadius: 18, padding: 14 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>免審</Text>
          <Body soft>孩子打卡就直接入帳，不用等你確認</Body>
        </View>
        <Switch value={autoApprove} onValueChange={setAutoApprove} accessibilityLabel="免審" />
      </Row>
      <BigButton title="儲存" onPress={save} disabled={!name.trim()} />
      {existing && (
        <BigButton
          title="刪除這個任務"
          kind="danger"
          onPress={() =>
            Alert.alert('刪除任務', `確定刪除「${existing.name}」？過去的打卡紀錄會保留。`, [
              { text: '取消', style: 'cancel' },
              { text: '刪除', style: 'destructive', onPress: () => actAsParent((s, ctx) => A.archiveTask(s, existing.id, ctx)) && router.back() },
            ])
          }
        />
      )}
      <BigButton title="取消" kind="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
