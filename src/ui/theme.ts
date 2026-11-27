// 哈比島視覺系統：孩子端走奶油底＋糖果色＋立體按鈕；大人端同色系但較安靜。
export const colors = {
  cream: '#FFF4DC',
  creamEdge: '#F1DFB6',
  paper: '#FFFFFF',
  ink: '#2A3157',
  inkSoft: '#6A6F8E',
  blue: '#3B82F6',
  blueEdge: '#2563C9',
  green: '#22A35A',
  greenEdge: '#17804A',
  yellow: '#FFC93C',
  yellowEdge: '#E0A417',
  yellowInk: '#4A3300',
  danger: '#C2412B',
  line: '#EDE3CC',
  parentBg: '#FFFBF2',
} as const;

// 每個任務／願望依序使用的糖果色（底色、底邊、文字色）
export const candy = [
  { bg: '#FFE08A', edge: '#F0C75A', ink: '#7A5A00', soft: '#FFF6D6' },
  { bg: '#BFEBC9', edge: '#8FD3A1', ink: '#22663A', soft: '#E9F8EC' },
  { bg: '#CFE6FF', edge: '#9CC8F5', ink: '#1E4E8C', soft: '#EAF4FF' },
  { bg: '#FFD3C2', edge: '#F2A98E', ink: '#8A3A1E', soft: '#FFF0EA' },
  { bg: '#E3D7FF', edge: '#BCA8F0', ink: '#4B2FA8', soft: '#F4EFFF' },
] as const;

export const candyAt = (i: number) => candy[((i % candy.length) + candy.length) % candy.length];

export const radius = { card: 32, pill: 999, chip: 22 } as const;

// 「玩具感」：用實色底邊取代模糊陰影
export const toyEdge = (color: string, depth = 6) => ({
  borderBottomWidth: depth,
  borderBottomColor: color,
});
