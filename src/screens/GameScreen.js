import React, { useCallback, useMemo, useRef, useState } from 'react';
import { LayoutAnimation, Modal, Platform, Pressable, StyleSheet, Text, UIManager, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import Board from '../components/Board';
import { Dock, Queue } from '../components/Dock';
import { getLevel, LEVELS } from '../game/levels';
import { addDockSlot, addMoves, capacityOf, createState, tapBus } from '../game/engine';
import { hint as solverHint } from '../game/solver';
import { showRewarded } from '../monetization/ads';
import { MONETIZATION } from '../monetization/config';
import { UI } from '../theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const COST = { undo: 10, hint: 20, slot: 50 };

function haptic(kind) {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'bump') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    else if (kind === 'win') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {
    // haptics not available
  }
}

export function starsFor(level, state) {
  const wasted = state.movesUsed - level.buses.length;
  return wasted <= 0 ? 3 : wasted <= 2 ? 2 : 1;
}

export default function GameScreen({ levelId, progress, noAds, onBack, onSpendCoins, onWin, onNext }) {
  const level = useMemo(() => getLevel(levelId), [levelId]);
  const [state, setState] = useState(() => createState(level));
  const [history, setHistory] = useState([]);
  const [anims, setAnims] = useState({});
  const [pending, setPendingState] = useState(null); // state to commit after the exit animation
  const pendingRef = useRef(null);
  const setPending = (p) => {
    pendingRef.current = p;
    setPendingState(p);
  };
  const [hintId, setHintId] = useState(null);
  const [toast, setToast] = useState('');
  const [slotBought, setSlotBought] = useState(false);
  const [reward, setReward] = useState(null); // { stars, coins } after a win
  const [hideModals, setHideModals] = useState(false); // while a full-screen ad is on top
  const { width: winW, height: winH } = useWindowDimensions();

  const cell = Math.floor(Math.min((Math.min(winW, 480) - 48) / level.width, (winH * 0.52) / level.height, 72));
  const capacity = capacityOf(level);

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 1800);
  };

  const restart = useCallback(() => {
    setState(createState(level));
    setHistory([]);
    setAnims({});
    setPending(null);
    setHintId(null);
    setSlotBought(false);
    setReward(null);
  }, [level]);

  const commit = (next) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setState(next);
    if (next.status === 'won') {
      haptic('win');
      const stars = starsFor(level, next);
      const coins = 10 + stars * 5;
      setReward({ stars, coins });
      onWin(level.id, stars, coins);
    }
  };

  const onTapBus = (id) => {
    if (pending || state.status !== 'playing') return;
    setHintId(null);
    const { state: next, result } = tapBus(level, state, id);
    const nonce = Date.now();
    if (result.type === 'blocked') {
      haptic('bump');
      setAnims((a) => ({ ...a, [id]: { kind: 'bump', distance: result.distance, nonce } }));
      setHistory((h) => [...h, state]);
      commit(next);
    } else if (result.type === 'exit') {
      haptic('tap');
      setHistory((h) => [...h, state]);
      setAnims((a) => ({ ...a, [id]: { kind: 'exit', distance: result.distance, nonce } }));
      setPending(next);
    } else if (result.type === 'dockFull') {
      flash('Parcheggio d\'imbarco pieno!');
    }
  };

  const onExitDone = (id) => {
    setAnims((a) => {
      const { [id]: _, ...rest } = a;
      return rest;
    });
    const p = pendingRef.current;
    if (p) {
      setPending(null);
      commit(p);
    }
  };

  const undo = () => {
    if (!history.length || pending) return;
    if (!onSpendCoins(COST.undo)) return flash('Monete insufficienti');
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    // restore the previous position, keeping any extra dock slot already earned
    const prev = history[history.length - 1];
    const extra = Math.max(0, state.dock.length - prev.dock.length);
    setState({ ...prev, dock: prev.dock.concat(new Array(extra).fill(null)) });
    setHistory((h) => h.slice(0, -1));
  };

  const doHint = () => {
    if (pending || state.status !== 'playing') return;
    const id = solverHint(level, state);
    if (id == null) return flash('Nessuna soluzione da qui: prova Annulla');
    if (!onSpendCoins(COST.hint)) return flash('Monete insufficienti');
    setHintId(id);
  };

  const buySlot = () => {
    if (slotBought) return flash('Già usato in questo livello');
    if (!onSpendCoins(COST.slot)) return flash('Monete insufficienti');
    setSlotBought(true);
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setState((s) => addDockSlot(level, s));
  };

  const lostReason = state.status === 'lost' ? (state.movesLeft <= 0 && state.parked.length > 0 ? 'moves' : 'dock') : null;

  // Close our modal before a full-screen ad: iOS can't present two modals at once.
  const withModalsHidden = async (fn) => {
    setHideModals(true);
    await new Promise((r) => setTimeout(r, 350));
    try {
      return await fn();
    } finally {
      setHideModals(false);
    }
  };

  const revive = async () => {
    const ok = noAds ? true : await withModalsHidden(showRewarded);
    if (!ok) return flash('Video non disponibile, riprova');
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setState((s) => (lostReason === 'moves' ? addMoves(level, s, MONETIZATION.ads.rewardedMoves) : addDockSlot(level, s)));
  };

  const bonusMoves = async () => {
    const ok = noAds ? true : await showRewarded();
    if (ok) setState((s) => addMoves(level, s, MONETIZATION.ads.rewardedMoves));
  };

  const hasNext = level.id < LEVELS.length;

  return (
    <View style={styles.wrap}>
      <View style={styles.topBar}>
        <Pressable onPress={onBack} hitSlop={12}><Text style={styles.back}>‹</Text></Pressable>
        <View style={styles.levelBadge}><Text style={styles.levelText}>LIVELLO {level.id}</Text></View>
        <Text style={styles.coins}>🪙 {progress.coins}</Text>
      </View>
      <View style={styles.statsRow}>
        <Text style={[styles.moves, state.movesLeft <= 2 && { color: UI.bad }]}>Mosse: {state.movesLeft}</Text>
        <Text style={styles.busesLeft}>🚌 {state.parked.length} nel parcheggio</Text>
      </View>

      <Queue queue={state.queue} />
      <Dock dock={state.dock} capacity={capacity} />

      <View style={styles.boardArea}>
        <Board
          level={level}
          parked={state.parked}
          cell={cell}
          anims={anims}
          hintId={hintId}
          disabled={!!pending || state.status !== 'playing'}
          onTapBus={onTapBus}
          onExitDone={onExitDone}
        />
        {!!toast && <Text style={styles.toast}>{toast}</Text>}
      </View>

      <View style={styles.powerUps}>
        <PowerUp icon="↩️" label="Annulla" cost={COST.undo} onPress={undo} disabled={!history.length} />
        <PowerUp icon="💡" label="Aiuto" cost={COST.hint} onPress={doHint} />
        <PowerUp icon="🅿️" label="+1 posto" cost={COST.slot} onPress={buySlot} disabled={slotBought} />
        <PowerUp icon={noAds ? '🎁' : '▶️'} label={`+${MONETIZATION.ads.rewardedMoves} mosse`} cost={noAds ? 'gratis' : 'video'} onPress={bonusMoves} />
      </View>

      <Modal visible={state.status === 'won' && !!reward && !hideModals} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Parcheggio libero!</Text>
            <Text style={styles.bigStars}>{'★'.repeat(reward ? reward.stars : 0)}<Text style={{ color: '#CBD5E1' }}>{'★'.repeat(3 - (reward ? reward.stars : 0))}</Text></Text>
            <Text style={styles.cardText}>+{reward ? reward.coins : 0} 🪙</Text>
            {hasNext ? (
              <Pressable style={styles.btnGood} onPress={() => withModalsHidden(() => onNext(level.id + 1))}><Text style={styles.btnText}>Livello successivo</Text></Pressable>
            ) : (
              <Text style={styles.cardText}>Hai completato tutti i livelli! 🎉</Text>
            )}
            <Pressable style={styles.btnPlain} onPress={restart}><Text style={styles.btnPlainText}>Rigioca</Text></Pressable>
            <Pressable style={styles.btnPlain} onPress={onBack}><Text style={styles.btnPlainText}>Menu</Text></Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={state.status === 'lost' && !hideModals} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{lostReason === 'moves' ? 'Mosse finite!' : 'Imbarco bloccato!'}</Text>
            <Text style={styles.cardText}>
              {lostReason === 'moves'
                ? 'Ci sono ancora bus nel parcheggio.'
                : 'Tutti i posti d\'imbarco sono occupati e il primo passeggero non ha un bus del suo colore.'}
            </Text>
            <Pressable style={styles.btnAd} onPress={revive}>
              <Text style={styles.btnText}>
                {noAds ? '🎁 ' : '▶ Guarda video: '}
                {lostReason === 'moves' ? `+${MONETIZATION.ads.rewardedMoves} mosse` : '+1 posto d\'imbarco'}
              </Text>
            </Pressable>
            <Pressable style={styles.btnGood} onPress={restart}><Text style={styles.btnText}>Riprova</Text></Pressable>
            {history.length > 0 && (
              <Pressable style={styles.btnPlain} onPress={undo}><Text style={styles.btnPlainText}>↩️ Annulla ultima mossa (🪙{COST.undo})</Text></Pressable>
            )}
            <Pressable style={styles.btnPlain} onPress={onBack}><Text style={styles.btnPlainText}>Menu</Text></Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function PowerUp({ icon, label, cost, onPress, disabled }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.power, disabled && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.94 }] }]}>
      <Text style={styles.powerIcon}>{icon}</Text>
      <Text style={styles.powerLabel}>{label}</Text>
      <Text style={styles.powerCost}>{typeof cost === 'number' ? `🪙${cost}` : cost}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: UI.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  back: { color: UI.text, fontSize: 36, fontWeight: '300', width: 60 },
  levelBadge: { backgroundColor: '#7C3AED', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16 },
  levelText: { color: '#fff', fontWeight: '900' },
  coins: { backgroundColor: UI.accent, fontWeight: '900', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden', color: '#0F172A', minWidth: 60, textAlign: 'center' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6 },
  moves: { color: UI.text, fontWeight: '800', fontSize: 16 },
  busesLeft: { color: UI.textDim, fontWeight: '700' },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', bottom: 8, backgroundColor: 'rgba(0,0,0,0.8)', color: '#fff', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, overflow: 'hidden', fontWeight: '700' },
  powerUps: { flexDirection: 'row', justifyContent: 'space-evenly', paddingVertical: 10, paddingHorizontal: 8, backgroundColor: UI.bgDark },
  power: { alignItems: 'center', backgroundColor: UI.asphalt, borderRadius: 14, paddingVertical: 8, width: 78 },
  powerIcon: { fontSize: 22 },
  powerLabel: { color: UI.text, fontSize: 11, fontWeight: '700', marginTop: 2 },
  powerCost: { color: UI.accent, fontSize: 10, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 22, padding: 22, alignSelf: 'stretch', alignItems: 'center', maxWidth: 420 },
  cardTitle: { fontSize: 24, fontWeight: '900', color: '#0F172A', marginBottom: 8 },
  cardText: { color: '#475569', textAlign: 'center', marginBottom: 14, fontSize: 16 },
  bigStars: { fontSize: 44, color: UI.accent, marginBottom: 4 },
  btnGood: { backgroundColor: UI.good, borderRadius: 24, paddingVertical: 12, alignSelf: 'stretch', alignItems: 'center', marginBottom: 8 },
  btnAd: { backgroundColor: '#F97316', borderRadius: 24, paddingVertical: 12, alignSelf: 'stretch', alignItems: 'center', marginBottom: 8 },
  btnText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  btnPlain: { paddingVertical: 8 },
  btnPlainText: { color: '#2563EB', fontWeight: '700' },
});
