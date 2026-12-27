import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Button, Header, RoundButton, Screen } from '../components/ui';
import { useStrings } from '../lib/i18n';
import { setSettings, setTester, useStore, type Settings } from '../state/store';
import { color, font } from '../theme';

// react-native-web ma osobną właściwość na kolor włączonego przełącznika.
const webThumb = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {};

export default function SettingsScreen() {
  const t = useStrings();
  const settings = useStore((s) => s.settings);
  const row = (key: 'sound' | 'vibration' | 'symbols', label: string, note?: string) => (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text style={styles.label}>{label}</Text>
        {note && <Text style={styles.note}>{note}</Text>}
      </View>
      <Switch accessibilityLabel={label} value={settings[key]} onValueChange={(v) => setSettings({ [key]: v })}
        trackColor={{ true: color.accent, false: '#4A4080' }} thumbColor="#FFFFFF" {...webThumb} />
    </View>
  );
  const languages: [Settings['language'], string][] = [['auto', t.auto], ['pl', 'Polski'], ['en', 'English']];
  const back = () => (router.canGoBack() ? router.back() : router.replace('/levels'));
  return (
    <Screen>
      <Header title={t.settings} left={<RoundButton icon="back" label={t.back} onPress={back} />} />
      <View style={styles.list}>
        {row('sound', t.sound)}
        {row('vibration', t.vibration)}
        {row('symbols', t.symbols, t.symbolsNote)}
        <View style={[styles.row, { flexWrap: 'wrap', gap: 10 }]}>
          <Text style={[styles.label, { flex: 1 }]}>{t.language}</Text>
          <View style={styles.segment}>
            {languages.map(([value, label]) => {
              const on = settings.language === value;
              return (
                <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: on }}
                  onPress={() => setSettings({ language: value })} style={[styles.option, on && { backgroundColor: color.accent }]}>
                  <Text style={[styles.optionText, on && { color: color.accentText }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Button kind="secondary" label={t.signOut} style={{ marginTop: 20 }}
          onPress={() => { setTester(false); router.dismissAll?.(); router.replace('/'); }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 68, borderBottomWidth: 1, borderBottomColor: color.panelEdge, paddingVertical: 8 },
  label: { fontFamily: font.bold, fontSize: 19, color: color.text },
  note: { fontFamily: font.regular, fontSize: 15, color: color.muted },
  segment: { flexDirection: 'row', backgroundColor: color.panel, borderRadius: 14, padding: 4 },
  option: { paddingHorizontal: 13, height: 40, justifyContent: 'center', borderRadius: 11 },
  optionText: { fontFamily: font.bold, fontSize: 16, color: color.text },
});
