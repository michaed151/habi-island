import React from 'react';
import { Pressable, Text, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, toyEdge } from './theme';

// 孩子端浮動分頁列：選中的分頁是藍色立體膠囊
export function KidTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        {
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: Math.max(insets.bottom, 12),
          height: 76,
          backgroundColor: colors.paper,
          borderRadius: 38,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-around',
          paddingHorizontal: 8,
        },
        toyEdge(colors.creamEdge, 6),
      ]}
    >
      {state.routes.map((route, i) => {
        const focused = state.index === i;
        const label = descriptors[route.key].options.title ?? route.name;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            onPress={() => {
              if (!focused) navigateToTab(route.key);
            }}
            style={[
              {
                minWidth: 88,
                height: 56,
                borderRadius: 28,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: focused ? colors.blue : 'transparent',
              },
              focused && toyEdge(colors.blueEdge, 4),
            ]}
          >
            <Text style={{ fontSize: 18, fontWeight: '900', color: focused ? '#FFFFFF' : colors.ink }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
