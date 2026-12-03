import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';

type Props = { text: string; actionLabel?: string; onAction?: () => void; onHide: () => void; ms?: number };

/** A light bar with a message and an optional action (Undo). Calls onHide after ms; the caller unmounts it. */
export function Toast({ text, actionLabel, onAction, onHide, ms = 5000 }: Props) {
  const hide = useRef(onHide);
  hide.current = onHide;
  useEffect(() => {
    const id = setTimeout(() => hide.current(), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return (
    <View style={s.bar}>
      <View style={s.textWrap} accessibilityRole="alert" accessibilityLiveRegion="polite">
        <Text style={s.text}>{text}</Text>
      </View>
      {actionLabel ? (
        <Pressable testID="toast-action" accessibilityRole="button" onPress={onAction} style={s.action}>
          <Text style={s.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', minHeight: 48, backgroundColor: tokens.color.on, borderRadius: tokens.radius.tile, paddingLeft: tokens.space.lg, paddingRight: tokens.space.sm },
  textWrap: { flex: 1, paddingVertical: tokens.space.sm },
  text: { ...font(500), fontSize: tokens.type.sub, color: tokens.color.bg },
  action: { minHeight: 44, minWidth: 44, paddingHorizontal: tokens.space.md, alignItems: 'center', justifyContent: 'center' },
  actionText: { ...font(600), fontSize: tokens.type.sub, color: tokens.color.pric },
});
