/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  MONETIZATION CONFIG – fill these in with YOUR accounts before release.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  AdMob (https://admob.google.com)
 *   1. Create the app (Android + iOS) → you get an "App ID" (ca-app-pub-XXX~YYY).
 *      Put the App IDs in app.json → plugins → react-native-google-mobile-ads.
 *   2. Create 3 ad units per platform: Interstitial, Rewarded, Native advanced.
 *      Put their IDs below. While a value is null, Google's TEST ads are used.
 *
 *  RevenueCat (https://app.revenuecat.com)
 *   1. Create products in App Store Connect / Google Play Console:
 *        weekly  – 1,99 €/week   (e.g. id "noads_weekly")
 *        monthly – 4,99 €/month  (e.g. id "noads_monthly")
 *   2. In RevenueCat: entitlement "no_ads" with both products attached, and an
 *      offering "default" with packages Weekly ($rc_weekly) and Monthly ($rc_monthly).
 *   3. Paste the public SDK keys below.
 *
 *  Real ads/purchases only work in a development or store build (EAS Build),
 *  NOT in Expo Go. In Expo Go and on web the game uses a built-in simulator.
 */
export const MONETIZATION = {
  ads: {
    enabled: true,
    interstitialEveryLevels: 3, // "Interstitial ogni 2–3 livelli"
    rewardedMoves: 3,
    adUnits: {
      android: { interstitial: null, rewarded: null, native: null },
      ios: { interstitial: null, rewarded: null, native: null },
    },
  },
  purchases: {
    revenueCatApiKeys: {
      ios: 'appl_REPLACE_WITH_YOUR_REVENUECAT_IOS_KEY',
      android: 'goog_REPLACE_WITH_YOUR_REVENUECAT_ANDROID_KEY',
    },
    entitlementId: 'no_ads',
    // Shown in the paywall when the store can't be reached (Expo Go / web / no keys).
    fallbackPlans: [
      { id: 'weekly', title: 'Settimanale', price: '1,99 €', period: '/ settimana' },
      { id: 'monthly', title: 'Mensile', price: '4,99 €', period: '/ mese', best: true },
    ],
  },
};
