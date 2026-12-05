import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutAnimation, Modal, Platform, Pressable, StyleSheet, Text, UIManager, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import Board from '../components/Board';
import { Dock, Queue } from '../components/Dock';
import { getLevel, LEVELS } from '../game/levels';
import { addDockSlot, addMoves, capacityOf, createState, tapBus } from '../game/engine';
import { hint as solverHint } from '../game/solver';
import { showRewarded } from '../monetization/ads';
import { MONETIZATION } from '../monetization/config';
import { FONT, UI } from '../theme';
import { Card, CoinPill, GameButton, IconButton } from '../components/ui';
import { CoinArt, PowerIcon, StarArt } from '../components/art';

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

  const cell = Math.max(28, Math.floor(Math.min((Math.min(winW, 480) - 44) / level.width, (winH - 420) / level.height, 72)));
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
        <IconButton label="‹" onPress={onBack} />
        <View style={styles.levelBadge}>
          <Text style={styles.levelSmall}>LIVELLO</Text>
          <Text style={styles.levelText}>{level.id}</Text>
        </View>
        <CoinPill coins={progress.coins} />
      </View>
      <View style={styles.statsRow}>
        <View style={[styles.stat, state.movesLeft <= 2 && { backgroundColor: UI.bad }]}>
          <Text style={styles.statNum}>{state.movesLeft}</Text>
          <Text style={styles.statLabel}>mosse</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statNum}>{state.parked.length}</Text>
          <Text style={styles.statLabel}>bus da liberare</Text>
        </View>
      </View>

      <Queue queue={state.queue} />
      <Dock dock={state.dock} capacity={capacity} width={Math.min(winW, 480)} />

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
        <PowerUp icon="undo" label="Annulla" cost={COST.undo} color="#9B5CFF" dark="#7438D8" onPress={undo} disabled={!history.length} />
        <PowerUp icon="hint" label="Aiuto" cost={COST.hint} color="#FFB020" dark="#D98A00" onPress={doHint} />
        <PowerUp icon="slot" label="+1 posto" cost={COST.slot} color="#2E86FF" dark="#1B5FCC" onPress={buySlot} disabled={slotBought} />
        <PowerUp icon={noAds ? 'gift' : 'video'} label={`+${MONETIZATION.ads.rewardedMoves} mosse`} cost={noAds ? 'gratis' : 'video'} color="#FF8A2A" dark="#D9661A" onPress={bonusMoves} />
      </View>

      <Modal visible={state.status === 'won' && !!reward && !hideModals} transparent animationType="fade">
        <View style={styles.overlay}>
          <Card style={styles.resultCard}>
            <View style={styles.ribbon}><Text style={styles.ribbonText}>LIVELLO {level.id}</Text></View>
            <Text style={styles.cardTitle}>Parcheggio libero!</Text>
            <View style={styles.starsRow}>
              {[0, 1, 2].map((i) => (
                <StarPop key={i} index={i} on={!!reward && i < reward.stars} big={i === 1} />
              ))}
            </View>
            <View style={styles.rewardRow}>
              <CoinArt size={28} />
              <Text style={styles.rewardText}>+{reward ? reward.coins : 0}</Text>
            </View>
            {hasNext ? (
              <GameButton title="Avanti" onPress={() => withModalsHidden(() => onNext(level.id + 1))} style={styles.fullBtn} />
            ) : (
              <Text style={styles.cardText}>Hai completato tutti i livelli!</Text>
            )}
            <View style={styles.rowBtns}>
              <GameButton small title="Rigioca" color={UI.blueBtn} dark={UI.blueBtnDark} onPress={restart} style={{ flex: 1 }} />
              <GameButton small title="Menu" color="#8A9BB8" dark="#66789A" onPress={onBack} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>

      <Modal visible={state.status === 'lost' && !hideModals} transparent animationType="fade">
        <View style={styles.overlay}>
          <Card style={styles.resultCard}>
            <View style={[styles.ribbon, { backgroundColor: UI.bad }]}><Text style={styles.ribbonText}>OPS!</Text></View>
            <Text style={styles.cardTitle}>{lostReason === 'moves' ? 'Mosse finite' : 'Fermata piena'}</Text>
            <Text style={styles.cardText}>
              {lostReason === 'moves'
                ? 'Ci sono ancora bus nel parcheggio.'
                : 'I posti alla fermata sono occupati e il primo passeggero non trova un bus del suo colore.'}
            </Text>
            <GameButton
              title={lostReason === 'moves' ? `+${MONETIZATION.ads.rewardedMoves} mosse` : '+1 posto'}
              subtitle={noAds ? 'gratis con Premium' : 'guarda un video'}
              color="#FF8A2A"
              dark="#D9661A"
              onPress={revive}
              style={styles.fullBtn}
            />
            <GameButton title="Riprova" onPress={restart} style={styles.fullBtn} />
            <View style={styles.rowBtns}>
              {history.length > 0 && <GameButton small title={`Annulla · ${COST.undo}`} color="#9B5CFF" dark="#7438D8" onPress={undo} style={{ flex: 1 }} />}
              <GameButton small title="Menu" color="#8A9BB8" dark="#66789A" onPress={onBack} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

