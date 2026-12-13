import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { useStore } from '@/data/store';
import { ensureSession } from '@/data/supabase';
import { notice } from '@/lib/dialog';
import { APK_URL, isAndroidWeb, isIosBrowserTab } from '@/lib/platform';
import { Avatar } from '@/ui/art';
import { BigButton, Body, Card, H1, H2, Screen } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Welcome() {
  const { connectCloud, switchMode } = useStore();
  const [busy, setBusy] = useState(false);
  const [browserAnyway, setBrowserAnyway] = useState(false);
  const iosTab = isIosBrowserTab() && !browserAnyway;

  async function create() {
    setBusy(true);
    try {
      await ensureSession();
      await connectCloud();
      router.replace('/onboarding');
    } catch (e) {
      notice('無法連線', String((e as Error)?.message ?? e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen padBottom={40}>
      <View style={{ alignItems: 'center', gap: 8, marginTop: 16 }}>
        <Avatar kind="turtle" size={112} />
        <H1>哈比島</H1>
        <Body soft>每天完成小任務，讓自己的小島長大</Body>
      </View>

      {iosTab ? (
        <Card>
          <H2>先把哈比島加到主畫面</H2>
          <Body>iPhone 請先加入主畫面再開始，資料才不會被瀏覽器清掉：</Body>
          <Body>1. 點畫面下方（或上方）的「分享」按鈕</Body>
          <Body>2. 往下滑，點「加入主畫面」</Body>
          <Body>3. 按「加入」，再從主畫面的哈比島圖示打開</Body>
          <BigButton title="我知道了，仍要在瀏覽器使用" kind="ghost" small onPress={() => setBrowserAnyway(true)} />
        </Card>
      ) : (
        <>
          {isAndroidWeb() && !!APK_URL && (
            <Card bg="#E9F8EC" edge="#BFE3C9">
              <H2>Android 手機請安裝 App</H2>
              <Body soft>App 版有每日提醒與指紋解鎖。下載後點開安裝，若出現「未知來源」提示請選允許。</Body>
              <BigButton title="下載 Android App" kind="success" onPress={() => Linking.openURL(APK_URL)} />
            </Card>
          )}
          <Card>
            <H2>第一次使用</H2>
            <Body soft>建立你們家，不需要註冊或 Email。</Body>
            <BigButton title="建立新家庭" onPress={create} disabled={busy} />
          </Card>
          <Card>
            <H2>家人已經在用了</H2>
            <BigButton title="輸入邀請碼加入" kind="plain" onPress={() => router.push('/join')} disabled={busy} />
            <BigButton title="換手機了？用恢復碼找回" kind="plain" onPress={() => router.push('/recover')} disabled={busy} />
          </Card>
          {Platform.OS !== 'web' && (
            <Text
              accessibilityRole="button"
              onPress={() => {
                switchMode('local');
                router.replace('/onboarding');
              }}
              style={{ textAlign: 'center', color: colors.inkSoft, fontSize: 14, padding: 12 }}
            >
              只在這台裝置試用（不同步）
            </Text>
          )}
        </>
      )}
    </Screen>
  );
}
