import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { playSound, vibrate } from '../lib/feedback';
import { color, font } from '../theme';

const ICONS = {
  back: 'M15 5l-7 7l7 7',
  undo: 'M8 5L4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11h-4',
  restart: 'M19 12a7 7 0 1 1-2.200-5.100M19 3v5h-5',
  vial: 'M7 3h8M8.500 3v13.500a2.500 2.500 0 0 0 5 0V3M18.500 9v6M15.500 12h6',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4V7a3 3 0 0 0 3.300 3M17 5.500h3V7a3 3 0 0 1-3.300 3M12 14v3.500M8.500 20h7M12 17.500c-1.500 0-2.500 1-2.500 2.500M12 17.500c1.500 0 2.500 1 2.500 2.500',
  flame: 'M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.200 1-3.700 2.200-4.800c.2 1.800 1 2.700 2 3c.8-3-.700-6 1.300-9.200z',
  next: 'M5 12h13M13 6l6 6l-6 6',
};
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24, tint = color.text }: { name: IconName; size?: number; tint?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} stroke={tint} strokeWidth={2.3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  return (
    <LinearGradient colors={[color.bgTop, color.bgBottom]} style={{ flex: 1 }}>
      <SafeAreaView style={styles.safe}>{children}</SafeAreaView>
    </LinearGradient>
  );
}

export function Button({ label, onPress, kind = 'primary', style }: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger'; style?: StyleProp<ViewStyle>;
}) {
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => { playSound('select'); vibrate('tap'); onPress(); }}
      style={({ pressed }) => [
        styles.button,
        styles[kind],
        pressed && { transform: [{ translateY: 3 }], borderBottomWidth: 1, marginTop: 0, marginBottom: 3 },
        style,
      ]}
    >
      <Text style={[styles.buttonText, { color: primary ? color.accentText : color.text }]}>{label}</Text>
    </Pressable>
  );
}

export function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8}
      onPress={() => { playSound('select'); onPress(); }}
      style={({ pressed }) => [styles.round, pressed && { opacity: 0.6 }]}>
      <Icon name={icon} />
    </Pressable>
  );
}

export function Header({ title, left, right }: { title: ReactNode; left: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.header}>
      {left}
      <View style={{ flex: 1, alignItems: 'center' }}>
        {typeof title === 'string' ? <Text accessibilityRole="header" style={styles.title}>{title}</Text> : title}
      </View>
      {right ?? <View style={{ width: 46 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  button: {
    minHeight: 56, borderRadius: 18, paddingHorizontal: 26, alignItems: 'center', justifyContent: 'center',
    borderBottomWidth: 4,
  },
  primary: { backgroundColor: color.accent, borderBottomColor: '#C98A12' },
  secondary: { backgroundColor: color.panelEdge, borderBottomColor: '#1A1240' },
  danger: { backgroundColor: '#C22F55', borderBottomColor: '#7A1733' },
  buttonText: { fontFamily: font.bold, fontSize: 19, textAlign: 'center' },
  round: {
    width: 46, height: 46, borderRadius: 15, backgroundColor: color.panel, alignItems: 'center', justifyContent: 'center',
  },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 6 },
  title: { fontFamily: font.heavy, fontSize: 26, lineHeight: 34, color: color.text },
});
