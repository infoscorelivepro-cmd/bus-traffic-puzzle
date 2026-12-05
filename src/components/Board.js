import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect, Circle } from 'react-native-svg';
import { BUS_COLORS, UI } from '../theme';
import { DIRS, isVertical } from '../game/engine';
import { BusArt, ConeArt } from './art';

const ND = Platform.OS !== 'web';
const PAD = 3;
const FRAME = 12; // grass/curb frame around the asphalt

/**
 * The parking lot. Buses are absolutely positioned on a grid of `cell` px.
 * `anims` maps busId -> { kind: 'exit'|'bump', distance, nonce }.
 */
export default function Board({ level, parked, cell, anims, hintId, onTapBus, onExitDone, disabled }) {
  const W = level.width * cell;
  const H = level.height * cell;
  const parkedSet = new Set(parked);

  return (
    <View style={[styles.frame, { width: W + FRAME * 2, height: H + FRAME * 2 }]}>
      <View style={{ width: W, height: H }}>
        <LotSurface w={level.width} h={level.height} cell={cell} />
        {(level.walls || []).map(([x, y]) => (
          <View key={'w' + x + '-' + y} style={{ position: 'absolute', left: x * cell, top: y * cell }}>
            <ConeArt size={cell} />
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

/** Asphalt with painted parking bays. */
function LotSurface({ w, h, cell }) {
  const W = w * cell;
  const H = h * cell;
  const lines = [];
  for (let x = 1; x < w; x++) {
    lines.push(<Line key={'v' + x} x1={x * cell} y1={6} x2={x * cell} y2={H - 6} stroke={UI.line} strokeWidth={2} strokeDasharray={`${cell * 0.28} ${cell * 0.18}`} />);
  }
  for (let y = 1; y < h; y++) {
    lines.push(<Line key={'h' + y} x1={6} y1={y * cell} x2={W - 6} y2={y * cell} stroke={UI.line} strokeWidth={2} strokeDasharray={`${cell * 0.28} ${cell * 0.18}`} />);
  }
  return (
    <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
      <Defs>
        <Pattern id="grain" patternUnits="userSpaceOnUse" width={14} height={14}>
          <Rect width={14} height={14} fill={UI.asphalt} />
          <Circle cx={3} cy={4} r={0.9} fill={UI.asphaltDark} />
          <Circle cx={10} cy={9} r={0.8} fill="#66717E" />
          <Circle cx={6} cy={12} r={0.7} fill={UI.asphaltDark} />
        </Pattern>
      </Defs>
      <Rect width={W} height={H} rx={10} fill="url(#grain)" />
      {lines}
    </Svg>
  );
}

function Bus({ bus, cell, boardW, boardH, anim, highlighted, disabled, onPress, onExitDone }) {
  const offset = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const vertical = isVertical(bus.dir);
  const { dx, dy } = DIRS[bus.dir];

  useEffect(() => {
    if (!anim) return;
    offset.setValue(0);
    if (anim.kind === 'exit') {
      const far = (vertical ? boardH : boardW) + cell * (bus.len + 1);
      Animated.sequence([
        Animated.timing(offset, { toValue: -cell * 0.08, duration: 70, useNativeDriver: ND }),
        Animated.timing(offset, {
          toValue: far,
          duration: 300 + anim.distance * 30,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: ND,
        }),
      ]).start(() => onExitDone());
    } else if (anim.kind === 'bump') {
      const to = anim.distance * cell + cell * 0.14;
      Animated.sequence([
        Animated.timing(offset, { toValue: to, duration: 110 + anim.distance * 45, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.spring(offset, { toValue: 0, friction: 3.5, tension: 140, useNativeDriver: ND }),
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
        Animated.timing(pulse, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
        Animated.timing(pulse, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [highlighted, pulse]);

  const length = bus.len * cell - PAD * 2;
  const thick = cell - PAD * 2;
  const w = vertical ? thick : length;
  const h = vertical ? length : thick;
  const color = BUS_COLORS[bus.color] || '#999';
  const translate = vertical
    ? [{ translateY: Animated.multiply(offset, dy) }]
    : [{ translateX: Animated.multiply(offset, dx) }];
  const scale = Animated.multiply(press, pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }));

  const pressIn = () => Animated.spring(press, { toValue: 0.94, speed: 40, bounciness: 0, useNativeDriver: ND }).start();
  const pressOut = () => Animated.spring(press, { toValue: 1, speed: 20, bounciness: 10, useNativeDriver: ND }).start();

  return (
    <Animated.View
      style={[
        styles.busWrap,
        { left: bus.x * cell + PAD, top: bus.y * cell + PAD, width: w, height: h, transform: [...translate, { scale }], zIndex: anim && anim.kind === 'exit' ? 10 : 1 },
      ]}
    >
      {highlighted && <View style={[styles.glow, { borderRadius: Math.min(thick * 0.3, 16) }]} />}
      <Pressable
        testID={'bus-' + bus.id}
        accessibilityLabel={`bus ${bus.color} ${bus.dir}`}
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled}
        style={StyleSheet.absoluteFill}
      >
        <BusArt color={color} dir={bus.dir} length={length} thick={thick} />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: UI.grass,
    borderRadius: 22,
    padding: FRAME,
    borderBottomWidth: 6,
    borderBottomColor: UI.grassDark,
    shadowColor: '#0A1E50',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  busWrap: { position: 'absolute' },
  glow: {
    position: 'absolute',
    left: -4,
    top: -4,
    right: -4,
    bottom: -4,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
});
