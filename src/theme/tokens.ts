// Single source of design tokens. Dark theme only. Values from the Soft-style Home spec
// (docs/Workout App — Home screen build spec (Soft style).md, Theme tokens, Dark column). The older names keep their
// meaning so every screen restyles without layout changes: sc = card, sch = card2, pri = accent, onpri = onAccent,
// onv = onVariant, errc = errorContainer. Values the spec does not give are builder calls (plan, call 5).
export const tokens = {
  color: {
    bg: '#16121E',
    sc: '#221C2D',
    sch: '#30283F',
    schh: '#3B3250',
    fig: '#0D0A12',
    on: '#F3ECFF',
    onv: '#CABFDE',
    ol: '#968AAB',
    olv: '#4A4159',
    pri: '#CBB8FF',
    onpri: '#2A1A4D',
    pric: '#4A3A7A',
    onpric: '#EADDFF',
    // Figure, legend and recency dots.
    just: '#FF5A1F',
    recov: '#FFC400',
    rest: '#4ADE80',
    never: '#6A6475',
    silhouette: '#231D2C',
    march: '#FFE699',
    // Tile containers and the text on them.
    justC: '#5C2D1C',
    onJustC: '#FFDBCC',
    recovC: '#4A3B00',
    onRecovC: '#FFE9A8',
    restC: '#16432B',
    onRestC: '#C9F7DA',
    neverC: '#2F2839',
    onNeverC: '#DCD3E8',
    track: 'rgba(255,255,255,0.18)',
    empty: '#3A3247',
    errc: '#8C1D18',
    onerrc: '#FFDAD6',
    okc: '#1F3D2E',
    onokc: '#B8F0CF',
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 },
  radius: { card: 28, inner: 20, pill: 28, figure: 40, panel: 36, small: 10, chip: 12, tile: 18 },
  // Five-step type scale for the group screen (weights 400/500/600 via font()).
  type: { label: 12, sub: 14, body: 16, title: 20, display: 26 },
  font: { size: { label: 11, sub: 13, body: 15, name: 18, target: 24, title: 30 } },
} as const;

export type Tokens = typeof tokens;
