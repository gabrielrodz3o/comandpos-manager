import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { logger } from '@utils/logger';

/** App Group compartido entre la app y el widget de iOS (debe existir en el portal de Apple). */
export const WIDGET_APP_GROUP = 'group.com.comandpos.manager';
/** Clave en UserDefaults(suiteName: APP_GROUP) que lee el widget de iOS. */
export const IOS_WIDGET_KEY = 'today';
/** `kind` del widget en Swift (index.swift) — sirve para recargar solo ese widget. */
export const IOS_WIDGET_KIND = 'ComandPOSTodayWidget';
/** `name` del widget en el config plugin de react-native-android-widget. */
export const ANDROID_WIDGET_NAME = 'TodayWidget';
/** Copia local del snapshot: la lee el task handler de Android (corre sin la app abierta). */
export const WIDGET_STORAGE_KEY = 'comandpos-widget-today';

export interface TodayWidgetSnapshot {
  sales: number;
  invoices: number;
  avgTicket: number;
  /** % vs. ayer; null si no hay base. */
  deltaPct: number | null;
  openBoxes: number;
  /** Empresa o sucursal que se está viendo. */
  label: string;
  /** YYYY-MM-DD del día que representa. */
  date: string;
  /** ISO del momento en que la app lo publicó. */
  updatedAt: string;
}

export const readTodayWidgetSnapshot = async (): Promise<TodayWidgetSnapshot | null> => {
  try {
    const raw = await AsyncStorage.getItem(WIDGET_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TodayWidgetSnapshot) : null;
  } catch {
    return null;
  }
};

/**
 * Publica el snapshot del día para los widgets. El widget NO hace red: solo
 * muestra lo último que la app vio. Los módulos nativos se cargan de forma
 * perezosa y con try/catch: en Expo Go o en un build sin el target no existen.
 */
let widgetWrites: Promise<void> = Promise.resolve();
export const publishTodayWidgetSnapshot = (snapshot: TodayWidgetSnapshot | null): Promise<void> => {
  widgetWrites = widgetWrites.then(
    () => writeSnapshot(snapshot),
    () => writeSnapshot(snapshot),
  );
  return widgetWrites;
};
export const clearTodayWidgetSnapshot = () => publishTodayWidgetSnapshot(null);
const writeSnapshot = async (snapshot: TodayWidgetSnapshot | null): Promise<void> => {
  const json = JSON.stringify(snapshot);
  try {
    if (snapshot) await AsyncStorage.setItem(WIDGET_STORAGE_KEY, json);
    else await AsyncStorage.removeItem(WIDGET_STORAGE_KEY);
  } catch (e) {
    logger.warn('[widget]', 'no se pudo guardar el snapshot', e);
  }

  if (Platform.OS === 'ios') {
    try {
      const { ExtensionStorage } = require('@bacons/apple-targets') as typeof import('@bacons/apple-targets');
      const store = new ExtensionStorage(WIDGET_APP_GROUP);
      if (snapshot) store.set(IOS_WIDGET_KEY, json);
      else store.remove(IOS_WIDGET_KEY);
      ExtensionStorage.reloadWidget(IOS_WIDGET_KIND);
    } catch (e) {
      logger.debug(
        '[widget]',
        'ExtensionStorage no disponible (Expo Go / build sin widget)',
        (e as Error)?.message,
      );
    }
    return;
  }

  if (Platform.OS === 'android') {
    try {
      const { requestWidgetUpdate } =
        require('react-native-android-widget') as typeof import('react-native-android-widget');
      const { TodayWidget } = require('./TodayWidget') as typeof import('./TodayWidget');
      await requestWidgetUpdate({
        widgetName: ANDROID_WIDGET_NAME,
        renderWidget: () => React.createElement(TodayWidget, { snapshot }),
        widgetNotFound: () => undefined, // el usuario no lo ha agregado al home
      });
    } catch (e) {
      logger.debug('[widget]', 'android widget no disponible', (e as Error)?.message);
    }
  }
};
