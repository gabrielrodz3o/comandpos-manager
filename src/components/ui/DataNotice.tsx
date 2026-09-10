import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOnline } from '@hooks/useConnectivity';
import { IconAlertCircle } from './icons';

export function DataNotice({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => unknown;
}) {
  const online = useOnline();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        padding: 16,
        borderRadius: 18,
        backgroundColor: '#FFFBEB',
        borderWidth: 1,
        borderColor: '#FDE68A',
        gap: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <IconAlertCircle size={20} color="#92400E" />
        <Text style={{ flex: 1, color: '#78350F', fontSize: 14, fontWeight: '700' }}>{title}</Text>
      </View>
      <Text style={{ color: '#78350F', fontSize: 13, lineHeight: 20 }}>{message}</Text>
      {onRetry && online ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Reintentar: ${title}`}
          onPress={onRetry}
          style={({ pressed }) => ({
            minHeight: 44,
            justifyContent: 'center',
            alignSelf: 'flex-start',
            paddingHorizontal: 12,
            borderRadius: 10,
            backgroundColor: pressed ? '#FDE68A' : '#FEF3C7',
          })}
        >
          <Text style={{ color: '#78350F', fontWeight: '700', fontSize: 14 }}>Reintentar</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const online = useOnline();
  if (online) return null;
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        paddingHorizontal: 16,
        paddingTop: 8,
        paddingBottom: insets.bottom + 8,
        backgroundColor: '#FEF3C7',
      }}
    >
      <Text style={{ color: '#78350F', fontSize: 13, textAlign: 'center' }}>
        Sin conexión · Mostrando datos guardados cuando estén disponibles
      </Text>
    </View>
  );
}
