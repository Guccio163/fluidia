import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { Vial } from '../components/Vial';
import { useStrings } from '../lib/i18n';
import { setTester, useStore } from '../state/store';
import { color, font } from '../theme';

const cells = (...colors: number[]) => colors.map((c) => ({ color: c, hidden: false }));
const SHOWCASE = [cells(4, 4, 6), cells(1, 1, 1, 1), cells(3, 2, 5, 0), cells(7, 7)];
const SIZE = { w: 50, h: 182, unit: 39, head: 23 };

export default function Start() {
  const t = useStrings();
  const tester = useStore((s) => s.tester);
  const [notice, setNotice] = useState(false);
  if (tester) return <Redirect href="/levels" />;
  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.vials}>
          {SHOWCASE.map((c, i) => (
            <View key={i} style={{ width: SIZE.w, height: SIZE.h }}>
              <Vial cells={c} capacity={4} size={SIZE} x={0} y={0} selected={i === 2} complete={i === 1}
                symbols={false} shakeKey={0} job={null} />
            </View>
          ))}
        </View>
        <Text accessibilityRole="header" style={styles.name}>Fluidia</Text>
        <Text style={styles.tagline}>{t.tagline}</Text>
      </View>
      <View style={styles.actions}>
        <Button label={t.google} onPress={() => setNotice(true)} />
        {notice && <Text accessibilityLiveRegion="polite" style={styles.note}>{t.googleSoon}</Text>}
        <Button kind="secondary" label={t.tester} onPress={() => { setTester(true); router.replace('/levels'); }} />
        <Text style={styles.note}>{t.testerNote}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  vials: { flexDirection: 'row', gap: 20, marginBottom: 34 },
  name: { fontFamily: font.heavy, fontSize: 64, lineHeight: 76, color: color.text },
  tagline: { fontFamily: font.regular, fontSize: 19, color: color.muted },
  actions: { padding: 24, gap: 12, width: '100%', maxWidth: 440, alignSelf: 'center' },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted, textAlign: 'center' },
});
