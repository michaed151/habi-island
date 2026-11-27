import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useStore } from '@/data/store';
import { cloudConfigured } from '@/data/supabase';
import { colors } from '@/ui/theme';

export default function Index() {
  const { ready, snap, device, userId, repoKind } = useStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
        <ActivityIndicator size="large" color={colors.blue} />
      </View>
    );
  }
  if (repoKind === 'cloud' && !userId) return <Redirect href="/auth" />;
  if (!snap.family) {
    if (cloudConfigured && device.mode === 'unset') return <Redirect href="/welcome" />;
    if (repoKind === 'cloud') return <Redirect href="/join" />;
    return <Redirect href="/onboarding" />;
  }
  return <Redirect href="/pick" />;
}
