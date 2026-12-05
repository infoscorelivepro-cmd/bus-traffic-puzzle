// Visual theme: bright, toy-like city puzzle.

export const BUS_COLORS = {
  red: '#FF4757',
  blue: '#2E86FF',
  green: '#26D07C',
  yellow: '#FFC93C',
  purple: '#9B5CFF',
  orange: '#FF8A2A',
  pink: '#FF5FB4',
  teal: '#14C8C0',
};

/** Lighten (amt > 0) or darken (amt < 0) a #RRGGBB colour. */
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => {
    const v = amt >= 0 ? c + (255 - c) * amt : c * (1 + amt);
    return Math.max(0, Math.min(255, Math.round(v)));
  };
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export const UI = {
  skyTop: '#5CC8FF',
  skyBottom: '#2F7CF6',
  grass: '#7BD65A',
  grassDark: '#4FAE36',
  asphalt: '#59636F',
  asphaltDark: '#4A535E',
  line: 'rgba(255,255,255,0.55)',
  curb: '#E9EEF4',
  text: '#FFFFFF',
  ink: '#1C2B4A',
  inkSoft: '#5A6B8C',
  panel: '#FFFFFF',
  panelSoft: '#EEF4FF',
  accent: '#FFC93C',
  accentDark: '#E0A010',
  good: '#26C25E',
  goodDark: '#169A43',
  bad: '#FF4757',
  badDark: '#D12A3A',
  blueBtn: '#2E86FF',
  blueBtnDark: '#1B5FCC',
  shadow: 'rgba(12,30,80,0.28)',
};

export const FONT = {
  medium: 'Fredoka_500Medium',
  semi: 'Fredoka_600SemiBold',
  bold: 'Fredoka_700Bold',
};