function StarPop({ index, on, big }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.delay(250 + index * 220),
      Animated.spring(v, { toValue: 1, friction: 4, tension: 120, useNativeDriver: Platform.OS !== 'web' }),
    ]).start();
  }, [v, index]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] });
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['-40deg', '0deg'] });
  return (
    <Animated.View style={{ transform: [{ scale }, { rotate }], marginTop: big ? 0 : 16 }}>
      <StarArt size={big ? 72 : 56} on={on} />
    </Animated.View>
  );
}

function PowerUp({ icon, label, cost, onPress, disabled, color, dark }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [styles.powerWrap, disabled && { opacity: 0.45 }, pressed && { transform: [{ translateY: 3 }] }]}>
      <View style={[styles.power, { backgroundColor: color, borderBottomColor: dark }]}>
        <PowerIcon kind={icon} size={26} />
        <Text style={styles.powerLabel}>{label}</Text>
      </View>
      <View style={styles.costTag}>
        {typeof cost === 'number' && <CoinArt size={13} />}
        <Text style={styles.powerCost}>{cost}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingTop: 6 },
  levelBadge: { alignItems: 'center' },
  levelSmall: { color: 'rgba(255,255,255,0.85)', fontFamily: FONT.semi, fontSize: 12, letterSpacing: 1 },
  levelText: { color: '#fff', fontFamily: FONT.bold, fontSize: 30, lineHeight: 32, textShadowColor: 'rgba(12,30,80,0.35)', textShadowOffset: { width: 0, height: 3 }, textShadowRadius: 0 },
  statsRow: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingVertical: 8 },
  stat: { flexDirection: 'row', alignItems: 'baseline', gap: 5, backgroundColor: 'rgba(12,30,80,0.32)', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 3 },
  statNum: { color: '#fff', fontFamily: FONT.bold, fontSize: 20 },
  statLabel: { color: 'rgba(255,255,255,0.85)', fontFamily: FONT.semi, fontSize: 13 },
  boardArea: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  toast: { position: 'absolute', bottom: 8, backgroundColor: 'rgba(12,30,80,0.85)', color: '#fff', paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14, overflow: 'hidden', fontFamily: FONT.semi },
  powerUps: { flexDirection: 'row', justifyContent: 'space-evenly', paddingTop: 6, paddingBottom: 10, paddingHorizontal: 6 },
  powerWrap: { alignItems: 'center' },
  power: { alignItems: 'center', justifyContent: 'center', borderRadius: 18, width: 76, height: 64, borderBottomWidth: 5 },
  powerLabel: { color: '#fff', fontFamily: FONT.semi, fontSize: 12, marginTop: 1 },
  costTag: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 1, marginTop: -8 },
  powerCost: { color: UI.ink, fontFamily: FONT.bold, fontSize: 11 },
  overlay: { flex: 1, backgroundColor: 'rgba(12,30,80,0.55)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  resultCard: { alignSelf: 'stretch', alignItems: 'center', maxWidth: 400, width: '100%', paddingTop: 34 },
  ribbon: { position: 'absolute', top: -18, alignSelf: 'center', backgroundColor: UI.blueBtn, paddingHorizontal: 22, paddingVertical: 6, borderRadius: 16, borderBottomWidth: 4, borderBottomColor: UI.blueBtnDark },
  ribbonText: { color: '#fff', fontFamily: FONT.bold, fontSize: 16, letterSpacing: 1 },
  cardTitle: { fontSize: 28, fontFamily: FONT.bold, color: UI.ink, marginBottom: 6, textAlign: 'center' },
  cardText: { color: UI.inkSoft, textAlign: 'center', marginBottom: 16, fontSize: 16, fontFamily: FONT.medium },
  starsRow: { flexDirection: 'row', gap: 6, marginVertical: 6 },
  rewardRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: UI.panelSoft, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6, marginBottom: 16 },
  rewardText: { fontFamily: FONT.bold, fontSize: 24, color: UI.ink },
  fullBtn: { alignSelf: 'stretch', marginBottom: 10 },
  rowBtns: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
});
