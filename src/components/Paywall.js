import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { buyPlan, getPlans, isSimulated, restore } from '../monetization/purchases';
import { FONT, UI } from '../theme';

export default function Paywall({ visible, onClose, onPurchased }) {
  const [plans, setPlans] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (visible) {
      setMsg('');
      getPlans().then(setPlans);
    }
  }, [visible]);

  const buy = async (plan) => {
    setBusy(true);
    const ok = await buyPlan(plan);
    setBusy(false);
    if (ok) onPurchased();
    else setMsg('Acquisto non completato.');
  };

  const doRestore = async () => {
    setBusy(true);
    const ok = await restore();
    setBusy(false);
    if (ok) onPurchased();
    else setMsg('Nessun abbonamento da ripristinare.');
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <Text style={styles.title}>Gioca senza pubblicità</Text>
          <Text style={styles.subtitle}>Niente interstitial e banner. I premi dei video li ottieni gratis.</Text>
          {!plans ? (
            <ActivityIndicator style={{ margin: 20 }} />
          ) : (
            plans.map((p) => (
              <Pressable key={p.id} disabled={busy} style={[styles.plan, p.best && styles.planBest]} onPress={() => buy(p)}>
                {p.best && <Text style={styles.badge}>CONVENIENTE</Text>}
                <Text style={[styles.planTitle, p.best && { color: '#fff' }]}>{p.title}</Text>
                <Text style={[styles.planPrice, p.best && { color: '#fff' }]}>
                  {p.price} <Text style={styles.period}>{p.period}</Text>
                </Text>
              </Pressable>
            ))
          )}
          {busy && <ActivityIndicator style={{ marginTop: 8 }} />}
          {!!msg && <Text style={styles.msg}>{msg}</Text>}
          {isSimulated() && <Text style={styles.note}>Modalità test: l'acquisto è simulato (Expo Go / chiavi RevenueCat mancanti).</Text>}
          <View style={styles.footer}>
            <Pressable onPress={doRestore}><Text style={styles.link}>Ripristina acquisti</Text></Pressable>
            <Pressable onPress={onClose}><Text style={styles.link}>Chiudi</Text></Pressable>
          </View>
          <Text style={styles.legal}>Rinnovo automatico. Puoi annullare in qualsiasi momento dalle impostazioni dello store.</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', padding: 22, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  title: { fontSize: 22, fontFamily: FONT.bold, textAlign: 'center', color: UI.ink },
  subtitle: { textAlign: 'center', color: '#475569', marginVertical: 12 },
  plan: { borderRadius: 14, padding: 16, marginBottom: 10, backgroundColor: '#F1F5F9', alignItems: 'center' },
  planBest: { backgroundColor: UI.good },
  badge: { position: 'absolute', top: -9, right: 12, backgroundColor: UI.accent, fontSize: 10, fontFamily: FONT.bold, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  planTitle: { fontFamily: FONT.bold, color: '#0F172A' },
  planPrice: { fontSize: 20, fontFamily: FONT.bold, color: '#0F172A' },
  period: { fontSize: 13, fontFamily: FONT.semi },
  msg: { textAlign: 'center', color: UI.bad, marginTop: 6 },
  note: { textAlign: 'center', color: '#64748B', fontSize: 11, marginTop: 6 },
  footer: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 12 },
  link: { color: '#2563EB', fontFamily: FONT.semi, padding: 6 },
  legal: { textAlign: 'center', color: '#94A3B8', fontSize: 10, marginTop: 8 },
});
