import React, { useEffect } from 'react';
import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import { initSentry, captureException } from '@services/sentry';
import { isExpoGo } from '@services/notifications';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, focusManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { palette } from '@theme/colors';
import { OnboardingTour, ToastHost } from '@components/ui';
import { AppLockGate } from '@components/security/AppLockGate';
import { UpdateGate } from '@components/security/UpdateGate';
import { ErrorFallback } from '@components/ui/ErrorFallback';
import { useUserHealthCheck } from '@hooks/useUserHealthCheck';

/**
 * ErrorBoundary de Expo Router para toda la app: cualquier throw en una ruta
 * cae aquí (pantalla "algo falló" + reintentar) en vez de dejar la app en
 * blanco. Los layouts anidados sin boundary propio propagan a este.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  captureException(error, { boundary: 'root' });
  return <ErrorFallback error={error} retry={retry} />;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      gcTime: 1000 * 60 * 60 * 24, // 24h en caché
      // Al volver del background se refrescan solo las queries ya obsoletas (staleTime).
      // En RN esto depende de useReactQueryFocus (abajo): sin AppState, nunca dispara.
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'comandpos-query-cache',
  throttleTime: 1000,
});

/**
 * React Query no sabe cuándo la app vuelve a primer plano en RN (no existe el
 * evento `focus` de ventana del navegador). Se lo decimos con AppState para que
 * `refetchOnWindowFocus` y `refetchOnReconnect` funcionen de verdad.
 */
function useReactQueryFocus() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (status) => {
      focusManager.setFocused(status === 'active');
    });
    return () => sub.remove();
  }, []);
}

function HealthCheckMount() {
  useUserHealthCheck();
  return null;
}

/** Enruta al detalle correspondiente cuando el usuario toca una push. */
function NotificationRouter() {
  const router = useRouter();
  useEffect(() => {
    // Expo Go (SDK 53+) no soporta push: evitamos importar el módulo nativo.
    if (isExpoGo) return;

    const handle = (response: { notification: { request: { content: { data?: unknown } } } } | null) => {
      const data = response?.notification.request.content.data as
        | { type?: string; entryId?: number | string }
        | undefined;
      if (!data) return;
      if (data.type === 'box_closure' && data.entryId != null) {
        router.push({
          pathname: '/(tabs)/reports/boxes/[id]',
          params: { id: String(data.entryId) },
        });
      } else if (data.type === 'watchdog') {
        // Alerta del vigilante → abre Comandi para profundizar.
        router.push('/(tabs)/comandi');
      }
    };

    let sub: { remove: () => void } | undefined;
    void import('expo-notifications').then((Notifications) => {
      // App abierta desde una notificación (cold start)
      void Notifications.getLastNotificationResponseAsync().then(handle);
      // Tap mientras la app corre / en background
      sub = Notifications.addNotificationResponseReceivedListener(handle);
    });
    return () => sub?.remove();
  }, [router]);
  return null;
}

export default function RootLayout() {
  useEffect(() => {
    initSentry();
  }, []);
  useReactQueryFocus();

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: palette.dark.bg }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{
            persister,
            maxAge: 1000 * 60 * 60 * 24, // 24h
            // Ligado a la versión de la app: un release nuevo no reutiliza caché con shapes viejos.
            buster: Constants.expoConfig?.version ?? 'v1',
          }}
        >
          <StatusBar style="dark" />
          <OnboardingTour />
          <HealthCheckMount />
          <NotificationRouter />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: palette.dark.bg },
              animation: 'slide_from_right',
              animationDuration: 220,
            }}
          >
            <Stack.Screen name="index" />
            {/* Cambios de "modo" (intro → auth/app, login ↔ app) con crossfade: así la intro de
                marca se funde con la primera pantalla. La navegación interna de cada grupo
                sigue con slide_from_right. */}
            <Stack.Screen name="(auth)" options={{ animation: 'fade', animationDuration: 300 }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: 300 }} />
          </Stack>
          <ToastHost />
          <AppLockGate />
          <UpdateGate />
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
