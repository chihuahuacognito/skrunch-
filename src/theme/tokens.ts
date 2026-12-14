// Single source of design tokens. Dark theme only. "Darkroom, softer" (owner's pick, 2026-12-06): one red hue under a
// safelight, brick rather than signal red. Ready is the brightest thing on screen; everything else recedes into
// oxblood. The older names keep their meaning so every screen restyles without layout changes: sc = card,
// sch = card2, pri = accent, onpri = onAccent, onv = onVariant, errc = errorContainer.
export const tokens = {
  color: {
    bg: '#1A0D0B',
    sc: '#251311',
    sch: '#311A17',
    schh: '#3D221E',
    fig: '#120806',
    on: '#EBA295',
    onv: '#C27C70',
    ol: '#94554B',
    olv: '#4A2A25',
    pri: '#C9483A',
    onpri: '#1A0D0B',
    pric: '#4A1F19',
    onpric: '#F0B8AE',
    // State marks on dark (legend, headers, cues): bright enough to read as a dot or an outline.
    just: '#D98A7E',
    recov: '#A8483B',
    rest: '#D9503F',
    never: '#5A3530',
    // The figure's fills: ready is solid brick, recovering deep oxblood, just trained a dark fill under a pale outline.
    figJust: '#5A2019',
    figRecov: '#7E2C22',
    figRest: '#C9483A',
    figNever: '#301815',
    silhouette: '#2A1512',
    // Tile containers and the text on them.
    justC: '#33150F',
    onJustC: '#E8A196',
    recovC: '#47201A',
    onRecovC: '#EDB5AB',
    restC: '#C24A3C',
    onRestC: '#1A0A07',
    neverC: '#1F100E',
    onNeverC: '#8A4A40',
    track: 'rgba(255,200,190,0.16)',
    empty: '#3A1E1A',
    errc: '#5C1A12',
    onerrc: '#F5BFB4',
    // Done and saved: the safelight's amber, the one warm step away from red.
    okc: '#3D2614',
    onokc: '#F2C38F',
  },
  space: { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 40 },
  radius: { card: 28, inner: 20, pill: 28, figure: 40, panel: 36, small: 10, chip: 12, tile: 18 },
  // Five-step type scale for the group screen (weights 400/500/600 via font()).
  type: { label: 12, sub: 14, body: 16, title: 20, display: 26 },
  font: { size: { label: 11, sub: 13, body: 15, name: 18, target: 24, title: 30 } },
} as const;

export type Tokens = typeof tokens;
