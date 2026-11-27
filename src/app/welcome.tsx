import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { useStore } from '@/data/store';
import { Avatar } from '@/ui/art';
import { BigButton, Body, Card, H1, H2, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Welcome() {
  const { switchMode } = useStore();
  return (
    <Screen padBottom={40}>
      <View style={{ alignItems: 'center', gap: 8, marginTop: 24 }}>
        <Avatar kind="turtle" size={120} />
        <H1>哈比島</H1>
        <Body soft>每天完成小任務，讓自己的小島長大</Body>
      </View>
      <Card>
        <H2>全家手機一起用</H2>
        <Body soft>爸媽 iPhone、Android 都能即時同步打卡與審核。需要用 Email 登入。</Body>
        <BigButton
          title="登入並同步"
          onPress={() => {
            switchMode('cloud');
            router.replace('/auth');
          }}
        />
      </Card>
      <Card bg={colors.paper}>
        <H2>先在這台裝置試試看</H2>
        <Body soft>資料只存在這台手機，之後可以再改成雲端同步。</Body>
        <BigButton
          title="直接開始"
          kind="plain"
          onPress={() => {
            switchMode('local');
            router.replace('/onboarding');
          }}
        />
      </Card>
    </Screen>
  );
}
