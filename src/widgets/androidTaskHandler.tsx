import React from 'react';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';
import { readTodayWidgetSnapshot } from './todaySnapshot';
import { TodayWidget } from './TodayWidget';

/**
 * Corre en headless JS cuando Android pide pintar/actualizar el widget (al
 * agregarlo, cada updatePeriodMillis, al redimensionar). Solo lee el snapshot
 * que la app dejó en AsyncStorage; el tap lo resuelve clickAction="OPEN_APP".
 */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED': {
      const snapshot = await readTodayWidgetSnapshot();
      props.renderWidget(<TodayWidget snapshot={snapshot} />);
      break;
    }
    default:
      break;
  }
}
