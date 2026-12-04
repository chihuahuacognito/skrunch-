import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import type { GroupId, GroupStatus } from '../../builder';
import { Figure } from '../body/BodyFigure';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { StateIcon } from '../../ui/StateIcon';

/**
 * Front and back figures, each on its own deep panel with a label pill, over the Hot / Warm / Ready legend. The card
 * takes whatever height Home has left, and the panels keep the spec's shape inside it, so Home fits without scrolling.
 */
export function FigureCard({ status, selected, onSelect }: {
  status: Record<GroupId, GroupStatus>; selected: GroupId | null; onSelect(g: GroupId): void;
}) {
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setArea(a => (a && a.w === width && a.h === height ? a : { w: width, h: height }));
  };
  // The biggest panel that fits both the half width and the available height.
  const panelW = area ? Math.min((area.w - GAP) / 2, area.h * PANEL_RATIO) : 0;
  return (
    <View style={styles.card}>
      <View style={styles.panels} onLayout={onLayout}>
        {(['front', 'back'] as const).map(side => (
          <View key={side} testID={`panel-${side}`} style={[styles.panel, area ? { width: panelW, height: panelW / PANEL_RATIO } : styles.unmeasured]}>
            <Figure side={side} status={status} selected={selected} onSelect={onSelect} />
            <View style={styles.pill} pointerEvents="none">
              <Text style={styles.pillText}>{side === 'front' ? 'Front' : 'Back'}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Chip label="Hot · 0–1d"><View style={styles.hot} /></Chip>
        <Chip label="Warm · 2–4d"><StateIcon recency="recovering" color={tokens.color.recov} testID="legend-warm" /></Chip>
        <Chip label="Ready · 5d+"><StateIcon recency="rested" color={tokens.color.rest} testID="legend-ready" /></Chip>
      </View>
    </View>
  );
}

function Chip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.chip}>
      {children}
      <Text style={styles.chipText}>{label}</Text>
    </View>
  );
}

// The spec's 172 x 248 panels at 390 dp; on narrower phones the panels share the width at the same shape.
const PANEL_RATIO = 172 / 248;
const GAP = 6;

const styles = StyleSheet.create({
  card: { flex: 1, minHeight: 220, backgroundColor: tokens.color.sc, borderRadius: tokens.radius.figure, padding: 10, gap: 12 },
  panels: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: GAP },
  panel: {
    borderRadius: tokens.radius.panel, backgroundColor: tokens.color.fig,
    alignItems: 'center', justifyContent: 'center', padding: 3,
  },
  // Straddles the panel's bottom edge: its bottom sits 6 dp below the panel.
  pill: {
    position: 'absolute', bottom: -6, alignSelf: 'center', backgroundColor: tokens.color.on,
    borderRadius: 10, paddingHorizontal: 10, paddingVertical: 2,
  },
  pillText: { color: tokens.color.bg, ...font(700), fontSize: 12 },
  // Before the first layout pass: share the width at the spec's shape.
  unmeasured: { flex: 1, aspectRatio: PANEL_RATIO },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: tokens.color.sch,
    borderRadius: tokens.radius.chip, paddingHorizontal: 8, paddingVertical: 3,
  },
  chipText: { color: tokens.color.on, ...font(500), fontSize: 12 },
  hot: { width: 10, height: 10, borderRadius: 5, backgroundColor: tokens.color.just, boxShadow: `0 0 6px 1px ${tokens.color.just}` },
});
