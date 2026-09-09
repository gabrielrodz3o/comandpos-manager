// Entry de la app. `expo-router/entry` va primero (registra el root).
// En Android se registra además el task handler del widget: corre en headless
// JS cuando el sistema pide pintar el widget aunque la app esté cerrada.
import 'expo-router/entry';
import { Platform } from 'react-native';

if (Platform.OS === 'android') {
  const { registerWidgetTaskHandler } = require('react-native-android-widget') as typeof import('react-native-android-widget');
  const { widgetTaskHandler } = require('./src/widgets/androidTaskHandler') as typeof import('./src/widgets/androidTaskHandler');
  registerWidgetTaskHandler(widgetTaskHandler);
}
