import Svg, { Path } from 'react-native-svg';

// Josefin Sans has a 750/250 ascent/descent and digits about 660 units high.
// With Android font padding removed, the baseline is 0.25 em below center.
// Move the ink down by the difference between its midpoint and that baseline.
export function centeredText(fontSize: number, kind: 'label' | 'number' | 'brand' = 'label') {
  const midpoint = kind === 'number' ? 0.33 : kind === 'brand' ? 0.37 : 0.35;
  return {
    fontSize,
    includeFontPadding: false,
    lineHeight: Math.round(fontSize * 1.3),
    top: fontSize * (midpoint - 0.25),
  };
}

export function Chevron({ left = false, disabled = false, color = '#555551' }) {
  return (
    <Svg width={28} height={30} viewBox="0 0 28 30" opacity={disabled ? 0.25 : 1}>
      <Path d={left ? 'M17 9l-6 6 6 6' : 'M11 9l6 6-6 6'} fill="none"
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function PlusMark({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 4v16M4 12h16" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    </Svg>
  );
}
