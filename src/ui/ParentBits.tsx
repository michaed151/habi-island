import { router } from 'expo-router';
import React from 'react';
import { Text, View } from 'react-native';
import { entitlement } from '@/domain/logic';
import type { Family } from '@/domain/types';
import { BigButton, Row } from './components';
import { colors } from './theme';

export function ParentTitle({ title, family }: { title: string; family: Family | null }) {
  const e = entitlement(family, new Date());
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 28, fontWeight: '900', color: colors.ink }}>{title}</Text>
      <View style={{ backgroundColor: e.isFamily ? '#E3EFF9' : '#F3EAD6', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 4 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', color: e.isFamily ? '#164F80' : '#6B4E00' }}>
          {e.inTrial ? `家庭方案試用・剩 ${e.trialDaysLeft} 天` : e.isFamily ? '家庭方案' : '免費版'}
        </Text>
      </View>
    </Row>
  );
}

export function BackToKids() {
  return <BigButton title="回孩子模式" kind="plain" small onPress={() => router.replace('/pick')} />;
}
