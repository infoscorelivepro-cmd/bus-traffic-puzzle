import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { setAdSimulator } from '../monetization/ads';
import { FONT, UI } from '../theme';

/**
 * Stand-in for AdMob full-screen ads in Expo Go / web, so the whole flow
 * (interstitial every N levels, rewarded bonus) can be tested without a build.
 */
export default function AdSimulator() {
  const [ad, setAd] = useState(null); // { type, resolve }
  const [left, setLeft] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    setAdSimulator(
      (type) =>
        new Promise((resolve) => {
          setLeft(type === 'rewarded' ? 5 : 3);
          setAd({ type, resolve });
        })
    );
    return () => setAdSimulator(null);
  }, []);

  useEffect(() => {
    if (!ad) return;
    timer.current = setInterval(() => setLeft((l) => (l > 0 ? l - 1 : 0)), 1000);
    return () => clearInterval(timer.current);
  }, [ad]);

  const close = (completed) => {
    if (!ad) return;
    ad.resolve(ad.type === 'rewarded' ? completed : true);
    setAd(null);
  };

  return (
    <Modal visible={!!ad} animationType="fade" transparent={false}>
      <View style={styles.wrap}>
        <Text style={styles.tag}>{ad && ad.type === 'rewarded' ? 'VIDEO CON PREMIO (simulato)' : 'INTERSTITIAL (simulato)'}</Text>
        <Text style={styles.big}>📺</Text>
        <Text style={styles.text}>Qui apparirà l'annuncio AdMob nella build di produzione.</Text>
        {left > 0 ? (
          <Text style={styles.count}>{left}</Text>
        ) : (
          <Pressable style={styles.btn} onPress={() => close(true)}>
            <Text style={styles.btnText}>{ad && ad.type === 'rewarded' ? 'Riscuoti premio' : 'Chiudi'}</Text>
          </Pressable>
        )}
        {ad && ad.type === 'rewarded' && left > 0 && (
          <Pressable onPress={() => close(false)}>
            <Text style={styles.skip}>Salta (nessun premio)</Text>
          </Pressable>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', padding: 24 },
  tag: { color: UI.accent, fontFamily: FONT.bold, letterSpacing: 1, marginBottom: 20 },
  big: { fontSize: 80 },
  text: { color: '#ddd', textAlign: 'center', marginVertical: 20 },
  count: { color: '#fff', fontSize: 40, fontFamily: FONT.bold },
  btn: { backgroundColor: UI.good, paddingHorizontal: 30, paddingVertical: 14, borderRadius: 30 },
  btnText: { color: '#fff', fontFamily: FONT.bold, fontSize: 16 },
  skip: { color: '#888', marginTop: 24 },
});
