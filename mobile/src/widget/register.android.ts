import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { widgetTaskHandler } from './widgetTaskHandler';

registerWidgetTaskHandler((props) => widgetTaskHandler(props));
