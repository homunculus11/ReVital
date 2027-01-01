import Svg, { Circle, Path } from 'react-native-svg';

const paths = {
  edit: 'M4.1 15.7 15.9 3.9a2.95 2.95 0 0 1 4.2 4.2L8.3 19.9 3 21zM14 5.8l4.2 4.2',
  delete: 'M4 6.5h16M9 6.5V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M5.7 6.5l.8 12a2.3 2.3 0 0 0 2.3 2.2h6.4a2.3 2.3 0 0 0 2.3-2.2l.8-12M10 10.5v6.1m4-6.1v6.1',
  close: 'M6.5 6.5l11 11m0-11-11 11',
};

export function ActionIcon({ name, size = 18, color = '#383835' }: {
  name: keyof typeof paths; size?: number; color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={paths[name]} stroke={color} strokeWidth={name === 'close' ? 1.65 : 1.8}
        strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function MoreIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20">
      {[4.4, 10, 15.6].map(y => <Circle key={y} cx={10} cy={y} r={1.3} fill="#888782" />)}
    </Svg>
  );
}

export const checkPath = 'M6.6 11.1l2.9 3 6-6.2';
