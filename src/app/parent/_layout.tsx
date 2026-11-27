import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/tabs';
import { useStore } from '@/data/store';
import { colors } from '@/ui/theme';

export default function ParentLayout() {
  const { parentUnlocked, snap } = useStore();
  // 家長閘門：未解鎖一律回到 PIN／生物辨識頁
  if (!parentUnlocked && snap.kids.length > 0) return <Redirect href="/gate" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.blue,
        tabBarInactiveTintColor: colors.inkSoft,
        tabBarLabelStyle: { fontSize: 13, fontWeight: '700' },
        tabBarStyle: { height: 64, paddingBottom: 8 },
      }}
    >
      <Tabs.Screen name="today" options={{ title: '今日' }} />
      <Tabs.Screen name="tasks" options={{ title: '任務' }} />
      <Tabs.Screen name="wishes" options={{ title: '願望' }} />
      <Tabs.Screen name="family" options={{ title: '家庭' }} />
      <Tabs.Screen name="task-edit" options={{ href: null }} />
      <Tabs.Screen name="upgrade" options={{ href: null }} />
    </Tabs>
  );
}
