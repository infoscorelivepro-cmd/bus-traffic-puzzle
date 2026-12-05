import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LEVELS } from '../game/levels';
import { CoinPill, IconButton } from '../components/ui';
import { FONT, UI } from '../theme';

export default function LevelSelectScreen({ progress, onBack, onPick }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <IconButton label="‹" onPress={onBack} />
        <Text style={styles.title}>Livelli</Text>
        <CoinPill coins={progress.coins} />
      </View>
      <ScrollView contentContainerStyle={styles.grid}>
        {LEVELS.map((l) => {
          const locked = l.id > progress.unlocked;
          const current = l.id === progress.unlocked;
          const stars = progress.stars[l.id] || 0;
          const bg = locked ? '#9DB3D6' : current ? UI.accent : stars ? UI.good : UI.blueBtn;
          const dark = locked ? '#7F97BE' : current ? UI.accentDark : stars ? UI.goodDark : UI.blueBtnDark;
          return (
            <Pressable key={l.id} disabled={locked} onPress={() => onPick(l.id)} style={({ pressed }) => [pressed && { transform: [{ translateY: 3 }] }]}>
              <View style={[styles.cell, { backgroundColor: bg, borderBottomColor: dark }]}>
                <Text style={[styles.num, current && { color: UI.ink }, locked && { opacity: 0.6 }]}>{l.id}</Text>
                <View style={styles.starsRow}>
                  {[0, 1, 2].map((i) => (
                    <Text key={i} style={[styles.star, { color: i < stars ? '#FFE27A' : 'rgba(255,255,255,0.35)' }]}>★</Text>
                  ))}
                </View>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  title: { color: '#fff', fontSize: 30, fontFamily: FONT.bold, textShadowColor: '#1B4FB8', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, padding: 14, paddingBottom: 40 },
  cell: { width: 68, height: 72, borderRadius: 20, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5 },
  num: { color: '#fff', fontSize: 26, fontFamily: FONT.bold, lineHeight: 30 },
  starsRow: { flexDirection: 'row' },
  star: { fontSize: 12 },
});
