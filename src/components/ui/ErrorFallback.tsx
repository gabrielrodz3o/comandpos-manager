import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { Button } from './Button';
import { IconAlertTriangle } from './icons';

interface Props {
  error: Error;
  retry: () => void;
}

/**
 * Pantalla de error para los ErrorBoundary de Expo Router. Antes un throw en
 * cualquier ruta dejaba la app en blanco (Sentry lo veía; el dueño no).
 */
export const ErrorFallback: React.FC<Props> = ({ error, retry }) => (
  <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 14 }}>
      <View style={{ width: 64, height: 64, borderRadius: radius.lg, backgroundColor: tint.yellow.bg, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
        <IconAlertTriangle color={tint.yellow.fg} size={30} strokeWidth={2} />
      </View>
      <Text style={{ color: palette.dark.text, fontSize: 22, fontWeight: '800', textAlign: 'center', letterSpacing: -0.5 }}>
        Algo falló en esta pantalla
      </Text>
      <Text style={{ color: palette.dark.textDim, fontSize: 14, textAlign: 'center', lineHeight: 20 }}>
        Tus datos están a salvo. Ya registramos el error; puedes reintentar o volver más tarde.
      </Text>
      <View style={{ marginTop: 6 }}>
        <Button onPress={retry} fullWidth>Reintentar</Button>
      </View>
      {__DEV__ ? (
        <View style={{ marginTop: 10, backgroundColor: palette.dark.soft, borderRadius: radius.sm, padding: 12 }}>
          <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontFamily: 'monospace' }} selectable>
            {error.message}
            {'\n'}
            {error.stack?.split('\n').slice(0, 6).join('\n')}
          </Text>
        </View>
      ) : null}
    </ScrollView>
  </SafeAreaView>
);
