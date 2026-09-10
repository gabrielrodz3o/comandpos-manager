import React, { useEffect } from 'react';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { useAuthStore } from '@store/useAuthStore';
import { getSessionCache, sessionCacheKey } from '@services/sessionCache';

export function SessionQueryProvider({ children }: React.PropsWithChildren) {
  const { apiBaseUrl, user, token, sessionId } = useAuthStore();
  const key = token && user && sessionId ? sessionCacheKey(apiBaseUrl, user.use_id, sessionId) : null;
  const { client, persister } = getSessionCache(key);
  useEffect(() => {
    // Caché de versiones anteriores, sin identidad: nunca se restaura.
    void AsyncStorage.removeItem('comandpos-query-cache').catch(() => undefined);
  }, []);
  return (
    <PersistQueryClientProvider
      key={key ?? 'signed-out'}
      client={client}
      persistOptions={{
        persister,
        maxAge: 86_400_000,
        buster: Constants.expoConfig?.version ?? 'v1',
        dehydrateOptions: { shouldDehydrateMutation: () => false },
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
