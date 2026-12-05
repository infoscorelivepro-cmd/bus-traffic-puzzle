import React, { useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Ellipse, G } from 'react-native-svg';
import { FONT, UI } from '../theme';
import { CoinArt } from './art';

const ND = Platform.OS !== 'web';

/** Sky gradient with soft clouds, used behind every screen. */
export function Sky({ children }) {
  return (
    <LinearGradient colors={[UI.skyTop, UI.skyBottom]} style={{ flex: 1 }}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" pointerEvents="none">
        <Cloud x={60} y={90} s={1} />
        <Cloud x={300} y={60} s={0.7} />
        <Cloud x={340} y={300} s={0.55} />
        <Cloud x={30} y={420} s={0.6} />
      </Svg>
      {children}
    </LinearGradient>
  );
}

function Cloud({ x, y, s }) {
  return (
    <G opacity={0.28} transform={`translate(${x},${y}) scale(${s})`}>
      <Ellipse cx={0} cy={0} rx={46} ry={20} fill="#FFFFFF" />
      <Ellipse cx={-26} cy={6} rx={30} ry={16} fill="#FFFFFF" />
      <Ellipse cx={28} cy={6} rx={32} ry={15} fill="#FFFFFF" />
      <Ellipse cx={4} cy={-14} rx={26} ry={18} fill="#FFFFFF" />
    </G>
  );
}

/** Chunky "toy" button with a pressed-down effect. */
export function GameButton({ title, subtitle, color = UI.good, dark = UI.goodDark, onPress, style, textStyle, disabled, small }) {
  const down = useRef(new Animated.Value(0)).current;
  const depth = small ? 4 : 6;
  const to = (v) => Animated.timing(down, { toValue: v, duration: 70, useNativeDriver: ND }).start();
  const translateY = down.interpolate({ inputRange: [0, 1], outputRange: [0, depth - 1] });
  return (
    <Pressable onPress={onPress} disabled={disabled} onPressIn={() => to(1)} onPressOut={() => to(0)} style={[{ opacity: disabled ? 0.5 : 1 }, style]}>
      <View style={[styles.btnBase, { backgroundColor: dark, borderRadius: small ? 16 : 22, paddingBottom: depth }]}>
        <Animated.View style={[styles.btnTop, { backgroundColor: color, borderRadius: small ? 16 : 22, paddingVertical: small ? 9 : 14, transform: [{ translateY }] }]}>
          <View style={[styles.btnShine, { borderRadius: small ? 12 : 18 }]} />
          <Text style={[styles.btnText, small && { fontSize: 16 }, textStyle]}>{title}</Text>
          {!!subtitle && <Text style={styles.btnSub}>{subtitle}</Text>}
        </Animated.View>
      </View>
    </Pressable>
  );
}

/** Coin counter pill. */
export function CoinPill({ coins }) {
  return (
    <View style={styles.pill}>
      <CoinArt size={22} />
      <Text style={styles.pillText}>{coins}</Text>
    </View>
  );
}

/** Round icon button (back etc.). */
export function IconButton({ label, onPress }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} style={({ pressed }) => [styles.iconBtn, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Text style={styles.iconBtnText}>{label}</Text>
    </Pressable>
  );
}

/** White rounded card with a soft bottom edge. */
export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  btnBase: { alignSelf: 'stretch' },
  btnTop: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, overflow: 'hidden' },
  btnShine: { position: 'absolute', left: 6, right: 6, top: 4, height: '38%', backgroundColor: 'rgba(255,255,255,0.22)' },
  btnText: { color: '#fff', fontFamily: FONT.bold, fontSize: 22, textShadowColor: 'rgba(0,0,0,0.18)', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 0 },
  btnSub: { color: 'rgba(255,255,255,0.9)', fontFamily: FONT.semi, fontSize: 14, marginTop: -2 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(12,30,80,0.35)',
    paddingLeft: 5,
    paddingRight: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pillText: { color: '#fff', fontFamily: FONT.bold, fontSize: 18 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#BFD3F2',
  },
  iconBtnText: { fontFamily: FONT.bold, fontSize: 24, color: UI.blueBtn, marginTop: -3 },
  card: {
    backgroundColor: UI.panel,
    borderRadius: 26,
    padding: 22,
    borderBottomWidth: 6,
    borderBottomColor: '#C9D8F0',
  },
});
