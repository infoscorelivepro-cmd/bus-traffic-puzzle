import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import NativeAdCard from '../components/NativeAdCard';
import { BusArt } from '../components/art';
import { CoinPill, GameButton } from '../components/ui';
import { BUS_COLORS, FONT, UI } from '../theme';
import { LEVELS } from '../game/levels';

const ND = Platform.OS !== 'web';

/** Little looping scene: three buses driving out of a mini parking lot. */
function HeroScene() {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }),
        Animated.delay(500),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: ND }),
        Animated.delay(300),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [t]);
  const out = t.interpolate({ inputRange: [0, 1], outputRange: [0, 260] });
  const fade = t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
  return (
    <View style={styles.hero}>
      <View style={styles.heroLot}>
        <View style={styles.heroLine} />
        <View style={{ position: 'absolute', left: 10, top: 10 }}>
          <BusArt color={BUS_COLORS.yellow} dir="down" length={112} thick={46} />
        </View>
        <Animated.View style={{ position: 'absolute', left: 66, top: 10, opacity: fade, transform: [{ translateX: out }] }}>
          <BusArt color={BUS_COLORS.red} dir="right" length={120} thick={46} />
        </Animated.View>
        <View style={{ position: 'absolute', left: 66, top: 74 }}>
          <BusArt color={BUS_COLORS.blue} dir="left" length={98} thick={46} />
        </View>
        <View style={{ position: 'absolute', left: 176, top: 74 }}>
          <BusArt color={BUS_COLORS.green} dir="right" length={56} thick={46} arrow />
        </View>
      </View>
    </View>
  );
}

export default function HomeScreen({ progress, noAds, adsReady, onPlay, onLevels, onRemoveAds }) {
  const next = Math.min(progress.unlocked, LEVELS.length);
  const totalStars = Object.values(progress.stars).reduce((a, b) => a + b, 0);

  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        <View style={styles.starPill}><Text style={styles.starPillText}>★ {totalStars}</Text></View>
        <CoinPill coins={progress.coins} />
      </View>
      <View style={styles.center}>
        <Text style={styles.title}>Bus Traffic</Text>
        <View style={styles.subWrap}><Text style={styles.titleSub}>PUZZLE</Text></View>
        <HeroScene />
        <GameButton title="Gioca" subtitle={`Livello ${next}`} onPress={() => onPlay(next)} style={styles.play} textStyle={{ fontSize: 30 }} />
        <GameButton title="Livelli" color={UI.blueBtn} dark={UI.blueBtnDark} onPress={onLevels} style={styles.levels} />
        {!noAds ? (
          <Pressable onPress={onRemoveAds} style={({ pressed }) => [styles.removeAds, pressed && { opacity: 0.7 }]}>
            <Text style={styles.removeAdsText}>Rimuovi pubblicità</Text>
          </Pressable>
        ) : (
          <Text style={styles.premium}>Premium attivo · niente pubblicità</Text>
        )}
      </View>
      {!noAds && <NativeAdCard adsReady={adsReady} />}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 18 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  starPill: { backgroundColor: 'rgba(12,30,80,0.35)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  starPillText: { color: UI.accent, fontFamily: FONT.bold, fontSize: 18 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: {
    fontSize: 50,
    fontFamily: FONT.bold,
    color: '#FFFFFF',
    textShadowColor: '#1B4FB8',
    textShadowOffset: { width: 0, height: 5 },
    textShadowRadius: 0,
  },
  subWrap: { backgroundColor: UI.accent, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 2, transform: [{ rotate: '-3deg' }], borderBottomWidth: 4, borderBottomColor: UI.accentDark, marginTop: -4 },
  titleSub: { fontSize: 24, fontFamily: FONT.bold, color: UI.ink, letterSpacing: 6 },
  hero: { marginTop: 26, marginBottom: 30 },
  heroLot: {
    width: 250,
    height: 146,
    backgroundColor: UI.asphalt,
    borderRadius: 18,
    borderWidth: 8,
    borderColor: UI.grass,
    overflow: 'hidden',
  },
  heroLine: { position: 'absolute', left: 0, right: 0, top: '50%', borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.35)' },
  play: { width: 260, marginBottom: 14 },
  levels: { width: 200, marginBottom: 18 },
  removeAds: { backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 18, paddingVertical: 9, borderRadius: 18, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.5)' },
  removeAdsText: { color: '#fff', fontFamily: FONT.semi, fontSize: 15 },
  premium: { color: '#fff', fontFamily: FONT.semi },
});
