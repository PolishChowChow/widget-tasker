import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Drizzle } from '@/components/Chocolate';
import { WaveEdge } from '@/components/Flow';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { useT } from '@/i18n/I18nProvider';
import { getErrorMessage, isNetworkError } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { makeStyles } from '@/theme/makeStyles';
import { useTheme } from '@/theme/ThemeProvider';
import { AddTaskBar } from './AddTaskBar';
import { AppMenuModal } from './AppMenuModal';
import { OfflineNotice, StaleListBanner } from './OfflineNotice';
import { TaskEditModal } from './TaskEditModal';
import { TaskItem } from './TaskItem';
import { TasksSkeleton } from './TasksSkeleton';
import type { ClearScope, Task } from './types';
import { useClearTasks, useMoveTask, useTasks, useUpdateTask } from './useTasks';

export function TasksScreen() {
  const styles = useStyles();
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const haptic = useHaptics();
  const { session } = useAuth();

  const tasks = useTasks();
  const update = useUpdateTask();
  const clear = useClearTasks();
  const { move } = useMoveTask();

  const [editing, setEditing] = useState<Task | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirm, setConfirm] = useState<ClearScope | null>(null);

  const list = tasks.data ?? [];
  const done = list.filter((task) => task.checked).length;
  const progress = list.length ? done / list.length : 0;
  const mutationError = update.error ?? clear.error;
  const offline = tasks.isError && isNetworkError(tasks.error);
  const retry = () => void tasks.refetch();

  const onToggle = useCallback(
    (task: Task) => {
      haptic(task.checked ? 'tap' : 'success');
      update.mutate({ id: task.id, changes: { checked: !task.checked } });
    },
    [update, haptic],
  );
  const onMove = useCallback(
    (task: Task, offset: -1 | 1) => {
      haptic();
      move(task.id, offset);
    },
    [move, haptic],
  );

  return (
    <Screen topColor={p.secondary}>
      {/* 30%: secondary band */}
      <View style={styles.header}>
        <Drizzle lines={3} />
        <View style={styles.headerRow}>
          <AppText variant="label" color={p.onSecondaryMuted} numberOfLines={1} style={{ flex: 1 }}>
            {tr.tasks.greeting(session?.user.name ?? tr.tasks.guest)}
          </AppText>
          <IconButton icon="bars" accessibilityLabel={tr.tasks.openMenu} color={p.onSecondary} onPress={() => setMenuOpen(true)} />
        </View>
        <AppText variant="display" color={p.onSecondary} accessibilityRole="header">
          {tr.tasks.title}
          <AppText variant="display" color={p.accent}>.</AppText>
        </AppText>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={tr.tasks.progress}
          accessibilityValue={{ min: 0, max: list.length, now: done, text: tr.tasks.progressValue(done, list.length) }}
          style={styles.progressRow}
        >
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
          <AppText variant="label" color={p.onSecondary}>
            {done}/{list.length}
          </AppText>
        </View>
        <AddTaskBar />
      </View>
      <WaveEdge side="bottom" color={p.secondary} seed="tasks-header" amp={9} />

      {/* 60%: dominant */}
      {tasks.isPending ? (
        <TasksSkeleton />
      ) : tasks.isError && !tasks.data ? (
        offline ? (
          <OfflineNotice onRetry={retry} retrying={tasks.isFetching} />
        ) : (
          <View style={styles.center}>
            <AppText variant="heading">{tr.tasks.loadFailed}</AppText>
            <AppText muted style={{ textAlign: 'center' }}>
              {getErrorMessage(tasks.error, tr.errors)}
            </AppText>
            <Button label={tr.common.retry} icon="refresh" onPress={retry} />
          </View>
        )
      ) : (
        <FlatList
          data={list}
          ListHeaderComponent={
            tasks.isError ? (
              <StaleListBanner
                offline={offline}
                message={offline ? tr.offline.banner : getErrorMessage(tasks.error, tr.errors)}
                onRetry={retry}
              />
            ) : undefined
          }
          keyExtractor={(task) => task.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={tasks.isRefetching} onRefresh={retry} tintColor={p.accent} colors={[p.accent]} />
          }
          renderItem={({ item, index }) => (
            <TaskItem
              task={item}
              isFirst={index === 0}
              isLast={index === list.length - 1}
              onToggle={onToggle}
              onEdit={setEditing}
              onMove={onMove}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <AppText variant="title">{tr.tasks.emptyTitle}</AppText>
              <AppText muted style={{ textAlign: 'center' }}>
                {tr.tasks.emptyBody}
              </AppText>
            </View>
          }
        />
      )}

      {mutationError ? (
        <AppText variant="caption" weight="bold" color={p.danger} accessibilityLiveRegion="polite" style={styles.mutationError}>
          {getErrorMessage(mutationError, tr.errors)}
        </AppText>
      ) : null}

      {/* Buttons under the list */}
      <View style={styles.footer}>
        <Button
          label={tr.tasks.clearDone}
          icon="check-square-o"
          variant="secondary"
          disabled={done === 0}
          onPress={() => setConfirm('checked')}
          style={{ flexGrow: 1 }}
        />
        <Button
          label={tr.tasks.clearAll}
          icon="trash-o"
          variant="danger"
          disabled={list.length === 0}
          onPress={() => setConfirm('all')}
          style={{ flexGrow: 1 }}
        />
      </View>

      <TaskEditModal task={editing} onClose={() => setEditing(null)} />
      <AppMenuModal visible={menuOpen} onClose={() => setMenuOpen(false)} />
      <ConfirmDialog
        visible={confirm != null}
        title={confirm === 'all' ? tr.tasks.confirmClearAllTitle : tr.tasks.confirmClearDoneTitle}
        message={
          confirm === 'all'
            ? tr.tasks.confirmClearAllMessage(list.length)
            : tr.tasks.confirmClearDoneMessage(done)
        }
        confirmLabel={confirm === 'all' ? tr.tasks.confirmClearAll : tr.tasks.confirmClearDone}
        destructive
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) clear.mutate(confirm);
          haptic('warning');
          setConfirm(null);
        }}
      />
    </Screen>
  );
}

const useStyles = makeStyles((t) => ({
  header: {
    backgroundColor: t.palette.secondary,
    paddingHorizontal: t.space(5),
    paddingBottom: t.space(2),
    paddingTop: t.space(1),
    overflow: 'hidden',
    gap: t.space(3),
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: t.space(3) },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: t.radius.pill,
    backgroundColor: t.palette.secondaryRaised,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: t.palette.accent, borderRadius: t.radius.pill },
  list: { padding: t.space(4), paddingTop: t.space(1), gap: t.space(2), flexGrow: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: t.space(3), padding: t.space(6) },
  empty: { alignItems: 'center', justifyContent: 'center', gap: t.space(2), paddingVertical: t.space(16) },
  mutationError: { paddingHorizontal: t.space(5), paddingBottom: t.space(2) },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: t.space(3),
    paddingHorizontal: t.space(4),
    paddingVertical: t.space(3),
    borderTopWidth: 2,
    borderTopColor: t.palette.border,
  },
}));
