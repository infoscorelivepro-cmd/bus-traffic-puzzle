import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'btp.progress.v1';

export const DEFAULT_PROGRESS = {
  unlocked: 1, // highest playable level
  coins: 100,
  stars: {}, // levelId -> 1..3
  levelsSinceInterstitial: 0,
};

export async function loadProgress() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_PROGRESS, ...JSON.parse(raw) } : DEFAULT_PROGRESS;
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export async function saveProgress(progress) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // storage full / unavailable: the game keeps working in memory
  }
}
