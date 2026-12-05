'use no memo'; // widgets are plain functions: the React Compiler must not touch this file

import { FlexWidget, ListWidget, TextWidget, type WidgetRepresentation } from 'react-native-android-widget';
import type { ThemePreference } from '@/features/settings/settings';
import type { Dictionary } from '@/i18n/pl';
import { type Palette, palettes } from '@/theme/palettes';
import { ADD_TASK_URI, CLICK, orderForWidget, progressLabel, type WidgetState } from './widgetState';

type Hex = `#${string}`;
const hex = (color: string) => color as Hex;

interface Props {
  state: WidgetState;
  palette: Palette;
  width: number;
  t: Dictionary;
}

/** Home-screen widget, 60/30/10 like the app: espresso header, cream list, caramel actions. */
export function TasksWidget({ state, palette: p, width, t }: Props) {
  const compact = width < 220;

  return (
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        backgroundColor: hex(p.dominant),
        borderRadius: 24,
        overflow: 'hidden',
      }}
    >
      <Header state={state} p={p} compact={compact} t={t} />
      {state.kind === 'signed-out' ? <SignedOut p={p} t={t} /> : <TaskList state={state} p={p} t={t} />}
    </FlexWidget>
  );
}

function Header({ state, p, compact, t }: { state: WidgetState; p: Palette; compact: boolean; t: Dictionary }) {
  const tasks = state.kind === 'tasks' ? state.tasks : [];
  const done = tasks.filter((task) => task.checked).length;

  return (
    <FlexWidget style={{ width: 'match_parent', flexDirection: 'column', backgroundColor: hex(p.secondary) }}>
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 16,
          paddingRight: 10,
          paddingTop: 10,
          paddingBottom: 10,
        }}
      >
        <FlexWidget
          style={{ flex: 1, flexDirection: 'column' }}
          clickAction="OPEN_APP"
          accessibilityLabel={t.widget.openApp}
        >
          <TextWidget
            text={t.widget.title}
            style={{ fontSize: 18, fontWeight: '900', color: hex(p.onSecondary) }}
            maxLines={1}
            truncate="END"
          />
          {!compact && state.kind === 'tasks' ? (
            <TextWidget
              text={state.offline ? `${progressLabel(tasks, t)} · ${t.widget.offline}` : progressLabel(tasks, t)}
              style={{ fontSize: 12, color: hex(p.onSecondaryMuted) }}
              maxLines={1}
            />
          ) : null}
        </FlexWidget>
        {state.kind === 'tasks' ? (
          <FlexWidget
            clickAction={CLICK.refresh}
            accessibilityLabel={t.widget.refresh}
            style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 20 }}
          >
            <TextWidget text="↻" style={{ fontSize: 20, fontWeight: 'bold', color: hex(p.onSecondaryMuted) }} />
          </FlexWidget>
        ) : null}
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: ADD_TASK_URI }}
          accessibilityLabel={t.widget.add}
          style={{
            width: 44,
            height: 44,
            marginLeft: 6,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 22,
            backgroundColor: hex(p.accent),
          }}
        >
          <TextWidget text="+" style={{ fontSize: 26, fontWeight: '900', color: hex(p.onAccent) }} />
        </FlexWidget>
      </FlexWidget>
      {/* progress: caramel part = done */}
      <FlexWidget style={{ width: 'match_parent', height: 4, flexDirection: 'row', backgroundColor: hex(p.secondaryRaised) }}>
        {done > 0 ? <FlexWidget style={{ flex: done, height: 4, backgroundColor: hex(p.accent) }} /> : null}
        {tasks.length - done > 0 ? <FlexWidget style={{ flex: tasks.length - done, height: 4 }} /> : null}
      </FlexWidget>
    </FlexWidget>
  );
}

function TaskList({ state, p, t }: { state: Extract<WidgetState, { kind: 'tasks' }>; p: Palette; t: Dictionary }) {
  if (state.tasks.length === 0) {
    return (
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: ADD_TASK_URI }}
        style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center', padding: 16 }}
      >
        <TextWidget text={t.widget.emptyTitle} style={{ fontSize: 18, fontWeight: '900', color: hex(p.text) }} />
        <TextWidget
          text={t.widget.emptyBody}
          style={{ fontSize: 13, color: hex(p.textMuted), marginTop: 4 }}
        />
      </FlexWidget>
    );
  }

  return (
    <ListWidget style={{ height: 'match_parent', width: 'match_parent' }}>
      {orderForWidget(state.tasks).map((task) => (
        <FlexWidget
          key={task.id}
          clickAction={CLICK.toggle}
          clickActionData={{ id: task.id }}
          accessibilityLabel={task.checked ? t.taskItem.uncheck(task.name) : t.taskItem.check(task.name)}
          style={{
            width: 'match_parent',
            flexDirection: 'row',
            alignItems: 'center',
            paddingLeft: 14,
            paddingRight: 14,
            paddingTop: 10,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: hex(p.border),
          }}
        >
          <FlexWidget
            style={{
              width: 26,
              height: 26,
              borderRadius: 8,
              borderWidth: 2,
              borderColor: hex(task.checked ? p.accent : p.textMuted),
              backgroundColor: hex(task.checked ? p.accent : p.dominant),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TextWidget
              text={task.checked ? '✓' : ' '}
              style={{ fontSize: 15, fontWeight: '900', color: hex(p.onAccent) }}
            />
          </FlexWidget>
          <FlexWidget style={{ flex: 1, marginLeft: 12 }}>
            <TextWidget
              text={task.name}
              maxLines={2}
              truncate="END"
              style={{
                fontSize: 15,
                fontWeight: task.checked ? '500' : '700',
                color: hex(task.checked ? p.textMuted : p.text),
              }}
            />
          </FlexWidget>
        </FlexWidget>
      ))}
    </ListWidget>
  );
}

function SignedOut({ p, t }: { p: Palette; t: Dictionary }) {
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={t.widget.signedOutLabel}
      style={{ flex: 1, width: 'match_parent', alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <TextWidget text={t.widget.signedOutTitle} style={{ fontSize: 18, fontWeight: '900', color: hex(p.text) }} />
      <TextWidget
        text={t.widget.signedOutBody}
        style={{ fontSize: 13, color: hex(p.textMuted), marginTop: 4 }}
      />
    </FlexWidget>
  );
}

/** Follows the theme and language chosen in the app; "system" theme gives the launcher a light and a dark version. */
export function renderTasksWidget(state: WidgetState, theme: ThemePreference, width: number, t: Dictionary): WidgetRepresentation {
  if (theme === 'system') {
    return {
      light: <TasksWidget state={state} palette={palettes.light} width={width} t={t} />,
      dark: <TasksWidget state={state} palette={palettes.dark} width={width} t={t} />,
    };
  }
  return <TasksWidget state={state} palette={palettes[theme]} width={width} t={t} />;
}
