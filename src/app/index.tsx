import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useStore } from '@/data/store';
import { colors } from '@/ui/theme';

export default function Index() {
  const { ready, snap, repoKind } = useStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
        <ActivityIndicator size="large" color={colors.blue} />
      </View>
    );
  }
  if (!snap.family) return <Redirect href={repoKind === 'cloud' ? '/welcome' : '/onboarding'} />;
  return <Redirect href="/pick" />;
}
