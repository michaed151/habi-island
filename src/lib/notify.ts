import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// 本機排程提醒（不需推播伺服器）：任務時段提醒＋每晚待審摘要
const CHANNEL = 'habi-reminders';

export const remindersSupported = Platform.OS !== 'web';

if (remindersSupported) Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const REMINDERS = [
  { hour: 7, minute: 30, title: '哈比島', body: '早安！早晨任務準備好了' },
  { hour: 16, minute: 30, title: '哈比島', body: '放學囉，看看今天的任務吧' },
  { hour: 20, minute: 0, title: '哈比島', body: '睡前任務完成，小島就會長大一點' },
  { hour: 21, minute: 0, title: '哈比島（家長）', body: '看看今天孩子完成了哪些任務，一鍵就能審完' },
];

export async function enableReminders(): Promise<boolean> {
  if (!remindersSupported) return false;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: '每日提醒',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    const granted = current.granted || (await Notifications.requestPermissionsAsync()).granted;
    if (!granted) return false;
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of REMINDERS) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r.hour, minute: r.minute, channelId: CHANNEL },
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function disableReminders() {
  if (!remindersSupported) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // 忽略
  }
}
