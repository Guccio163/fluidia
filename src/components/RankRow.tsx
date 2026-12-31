import { StyleSheet, Text, View } from 'react-native';
import type { RankingRow } from '../game/ranking';
import { RANKING_SIZE } from '../lib/cloud';
import { useStrings } from '../lib/i18n';
import { color, font } from '../theme';
import { Icon } from './ui';

export function Streak({ value, size = 17 }: { value: number; size?: number }) {
  const t = useStrings();
  if (!value) return null;
  return (
    <View accessible accessibilityLabel={`${t.streak}: ${value}`} style={styles.streak}>
      <Icon name="flame" size={size} tint={color.hard} />
      <Text style={[styles.streakText, { fontSize: size, lineHeight: size * 1.4 }]}>{value}</Text>
    </View>
  );
}

export function RankRow({ row, value, streak = 0 }: { row: RankingRow; value: string; streak?: number }) {
  const t = useStrings();
  return (
    <View accessible accessibilityLabel={[row.place ?? `${RANKING_SIZE}+`, row.nick, value, streak ? `${t.streak}: ${streak}` : ''].filter(Boolean).join(', ')}
      style={[styles.row, row.me && styles.mine]}>
      <Text style={[styles.place, row.place !== null && row.place <= 3 && { color: color.accent }]}>
        {row.place ?? `${RANKING_SIZE}+`}
      </Text>
      <View style={styles.who}>
        <Text numberOfLines={1} style={styles.name}>{row.nick}</Text>
        <Streak value={streak} />
      </View>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', minHeight: 54, borderRadius: 16, paddingHorizontal: 14,
    backgroundColor: color.panel, borderWidth: 2, borderColor: 'transparent',
  },
  mine: { borderColor: color.accent },
  place: { minWidth: 44, fontFamily: font.heavy, fontSize: 20, color: color.muted, fontVariant: ['tabular-nums'] },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, fontFamily: font.bold, fontSize: 18, color: color.text },
  value: { fontFamily: font.regular, fontSize: 16, color: color.muted, marginLeft: 10, fontVariant: ['tabular-nums'] },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  streakText: { fontFamily: font.heavy, color: color.hard },
});
