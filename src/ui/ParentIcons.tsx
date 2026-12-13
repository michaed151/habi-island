import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

type P = { color: string; size?: number };
const S = ({ children, size = 24 }: { children: React.ReactNode; size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">{children}</Svg>
);

export const IconToday = ({ color, size }: P) => (
  <S size={size}><Path d="M4 11 12 4l8 7v9H4z" stroke={color} strokeWidth={2} strokeLinejoin="round" /></S>
);
export const IconTasks = ({ color, size }: P) => (
  <S size={size}><Path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" stroke={color} strokeWidth={2.2} strokeLinecap="round" /></S>
);
export const IconWish = ({ color, size }: P) => (
  <S size={size}><Path d="M3 10h18v4H3zM5 14h14v7H5zM12 10v11M12 10c-2-4-6-4-6-1.5S10 10 12 10zM12 10c2-4 6-4 6-1.5S14 10 12 10z" stroke={color} strokeWidth={1.8} strokeLinejoin="round" /></S>
);
export const IconFamily = ({ color, size }: P) => (
  <S size={size}>
    <Circle cx={9} cy={8} r={3} stroke={color} strokeWidth={2} />
    <Circle cx={17} cy={9} r={2.5} stroke={color} strokeWidth={2} />
    <Path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 20c0-2.5 1.5-4.5 4-4.5s3 1.5 3 3" stroke={color} strokeWidth={2} strokeLinecap="round" />
  </S>
);
