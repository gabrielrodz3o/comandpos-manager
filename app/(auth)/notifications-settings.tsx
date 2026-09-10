import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Switch, Pressable, Alert, Platform, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, Button, BackButton } from '@components/ui';
import { palette } from '@theme/colors';
import { fmtCurrency } from '@utils/format';
import { registerComandiPush } from '@/services/comandiChat';
import {
  loadNotifPrefs,
  saveNotifPrefs,
  registerForPushNotifications,
  sendTestNotification,
  syncPushToken,
  disablePushToken,
  type NotificationPrefs,
} from '@services/notifications';

import { radius } from '@theme/spacing';

interface RowProps {
  label: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}

const Row: React.FC<RowProps> = ({ label, description, value, onChange, disabled }) => (
  <View
    style={{
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 14,
      borderBottomWidth: 0.5,
      borderBottomColor: palette.dark.border,
      opacity: disabled ? 0.4 : 1,
    }}
  >
    <View style={{ flex: 1, marginRight: 12 }}>
      <Text style={{ color: palette.dark.text, fontSize: 14, fontWeight: '600', letterSpacing: -0.2 }}>
        {label}
      </Text>
      <Text style={{ color: palette.dark.textDim, fontSize: 11, marginTop: 2 }}>{description}</Text>
    </View>
    <Switch
      value={value}
      onValueChange={onChange}
      disabled={disabled}
      trackColor={{ false: palette.dark.border, true: palette.dark.primary }}
      thumbColor="#FFFFFF"
    />
  </View>
);

const THRESHOLD_HOURS = ['12:00', '15:00', '18:00', '21:00', '23:00'];

/** Campo numérico compacto bajo un toggle (umbral de una alerta). */
const NumberField: React.FC<{
  label: string;
  value: number | null;
  suffix: string;
  placeholder: string;
  onCommit: (v: number | null) => void;
}> = ({ label, value, suffix, placeholder, onCommit }) => {
  const [text, setText] = useState(value != null ? String(value) : '');
  useEffect(() => setText(value != null ? String(value) : ''), [value]);
  const commit = () => {
    const n = Number(text.replace(/[^0-9.]/g, ''));
    onCommit(n > 0 ? n : null);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 12, borderBottomWidth: 0.5, borderBottomColor: palette.dark.border }}>
      <Text style={{ color: palette.dark.textDim, fontSize: 12, fontWeight: '700', flex: 1 }}>{label}</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        onEndEditing={commit}
        onBlur={commit}
        keyboardType="numeric"
        placeholder={placeholder}
        placeholderTextColor={palette.dark.textMuted}
        accessibilityLabel={label}
        style={{ width: 96, borderWidth: 1, borderColor: palette.dark.border, borderRadius: 10, paddingHorizontal: 10, height: 38, color: palette.dark.text, fontSize: 14, textAlign: 'right', backgroundColor: palette.dark.bg }}
      />
      <Text style={{ color: palette.dark.textMuted, fontSize: 12, width: 34 }}>{suffix}</Text>
    </View>
  );
};

