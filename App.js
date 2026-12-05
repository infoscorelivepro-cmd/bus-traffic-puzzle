import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import HomeScreen from './src/screens/HomeScreen';
import LevelSelectScreen from './src/screens/LevelSelectScreen';
import GameScreen from './src/screens/GameScreen';
import Paywall from './src/components/Paywall';
import AdSimulator from './src/components/AdSimulator';
import { LEVELS } from './src/game/levels';
import { loadProgress, saveProgress, DEFAULT_PROGRESS } from './src/storage/progress';
import { initAds, showInterstitial } from './src/monetization/ads';
import { initPurchases, isSimulated } from './src/monetization/purchases';
import { MONETIZATION } from './src/monetization/config';
import { UI } from './src/theme';
import { Sky } from './src/components/ui';
import { useFonts, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';

export default function App() {
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState({ name: 'home' });
  const [progress, setProgress] = useState(DEFAULT_PROGRESS);
  const [noAds, setNoAds] = useState(false);
  const [adsReady, setAdsReady] = useState(false);
  const [paywall, setPaywall] = useState(false);
  const progressRef = useRef(progress);
  const [fontsLoaded, fontError] = useFonts({ Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold });

  const updateProgress = useCallback((fn) => {
    const next = fn(progressRef.current);
    progressRef.current = next;
    setProgress(next);
    saveProgress(next);
    return next;
  }, []);

  useEffect(() => {
    (async () => {
      const p = await loadProgress();
      progressRef.current = p;
      setProgress(p);
      const [{ noAds: subscribed }, ads] = await Promise.all([initPurchases(setNoAds), initAds()]);
      setNoAds(subscribed || !!p.noAdsSimulated);
      setAdsReady(ads);
      setReady(true);
    })();
  }, []);

  const spendCoins = useCallback(
    (n) => {
      if (progressRef.current.coins < n) return false;
      updateProgress((p) => ({ ...p, coins: p.coins - n }));
      return true;
    },
    [updateProgress]
  );

  const onWin = useCallback(
    (levelId, stars, coins) => {
      updateProgress((p) => ({
        ...p,
        coins: p.coins + coins,
        unlocked: Math.max(p.unlocked, Math.min(levelId + 1, LEVELS.length)),
        stars: { ...p.stars, [levelId]: Math.max(stars, p.stars[levelId] || 0) },
        levelsSinceInterstitial: p.levelsSinceInterstitial + 1,
      }));
    },
    [updateProgress]
  );

  // Interstitial every N completed levels, shown between levels (never mid-game).
  const goToLevel = useCallback(
    async (id) => {
      const p = progressRef.current;
      if (!noAds && p.levelsSinceInterstitial >= MONETIZATION.ads.interstitialEveryLevels) {
        updateProgress((q) => ({ ...q, levelsSinceInterstitial: 0 }));
        await showInterstitial();
      }
      setScreen({ name: 'game', levelId: id, key: Date.now() });
    },
    [noAds, updateProgress]
  );

  const onPurchased = () => {
    setNoAds(true);
    // In Expo Go / web the purchase is simulated: remember it locally for testing.
    if (isSimulated()) updateProgress((p) => ({ ...p, noAdsSimulated: true }));
    setPaywall(false);
  };

  let content;
  if (!ready || (!fontsLoaded && !fontError)) {
    content = <ActivityIndicator style={{ flex: 1 }} color="#FFFFFF" />;
  } else if (screen.name === 'levels') {
    content = <LevelSelectScreen progress={progress} onBack={() => setScreen({ name: 'home' })} onPick={goToLevel} />;
  } else if (screen.name === 'game') {
    content = (
      <GameScreen
        key={screen.key}
        levelId={screen.levelId}
        progress={progress}
        noAds={noAds}
        onBack={() => setScreen({ name: 'home' })}
        onSpendCoins={spendCoins}
        onWin={onWin}
        onNext={goToLevel}
      />
    );
  } else {
    content = (
      <HomeScreen
        progress={progress}
        noAds={noAds}
        adsReady={adsReady}
        onPlay={goToLevel}
        onLevels={() => setScreen({ name: 'levels' })}
        onRemoveAds={() => setPaywall(true)}
      />
    );
  }

  return (
    <SafeAreaProvider>
      <Sky>
        <SafeAreaView style={styles.root}>
          <StatusBar style="light" />
          <View style={styles.root}>{content}</View>
          <Paywall visible={paywall} onClose={() => setPaywall(false)} onPurchased={onPurchased} />
          <AdSimulator />
        </SafeAreaView>
      </Sky>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
