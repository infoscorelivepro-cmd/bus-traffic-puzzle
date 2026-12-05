/**
 * Vector art (react-native-svg): buses seen from above, passengers, cones.
 * Everything is drawn in code, so it is crisp at any size and original.
 */
import React, { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { shade } from '../theme';

function useSvgId(prefix) {
  return prefix + useId().replace(/[^a-zA-Z0-9]/g, '');
}

/**
 * Top-down bus. `length` is along the arrow, `thick` across it.
 * The drawing is made pointing right and rotated for the other directions.
 */
export function BusArt({ color, dir = 'right', length, thick, arrow = true, seats = 0, filled = 0 }) {
  const gid = useSvgId('bg');
  const vertical = dir === 'up' || dir === 'down';
  const W = vertical ? thick : length;
  const H = vertical ? length : thick;
  const L = length;
  const T = thick;
  const transform =
    dir === 'left'
      ? `translate(${L},${T}) rotate(180)`
      : dir === 'down'
      ? `translate(${T},0) rotate(90)`
      : dir === 'up'
      ? `translate(0,${L}) rotate(-90)`
      : undefined;

  const m = T * 0.07; // margin for wheels
  const bodyY = m;
  const bodyH = T - m * 2 - 2;
  const bodyW = L - 3;
  const r = Math.min(T * 0.28, 14);
  const glass = '#1E2D4D';
  const roofX = T * 0.2;
  const roofW = bodyW - roofX - T * 0.42;
  const roofY = bodyY + bodyH * 0.2;
  const roofH = bodyH * 0.6;
  const cx = roofX + roofW / 2;
  const cy = bodyY + bodyH / 2;
  const ar = Math.min(T * 0.25, L * 0.22);
  const wheel = (x, top) => (
    <Rect key={x + (top ? 't' : 'b')} x={x} y={top ? 0 : T - m * 2 - 2} width={T * 0.26} height={m * 2.2} rx={m} fill="#20242C" />
  );

  // side windows: segments along both long edges
  const nWin = Math.max(2, Math.round(L / (T * 0.55)));
  const winSpan = bodyW - T * 0.75;
  const winW = winSpan / nWin - 3;
  const windows = [];
  for (let i = 0; i < nWin; i++) {
    const x = T * 0.3 + i * (winSpan / nWin);
    windows.push(<Rect key={'wt' + i} x={x} y={bodyY + bodyH * 0.06} width={winW} height={bodyH * 0.1} rx={2} fill={glass} opacity={0.8} />);
    windows.push(<Rect key={'wb' + i} x={x} y={bodyY + bodyH * 0.84} width={winW} height={bodyH * 0.1} rx={2} fill={glass} opacity={0.8} />);
  }

  // seats shown on the roof when docked (white = passenger on board)
  const seatDots = [];
  if (seats > 0) {
    const step = roofW / seats;
    for (let i = 0; i < seats; i++) {
      seatDots.push(
        <Circle key={'s' + i} cx={roofX + step * (i + 0.5)} cy={cy} r={Math.min(step * 0.3, roofH * 0.32)} fill={i < filled ? '#FFFFFF' : shade(color, -0.35)} stroke={i < filled ? shade(color, -0.3) : 'none'} strokeWidth={1.5} />
      );
    }
  }

  return (
    <Svg width={W} height={H}>
      <Defs>
        <LinearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(color, 0.22)} />
          <Stop offset="0.55" stopColor={color} />
          <Stop offset="1" stopColor={shade(color, -0.22)} />
        </LinearGradient>
      </Defs>
      <G transform={transform}>
        {/* shadow */}
        <Rect x={3} y={bodyY + 3} width={bodyW} height={bodyH} rx={r} fill="rgba(10,20,40,0.35)" />
        {/* wheels */}
        {wheel(L * 0.12, true)}
        {wheel(L * 0.12, false)}
        {wheel(L * 0.7, true)}
        {wheel(L * 0.7, false)}
        {/* body */}
        <Rect x={0} y={bodyY} width={bodyW} height={bodyH} rx={r} fill={`url(#${gid})`} stroke={shade(color, -0.35)} strokeWidth={1.5} />
        {windows}
        {/* roof panel */}
        <Rect x={roofX} y={roofY} width={roofW} height={roofH} rx={r * 0.6} fill={shade(color, 0.3)} />
        <Rect x={roofX + 4} y={roofY + 3} width={roofW - 8} height={roofH * 0.22} rx={3} fill="#FFFFFF" opacity={0.35} />
        {/* windshield + rear window */}
        <Rect x={bodyW - T * 0.36} y={bodyY + bodyH * 0.1} width={T * 0.22} height={bodyH * 0.8} rx={T * 0.08} fill={glass} />
        <Rect x={bodyW - T * 0.3} y={bodyY + bodyH * 0.16} width={T * 0.06} height={bodyH * 0.3} rx={2} fill="#FFFFFF" opacity={0.45} />
        <Rect x={T * 0.05} y={bodyY + bodyH * 0.2} width={T * 0.08} height={bodyH * 0.6} rx={2} fill={glass} opacity={0.85} />
        {/* lights */}
        <Circle cx={bodyW - 3} cy={bodyY + bodyH * 0.16} r={T * 0.05} fill="#FFF6C2" />
        <Circle cx={bodyW - 3} cy={bodyY + bodyH * 0.84} r={T * 0.05} fill="#FFF6C2" />
        <Rect x={1} y={bodyY + bodyH * 0.1} width={T * 0.05} height={bodyH * 0.14} rx={1} fill="#FF3B3B" />
        <Rect x={1} y={bodyY + bodyH * 0.76} width={T * 0.05} height={bodyH * 0.14} rx={1} fill="#FF3B3B" />
        {seatDots}
        {/* direction badge */}
        {arrow && seats === 0 && (
          <G>
            <Circle cx={cx} cy={cy + 1.5} r={ar} fill="rgba(0,0,0,0.18)" />
            <Circle cx={cx} cy={cy} r={ar} fill="#FFFFFF" />
            <Path
              d={`M ${cx - ar * 0.38} ${cy - ar * 0.5} L ${cx + ar * 0.32} ${cy} L ${cx - ar * 0.38} ${cy + ar * 0.5}`}
              stroke={shade(color, -0.3)}
              strokeWidth={ar * 0.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </G>
        )}
      </G>
    </Svg>
  );
}

/** A little round passenger. */
export function PersonArt({ color, size = 28, happy = false }) {
  const s = size;
  return (
    <Svg width={s} height={s * 1.25}>
      <Ellipse cx={s / 2} cy={s * 1.2} rx={s * 0.38} ry={s * 0.06} fill="rgba(0,0,0,0.2)" />
      <Path
        d={`M ${s * 0.12} ${s * 1.18} Q ${s * 0.12} ${s * 0.62} ${s / 2} ${s * 0.62} Q ${s * 0.88} ${s * 0.62} ${s * 0.88} ${s * 1.18} Z`}
        fill={shade(color, -0.12)}
      />
      <Circle cx={s / 2} cy={s * 0.42} r={s * 0.3} fill={color} stroke={shade(color, -0.3)} strokeWidth={1.2} />
      <Circle cx={s * 0.4} cy={s * 0.4} r={s * 0.07} fill="#FFFFFF" />
      <Circle cx={s * 0.6} cy={s * 0.4} r={s * 0.07} fill="#FFFFFF" />
      <Circle cx={s * 0.41} cy={s * 0.41} r={s * 0.035} fill="#1C2B4A" />
      <Circle cx={s * 0.61} cy={s * 0.41} r={s * 0.035} fill="#1C2B4A" />
      {happy && <Path d={`M ${s * 0.42} ${s * 0.52} Q ${s / 2} ${s * 0.58} ${s * 0.58} ${s * 0.52}`} stroke="#1C2B4A" strokeWidth={1.4} fill="none" strokeLinecap="round" />}
      <Ellipse cx={s * 0.38} cy={s * 0.24} rx={s * 0.08} ry={s * 0.04} fill="#FFFFFF" opacity={0.5} />
    </Svg>
  );
}

/** Traffic cone on a square base (obstacle cell). */
export function ConeArt({ size }) {
  const s = size;
  return (
    <Svg width={s} height={s}>
      <Ellipse cx={s / 2} cy={s * 0.84} rx={s * 0.4} ry={s * 0.1} fill="rgba(0,0,0,0.3)" />
      <Rect x={s * 0.12} y={s * 0.7} width={s * 0.76} height={s * 0.14} rx={s * 0.05} fill="#E2561B" />
      <Path d={`M ${s * 0.3} ${s * 0.74} L ${s * 0.44} ${s * 0.12} Q ${s / 2} ${s * 0.06} ${s * 0.56} ${s * 0.12} L ${s * 0.7} ${s * 0.74} Z`} fill="#FF7A2F" />
      <Path d={`M ${s * 0.36} ${s * 0.5} L ${s * 0.64} ${s * 0.5} L ${s * 0.61} ${s * 0.38} L ${s * 0.39} ${s * 0.38} Z`} fill="#FFFFFF" />
      <Path d={`M ${s * 0.415} ${s * 0.27} L ${s * 0.585} ${s * 0.27} L ${s * 0.565} ${s * 0.2} L ${s * 0.435} ${s * 0.2} Z`} fill="#FFFFFF" />
      <Path d={`M ${s * 0.44} ${s * 0.14} L ${s * 0.4} ${s * 0.7}`} stroke="#FFFFFF" strokeWidth={s * 0.03} opacity={0.35} />
    </Svg>
  );
}

/** Coin icon. */
export function CoinArt({ size = 22 }) {
  const s = size;
  return (
    <Svg width={s} height={s}>
      <Circle cx={s / 2} cy={s / 2 + 1} r={s / 2 - 1} fill="#D99A0B" />
      <Circle cx={s / 2} cy={s / 2} r={s / 2 - 1} fill="#FFC93C" stroke="#E0A010" strokeWidth={1.5} />
      <Circle cx={s / 2} cy={s / 2} r={s * 0.28} fill="none" stroke="#FFE38A" strokeWidth={1.6} />
      <Path d={`M ${s * 0.5} ${s * 0.32} L ${s * 0.5} ${s * 0.68}`} stroke="#E0A010" strokeWidth={s * 0.1} strokeLinecap="round" />
    </Svg>
  );
}

/** Star for results screen. */
export function StarArt({ size = 48, on = true }) {
  const s = size;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? s * 0.48 : s * 0.22;
    pts.push(`${s / 2 + Math.cos(a) * rr},${s / 2 + 2 + Math.sin(a) * rr}`);
  }
  return (
    <Svg width={s} height={s}>
      <Path d={`M ${pts.join(' L ')} Z`} fill={on ? '#FFC93C' : '#D6DEEA'} stroke={on ? '#E0A010' : '#BAC5D6'} strokeWidth={2.5} strokeLinejoin="round" />
      {on && <Path d={`M ${s * 0.36} ${s * 0.36} L ${s * 0.44} ${s * 0.3}`} stroke="#FFF3C4" strokeWidth={s * 0.06} strokeLinecap="round" />}
    </Svg>
  );
}

