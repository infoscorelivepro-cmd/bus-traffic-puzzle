import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

/** True inside the Expo Go app, where custom native modules are not available. */
export const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** True when real native SDKs (AdMob, RevenueCat) can be used. */
export const NATIVE_SDKS_AVAILABLE = Platform.OS !== 'web' && !IS_EXPO_GO;
