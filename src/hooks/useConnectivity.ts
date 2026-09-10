import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import * as Network from 'expo-network';
import { focusManager, onlineManager } from '@tanstack/react-query';

export const isNetworkOnline = (state: Network.NetworkState) =>
  state.isConnected !== false && state.isInternetReachable !== false;
export const useOnline = () =>
  useSyncExternalStore(
    (notify) => onlineManager.subscribe(notify),
    () => onlineManager.isOnline(),
    () => true,
  );

export function useConnectivity() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    let disposed = false;
    let version = 0;
    const refresh = () => {
      const requestedAt = version;
      void Network.getNetworkStateAsync()
        .then((state) => {
          if (!disposed && requestedAt === version) onlineManager.setOnline(isNetworkOnline(state));
        })
        .catch(() => {
          /* Un estado desconocido no equivale a estar desconectado. */
        });
    };
    const network = Network.addNetworkStateListener((state) => {
      version += 1;
      onlineManager.setOnline(isNetworkOnline(state));
    });
    refresh();
    focusManager.setFocused(AppState.currentState === 'active');
    const app = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
      if (state === 'active') refresh();
    });
    return () => {
      disposed = true;
      network.remove();
      app.remove();
    };
  }, []);
}
