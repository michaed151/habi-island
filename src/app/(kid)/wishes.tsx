import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import * as A from '@/domain/actions';
import { balance, kidLocked } from '@/domain/logic';
import { useStore, useWho } from '@/data/store';
import { TaskIcon } from '@/ui/art';
import { BigButton, Body, Card, H1, H2, ProgressBar, Row, Screen, ShellPill } from '@/ui/components';
import { candyAt, colors, toyEdge } from '@/ui/theme';

export default function KidWishes() {
  const { snap, actAsKid } = useStore();
  const { kid } = useWho();
  const [newWish, setNewWish] = useState('');
  const [asking, setAsking] = useState(false);
  if (!kid) return <Screen><Body>還沒有孩子。</Body></Screen>;
  const now = new Date();
  const bal = balance(snap, kid.id);
  const locked = kidLocked(snap, kid, now);
  const wishes = snap.wishes.filter((w) => w.kidId === kid.id && w.status !== 'archived');
  const pendingFor = (wishId: string) => snap.wishRequests.some((r) => r.wishId === wishId && r.status === 'pending');

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>我的願望</H1>
        <ShellPill value={bal} />
      </Row>
      {locked && <Body>免費版只能讓 1 位孩子使用，請爸媽升級家庭方案。</Body>}

      {!locked &&
        wishes.map((w, i) => {
          const c = candyAt(i + 3);
          if (w.status === 'proposed') {
            return (
              <Card key={w.id} bg={colors.paper}>
                <H2>{w.name}</H2>
                <Body soft>你提出的新願望，等爸媽決定要幾個星貝</Body>
              </Card>
            );
          }
          const waiting = pendingFor(w.id);
          const enough = bal >= w.cost;
          return (
            <View key={w.id} style={[{ backgroundColor: c.bg, borderRadius: 32, padding: 16, gap: 10 }, toyEdge(c.edge, 6)]}>
              <Row>
                <TaskIcon icon="star" size={56} soft={c.soft} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 22, fontWeight: '900', color: colors.ink }}>{w.name}</Text>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: c.ink }}>
                    {w.cost} 星貝{!enough && !waiting ? `・還差 ${w.cost - bal}` : ''}
                  </Text>
                </View>
              </Row>
              {waiting ? (
                <BigButton title="等爸媽同意中…" kind="plain" />
              ) : enough ? (
                <BigButton title="我要換！" onPress={() => actAsKid((s, ctx) => A.requestWish(s, { kidId: kid.id, wishId: w.id }, ctx))} />
              ) : (
                <ProgressBar ratio={bal / w.cost} color={colors.green} height={18} />
              )}
            </View>
          );
        })}

      {!locked && wishes.length === 0 && (
        <Card>
          <H2>還沒有願望</H2>
          <Body soft>說說你想要什麼，爸媽會幫你訂好要幾個星貝。</Body>
        </Card>
      )}

      {!locked &&
        (asking ? (
          <Card>
            <H2>我想要…</H2>
            <TextInput
              value={newWish}
              onChangeText={setNewWish}
              placeholder="例如：去動物園"
              accessibilityLabel="新願望"
              style={{ minHeight: 52, borderWidth: 2, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 14, fontSize: 18, color: colors.ink }}
            />
            <Row>
              <BigButton title="取消" kind="ghost" small onPress={() => setAsking(false)} />
              <BigButton
                title="送給爸媽"
                small
                disabled={!newWish.trim()}
                onPress={() => {
                  if (actAsKid((s, ctx) => A.proposeWish(s, { kidId: kid.id, name: newWish }, ctx))) {
                    setNewWish('');
                    setAsking(false);
                  }
                }}
              />
            </Row>
          </Card>
        ) : (
          <BigButton title="＋ 我有新願望" kind="plain" onPress={() => setAsking(true)} />
        ))}
    </Screen>
  );
}
