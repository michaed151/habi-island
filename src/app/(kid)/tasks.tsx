import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import * as A from '@/domain/actions';
import { kidLocked, todayTasks } from '@/domain/logic';
import { SLOT_LABEL, type Slot } from '@/domain/types';
import { useStore, useWho } from '@/data/store';
import { speak } from '@/lib/speech';
import { TaskIcon } from '@/ui/art';
import { BigButton, Body, Card, Chip, H2, Row, Screen } from '@/ui/components';
import { KidHeader } from '@/ui/KidHeader';
import { candyAt, colors, toyEdge } from '@/ui/theme';

type Filter = 'all' | Slot;

export default function KidTasks() {
  const { snap, actAsKid } = useStore();
  const { kid } = useWho();
  const [filter, setFilter] = useState<Filter>('all');
  const [toast, setToast] = useState<string | null>(null);
  const now = new Date();

  if (!kid) {
    return (
      <Screen>
        <Body>還沒有孩子，請先到大人模式加入。</Body>
        <BigButton title="大人模式" onPress={() => router.push('/gate')} />
      </Screen>
    );
  }

  const locked = kidLocked(snap, kid, now);
  const rows = todayTasks(snap, kid.id, now).filter((r) => filter === 'all' || r.task.slot === filter);

  function done(taskId: string, auto: boolean) {
    const ok = actAsKid((s, ctx) => A.checkIn(s, { kidId: kid!.id, taskId }, ctx));
    if (ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setToast(auto ? '好棒！星貝已經飛進來了' : '好棒！等爸媽確認，星貝就會飛進來');
      setTimeout(() => setToast(null), 2500);
    }
  }

  return (
    <Screen>
      <KidHeader snap={snap} kid={kid} />
      <Row>
        <Chip label="全部" active={filter === 'all'} onPress={() => setFilter('all')} />
        {(['morning', 'afterschool', 'bedtime'] as Slot[]).map((s) => (
          <Chip key={s} label={SLOT_LABEL[s]} active={filter === s} onPress={() => setFilter(s)} />
        ))}
      </Row>

      {toast && (
        <View accessibilityLiveRegion="polite" style={{ backgroundColor: colors.ink, borderRadius: 20, padding: 12 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '800', textAlign: 'center' }}>{toast}</Text>
        </View>
      )}

      {locked && (
        <Card bg="#FFF0EA" edge="#F2A98E">
          <H2>現在是免費版</H2>
          <Body>免費版只能讓 1 位孩子使用。請爸媽在大人模式升級家庭方案，{kid.name}的小島和紀錄都還在喔！</Body>
        </Card>
      )}

      {!locked && rows.length === 0 && (
        <Card>
          <H2>這個時段沒有任務</H2>
          <Body soft>去小島看看，或請爸媽幫你加任務。</Body>
        </Card>
      )}

      {!locked &&
        rows.map(({ task, state, rejectedNote }, i) => {
          const c = candyAt(i);
          const look =
            state === 'done'
              ? { title: '✓ 完成啦！', kind: 'success' as const }
              : state === 'pending'
                ? { title: '等爸媽確認中…', kind: 'plain' as const }
                : { title: rejectedNote ? '再試一次！' : '我完成了！', kind: 'primary' as const };
          return (
            <View key={task.id} style={[{ backgroundColor: c.bg, borderRadius: 32, padding: 16, gap: 12 }, toyEdge(c.edge, 6)]}>
              <Row>
                <TaskIcon icon={task.icon} soft={c.soft} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 24, fontWeight: '900', color: colors.ink }}>{task.name}</Text>
                  <Text style={{ fontSize: 17, fontWeight: '800', color: c.ink }}>+{task.points} 星貝</Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`聽任務：${task.name}`}
                  onPress={() => speak(`${task.name}，可以得到 ${task.points} 個星貝`)}
                  style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.soft, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 22, color: c.ink }}>♪</Text>
                </Pressable>
              </Row>
              {rejectedNote && state === 'todo' && (
                <View style={{ backgroundColor: colors.paper, borderRadius: 16, padding: 10 }}>
                  <Text style={{ fontSize: 15, color: colors.ink }}>爸媽說：{rejectedNote}</Text>
                </View>
              )}
              <BigButton title={look.title} kind={look.kind} onPress={() => state === 'todo' && done(task.id, task.autoApprove)} />
            </View>
          );
        })}
    </Screen>
  );
}
