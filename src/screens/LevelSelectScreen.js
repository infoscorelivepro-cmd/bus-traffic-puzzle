import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LEVELS } from '../game/levels';
import { UI } from '../theme';

export default function LevelSelectScreen({ progress, onBack, onPick }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Pressable onPress={onBack} hitSlop={12}><Text style={styles.back}>‹ Indietro</Text></Pressable>
        <Text style={styles.title}>Livelli</Text>
        <View style={{ width: 80 }} />
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {LEVELS.map((l) => {
          const locked = l.id > progress.unlocked;
          const stars = progress.stars[l.id] || 0;
          return (
            <Pressable key={l.id} disabled={locked} onPress={() => onPick(l.id)} style={[styles.cell, locked && styles.locked, stars > 0 && styles.done]}>
              <Text style={styles.num}>{locked ? '🔒' : l.id}</Text>
              {!locked && <Text style={styles.stars}>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</Text>}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: UI.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  back: { color: UI.text, fontSize: 16, fontWeight: '700', width: 80 },
  title: { color: UI.text, fontSize: 22, fontWeight: '900' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, padding: 16 },
  cell: { width: 64, height: 64, borderRadius: 14, backgroundColor: '#3B82F6', alignItems: 'center', justifyContent: 'center' },
  done: { backgroundColor: UI.good },
  locked: { backgroundColor: UI.asphalt },
  num: { color: '#fff', fontSize: 20, fontWeight: '900' },
  stars: { color: UI.accent, fontSize: 10 },
});
