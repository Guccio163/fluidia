import { StyleSheet, Text, View } from 'react-native';
import { color, font } from '../theme';
import { Vial } from './Vial';

const cells = (...colors: number[]) => colors.map((c) => ({ color: c, hidden: false }));
const SHOWCASE = [cells(4, 4, 6), cells(1, 1, 1, 1), cells(3, 2, 5, 0), cells(7, 7)];
const SIZE = { w: 50, h: 182, unit: 39, head: 23 };

export function Logo() {
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={styles.vials}>
        {SHOWCASE.map((c, i) => (
          <View key={i} style={{ width: SIZE.w, height: SIZE.h }}>
            <Vial cells={c} capacity={4} size={SIZE} x={0} y={0} selected={i === 2} complete={i === 1}
              symbols={false} label={null} lock={null} shakeKey={0} job={null} />
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={styles.name}>Fluidia</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  vials: { flexDirection: 'row', gap: 20, marginBottom: 34 },
  name: { fontFamily: font.heavy, fontSize: 64, lineHeight: 76, color: color.text },
});
