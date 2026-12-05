import { requestWidgetUpdate } from 'react-native-android-widget';
import type { ThemePreference } from '@/features/settings/settings';
import type { Dictionary } from '@/i18n/pl';
import { renderTasksWidget } from './TasksWidget';
import { WIDGET_NAME, type WidgetState } from './widgetState';

/**
 * Redraws every Tasks widget on the home screen with what the app currently shows.
 * The list itself is saved on the device by usePersistTasks, which the widget reads too.
 */
export async function syncWidget(state: WidgetState, theme: ThemePreference, t: Dictionary): Promise<void> {
  await requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: (info) => renderTasksWidget(state, theme, info.width, t),
  });
}
