import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BUS_COLORS, UI, ARROWS } from '../theme';
import { DIRS, isVertical } from '../game/engine';

const ND = Platform.OS !== 'web';
const PAD = 3;

/**
 * The parking lot. Buses are absolutely positioned on a grid of `cell` px.
 * `anims` maps busId -> { kind: 'exit'|'bump', distance, nonce }.
 */
export default function Board({ level, parked, cell, anims, hintId, onTapBus, onExitDone, disabled }) {
  const W = level.width * cell;
  const H = level.height * cell;
  const parkedSet = new Set(parked);

  const lines = [];
  for (let x = 1; x < level.width; x++) {
    lines.push(<View key={'v' + x} style={[styles.vline, { left: x * cell - 0.5, height: H }]} />);
  }
  for (let y = 1; y < level.height; y++) {
    lines.push(<View key={'h' + y} style={[styles.hline, { top: y * cell - 0.5, width: W }]} />);
  }

  return (
    <View style={[styles.lot, { width: W + 8, height: H + 8 }]}>
      <View style={{ width: W, height: H }}>
        {lines}
        {(level.walls || []).map(([x, y]) => (
          <View
            key={'w' + x + y}
            style={[styles.wall, { left: x * cell + PAD, top: y * cell + PAD, width: cell - PAD * 2, height: cell - PAD * 2 }]}
          >
            <Text style={[styles.wallText, { fontSize: cell * 0.35 }]}>✕</Text>
          </View>
        ))}
        {level.buses
          .filter((b) => parkedSet.has(b.id))
          .map((b) => (
            <Bus
              key={b.id}
              bus={b}
              cell={cell}
              boardW={W}
              boardH={H}
              anim={anims[b.id]}
              highlighted={hintId === b.id}
              disabled={disabled}
              onPress={() => onTapBus(b.id)}
              onExitDone={() => onExitDone(b.id)}
            />
          ))}
      </View>
    </View>
  );
}

function Bus({ bus, cell, boardW, boardH, anim, highlighted, disabled, onPress, onExitDone }) {
  const offset = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const vertical = isVertical(bus.dir);
  const { dx, dy } = DIRS[bus.dir];

  useEffect(() => {
    if (!anim) return;
    offset.setValue(0);
    if (anim.kind === 'exit') {
      const far = (vertical ? boardH : boardW) + cell * bus.len;
      Animated.timing(offset, {
        toValue: far,
        duration: 260 + anim.distance * 35,
        easing: Easing.in(Easing.quad),
        useNativeDriver: ND,
      }).start(() => onExitDone());
    } else if (anim.kind === 'bump') {
      const to = anim.distance * cell + cell * 0.18;
      Animated.sequence([
        Animated.timing(offset, { toValue: to, duration: 90 + anim.distance * 40, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.spring(offset, { toValue: 0, friction: 4, tension: 120, useNativeDriver: ND }),
      ]).start();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim && anim.nonce]);

  useEffect(() => {
    if (!highlighted) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 450, useNativeDriver: ND }),
        Animated.timing(pulse, { toValue: 0, duration: 450, useNativeDriver: ND }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [highlighted, pulse]);

  const w = (vertical ? 1 : bus.len) * cell - PAD * 2;
  const h = (vertical ? bus.len : 1) * cell - PAD * 2;
  const color = BUS_COLORS[bus.color] || '#999';
  const translate = vertical
    ? [{ translateY: Animated.multiply(offset, dy) }]
    : [{ translateX: Animated.multiply(offset, dx) }];
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });

  // windows along the body, arrow on the nose
  const windows = [];
  const nWin = bus.len * 2 - 1;
  for (let i = 0; i < nWin; i++) {
    windows.push(<View key={i} style={[styles.window, vertical ? { height: (h - 24) / nWin - 3, width: w * 0.5 } : { width: (w - 24) / nWin - 3, height: h * 0.5 }]} />);
  }

  return (
    <Animated.View
      style={[
        styles.busWrap,
        { left: bus.x * cell + PAD, top: bus.y * cell + PAD, width: w, height: h, transform: [...translate, { scale }], zIndex: anim && anim.kind === 'exit' ? 10 : 1 },
      ]}
    >
      <Pressable
        testID={'bus-' + bus.id}
        accessibilityLabel={`bus ${bus.color} ${bus.dir}`}
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          styles.bus,
          { backgroundColor: color, flexDirection: vertical ? 'column' : 'row', opacity: pressed ? 0.85 : 1 },
          highlighted && styles.busHint,
        ]}
      >
        {(bus.dir === 'down' || bus.dir === 'right') && <View style={windowsRow(vertical)}>{windows}</View>}
        <View style={[styles.nose, vertical ? { height: 22, width: '100%' } : { width: 22, height: '100%' }]}>
          <Text style={[styles.arrow, { fontSize: Math.min(18, cell * 0.32) }]}>{ARROWS[bus.dir]}</Text>
        </View>
        {(bus.dir === 'up' || bus.dir === 'left') && <View style={windowsRow(vertical)}>{windows}</View>}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  lot: {
    backgroundColor: UI.asphalt,
    borderRadius: 14,
    padding: 4,
    borderWidth: 3,
    borderColor: UI.accent,
    borderStyle: 'dashed',
  },
  vline: { position: 'absolute', top: 0, width: 1, backgroundColor: UI.asphaltLine },
  hline: { position: 'absolute', left: 0, height: 1, backgroundColor: UI.asphaltLine },
  wall: {
    position: 'absolute',
    backgroundColor: UI.wall,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#94A3B8',
  },
  wallText: { color: '#CBD5E1', fontWeight: '900' },
  busWrap: { position: 'absolute' },
  bus: {
    flex: 1,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
  },
  busHint: { borderColor: '#FFFFFF', borderWidth: 3 },
  nose: { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' },
  arrow: { color: '#FFFFFF', fontWeight: '900' },
  window: { backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 3 },
});

function windowsRow(vertical) {
  return {
    flex: 1,
    flexDirection: vertical ? 'column' : 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    padding: 3,
  };
}
