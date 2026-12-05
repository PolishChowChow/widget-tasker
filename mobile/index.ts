// Registers the Android widget's headless task before the app starts (no-op on web/iOS),
// so widget taps work even when the app is closed.
import './src/widget/register';
import 'expo-router/entry';
