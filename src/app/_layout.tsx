import { Baloo2_500Medium, Baloo2_700Bold, Baloo2_800ExtraBold, useFonts } from '@expo-google-fonts/baloo-2';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { prepareSounds } from '../lib/feedback';
import { startAccount } from '../state/account';
import { refreshLevels } from '../state/levels';
import { loadStore, useStore } from '../state/store';
import { color } from '../theme';

export default function RootLayout() {
  const [fonts, fontError] = useFonts({ Baloo2_500Medium, Baloo2_700Bold, Baloo2_800ExtraBold });
  const ready = useStore((s) => s.ready);
  useEffect(() => {
    loadStore();
    refreshLevels();
    prepareSounds();
  }, []);
  useEffect(() => (ready ? startAccount() : undefined), [ready]);
  if (!ready || !(fonts || fontError)) return <View style={{ flex: 1, backgroundColor: color.bgBottom }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: color.bgBottom }, title: 'Fluidia' }} />
    </SafeAreaProvider>
  );
}
