import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import NativeAdCard from '../components/NativeAdCard';
import { BUS_COLORS, UI } from '../theme';
import { LEVELS } from '../game/levels';

export default function HomeScreen({ progress, noAds, adsReady, onPlay, onLevels, onRemoveAds }) {
  const bounce = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(bounce, { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bounce]);
  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const next = Math.min(progress.unlocked, LEVELS.length);

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <Text style={styles.coins}>🪙 {progress.coins}</Text>
      </View>
      <View style={styles.center}>
        <Text style={styles.title}>BUS TRAFFIC</Text>
        <Text style={styles.titleSub}>PUZZLE</Text>
        <Animated.View style={[styles.busesRow, { transform: [{ translateY }] }]}>
          {['red', 'yellow', 'blue'].map((c) => (
            <View key={c} style={[styles.miniBus, { backgroundColor: BUS_COLORS[c] }]}>
              <View style={styles.miniWin} />
              <View style={styles.miniWin} />
              <Text style={styles.miniArrow}>▶</Text>
            </View>
          ))}
        </Animated.View>
        <Pressable style={({ pressed }) => [styles.play, pressed && { transform: [{ scale: 0.96 }] }]} onPress={() => onPlay(next)}>
          <Text style={styles.playText}>GIOCA</Text>
          <Text style={styles.playLevel}>Livello {next}</Text>
        </Pressable>
        <Pressable style={styles.secondary} onPress={onLevels}>
          <Text style={styles.secondaryText}>Livelli</Text>
        </Pressable>
        {!noAds ? (
          <Pressable style={styles.removeAds} onPress={onRemoveAds}>
            <Text style={styles.removeAdsText}>🚫 Rimuovi pubblicità</Text>
          </Pressable>
        ) : (
          <Text style={styles.premium}>✨ Premium attivo: niente pubblicità</Text>
        )}
      </View>
      {!noAds && <NativeAdCard adsReady={adsReady} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 20, backgroundColor: UI.bg },
  top: { flexDirection: 'row', justifyContent: 'flex-end' },
  coins: { backgroundColor: UI.accent, fontWeight: '900', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, overflow: 'hidden', color: '#0F172A' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 40, fontWeight: '900', color: UI.text, letterSpacing: 2 },
  titleSub: { fontSize: 28, fontWeight: '900', color: UI.accent, letterSpacing: 8, marginBottom: 24 },
  busesRow: { flexDirection: 'row', gap: 10, marginBottom: 40 },
  miniBus: { width: 74, height: 34, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 4 },
  miniWin: { width: 16, height: 14, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.75)' },
  miniArrow: { color: '#fff', fontWeight: '900' },
  play: { backgroundColor: UI.good, paddingHorizontal: 70, paddingVertical: 14, borderRadius: 32, alignItems: 'center', marginBottom: 14, borderBottomWidth: 5, borderBottomColor: '#15803D' },
  playText: { color: '#fff', fontSize: 28, fontWeight: '900' },
  playLevel: { color: '#DCFCE7', fontWeight: '700' },
  secondary: { backgroundColor: '#3B82F6', paddingHorizontal: 50, paddingVertical: 12, borderRadius: 26, marginBottom: 14, borderBottomWidth: 4, borderBottomColor: '#1D4ED8' },
  secondaryText: { color: '#fff', fontWeight: '800', fontSize: 18 },
  removeAds: { borderWidth: 1, borderColor: UI.textDim, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  removeAdsText: { color: UI.text, fontWeight: '600' },
  premium: { color: UI.accent, fontWeight: '700' },
});
