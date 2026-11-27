import { router } from 'expo-router';
import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import * as A from '@/domain/actions';
import { balance, can, dateKey, pendingCheckins, todayTasks } from '@/domain/logic';
import { useStore, useWho } from '@/data/store';
import { Avatar } from '@/ui/art';
import { BigButton, Body, Card, Chip, Field, H2, ProgressBar, Row, Screen } from '@/ui/components';
import { BackToKids, ParentTitle } from '@/ui/ParentBits';
import { colors } from '@/ui/theme';

export default function ParentToday() {
  const { snap, actAsParent } = useStore();
  const { me } = useWho();
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [adjKid, setAdjKid] = useState<string | null>(null);
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('');
  const now = new Date();
  const pending = pendingCheckins(snap);
  const mayReview = can(me?.role ?? null, 'review', snap.family);
  const mayAdjust = can(me?.role ?? null, 'adjustPoints', snap.family);

  const kidName = (id: string) => snap.kids.find((k) => k.id === id)?.name ?? '';
  const taskOf = (id: string) => snap.tasks.find((t) => t.id === id);

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <ParentTitle title="今日" family={snap.family} />
      <Text style={{ color: colors.inkSoft, fontSize: 14 }}>
        {now.getMonth() + 1} 月 {now.getDate()} 日・{me ? `${me.name}` : ''}
      </Text>

      <Card bg="#E3EFF9" edge="#C4D9EB">
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <H2>待審核 {pending.length} 筆</H2>
            <Body soft>{pending.length ? '孩子等著星貝入帳喔' : '全部審完了，辛苦了'}</Body>
          </View>
          {mayReview && (
            <BigButton title="全部通過" small disabled={!pending.length} onPress={() => actAsParent((s, ctx) => A.approveAll(s, ctx))} />
          )}
        </Row>
      </Card>

      {snap.wishRequests.some((r) => r.status === 'pending') && (
        <BigButton
          title={`有 ${snap.wishRequests.filter((r) => r.status === 'pending').length} 個願望等你同意`}
          kind="plain"
          small
          onPress={() => router.push('/parent/wishes')}
        />
      )}

      {pending.map((c) => {
        const t = taskOf(c.taskId);
        const kid = snap.kids.find((k) => k.id === c.kidId);
        const time = new Date(c.createdAt);
        return (
          <Card key={c.id} style={{ gap: 10 }}>
            <Row>
              {kid && <Avatar kind={kid.avatar} size={40} />}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>
                  {kidName(c.kidId)}・{t?.name ?? '任務'}
                </Text>
                <Text style={{ fontSize: 13, color: colors.inkSoft }}>
                  {`${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}`}　+{t?.points ?? 0} 星貝
                  {c.date !== dateKey(now) ? `（${c.date}）` : ''}
                </Text>
              </View>
              {mayReview && (
                <>
                  <BigButton title="退回" kind="plain" small onPress={() => { setRejecting(c.id); setNote(''); }} />
                  <BigButton title="通過" kind="success" small onPress={() => actAsParent((s, ctx) => A.review(s, { checkinId: c.id, approve: true }, ctx))} />
                </>
              )}
            </Row>
            {rejecting === c.id && (
              <View style={{ gap: 8 }}>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="附一句話（例如：釦子再扣好）"
                  accessibilityLabel="退回原因"
                  style={{ minHeight: 48, borderWidth: 2, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 12, fontSize: 16, color: colors.ink }}
                />
                <Row>
                  <BigButton title="取消" kind="ghost" small onPress={() => setRejecting(null)} />
                  <BigButton
                    title="確定退回"
                    kind="danger"
                    small
                    onPress={() => {
                      actAsParent((s, ctx) => A.review(s, { checkinId: c.id, approve: false, note }, ctx));
                      setRejecting(null);
                    }}
                  />
                </Row>
              </View>
            )}
          </Card>
        );
      })}

      <H2>孩子進度</H2>
      {snap.kids.map((k) => {
        const rows = todayTasks(snap, k.id, now);
        const done = rows.filter((r) => r.state === 'done').length;
        return (
          <Card key={k.id} style={{ gap: 8 }}>
            <Row>
              <Avatar kind={k.avatar} size={36} />
              <Text style={{ flex: 1, fontSize: 17, fontWeight: '800', color: colors.ink }}>{k.name}</Text>
              <Text style={{ fontSize: 15, color: colors.inkSoft }}>
                {done} / {rows.length}・星貝 {balance(snap, k.id)}
              </Text>
            </Row>
            <ProgressBar ratio={rows.length ? done / rows.length : 0} color={colors.blue} height={10} />
          </Card>
        );
      })}

      {mayAdjust && snap.kids.length > 0 && (
        <Card>
          <H2>手動加減星貝</H2>
          <Row style={{ flexWrap: 'wrap' }}>
            {snap.kids.map((k) => (
              <Chip key={k.id} label={k.name} active={adjKid === k.id} onPress={() => setAdjKid(k.id)} />
            ))}
          </Row>
          <Field label="數量（減少請加負號）" value={delta} onChangeText={setDelta} keyboardType="numbers-and-punctuation" placeholder="例如：10 或 -5" />
          <Field label="原因（孩子看得到）" value={reason} onChangeText={setReason} placeholder="例如：主動幫忙擺碗筷" />
          <BigButton
            title="確定"
            small
            disabled={!adjKid}
            onPress={() => {
              const ok = actAsParent((s, ctx) => A.adjustPoints(s, { kidId: adjKid!, delta: Number(delta), reason }, ctx));
              if (ok) {
                setDelta('');
                setReason('');
              }
            }}
          />
        </Card>
      )}

      <BackToKids />
    </Screen>
  );
}
