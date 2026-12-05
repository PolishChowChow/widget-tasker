import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Checkbox } from '@/components/Checkbox';
import { Grooves, pieceEdge } from '@/components/Chocolate';
import { IconButton } from '@/components/IconButton';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import type { Task } from './types';

interface TaskItemProps {
  task: Task;
  isFirst: boolean;
  isLast: boolean;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onMove: (task: Task, offset: -1 | 1) => void;
}

export const TaskItem = memo(function TaskItem({ task, isFirst, isLast, onToggle, onEdit, onMove }: TaskItemProps) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();

  return (
    <View
      // Screen readers: swipe up/down on the row to reorder, double tap to edit.
      accessibilityActions={[
        { name: 'activate', label: tr.taskItem.actionEdit },
        ...(isFirst ? [] : [{ name: 'increment', label: tr.taskItem.actionUp }]),
        ...(isLast ? [] : [{ name: 'decrement', label: tr.taskItem.actionDown }]),
      ]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'activate') onEdit(task);
        if (nativeEvent.actionName === 'increment') onMove(task, -1);
        if (nativeEvent.actionName === 'decrement') onMove(task, 1);
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: task.checked ? p.accentSoft : p.surface,
        borderRadius: t.radius.lg,
        borderWidth: 2,
        borderColor: task.checked ? p.accentSoft : p.border,
        ...pieceEdge(task.checked ? p.accentSoft : p.groove),
        overflow: 'hidden',
        paddingLeft: t.space(4),
        paddingRight: t.space(1),
        minHeight: 64,
      }}
    >
      {/* Chocolate piece: half-round grooves at the edge, caramel filling while still to do. */}
      <Grooves edge="left" radii={[7, 12]} fill={task.checked ? p.groove : p.accent} />
      <Checkbox
        checked={task.checked}
        onToggle={() => onToggle(task)}
        accessibilityLabel={task.checked ? tr.taskItem.uncheck(task.name) : tr.taskItem.check(task.name)}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr.taskItem.edit(task.name)}
        accessibilityHint={tr.taskItem.editHint}
        onPress={() => onEdit(task)}
        style={{ flex: 1, minHeight: t.touch, justifyContent: 'center', paddingHorizontal: t.space(2) }}
      >
        <AppText
          variant="body"
          weight={task.checked ? 'regular' : 'bold'}
          muted={task.checked}
          style={{ textDecorationLine: task.checked ? 'line-through' : 'none' }}
        >
          {task.name}
        </AppText>
      </Pressable>
      <View style={{ flexDirection: 'row' }}>
        <IconButton
          icon="chevron-up"
          size={16}
          color={p.textMuted}
          accessibilityLabel={tr.taskItem.moveUp(task.name)}
          disabled={isFirst}
          onPress={() => onMove(task, -1)}
        />
        <IconButton
          icon="chevron-down"
          size={16}
          color={p.textMuted}
          accessibilityLabel={tr.taskItem.moveDown(task.name)}
          disabled={isLast}
          onPress={() => onMove(task, 1)}
        />
      </View>
    </View>
  );
});
