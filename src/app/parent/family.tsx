import React from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { useStore } from '@/data/store';
import { disableReminders, enableReminders } from '@/lib/notify';
import { Body, Card, H2, Row, Screen } from '@/ui/components';
import { BackToKids, ParentTitle } from '@/ui/ParentBits';
import { colors } from '@/ui/theme';

export default function ParentFamily() {
  const { snap, device, setDevice } = useStore();
  return (
    <Screen bg={colors.parentBg} padBottom={40}>
      <ParentTitle title="家庭" family={snap.family} />
      <Card>
        <H2>提醒</H2>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>每日任務提醒</Text>
            <Body soft>早上 7:30、放學 16:30、睡前 20:00，晚上 9 點提醒你審核</Body>
          </View>
          <Switch
            accessibilityLabel="每日任務提醒"
            value={device.remindersOn}
            onValueChange={async (on) => {
              if (on) {
                const ok = await enableReminders();
                if (!ok) Alert.alert('無法開啟提醒', '請到手機設定允許哈比島傳送通知。');
                setDevice({ remindersOn: ok });
              } else {
                await disableReminders();
                setDevice({ remindersOn: false });
              }
            }}
          />
        </Row>
      </Card>
      <BackToKids />
    </Screen>
  );
}
