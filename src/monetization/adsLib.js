// Native platforms: lazily load the AdMob SDK (only evaluated in dev/store builds).
export function loadAdsLib() {
  return require('react-native-google-mobile-ads');
}
