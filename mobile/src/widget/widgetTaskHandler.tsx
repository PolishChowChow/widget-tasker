import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { tokenStorage } from '@/features/auth/tokenStorage';
import { tasksApi } from '@/features/tasks/tasksApi';
import { storage } from '@/lib/storage';
import { renderTasksWidget } from './TasksWidget';
import { CLICK, loadWidgetLook, loadWidgetState, toggleFromWidget, type WidgetDeps, type WidgetState } from './widgetState';

const defaultDeps: WidgetDeps = {
  api: tasksApi,
  storage: { get: storage.get, set: (key, value) => storage.set(key, value) },
  setToken: tokenStorage.set,
};

/** Runs headless (the app may be closed) for every widget event. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps, deps: WidgetDeps = defaultDeps) {
  const { theme, t } = await loadWidgetLook(deps.storage);
  const render = (state: WidgetState) => props.renderWidget(renderTasksWidget(state, theme, props.widgetInfo.width, t));

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      render(await loadWidgetState(deps));
      break;

    case 'WIDGET_CLICK':
      if (props.clickAction === CLICK.toggle && typeof props.clickActionData?.id === 'string') {
        await toggleFromWidget(deps, props.clickActionData.id, render);
      } else if (props.clickAction === CLICK.refresh) {
        render(await loadWidgetState(deps));
      }
      break;

    case 'WIDGET_DELETED':
    default:
      break;
  }
}
