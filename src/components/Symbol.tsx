import Svg, { Path } from 'react-native-svg';
import { SYMBOLS } from '../theme';

export function ColorSymbol({ index, size }: { index: number; size: number }) {
  const light = index === 10;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={SYMBOLS[index]} fill={light ? '#3B3F55' : '#FFFFFF'} opacity={0.88}
        stroke="rgba(0,0,0,0.35)" strokeWidth={1.2} strokeLinejoin="round" />
    </Svg>
  );
}
