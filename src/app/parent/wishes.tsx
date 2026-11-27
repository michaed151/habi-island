import React, { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import * as A from '@/domain/actions';
import { balance, can } from '@/domain/logic';
import { useStore, useWho } from '@/data/store';
import { BigButton, Body, Card, Chip, Field, H2, Row, Screen } from '@/ui/components';
import { ParentTitle } from '@/ui/ParentBits';
import { colors } from '@/ui/theme';

export default function ParentWishes() {
  const { snap, actAsParent, device } = useStore();
  const { me } = useWho();
  const [kidId, setKidId] = useState(device.kidId ?? snap.kids[0]?.id ?? null);
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [pricing, setPricing] = useState<Record<string, string>>({});
  const mayEdit = can(me?.role ?? null, 'editRules', snap.family);
  const kid = snap.kids.find((k) => k.id === kidId) ?? null;

  const requests = snap.wishRequests.filter((r) => r.status === 'pending');
  const wishOf = (id: string) => snap.wishes.find((w) => w.id === id);
  const kidName = (id: string) => snap.kids.find((k) => k.id === id)?.name ?? '';
  const proposed = snap.wishes.filter((w) => w.status === 'proposed');
  const active = snap.wishes.filter((w) => w.kidId === kidId && w.status === 'active');

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <ParentTitle title="願望" family={snap.family} />

      <H2>兌換申請 {requests.length ? `(${requests.length})` : ''}</H2>
      {requests.length === 0 && <Body soft>目前沒有孩子申請兌換。</Body>}
      {requests.map((r) => {
        const w = wishOf(r.wishId);
        return (
          <Card key={r.id}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>
              {kidName(r.kidId)}想換「{w?.name}」
            </Text>
            <Body soft>
              需要 {w?.cost} 星貝・目前有 {balance(snap, r.kidId)}
            </Body>
            {mayEdit && (
              <Row>
                <BigButton title="之後再說" kind="plain" small onPress={() => actAsParent((s, ctx) => A.reviewWishRequest(s, { requestId: r.id, approve: false }, ctx))} />
                <BigButton title="同意兌換" kind="success" small onPress={() => actAsParent((s, ctx) => A.reviewWishRequest(s, { requestId: r.id, approve: true }, ctx))} />
              </Row>
            )}
          </Card>
        );
      })}

      {proposed.length > 0 && <H2>孩子提出的新願望</H2>}
      {proposed.map((w) => (
        <Card key={w.id}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>
            {kidName(w.kidId)}：{w.name}
          </Text>
          {mayEdit && (
            <>
              <Field
                label="要幾個星貝？"
                keyboardType="number-pad"
                value={pricing[w.id] ?? ''}
                onChangeText={(t) => setPricing({ ...pricing, [w.id]: t.replace(/\D/g, '') })}
              />
              <Row>
                <BigButton title="不加入" kind="plain" small onPress={() => actAsParent((s, ctx) => A.archiveWish(s, w.id, ctx))} />
                <BigButton
                  title="加入願望清單"
                  small
                  disabled={!pricing[w.id]}
                  onPress={() => actAsParent((s, ctx) => A.upsertWish(s, { id: w.id, kidId: w.kidId, name: w.name, cost: Number(pricing[w.id]) }, ctx))}
                />
              </Row>
            </>
          )}
        </Card>
      ))}

      <H2>願望清單</H2>
      <Row style={{ flexWrap: 'wrap' }}>
        {snap.kids.map((k) => (
          <Chip key={k.id} label={k.name} active={k.id === kidId} onPress={() => setKidId(k.id)} />
        ))}
      </Row>
      {active.map((w) => (
        <Row key={w.id} style={{ backgroundColor: colors.paper, borderRadius: 18, padding: 14 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: colors.ink }}>{w.name}</Text>
            <Body soft>{w.cost} 星貝</Body>
          </View>
          {mayEdit && (
            <BigButton
              title="移除"
              kind="danger"
              small
              onPress={() =>
                Alert.alert('移除願望', `確定移除「${w.name}」？`, [
                  { text: '取消', style: 'cancel' },
                  { text: '移除', style: 'destructive', onPress: () => actAsParent((s, ctx) => A.archiveWish(s, w.id, ctx)) },
                ])
              }
            />
          )}
        </Row>
      ))}
      {kid && mayEdit && (
        <Card>
          <H2>新增願望給{kid.name}</H2>
          <Field label="願望" value={name} onChangeText={setName} placeholder="例如：看一集卡通" />
          <Field label="需要幾個星貝" value={cost} onChangeText={(t) => setCost(t.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="例如：40" />
          <BigButton
            title="加入"
            small
            disabled={!name.trim() || !cost}
            onPress={() => {
              if (actAsParent((s, ctx) => A.upsertWish(s, { kidId: kid.id, name, cost: Number(cost) }, ctx))) {
                setName('');
                setCost('');
              }
            }}
          />
        </Card>
      )}
    </Screen>
  );
}
