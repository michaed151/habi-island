import React from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export type AvatarKey = 'turtle' | 'crab' | 'fish' | 'seal';
export const AVATARS: { key: AvatarKey; label: string }[] = [
  { key: 'turtle', label: '海龜' },
  { key: 'crab', label: '螃蟹' },
  { key: 'fish', label: '小魚' },
  { key: 'seal', label: '海豹' },
];

const INK = '#2A3157';

function Face({ y = 34, blush = '#FF9EAA' }: { y?: number; blush?: string }) {
  return (
    <G>
      <Ellipse cx={31} cy={y} rx={3.4} ry={4.4} fill={INK} />
      <Ellipse cx={45} cy={y} rx={3.4} ry={4.4} fill={INK} />
      <Circle cx={32.2} cy={y - 1.6} r={1.3} fill="#FFFFFF" />
      <Circle cx={46.2} cy={y - 1.6} r={1.3} fill="#FFFFFF" />
      <Ellipse cx={26} cy={y + 7} rx={3.6} ry={2.4} fill={blush} />
      <Ellipse cx={50} cy={y + 7} rx={3.6} ry={2.4} fill={blush} />
      <Path d={`M33 ${y + 8} q5 5 10 0`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
    </G>
  );
}

export function Avatar({ kind, size = 76 }: { kind: AvatarKey; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 76 76" accessibilityLabel={AVATARS.find((a) => a.key === kind)?.label}>
      {kind === 'turtle' && (
        <G>
          <Circle cx={38} cy={38} r={38} fill="#CFF1EC" />
          <Ellipse cx={38} cy={62} rx={26} ry={14} fill="#4FB38A" />
          <Path d="M22 58 q16 -10 32 0" fill="none" stroke="#2E8A66" strokeWidth={3} strokeLinecap="round" />
          <Circle cx={38} cy={36} r={20} fill="#8FDDB1" />
          <Face />
        </G>
      )}
      {kind === 'crab' && (
        <G>
          <Circle cx={38} cy={38} r={38} fill="#FFF0EA" />
          <Path d="M14 34 q-8 -10 2 -16 q4 6 -2 8 q6 2 4 8z" fill="#FF7A6B" />
          <Path d="M62 34 q8 -10 -2 -16 q-4 6 2 8 q-6 2 -4 8z" fill="#FF7A6B" />
          <Ellipse cx={38} cy={46} rx={22} ry={17} fill="#FF8A65" />
          <Path d="M30 30v-8M46 30v-8" stroke="#FF8A65" strokeWidth={4} strokeLinecap="round" />
          <Circle cx={30} cy={21} r={6} fill="#FFFFFF" stroke="#FF8A65" strokeWidth={2} />
          <Circle cx={46} cy={21} r={6} fill="#FFFFFF" stroke="#FF8A65" strokeWidth={2} />
          <Circle cx={31} cy={21} r={3} fill={INK} />
          <Circle cx={47} cy={21} r={3} fill={INK} />
          <Path d="M33 49 q5 5 10 0" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        </G>
      )}
      {kind === 'fish' && (
        <G>
          <Circle cx={38} cy={38} r={38} fill="#EAF4FF" />
          <Path d="M58 38 l12 -10 v20z" fill="#FFC93C" />
          <Ellipse cx={36} cy={38} rx={24} ry={18} fill="#FFD84D" />
          <Path d="M30 22 q8 -8 14 2" fill="#FFC93C" />
          <Face y={36} />
        </G>
      )}
      {kind === 'seal' && (
        <G>
          <Circle cx={38} cy={38} r={38} fill="#F4EFFF" />
          <Ellipse cx={38} cy={60} rx={24} ry={14} fill="#B9C3D9" />
          <Circle cx={38} cy={36} r={21} fill="#D5DCEA" />
          <Face />
          <Path d="M24 44 h-8 M24 47 h-7 M52 44 h8 M52 47 h7" stroke="#8C96B0" strokeWidth={1.5} />
        </G>
      )}
    </Svg>
  );
}

export type IconKey = 'tooth' | 'shirt' | 'bowl' | 'toy' | 'book' | 'bath' | 'bed' | 'shoe' | 'trash' | 'star';
export const ICONS: { key: IconKey; label: string }[] = [
  { key: 'tooth', label: '刷牙' },
  { key: 'shirt', label: '穿衣' },
  { key: 'bowl', label: '吃飯' },
  { key: 'toy', label: '收玩具' },
  { key: 'book', label: '功課' },
  { key: 'bath', label: '洗澡' },
  { key: 'bed', label: '睡覺' },
  { key: 'shoe', label: '穿鞋' },
  { key: 'trash', label: '家事' },
  { key: 'star', label: '其他' },
];

export function TaskIcon({ icon, size = 64, soft = '#FFF6D6' }: { icon: IconKey; size?: number; soft?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={30} fill={soft} />
      {icon === 'tooth' && (
        <G>
          <Rect x={14} y={36} width={34} height={9} rx={4.5} fill="#5BB8F5" transform="rotate(-35 31 40)" />
          <Rect x={36} y={14} width={14} height={10} rx={3} fill="#FFFFFF" stroke="#5BB8F5" strokeWidth={2} transform="rotate(-35 43 19)" />
          <Circle cx={20} cy={18} r={3} fill="#BDE6FF" />
        </G>
      )}
      {icon === 'shirt' && (
        <Path d="M24 14 13 20l4 10 6-2v20h18V28l6 2 4-10-11-6c-1 3.5-4.4 5.6-8 5.6S25 17.5 24 14z" fill="#FF8A65" stroke="#D9623F" strokeWidth={2} strokeLinejoin="round" />
      )}
      {icon === 'bowl' && (
        <G>
          <Path d="M12 32h40c0 11-9 18-20 18S12 43 12 32z" fill="#FFFFFF" stroke="#5B8FD6" strokeWidth={2.4} />
          <Circle cx={25} cy={30} r={5} fill="#FFC93C" />
          <Circle cx={36} cy={29} r={4} fill="#FF8A65" />
          <Circle cx={43} cy={31} r={3.4} fill="#8FDDB1" />
        </G>
      )}
      {icon === 'toy' && (
        <G>
          <Rect x={14} y={30} width={36} height={20} rx={4} fill="#FFC93C" />
          <Rect x={20} y={20} width={12} height={12} rx={3} fill="#FF7A6B" />
          <Circle cx={40} cy={24} r={7} fill="#5BB8F5" />
        </G>
      )}
      {icon === 'book' && (
        <G>
          <Path d="M12 18h18c2 0 2 2 2 2v26s0-2-2-2H12z" fill="#8B6FE0" />
          <Path d="M52 18H34c-2 0-2 2-2 2v26s0-2 2-2h18z" fill="#B49CF2" />
        </G>
      )}
      {icon === 'bath' && (
        <G>
          <Path d="M10 32h44v4c0 8-6 13-14 13H24c-8 0-14-5-14-13z" fill="#5BB8F5" />
          <Circle cx={24} cy={24} r={5} fill="#FFFFFF" stroke="#BDE6FF" strokeWidth={2} />
          <Circle cx={36} cy={20} r={4} fill="#FFFFFF" stroke="#BDE6FF" strokeWidth={2} />
          <Circle cx={45} cy={26} r={3} fill="#FFFFFF" stroke="#BDE6FF" strokeWidth={2} />
        </G>
      )}
      {icon === 'bed' && (
        <G>
          <Path d="M40 14a12 12 0 1 0 10 18A14 14 0 0 1 40 14z" fill="#FFD84D" />
          <Circle cx={20} cy={20} r={2} fill="#FFD84D" />
          <Circle cx={26} cy={44} r={2} fill="#FFD84D" />
        </G>
      )}
      {icon === 'shoe' && <Path d="M12 40c0-6 2-14 8-16l6 8c6 2 16 2 22 6 4 2 4 8-2 8H16c-2 0-4-2-4-6z" fill="#FF7A6B" stroke="#D9623F" strokeWidth={2} />}
      {icon === 'trash' && (
        <G>
          <Rect x={20} y={22} width={24} height={28} rx={4} fill="#4FB38A" />
          <Rect x={16} y={16} width={32} height={6} rx={3} fill="#2E8A66" />
          <Path d="M28 28v16M36 28v16" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" />
        </G>
      )}
      {icon === 'star' && <Path d="M32 12l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#FFC93C" stroke="#E0A417" strokeWidth={2} strokeLinejoin="round" />}
    </Svg>
  );
}

// 成長島插圖：依已解鎖物件逐步出現
export function IslandArt({ unlocked, width = 358, height = 300 }: { unlocked: string[]; width?: number; height?: number }) {
  const has = (k: string) => unlocked.includes(k);
  return (
    <Svg width={width} height={height} viewBox="0 0 358 300" accessibilityLabel="我的小島">
      <Rect x={0} y={0} width={358} height={300} fill="#8FD3F5" />
      <Circle cx={300} cy={56} r={30} fill="#FFD84D" />
      <Ellipse cx={80} cy={60} rx={34} ry={14} fill="#FFFFFF" />
      <Rect x={0} y={200} width={358} height={100} fill="#5DB3DF" />
      <Path d="M0 212 q22 -12 44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0" fill="none" stroke="#B8E6FA" strokeWidth={5} strokeLinecap="round" />
      <Ellipse cx={179} cy={222} rx={150} ry={44} fill="#FFE3A3" />
      <Ellipse cx={179} cy={210} rx={122} ry={30} fill={has('grass') ? '#9BE08F' : '#F6D58A'} />
      {has('palm') && (
        <G>
          <Path d="M104 204 q4 -60 -8 -96" fill="none" stroke="#A0703C" strokeWidth={9} strokeLinecap="round" />
          <Path d="M96 108 q-34 -12 -52 8 q30 -2 52 -8zM96 108 q-6 -32 22 -42 q-8 26 -22 42zM96 108 q34 -14 52 8 q-30 -4 -52 -8z" fill="#3FA46A" />
        </G>
      )}
      {has('house') && (
        <G>
          <Rect x={186} y={154} width={64} height={46} rx={10} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
          <Path d="M176 158 L218 122 L260 158 Z" fill="#FF7A6B" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Rect x={209} y={172} width={18} height={28} rx={6} fill="#FFC93C" stroke={INK} strokeWidth={3} />
        </G>
      )}
      {has('flower') && (
        <G>
          <Path d="M150 200 l7 -14 l7 14 z" fill="#FF9EAA" />
          <Circle cx={157} cy={184} r={4} fill="#FFC93C" />
        </G>
      )}
      {has('turtle') && (
        <G>
          <Ellipse cx={286} cy={204} rx={20} ry={12} fill="#4FB38A" stroke={INK} strokeWidth={2.5} />
          <Circle cx={304} cy={194} r={10} fill="#8FDDB1" stroke={INK} strokeWidth={2.5} />
          <Circle cx={307} cy={192} r={2} fill={INK} />
        </G>
      )}
      {has('tree') && (
        <G>
          <Path d="M140 200V150" stroke="#A0703C" strokeWidth={8} strokeLinecap="round" />
          <Circle cx={140} cy={140} r={26} fill="#3FA46A" />
        </G>
      )}
      {has('boat') && (
        <G>
          <Path d="M30 250h50l-8 14H38z" fill="#FF7A6B" />
          <Path d="M55 250v-30l18 26z" fill="#FFFFFF" />
        </G>
      )}
      {has('lighthouse') && (
        <G>
          <Path d="M300 200l4 -60h14l4 60z" fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
          <Rect x={302} y={128} width={18} height={14} rx={3} fill="#FF7A6B" stroke={INK} strokeWidth={2.5} />
        </G>
      )}
    </Svg>
  );
}
