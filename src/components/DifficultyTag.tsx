import { StyleSheet, Text, View } from 'react-native';
import type { Difficulty } from '../game/types';
import { useStrings } from '../lib/i18n';
import { color, font } from '../theme';

/** Wyróżnia tylko trudne poziomy. */
export function DifficultyTag({ difficulty }: { difficulty: Difficulty }) {
  const t = useStrings();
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
