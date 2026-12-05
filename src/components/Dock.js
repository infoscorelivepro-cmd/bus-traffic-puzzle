import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View } from 'react-native';
import { BUS_COLORS, FONT, UI } from '../theme';
import { BusArt, PersonArt } from './art';

const ND = Platform.OS !== 'web';

/** Boarding stop: buses that left the lot wait here for their passengers. */
export function Dock({ dock, capacity, width }) {
  const n = dock.length;
  const gap = 6;
  const bayW = Math.min(84, Math.floor((width - 20 - gap * (n - 1)) / n));
  const bayH = Math.round(bayW * 0.5);
  return (
    <View style={styles.road}>
      <View style={[styles.bays, { gap }]}>
        {dock.map((slot, i) => (
          <View key={i} style={[styles.bay, { width: bayW, height: bayH + 8 }]}>
            {slot ? (
              <DockedBus key={slot.busId} slot={slot} capacity={capacity} w={bayW - 6} h={bayH} />
            ) : (
              <Text style={styles.bayText}>P</Text>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

function DockedBus({ slot, capacity, w, h }) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 5, tension: 120, useNativeDriver: ND }).start();
  }, [pop]);
  const translateX = pop.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] });
  return (
    <Animated.View style={{ opacity: pop, transform: [{ translateX }, { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }}>
      <BusArt color={BUS_COLORS[slot.color]} dir="right" length={w} thick={h} seats={capacity} filled={slot.filled} />
    </Animated.View>
  );
}

/** Passenger queue on the sidewalk: the first one (left) boards first. */
export function Queue({ queue, visible = 11 }) {
  const shown = queue.slice(0, visible);
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 380, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
        Animated.timing(bob, { toValue: 0, duration: 380, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);
  const ty = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });

  return (
    <View style={styles.sidewalk}>
      <View style={styles.sign}>
        <Text style={styles.signText}>BUS</Text>
      </View>
      <View style={styles.people}>
        {shown.map((c, i) =>
          i === 0 ? (
            <Animated.View key={'p' + queue.length} style={{ transform: [{ translateY: ty }], marginRight: 2 }}>
              <PersonArt color={BUS_COLORS[c]} size={32} happy />
            </Animated.View>
          ) : (
            <View key={i} style={{ marginLeft: -3 }}>
              <PersonArt color={BUS_COLORS[c]} size={24} />
            </View>
          )
        )}
        {queue.length > visible && <Text style={styles.more}>+{queue.length - visible}</Text>}
        {queue.length === 0 && <Text style={styles.more}>Tutti a bordo!</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  road: {
    backgroundColor: '#3D4651',
    marginHorizontal: 10,
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 5,
    borderBottomColor: '#2A3139',
  },
  roadLine: { position: 'absolute', left: 16, right: 16, top: '50%', height: 0, borderTopWidth: 2, borderStyle: 'dashed', borderColor: 'rgba(255,214,90,0.5)' },
  bays: { flexDirection: 'row', justifyContent: 'center' },
  bay: {
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bayText: { color: 'rgba(255,255,255,0.45)', fontFamily: FONT.bold, fontSize: 20 },
  sidewalk: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginHorizontal: 10,
    backgroundColor: '#E8EEF6',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 4,
    borderBottomWidth: 5,
    borderBottomColor: '#BCC9DC',
    marginBottom: 8,
    minHeight: 54,
  },
  sign: { backgroundColor: UI.blueBtn, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3, marginRight: 8, marginBottom: 10 },
  signText: { color: '#fff', fontFamily: FONT.bold, fontSize: 11 },
  people: { flexDirection: 'row', alignItems: 'flex-end', flex: 1, overflow: 'hidden' },
  more: { color: UI.inkSoft, fontFamily: FONT.bold, marginLeft: 6, marginBottom: 10 },
});
