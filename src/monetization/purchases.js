/**
 * Subscriptions ("Rimuovi pubblicità") via RevenueCat.
 * - Dev/store build with API keys: real store purchases.
 * - Expo Go / web / missing keys: simulated purchase (for testing the flow).
 */
import { Platform } from 'react-native';
import { MONETIZATION } from './config';
import { NATIVE_SDKS_AVAILABLE } from './runtime';
import { loadPurchasesLib } from './purchasesLib';

let Purchases = null;
const cfg = MONETIZATION.purchases;

function apiKey() {
  const k = cfg.revenueCatApiKeys[Platform.OS === 'ios' ? 'ios' : 'android'];
  return k && !k.includes('REPLACE') ? k : null;
}

export function isSimulated() {
  return !Purchases;
}

function hasEntitlement(info) {
  return !!(info && info.entitlements && info.entitlements.active[cfg.entitlementId]);
}

/** Returns { noAds } */
export async function initPurchases(onChange) {
  if (!NATIVE_SDKS_AVAILABLE || !apiKey()) return { noAds: false };
  try {
    Purchases = loadPurchasesLib();
    Purchases.configure({ apiKey: apiKey() });
    if (onChange) Purchases.addCustomerInfoUpdateListener((info) => onChange(hasEntitlement(info)));
    const info = await Purchases.getCustomerInfo();
    return { noAds: hasEntitlement(info) };
  } catch (e) {
    console.warn('[purchases] RevenueCat not available, using simulator', e);
    Purchases = null;
    return { noAds: false };
  }
}

/** Plans to show in the paywall: [{ id, title, price, period, best, pkg }] */
export async function getPlans() {
  if (!Purchases) return cfg.fallbackPlans;
  try {
    const offerings = await Purchases.getOfferings();
    const cur = offerings.current;
    if (!cur) return cfg.fallbackPlans;
    const plans = [];
    if (cur.weekly) plans.push({ id: 'weekly', title: 'Settimanale', price: cur.weekly.product.priceString, period: '/ settimana', pkg: cur.weekly });
    if (cur.monthly) plans.push({ id: 'monthly', title: 'Mensile', price: cur.monthly.product.priceString, period: '/ mese', best: true, pkg: cur.monthly });
    return plans.length ? plans : cfg.fallbackPlans;
  } catch {
    return cfg.fallbackPlans;
  }
}

/** Returns true if the user now has "no ads". */
export async function buyPlan(plan) {
  if (!Purchases || !plan.pkg) return true; // simulated purchase
  try {
    const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
    return hasEntitlement(customerInfo);
  } catch (e) {
    if (!e.userCancelled) console.warn('[purchases] purchase failed', e);
    return false;
  }
}

export async function restore() {
  if (!Purchases) return false;
  try {
    return hasEntitlement(await Purchases.restorePurchases());
  } catch {
    return false;
  }
}
