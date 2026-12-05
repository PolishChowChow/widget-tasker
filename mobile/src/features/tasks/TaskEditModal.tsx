import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { SwitchRow } from '@/components/SwitchRow';
import { getErrorMessage } from '@/lib/errors';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import type { Task } from './types';
import { useDeleteTask, useUpdateTask } from './useTasks';
import { TASK_NAME_MAX, TASK_NAME_MIN, taskNameMessage, validateTaskName } from './validation';

interface TaskEditModalProps {
  task: Task | null;
  onClose: () => void;
}

export function TaskEditModal({ task, onClose }: TaskEditModalProps) {
  const tr = useT();
  return (
    <Sheet visible={task != null} title={tr.editTask.title} onClose={onClose}>
      {/* key: a fresh form (state from props) for every task opened */}
      {task ? <TaskEditForm key={task.id} task={task} onClose={onClose} /> : null}
    </Sheet>
  );
}

function TaskEditForm({ task, onClose }: { task: Task; onClose: () => void }) {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const update = useUpdateTask();
  const remove = useDeleteTask();
  const [name, setName] = useState(task.name);
  const [checked, setChecked] = useState(task.checked);
  const [error, setError] = useState<string | null>(null);

  const length = name.trim().length;

  const save = () => {
    const problem = validateTaskName(name);
    if (problem) {
      setError(taskNameMessage(problem, tr));
      return;
    }
    const changes = {
      ...(name.trim() !== task.name ? { name: name.trim() } : {}),
      ...(checked !== task.checked ? { checked } : {}),
    };
    if (Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    update.mutate({ id: task.id, changes }, { onSuccess: onClose, onError: (e) => setError(getErrorMessage(e, tr.errors)) });
  };

  const destroy = () => remove.mutate(task.id, { onSuccess: onClose, onError: (e) => setError(getErrorMessage(e, tr.errors)) });

  return (
    <>
      <View style={{ gap: t.space(2) }}>
        <AppText variant="label">{tr.editTask.nameLabel}</AppText>
        <TextInput
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (error) setError(null);
          }}
          onSubmitEditing={save}
          autoFocus
          accessibilityLabel={tr.editTask.nameInput}
          maxLength={TASK_NAME_MAX + 10}
          style={{
            backgroundColor: p.surface,
            color: p.text,
            fontSize: t.font.body,
            fontWeight: '600',
            borderWidth: 2,
            borderColor: error ? p.danger : p.accent,
            borderRadius: t.radius.md,
            paddingHorizontal: t.space(4),
            minHeight: t.touch + 4,
          }}
        />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: t.space(2) }}>
          <AppText
            variant="caption"
            weight="bold"
            color={error ? p.danger : p.textMuted}
            accessibilityLiveRegion="polite"
            style={{ flex: 1 }}
          >
            {error ?? tr.editTask.lengthHint(TASK_NAME_MIN, TASK_NAME_MAX)}
          </AppText>
          <AppText variant="caption" color={length > TASK_NAME_MAX ? p.danger : p.textMuted}>
            {length}/{TASK_NAME_MAX}
          </AppText>
        </View>
      </View>

      <SwitchRow label={tr.editTask.done} value={checked} onChange={setChecked} />

      <View style={{ gap: t.space(3) }}>
        <Button label={tr.editTask.save} icon="check" loading={update.isPending} onPress={save} />
        <Button label={tr.editTask.delete} icon="trash" variant="danger" loading={remove.isPending} onPress={destroy} />
      </View>
    </>
  );
}