/** Small power-up icons. */
export function PowerIcon({ kind, size = 26, color = '#FFFFFF' }) {
  const s = size;
  let body = null;
  if (kind === 'undo') {
    body = (
      <G>
        <Path d={`M ${s * 0.3} ${s * 0.38} L ${s * 0.62} ${s * 0.38} Q ${s * 0.85} ${s * 0.38} ${s * 0.85} ${s * 0.6} Q ${s * 0.85} ${s * 0.82} ${s * 0.62} ${s * 0.82} L ${s * 0.4} ${s * 0.82}`} stroke={color} strokeWidth={s * 0.13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Path d={`M ${s * 0.42} ${s * 0.18} L ${s * 0.18} ${s * 0.38} L ${s * 0.42} ${s * 0.58}`} stroke={color} strokeWidth={s * 0.13} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </G>
    );
  } else if (kind === 'hint') {
    body = (
      <G>
        <Circle cx={s / 2} cy={s * 0.42} r={s * 0.28} fill={color} />
        <Rect x={s * 0.37} y={s * 0.62} width={s * 0.26} height={s * 0.18} rx={s * 0.04} fill={color} />
        <Rect x={s * 0.4} y={s * 0.84} width={s * 0.2} height={s * 0.07} rx={s * 0.03} fill={color} />
        <Path d={`M ${s * 0.42} ${s * 0.3} Q ${s * 0.5} ${s * 0.22} ${s * 0.6} ${s * 0.32}`} stroke="rgba(0,0,0,0.25)" strokeWidth={s * 0.06} fill="none" strokeLinecap="round" />
      </G>
    );
  } else if (kind === 'slot') {
    body = (
      <G>
        <Rect x={s * 0.14} y={s * 0.14} width={s * 0.72} height={s * 0.72} rx={s * 0.16} fill={color} />
        <Path d={`M ${s * 0.38} ${s * 0.72} L ${s * 0.38} ${s * 0.28} L ${s * 0.54} ${s * 0.28} Q ${s * 0.68} ${s * 0.28} ${s * 0.68} ${s * 0.42} Q ${s * 0.68} ${s * 0.56} ${s * 0.54} ${s * 0.56} L ${s * 0.38} ${s * 0.56}`} stroke="#2E86FF" strokeWidth={s * 0.1} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      </G>
    );
  } else if (kind === 'video') {
    body = (
      <G>
        <Rect x={s * 0.1} y={s * 0.2} width={s * 0.8} height={s * 0.6} rx={s * 0.14} fill={color} />
        <Path d={`M ${s * 0.42} ${s * 0.36} L ${s * 0.64} ${s * 0.5} L ${s * 0.42} ${s * 0.64} Z`} fill="#FF8A2A" />
      </G>
    );
  } else if (kind === 'gift') {
    body = (
      <G>
        <Rect x={s * 0.16} y={s * 0.4} width={s * 0.68} height={s * 0.48} rx={s * 0.06} fill={color} />
        <Rect x={s * 0.1} y={s * 0.28} width={s * 0.8} height={s * 0.16} rx={s * 0.05} fill={color} />
        <Rect x={s * 0.45} y={s * 0.28} width={s * 0.1} height={s * 0.6} fill="#FF8A2A" />
      </G>
    );
  }
  return (
    <Svg width={s} height={s}>
      {body}
    </Svg>
  );
}
