import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { notice } from '@/lib/dialog';
import * as A from '@/domain/actions';
import { useStore } from '@/data/store';
import { PRODUCTS, purchase, purchasesReady, restore, type ProductKey } from '@/lib/purchases';
import { BigButton, Body, Card, H1, H2, Row, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

const FEATURES = ['大人與孩子不限人數', '共同家長與照顧者角色', '每週報告', '完整成長島與照片佐證打卡'];

export default function Upgrade() {
  const { actAsParent, repoKind } = useStore();
  const [plan, setPlan] = useState<ProductKey>('yearly');

  async function buy() {
    const r = await purchase(plan);
    if (r.ok && r.testMode && repoKind === 'cloud') {
      notice('測試模式', '雲端版的方案只能由內購伺服器（RevenueCat webhook）更新，測試時請在 Supabase 後台 Table Editor 把 families.plan 改成 family。');
      return;
    }
    if (r.ok) {
      actAsParent((s, ctx) => A.setPlan(s, 'family', ctx));
      notice('升級完成', r.testMode ? '（測試模式：未實際扣款）' : '謝謝支持哈比島！');
      router.back();
    } else {
      notice('付款尚未開放', '內購會在上架版本透過 App Store／Google Play 開放。');
    }
  }

  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <BigButton title="‹ 返回" kind="ghost" small onPress={() => router.back()} style={{ alignSelf: 'flex-start' }} />
      <H1>升級家庭方案</H1>
      <Body soft>全家一起用，大人和孩子都不限人數。</Body>
      {(Object.keys(PRODUCTS) as ProductKey[]).map((k) => {
        const p = PRODUCTS[k];
        const on = plan === k;
        return (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => setPlan(k)}
            style={{ borderRadius: 18, padding: 16, backgroundColor: colors.paper, borderWidth: on ? 3 : 2, borderColor: on ? colors.blue : colors.line, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: '900', color: colors.ink }}>{k === 'yearly' ? '年繳' : '月繳'}</Text>
              <Text style={{ fontSize: 14, color: colors.inkSoft }}>{p.note}</Text>
            </View>
            <Text style={{ fontSize: 18, fontWeight: '900', color: colors.ink }}>{p.price}</Text>
          </Pressable>
        );
      })}
      <Card>
        <H2>家庭方案包含</H2>
        {FEATURES.map((f) => (
          <Row key={f}>
            <Text style={{ color: colors.green, fontSize: 18, fontWeight: '900' }}>✓</Text>
            <Body>{f}</Body>
          </Row>
        ))}
      </Card>
      <Body soft>不升級也能繼續用免費版：1 位大人、1 位孩子，任務、審核、願望與基本成長島。</Body>
      {purchasesReady || __DEV__ ? (
        <BigButton title={`以 ${PRODUCTS[plan].price} 訂閱`} onPress={buy} />
      ) : (
        <Card bg="#FFF4DC" edge="#F1DFB6">
          <H2>家庭方案即將開放</H2>
          <Body>目前可以繼續免費使用試用與免費版，所有資料都會保留；開放付費時會在這裡通知你。</Body>
        </Card>
      )}
      <Text style={{ fontSize: 12, color: colors.inkSoft, textAlign: 'center' }}>訂閱會自動續訂，可隨時在 App Store／Google Play 取消。</Text>
      <Row style={{ justifyContent: 'center' }}>
        <BigButton title="輸入折扣碼" kind="ghost" small onPress={() => notice('折扣碼', '上架後可在 App Store／Google Play 兌換優惠代碼，或於官網輸入折扣碼。')} />
        <BigButton
          title="恢復購買"
          kind="ghost"
          small
          onPress={async () => {
            const r = await restore();
            notice('恢復購買', r.testMode ? '測試模式：上架後可恢復在其他裝置的購買。' : r.ok ? '已恢復' : '找不到購買紀錄');
          }}
        />
      </Row>
    </Screen>
  );
}
