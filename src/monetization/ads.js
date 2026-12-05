/**
 * Ads facade. Same API everywhere:
 *   initAds(), showInterstitial(): Promise<void>, showRewarded(): Promise<boolean>
 * - Dev/store build: real AdMob (react-native-google-mobile-ads).
 * - Expo Go / web: a simulated full-screen ad (see components/AdSimulator.js).
 */
import { Platform } from 'react-native';
import { MONETIZATION } from './config';
import { NATIVE_SDKS_AVAILABLE } from './runtime';
import { loadAdsLib } from './adsLib';

let lib = null;
let interstitial = null;
let rewarded = null;
let simulator = null; // (type: 'interstitial'|'rewarded') => Promise<boolean>

export function setAdSimulator(fn) {
  simulator = fn;
}

function unitId(kind) {
  const ids = MONETIZATION.ads.adUnits[Platform.OS === 'ios' ? 'ios' : 'android'] || {};
  if (ids[kind]) return ids[kind];
  const T = lib.TestIds;
  return { interstitial: T.INTERSTITIAL, rewarded: T.REWARDED, native: T.NATIVE }[kind];
}

export function getNativeUnitId() {
  return lib ? unitId('native') : null;
}

export function getAdsLib() {
  return lib;
}

function loadInterstitial() {
  interstitial = lib.InterstitialAd.createForAdRequest(unitId('interstitial'));
  interstitial.addAdEventListener(lib.AdEventType.CLOSED, () => loadInterstitial());
  interstitial.load();
}

function loadRewarded() {
  rewarded = lib.RewardedAd.createForAdRequest(unitId('rewarded'));
  rewarded.load();
}

export async function initAds() {
  if (!MONETIZATION.ads.enabled || !NATIVE_SDKS_AVAILABLE) return false;
  try {
    lib = loadAdsLib();
    // TODO before release: collect consent (UMP, lib.AdsConsent) for EU users here.
    await lib.default().initialize();
    loadInterstitial();
    loadRewarded();
    return true;
  } catch (e) {
    console.warn('[ads] AdMob not available, using simulator', e);
    lib = null;
    return false;
  }
}

export async function showInterstitial() {
  if (!MONETIZATION.ads.enabled) return;
  if (!lib) {
    if (simulator) await simulator('interstitial');
    return;
  }
  if (!interstitial || !interstitial.loaded) return; // never block the player
  await new Promise((resolve) => {
    const off = interstitial.addAdEventListener(lib.AdEventType.CLOSED, () => {
      off && off();
      resolve();
    });
    interstitial.show().catch(() => resolve());
  });
}

/** Resolves true if the user watched the ad until the reward. */
export async function showRewarded() {
  if (!lib) {
    return simulator ? simulator('rewarded') : true;
  }
  if (!rewarded || !rewarded.loaded) {
    loadRewarded();
    return false;
  }
  const ad = rewarded;
  return new Promise((resolve) => {
    let earned = false;
    const offs = [
      ad.addAdEventListener(lib.RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
      ad.addAdEventListener(lib.AdEventType.CLOSED, () => {
        offs.forEach((off) => off && off());
        loadRewarded();
        resolve(earned);
      }),
    ];
    ad.show().catch(() => {
      offs.forEach((off) => off && off());
      loadRewarded();
      resolve(false);
    });
  });
}

export function isRewardedReady() {
  return !lib || (rewarded && rewarded.loaded);
}
