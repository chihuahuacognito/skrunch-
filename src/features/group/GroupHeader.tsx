import { GROUP_LABEL, type GroupId, type GroupStatus } from '../../builder';
import { RECENCY_COLOR, RECENCY_LABEL } from '../../ui/Panel';
import { ScreenHeader, StatChip } from '../../ui/ScreenHeader';
import { setsText } from '../../ui/labels';

export function workedText(s: GroupStatus): string {
  if (s.daysSince === null) return RECENCY_LABEL.never;
  const when = s.daysSince === 0 ? 'today' : s.daysSince === 1 ? 'yesterday' : `${s.daysSince} days ago`;
  return `${RECENCY_LABEL[s.recency]} · last worked ${when}`;
}

/** Fixed one-row header: back, group name, when it was last worked, and This week / Tonight chips. */
export function GroupHeader({ group, status, tonight, enough, onBack }: {
  group: GroupId; status: GroupStatus; tonight: number; enough: number; onBack(): void;
}) {
  return (
    <ScreenHeader testID="group-header" title={GROUP_LABEL[group]} sub={workedText(status)} dot={RECENCY_COLOR[status.recency]} onBack={onBack}>
      <StatChip testID="chip-week" value={`${setsText(status.sets)}/${status.target}`} label={status.behind ? 'behind' : 'week'} tone={status.behind ? 'bad' : undefined} />
      <StatChip testID="chip-tonight" value={`${tonight}/${enough}`} label="tonight" tone={tonight >= enough ? 'ok' : undefined} />
    </ScreenHeader>
  );
}
