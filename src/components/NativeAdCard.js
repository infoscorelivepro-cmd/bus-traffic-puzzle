import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { getAdsLib, getNativeUnitId } from '../monetization/ads';
import { FONT, UI } from '../theme';

/** Native ad on the Home screen. Real AdMob native ad in builds, placeholder otherwise. */
export default function NativeAdCard({ adsReady }) {
  const lib = adsReady ? getAdsLib() : null;
  const [ad, setAd] = useState(null);

  useEffect(() => {
    if (!lib) return;
    let alive = true;
    let loaded = null;
    lib.NativeAd.createForAdRequest(getNativeUnitId())
      .then((a) => {
        loaded = a;
        if (alive) setAd(a);
        else a.destroy();
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (loaded) loaded.destroy();
    };
  }, [lib]);

  if (lib && ad) {
    const { NativeAdView, NativeAsset, NativeAssetType } = lib;
    return (
      <NativeAdView nativeAd={ad} style={styles.card}>
        <Text style={styles.label}>Annuncio</Text>
        <View style={styles.row}>
          {ad.icon && (
            <NativeAsset assetType={NativeAssetType.ICON}>
              <Image source={{ uri: ad.icon.url }} style={styles.icon} />
            </NativeAsset>
          )}
          <View style={{ flex: 1 }}>
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <Text style={styles.headline} numberOfLines={1}>{ad.headline}</Text>
            </NativeAsset>
            <NativeAsset assetType={NativeAssetType.BODY}>
              <Text style={styles.body} numberOfLines={2}>{ad.body}</Text>
            </NativeAsset>
          </View>
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <Text style={styles.cta}>{ad.callToAction}</Text>
          </NativeAsset>
        </View>
      </NativeAdView>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Annuncio</Text>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: '#CBD5E1' }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.headline}>Spazio annuncio nativo</Text>
          <Text style={styles.body}>Visibile con AdMob nella build di produzione.</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: UI.panel, borderRadius: 14, padding: 12, alignSelf: 'stretch' },
  label: { fontSize: 10, color: '#64748B', fontFamily: FONT.semi, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 44, height: 44, borderRadius: 10 },
  headline: { fontFamily: FONT.bold, color: '#0F172A' },
  body: { color: '#475569', fontSize: 12 },
  cta: { backgroundColor: '#2563EB', color: '#fff', fontFamily: FONT.bold, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, overflow: 'hidden' },
});
