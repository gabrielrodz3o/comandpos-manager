import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Modal, Pressable, Linking, Platform, AppState } from 'react-native';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { Button, IconRefresh, IconX, IconBolt } from '@components/ui';
import { useUpdateGateStore } from '@store/useUpdateGateStore';
import { isBelowMinVersion } from '@utils/semver';
import { logger } from '@utils/logger';

const STORE_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/app/id6774684803'
    : 'https://play.google.com/store/apps/details?id=com.comandpos.manager';

const OTA_CHECK_INTERVAL_MS = 30 * 60 * 1000;

/**
 * Busca OTA al volver a primer plano (expo-updates solo revisa al arrancar y el
 * dueño puede tener la app abierta días). Descarga en silencio; el banner
 * aparece cuando ya está lista para aplicar.
 */
const useOtaUpdates = () => {
  const { isUpdatePending } = Updates.useUpdates();
  const lastCheck = useRef(0);
  useEffect(() => {
    if (!Updates.isEnabled) return;
    const check = async () => {
      if (Date.now() - lastCheck.current < OTA_CHECK_INTERVAL_MS) return;
      lastCheck.current = Date.now();
      try {
        const r = await Updates.checkForUpdateAsync();
        if (r.isAvailable) await Updates.fetchUpdateAsync();
      } catch (e) {
        logger.debug('[ota]', 'check failed', (e as Error)?.message);
      }
    };
    void check();
    const sub = AppState.addEventListener('change', (st) => {
      if (st === 'active') void check();
    });
    return () => sub.remove();
  }, []);
  return { pending: isUpdatePending };
};

/**
 * 1) Bloqueo duro si el backend dice que esta versión ya no es compatible
 *    (`min_app_version` en /auth/me). 2) Banner suave cuando hay un OTA listo.
 */
export const UpdateGate: React.FC = () => {
  const minVersion = useUpdateGateStore((s) => s.minVersion);
  const message = useUpdateGateStore((s) => s.message);
  const current = Constants.expoConfig?.version ?? '0.0.0';
  const mustUpdate = isBelowMinVersion(current, minVersion);
  const ota = useOtaUpdates();
  const [dismissed, setDismissed] = useState(false);

  if (mustUpdate) {
    return (
      <Modal visible animationType="fade" onRequestClose={() => undefined}>
        <View style={{ flex: 1, backgroundColor: palette.dark.bg, justifyContent: 'center', padding: 28, gap: 14 }}>
          <View style={{ width: 72, height: 72, borderRadius: radius.lg, backgroundColor: palette.dark.primaryDim, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' }}>
            <IconBolt color={palette.dark.primary} size={34} strokeWidth={2} />
          </View>
          <Text style={{ color: palette.dark.text, fontSize: 24, fontWeight: '800', textAlign: 'center', letterSpacing: -0.6 }}>
            Actualiza ComandPOS Manager
          </Text>
          <Text style={{ color: palette.dark.textDim, fontSize: 14, textAlign: 'center', lineHeight: 20 }}>
            {message ??
              `Tu versión (${current}) ya no es compatible con el servidor. Necesitas al menos la ${minVersion} para que los reportes muestren datos correctos.`}
          </Text>
          <View style={{ marginTop: 8 }}>
            <Button onPress={() => Linking.openURL(STORE_URL)} fullWidth>
              {Platform.OS === 'ios' ? 'Abrir App Store' : 'Abrir Google Play'}
            </Button>
          </View>
        </View>
      </Modal>
    );
  }

  if (ota.pending && !dismissed) {
    return (
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: 54, left: 16, right: 16 }}
        accessibilityLiveRegion="polite"
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: palette.dark.text,
            borderRadius: radius.md,
            paddingVertical: 10,
            paddingHorizontal: 14,
          }}
        >
          <IconRefresh color={tint.emerald.fg} size={16} strokeWidth={2.2} />
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600', flex: 1 }}>Nueva versión lista</Text>
          <Pressable
            onPress={() => Updates.reloadAsync().catch((e) => logger.warn('[ota]', 'reload failed', e))}
            accessibilityRole="button"
            accessibilityLabel="Reiniciar para actualizar"
            hitSlop={8}
          >
            <Text style={{ color: tint.emerald.fg, fontSize: 13, fontWeight: '800' }}>Reiniciar</Text>
          </Pressable>
          <Pressable onPress={() => setDismissed(true)} accessibilityRole="button" accessibilityLabel="Más tarde" hitSlop={8}>
            <IconX color="rgba(255,255,255,0.7)" size={16} strokeWidth={2.2} />
          </Pressable>
        </View>
      </View>
    );
  }
  return null;
};
