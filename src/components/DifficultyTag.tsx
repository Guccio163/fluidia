import { StyleSheet, Text, View } from 'react-native';
import type { LevelDef } from '../game/types';
import { useStrings } from '../lib/i18n';
import { color, font } from '../theme';

/** Wyróżnia tylko trudne poziomy i finały. */
export function DifficultyTag({ level: { difficulty, finale } }: { level: LevelDef }) {
  const t = useStrings();
  if (finale)
    return (
      <View style={[styles.tag, { backgroundColor: color.accent }]}>
        <Text style={styles.text}>{t.finale}: {t.finales[(finale - 1) % t.finales.length]}</Text>
      </View>
    );
  if (difficulty !== 'hard' && difficulty !== 'expert') return null;
  return (
    <View style={[styles.tag, { backgroundColor: color[difficulty] }]}>
      <Text style={styles.text}>{t[difficulty]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { borderRadius: 9, paddingHorizontal: 10, marginTop: 1 },
  text: { fontFamily: font.bold, fontSize: 14, lineHeight: 21, color: '#26060F' },
});
