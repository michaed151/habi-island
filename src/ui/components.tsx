import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius, toyEdge } from './theme';

export function Screen({
  children,
  bg = colors.cream,
  scroll = true,
  padBottom = 120,
}: {
  children: React.ReactNode;
  bg?: string;
  scroll?: boolean;
  padBottom?: number;
}) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={['top']}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: padBottom, gap: 14 }}>
          {children}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 16, gap: 14 }}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function H1({ children }: { children: React.ReactNode }) {
  return <Text style={s.h1}>{children}</Text>;
}

export function H2({ children }: { children: React.ReactNode }) {
  return <Text style={s.h2}>{children}</Text>;
}

export function Body({ children, soft, style }: { children: React.ReactNode; soft?: boolean; style?: any }) {
  return <Text style={[s.body, soft && { color: colors.inkSoft }, style]}>{children}</Text>;
}

export function Card({
  children,
  bg = colors.paper,
  edge = colors.creamEdge,
  style,
}: {
  children: React.ReactNode;
  bg?: string;
  edge?: string;
  style?: ViewStyle;
}) {
  return <View style={[s.card, { backgroundColor: bg }, toyEdge(edge), style]}>{children}</View>;
}

type BtnKind = 'primary' | 'success' | 'plain' | 'ghost' | 'danger';
const btnLook: Record<BtnKind, { bg: string; edge: string; fg: string }> = {
  primary: { bg: colors.blue, edge: colors.blueEdge, fg: '#FFFFFF' },
  success: { bg: colors.green, edge: colors.greenEdge, fg: '#FFFFFF' },
  plain: { bg: colors.paper, edge: colors.creamEdge, fg: colors.ink },
  ghost: { bg: 'transparent', edge: 'transparent', fg: colors.blue },
  danger: { bg: colors.paper, edge: '#F1C3B9', fg: colors.danger },
};

export function BigButton({
  title,
  onPress,
  kind = 'primary',
  disabled,
  small,
  accessibilityLabel,
  style,
}: {
  title: string;
  onPress?: () => void;
  kind?: BtnKind;
  disabled?: boolean;
  small?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
}) {
  const look = btnLook[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: look.bg, opacity: disabled ? 0.45 : 1 },
        kind !== 'ghost' && toyEdge(look.edge, pressed ? 2 : 5),
        pressed && { transform: [{ translateY: 3 }] },
        style,
      ]}
    >
      <Text style={[s.btnText, small && { fontSize: 16 }, { color: look.fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[
        s.chip,
        { backgroundColor: active ? colors.blue : colors.paper },
        toyEdge(active ? colors.blueEdge : colors.creamEdge, 4),
      ]}
    >
      <Text style={[s.chipText, { color: active ? '#FFFFFF' : colors.ink }]}>{label}</Text>
    </Pressable>
  );
}

export function ShellPill({ value }: { value: number }) {
  return (
    <View style={[s.pill, toyEdge(colors.yellowEdge, 4)]} accessibilityLabel={`星貝 ${value}`}>
      <Text style={s.pillIcon}>◆</Text>
      <Text style={s.pillText}>{value}</Text>
    </View>
  );
}

export function ProgressBar({ ratio, color = colors.yellow, height = 14 }: { ratio: number; color?: string; height?: number }) {
  const pct = Math.max(0, Math.min(1, ratio)) * 100;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: colors.line, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#9AA0B8"
        {...rest}
        style={[s.input, style]}
        accessibilityLabel={label}
      />
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 10 }, style]}>{children}</View>;
}

export function Badge({ text, bg = '#E9F8EC', fg = '#1B6B40' }: { text: string; bg?: string; fg?: string }) {
  return (
    <View style={{ backgroundColor: bg, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ color: fg, fontSize: 12, fontWeight: '800' }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 30, fontWeight: '900', color: colors.ink },
  h2: { fontSize: 20, fontWeight: '900', color: colors.ink },
  body: { fontSize: 16, color: colors.ink, lineHeight: 23 },
  card: { borderRadius: radius.card, padding: 16, gap: 12 },
  btn: {
    minHeight: 56,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnSmall: { minHeight: 44, paddingHorizontal: 14 },
  btnText: { fontSize: 19, fontWeight: '900' },
  chip: { height: 44, paddingHorizontal: 16, borderRadius: radius.chip, justifyContent: 'center' },
  chipText: { fontSize: 17, fontWeight: '800' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.yellow,
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  pillIcon: { fontSize: 16, color: '#B07800' },
  pillText: { fontSize: 22, fontWeight: '800', color: colors.yellowInk },
  label: { fontSize: 15, fontWeight: '800', color: colors.ink },
  input: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.paper,
    paddingHorizontal: 14,
    fontSize: 18,
    color: colors.ink,
  },
});
