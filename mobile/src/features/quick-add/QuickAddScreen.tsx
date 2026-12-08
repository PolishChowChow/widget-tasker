import { useRouter } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Drizzle } from '@/components/Chocolate';
import { WaveEdge } from '@/components/Flow';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/IconButton';
import { Screen } from '@/components/Screen';
import { useCreateTask } from '@/features/tasks/useTasks';
import { TASK_NAME_MAX, taskNameMessage, validateTaskName } from '@/features/tasks/validation';
import { getErrorMessage } from '@/lib/errors';
import { useHaptics } from '@/lib/useHaptics';
import { useT } from '@/i18n/I18nProvider';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Opened from the widget's "+" (mobile://add). Android widgets cannot hold a text field,
 * so adding happens here: type, save, and you are back on the list.
 */
export function QuickAddScreen() {
  const t = useTheme();
  const p = t.palette;
  const tr = useT();
  const router = useRouter();
  const haptic = useHaptics();
  const create = useCreateTask();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const submit = (andClose: boolean) => {
    const problem = validateTaskName(name);
    if (problem) {
      setError(taskNameMessage(problem, tr));
      return;
    }
    create.mutate(name, {
      onSuccess: (task) => {
        haptic('success');
        setName('');
        setError(null);
        setAdded((list) => [...list, task.name]);
        if (andClose) close();
      },
      onError: (e) => setError(getErrorMessage(e, tr.errors)),
    });
  };

  return (
    <Screen topColor={p.secondary}>
      <View
        style={{
          backgroundColor: p.secondary,
          flexDirection: 'row',
          alignItems: 'center',
          gap: t.space(2),
          paddingHorizontal: t.space(2),
          paddingBottom: t.space(1),
          overflow: 'hidden',
        }}
      >
        <Drizzle lines={1} />
        <IconButton icon="close" accessibilityLabel={tr.common.close} color={p.onSecondary} onPress={close} />
        <AppText variant="title" color={p.onSecondary} accessibilityRole="header">
          {tr.quickAdd.title}
        </AppText>
      </View>
      <WaveEdge side="bottom" color={p.secondary} rim={p.accent} seed="quick-add-header" amp={6} />

      <View style={{ padding: t.space(5), gap: t.space(3) }}>
        <TextInput
          value={name}
          onChangeText={(value) => {
            setName(value);
            if (error) setError(null);
          }}
          onSubmitEditing={() => submit(false)}
          submitBehavior="submit"
          autoFocus
          placeholder={tr.quickAdd.placeholder}
          placeholderTextColor={p.textMuted}
          accessibilityLabel={tr.editTask.nameInput}
          maxLength={TASK_NAME_MAX + 10}
          returnKeyType="next"
          style={{
            backgroundColor: p.surface,
            color: p.text,
            fontSize: t.font.heading,
            fontWeight: '700',
            borderWidth: 3,
            borderColor: error ? p.danger : p.accent,
            borderRadius: t.radius.lg,
            paddingHorizontal: t.space(4),
            minHeight: 60,
          }}
        />
        <AppText variant="caption" weight="bold" color={error ? p.danger : p.textMuted} accessibilityLiveRegion="polite">
          {error ?? tr.quickAdd.counter(name.trim().length, TASK_NAME_MAX)}
        </AppText>
        <Button label={tr.quickAdd.addAndClose} icon="check" loading={create.isPending} onPress={() => submit(true)} />
        <Button label={tr.quickAdd.addAnother} icon="plus" variant="outline" disabled={create.isPending} onPress={() => submit(false)} />

        {added.length > 0 ? (
          <View style={{ gap: t.space(1), marginTop: t.space(2) }}>
            <AppText variant="label">{tr.quickAdd.added}</AppText>
            {added.map((item, i) => (
              <AppText key={`${item}-${i}`} muted>
                ✓ {item}
              </AppText>
            ))}
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
