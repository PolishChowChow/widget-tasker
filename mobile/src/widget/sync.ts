import type { ThemePreference } from '@/features/settings/settings';
import type { Dictionary } from '@/i18n/pl';
import type { WidgetState } from './widgetState';

/** No home-screen widgets outside Android (see sync.android.ts). */
export async function syncWidget(_state: WidgetState, _theme: ThemePreference, _t: Dictionary): Promise<void> {}
