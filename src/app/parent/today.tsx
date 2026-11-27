import { Screen, H1 } from '@/ui/components';
import { colors } from '@/ui/theme';

export default function Parent_today() {
  return (
    <Screen bg={colors.parentBg}>
      <H1>today</H1>
    </Screen>
  );
}