const fmtHour12 = (hhmm: string) => {
  const h = Number(hhmm.split(':')[0]);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${h >= 12 ? 'PM' : 'AM'}`;
};

/**
 * Parámetros del umbral de ventas. El toggle solo decía "avísame"; aquí el dueño
 * define CUÁNTO (monto mínimo del día) y CUÁNDO (hora de revisión). Se envían al
 * backend junto con el token (syncPushToken) para que el sender los use.
 */
const ThresholdEditor: React.FC<{
  monto: number | null;
  hora: string | null;
  onChange: (monto: number | null, hora: string | null) => void;
}> = ({ monto, hora, onChange }) => {
  const [text, setText] = useState(monto != null ? String(monto) : '');

  const commit = () => {
    const n = Number(text.replace(/[^0-9.]/g, ''));
    onChange(n > 0 ? n : null, hora);
  };

  return (
    <View style={{ paddingVertical: 12, gap: 12, borderBottomWidth: 0.5, borderBottomColor: palette.dark.border }}>
      <View style={{ gap: 6 }}>
        <Text style={{ color: palette.dark.textDim, fontSize: 12, fontWeight: '700' }}>Ventas mínimas del día (DOP)</Text>
        <TextInput
          value={text}
          onChangeText={setText}
          onEndEditing={commit}
          onBlur={commit}
          keyboardType="numeric"
          placeholder="Ej. 50000 — vacío usa tu meta del mes"
          placeholderTextColor={palette.dark.textMuted}
          accessibilityLabel="Ventas mínimas del día en pesos"
          style={{
            borderWidth: 1,
            borderColor: palette.dark.border,
            borderRadius: radius.sm,
            paddingHorizontal: 14,
            height: 44,
            color: palette.dark.text,
            fontSize: 14,
            backgroundColor: palette.dark.bg,
          }}
        />
      </View>
      <View style={{ gap: 6 }}>
        <Text style={{ color: palette.dark.textDim, fontSize: 12, fontWeight: '700' }}>Revisar a las</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {THRESHOLD_HOURS.map((h) => {
            const active = hora === h;
            return (
              <Pressable
                key={h}
                onPress={() => onChange(monto, active ? null : h)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Revisar a las ${fmtHour12(h)}`}
                style={({ pressed }) => ({
                  backgroundColor: active ? palette.dark.text : palette.dark.surface,
                  borderWidth: 1,
                  borderColor: active ? palette.dark.text : palette.dark.border,
                  paddingVertical: 7,
                  paddingHorizontal: 12,
                  borderRadius: radius.full,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <Text style={{ color: active ? '#FFFFFF' : palette.dark.text, fontSize: 12, fontWeight: '700' }}>
                  {fmtHour12(h)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <Text style={{ color: palette.dark.textMuted, fontSize: 11, lineHeight: 15 }}>
        {monto != null ? `Aviso si a las ${hora ? fmtHour12(hora) : 'el cierre'} las ventas van por debajo de ${fmtCurrency(monto)}.` : `Sin monto: se usa la meta de ventas del mes${hora ? ` y se revisa a las ${fmtHour12(hora)}` : ''}.`}
      </Text>
    </View>
  );
};

export default function NotificationsSettingsScreen() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [savingMain, setSavingMain] = useState(false);

  useEffect(() => {
    void loadNotifPrefs().then(setPrefs);
  }, []);

  const persist = async (next: NotificationPrefs) => {
    setPrefs(next);
    await saveNotifPrefs(next);
    // Mantén el backend al día con las preferencias mientras esté activo.
    if (next.enabled && next.expoPushToken) {
      await syncPushToken(next.expoPushToken, next);
      // También registra el token en Comandi (alertas proactivas del vigilante).
      await registerComandiPush(next.expoPushToken, Platform.OS).catch(() => {});
    }
  };

  const onToggleMain = async (v: boolean) => {
    if (!prefs) return;
    setSavingMain(true);
    if (v) {
      const token = await registerForPushNotifications();
      if (!token) {
        Alert.alert(
          'Permisos requeridos',
          'Para recibir notificaciones, habilita los permisos en Ajustes del sistema.',
        );
        setSavingMain(false);
        return;
      }
      await persist({ ...prefs, enabled: true, expoPushToken: token });
    } else {
      if (prefs.expoPushToken) await disablePushToken(prefs.expoPushToken);
      await persist({ ...prefs, enabled: false });
    }
    setSavingMain(false);
  };

  const onTest = async () => {
    try {
      await sendTestNotification();
      Alert.alert('Enviada', 'Revisa la barra de notificaciones.');
    } catch {
      Alert.alert('Error', 'No se pudo enviar la notificación de prueba.');
    }
  };

  if (!prefs) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }}>
        <View style={{ padding: 24 }}>
          <Text style={{ color: palette.dark.textDim }}>Cargando…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 12,
          gap: 12,
        }}
      >
        <BackButton onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.dark.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.6 }}>
            Notificaciones
          </Text>
          <Text style={{ color: palette.dark.textDim, fontSize: 12 }}>
            Alertas en tiempo real de tu negocio
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 60 }}>
        <Card variant="default" padded={false}>
          <View style={{ paddingHorizontal: 18 }}>
            <Row
              label="Activar notificaciones"
              description="Recibe alertas en tu dispositivo aunque la app esté cerrada"
              value={prefs.enabled}
              onChange={onToggleMain}
              disabled={savingMain}
            />
          </View>
        </Card>

        {prefs.enabled ? (
          <>
            <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: 8 }}>
              TIPOS DE ALERTA
            </Text>
            <Card variant="default" padded={false}>
              <View style={{ paddingHorizontal: 18 }}>
                <Row
                  label="Cierre de caja"
                  description="Cuando una caja se cierre con diferencia significativa"
                  value={prefs.cajaCierre}
                  onChange={(v) => persist({ ...prefs, cajaCierre: v })}
                />
                <Row
                  label="Umbrales de ventas"
                  description="Cuando las ventas del día superen tu meta o caigan por debajo"
                  value={prefs.ventasUmbral}
                  onChange={(v) => persist({ ...prefs, ventasUmbral: v })}
                />
                {prefs.ventasUmbral ? (
                  <ThresholdEditor
                    monto={prefs.ventasUmbralMonto}
                    hora={prefs.ventasUmbralHora}
                    onChange={(monto, hora) => persist({ ...prefs, ventasUmbralMonto: monto, ventasUmbralHora: hora })}
                  />
                ) : null}
                <Row
                  label="Inactividad"
                  description="Si una sucursal no tiene actividad por más de 2 horas en horario operativo"
                  value={prefs.inactividad}
                  onChange={(v) => persist({ ...prefs, inactividad: v })}
                />
              </View>
            </Card>

            <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: 8 }}>
              UMBRALES DEL NEGOCIO
            </Text>
            <Card variant="default" padded={false}>
              <View style={{ paddingHorizontal: 18 }}>
                <Row
                  label="Costo de alimentos alto"
                  description="Cuando el costo de ventas del día supere tu límite"
                  value={prefs.foodCost}
                  onChange={(v) => persist({ ...prefs, foodCost: v })}
                />
                {prefs.foodCost ? (
                  <NumberField label="Avisar si supera" value={prefs.foodCostMaxPct} suffix="%" placeholder="35" onCommit={(v) => persist({ ...prefs, foodCostMaxPct: v })} />
                ) : null}
                <Row
                  label="Faltante de caja"
                  description="Cuando un arqueo cierre con faltante mayor a tu límite"
                  value={prefs.faltante}
                  onChange={(v) => persist({ ...prefs, faltante: v })}
                />
                {prefs.faltante ? (
                  <NumberField label="Avisar si el faltante pasa de" value={prefs.faltanteMaxMonto} suffix="DOP" placeholder="500" onCommit={(v) => persist({ ...prefs, faltanteMaxMonto: v })} />
                ) : null}
                <Row
                  label="Cuentas por cobrar vencidas"
                  description="Cuando un cliente acumule facturas vencidas más de N días"
                  value={prefs.cxcVencida}
                  onChange={(v) => persist({ ...prefs, cxcVencida: v })}
                />
                {prefs.cxcVencida ? (
                  <NumberField label="Días de vencimiento" value={prefs.cxcVencidaDias} suffix="días" placeholder="30" onCommit={(v) => persist({ ...prefs, cxcVencidaDias: v })} />
                ) : null}
              </View>
            </Card>

            <Card variant="default">
              <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6 }}>
                EXPO PUSH TOKEN
              </Text>
              <Text style={{ color: palette.dark.text, fontSize: 11, fontFamily: 'monospace' }} numberOfLines={2}>
                {prefs.expoPushToken ?? '—'}
              </Text>
              <Text style={{ color: palette.dark.textMuted, fontSize: 11, marginTop: 8, lineHeight: 14 }}>
                Tu backend usará este token para enviar push notifications a este dispositivo.
              </Text>
            </Card>

            <Button onPress={onTest} variant="secondary" fullWidth>
              Enviar notificación de prueba
            </Button>
          </>
        ) : (
          <Card variant="default">
            <Text style={{ color: palette.dark.textDim, fontSize: 13, lineHeight: 20 }}>
              Activa las notificaciones para recibir alertas importantes de tu negocio: cierres de caja
              con diferencias, ventas anómalas, e inactividad operativa.
            </Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
