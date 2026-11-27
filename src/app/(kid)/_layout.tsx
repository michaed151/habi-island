import { Tabs } from 'expo-router/tabs';
import { KidTabBar } from '@/ui/TabBar';

export default function KidLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <KidTabBar {...p} />}>
      <Tabs.Screen name="tasks" options={{ title: '任務' }} />
      <Tabs.Screen name="island" options={{ title: '小島' }} />
      <Tabs.Screen name="wishes" options={{ title: '願望' }} />
    </Tabs>
  );
}
