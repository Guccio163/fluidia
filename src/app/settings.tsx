import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { GoogleButton } from '../components/GoogleButton';
import { Button, Header, RoundButton, Screen } from '../components/ui';
import { useStrings } from '../lib/i18n';
import { accountEmail, deleteAccount, logOut } from '../state/account';
import { setSettings, GUEST, useStore, type Settings } from '../state/store';
import { color, font } from '../theme';

// react-native-web ma osobną właściwość na kolor włączonego przełącznika.
const webThumb = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {};

export default function SettingsScreen() {
  const t = useStrings();
  const settings = useStore((s) => s.settings);
  const active = useStore((s) => s.active);
  const nick = useStore((s) => (s.active && s.nicks[s.active]) || null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toStart = () => {
    if (router.canDismiss()) router.dismissAll();
    router.replace('/');
  };
  const leave = async () => {
    if (busy) return;
    setBusy(true);
    await logOut();
    toStart();
  };
  const remove = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (await deleteAccount()) return toStart();
      setAsking(false);
    } catch (e) {
      console.warn('Usuwanie konta nie powiodło się', (e as { code?: string }).code ?? e);
      setError(t.deleteFailed);
    }
    setBusy(false);
  };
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
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <Screen>
      <Header title={t.settings} left={<RoundButton icon="back" label={t.back} onPress={back} />} />
      <ScrollView contentContainerStyle={styles.list}>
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
        {active !== GUEST && (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{t.account}</Text>
              <Text style={styles.note}>{accountEmail() ?? ''}</Text>
            </View>
          </View>
        )}
        {active !== GUEST && (
          <Pressable accessibilityRole="link" style={styles.row} onPress={() => router.push('/ranking')}>
            <Text style={[styles.label, { flex: 1 }]}>{t.yourNick}</Text>
            <Text style={styles.note}>{nick ?? t.nickNone}</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="link" style={styles.row} onPress={() => router.push('/privacy')}>
          <Text style={styles.label}>{t.privacy}</Text>
        </Pressable>
        {asking ? (
          <View style={styles.danger}>
            <Text style={[styles.note, { color: color.text }]}>{t.deleteText}</Text>
            {!!error && <Text accessibilityLiveRegion="polite" style={[styles.note, { color: color.expert }]}>{error}</Text>}
            <Button kind="danger" label={t.deleteConfirm} onPress={remove} />
            <Button kind="secondary" label={t.cancel} onPress={() => !busy && setAsking(false)} />
          </View>
        ) : (
          <View style={{ marginTop: 20, gap: 12 }}>
            {active === GUEST
              ? <><GoogleButton /><Text style={[styles.note, { textAlign: 'center' }]}>{t.guestNote}</Text></>
              : <Button kind="secondary" label={t.logOut} onPress={leave} />}
            {active !== GUEST && (
              <Text accessibilityRole="button" onPress={() => setAsking(true)} style={styles.delete}>{t.deleteAccount}</Text>
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: 20, width: '100%', maxWidth: 520, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 68, borderBottomWidth: 1, borderBottomColor: color.panelEdge, paddingVertical: 8 },
  label: { fontFamily: font.bold, fontSize: 19, color: color.text },
  note: { fontFamily: font.regular, fontSize: 15, color: color.muted },
  danger: { marginTop: 20, padding: 16, gap: 12, borderRadius: 18, borderWidth: 2, borderColor: color.expert },
  delete: { fontFamily: font.bold, fontSize: 16, color: '#FF8FA8', textAlign: 'center', padding: 12 },
  segment: { flexDirection: 'row', backgroundColor: color.panel, borderRadius: 14, padding: 4 },
  option: { paddingHorizontal: 13, height: 40, justifyContent: 'center', borderRadius: 11 },
  optionText: { fontFamily: font.bold, fontSize: 16, color: color.text },
});
