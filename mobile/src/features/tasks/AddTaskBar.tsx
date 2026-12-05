import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { IconButton } from '@/components/IconButton';
import { getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { useCreateTask } from './useTasks';
import { TASK_NAME_MAX, taskNameMessage, validateTaskName } from './validation';

export function AddTaskBar() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const haptic = useHaptics();
  const create = useCreateTask();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const problem = validateTaskName(name);
    if (problem) {
      setError(taskNameMessage(problem, tr));
      return;
    }
    setError(null);
    create.mutate(name, {
      onSuccess: () => {
        setName('');
        haptic('success');
      },
      onError: (e) => setError(getErrorMessage(e, tr.errors)),
    });
  };

  return (
    <View style={{ gap: t.space(1) }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: p.secondaryRaised,
          borderRadius: t.radius.pill,
          paddingLeft: t.space(5),
          paddingRight: t.space(1),
          paddingVertical: t.space(1),
          borderWidth: 2,
          borderColor: error ? p.danger : 'transparent',
        }}
      >
        <TextInput
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (error) setError(null);
          }}
          onSubmitEditing={submit}
          placeholder={tr.addTask.placeholder}
          placeholderTextColor={p.onSecondaryMuted}
          accessibilityLabel={tr.addTask.inputLabel}
          maxLength={TASK_NAME_MAX + 10}
          returnKeyType="done"
          submitBehavior="submit"
          style={{
            flex: 1,
            color: p.onSecondary,
            fontSize: t.font.body,
            fontWeight: '600',
            minHeight: t.touch,
            paddingVertical: 0,
          }}
        />
        <IconButton
          icon="plus"
          accessibilityLabel={tr.addTask.button}
          background={p.accent}
          edge={p.accentEdge}
          color={p.onAccent}
          disabled={create.isPending}
          onPress={submit}
        />
      </View>
      {error ? (
        <AppText variant="caption" weight="bold" color={p.accent} accessibilityLiveRegion="polite" style={{ paddingHorizontal: t.space(5) }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
