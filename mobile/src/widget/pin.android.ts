import { requestPinWidget } from 'react-native-android-widget';
import { WIDGET_NAME } from './widgetState';

export const canPinWidget = true;

/** Opens the launcher's "add widget" prompt. false: the launcher does not support it. */
export const pinWidget = () => requestPinWidget({ widgetName: WIDGET_NAME });
