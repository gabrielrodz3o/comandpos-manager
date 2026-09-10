import { DataNotice } from '@components/ui/DataNotice';
import { BackButton } from '@components/ui/BackButton';
import React from 'react';
import { View, Text, ScrollView, Pressable, Alert, Linking, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAuthStore } from '@store/useAuthStore';
import { useBusinessStore } from '@store/useBusinessStore';
import { useSecurityStore } from '@store/useSecurityStore';
import { Card, IconUsers, IconTable, IconInvoice, IconLogout, IconTrend, IconChevronRight } from '@components/ui';
import { palette, shadow } from '@theme/colors';
import { buName } from '@utils/format';

import { radius } from '@theme/spacing';

interface RowProps {
  label: string;
  value?: string;
  onPress?: () => void;
  isLast?: boolean;
  destructive?: boolean;
  icon?: React.ReactNode;
}

const Row: React.FC<RowProps> = ({ label, value, onPress, isLast, destructive, icon }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole={onPress ? 'button' : 'text'}
    accessibilityLabel={value ? `${label}: ${value}` : label}
    style={({ pressed }) => ({ opacity: pressed && onPress ? 0.6 : 1 })}
  >
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 14,
        borderBottomWidth: isLast ? 0 : 1,
        borderBottomColor: palette.dark.border,
        gap: 12,
      }}
    >
      {icon ? <View style={{ width: 22, alignItems: 'center' }}>{icon}</View> : null}
      <Text
        style={{
          color: destructive ? palette.dark.danger : palette.dark.textDim,
          fontSize: 13,
          fontWeight: destructive ? '700' : '500',
          flex: 1,
        }}
      >
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '50%' }}>
        {value ? (
          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>
            {value}
          </Text>
        ) : null}
        {onPress ? (
          <IconChevronRight color={destructive ? palette.dark.danger : palette.dark.textMuted} size={16} />
        ) : null}
      </View>
    </View>
  </Pressable>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text
    style={{
      color: palette.dark.textMuted,
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1,
      marginTop: 8,
      marginBottom: 6,
    }}
  >
    {children}
  </Text>
);

export default function SettingsScreen() {
  const router = useRouter();
  const { user, logout, storageError } = useAuthStore();
  const businessReset = useBusinessStore((s) => s.reset);
  const bu = useBusinessStore((s) => s.activeBusinessUnit);
  const appLockEnabled = useSecurityStore((s) => s.appLockEnabled);
  const setAppLockEnabled = useSecurityStore((s) => s.setAppLockEnabled);

  const handleToggleAppLock = async (next: boolean) => {
    if (!next) {
      setAppLockEnabled(false);
      return;
    }
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !enrolled) {
      Alert.alert(
        'Sin biometría configurada',
        'Tu dispositivo no tiene Face ID, Touch ID ni código configurado. Actívalo en los ajustes del sistema para usar el bloqueo.',
      );
      return;
    }
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Confirma tu identidad para activar el bloqueo',
      disableDeviceFallback: false,
    });
    if (result.success) setAppLockEnabled(true);
  };

  const handleLogout = () => {
    Alert.alert('Cerrar sesión', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: () => {
          logout();
          businessReset();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    const username = user?.use_username ?? user?.username ?? '';
    Alert.alert(
      'Eliminar cuenta',
      'Tu cuenta y tus datos son administrados por ComandPOS. Para eliminar tu cuenta y los datos asociados, envía una solicitud a soporte@comandpos.com y la procesaremos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Solicitar eliminación',
          style: 'destructive',
          onPress: () =>
            Linking.openURL(
              `mailto:soporte@comandpos.com?subject=${encodeURIComponent(
                'Solicitud de eliminación de cuenta',
              )}&body=${encodeURIComponent(
                `Solicito la eliminación de mi cuenta y datos asociados.\n\nUsuario: ${username}`,
              )}`,
            ),
        },
      ],
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 140, gap: 14 }}>
        <BackButton onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/today')} />
        <Text style={{ color: palette.dark.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.7, marginTop: 4 }}>
          Ajustes
        </Text>

        {storageError ? <DataNotice title="No se pudo guardar la sesión" message={storageError} /> : null}

        {/* Cerrar sesión */}
        <Pressable
          onPress={handleLogout}
          style={({ pressed }) => ({
            backgroundColor: '#FEF2F2',
            borderWidth: 1,
            borderColor: '#FECACA',
            borderRadius: radius.lg,
            paddingVertical: 16,
            paddingHorizontal: 18,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            opacity: pressed ? 0.85 : 1,
            ...shadow.sm,
          })}
        >
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: radius.sm,
              backgroundColor: '#FEE2E2',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <IconLogout color={palette.dark.danger} size={20} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.dark.danger, fontSize: 15, fontWeight: '700', letterSpacing: -0.3 }}>
              Cerrar sesión
            </Text>
            <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 2 }}>
              Salir de tu cuenta actual
            </Text>
          </View>
          <IconChevronRight color={palette.dark.danger} size={18} />
        </Pressable>

        {/* Gestión */}
        <SectionTitle>GESTIÓN</SectionTitle>
        <Card variant="default" padded={false}>
          <View style={{ paddingHorizontal: 18 }}>
            <Row
              icon={<IconUsers color={palette.dark.textDim} size={19} />}
              label="Meseros"
              onPress={() => router.push('/(tabs)/settings/waiters')}
            />
            <Row
              icon={<IconTable color={palette.dark.textDim} size={19} />}
              label="Mesas y áreas"
              onPress={() => router.push('/(tabs)/settings/tables')}
            />
            <Row
              icon={<IconInvoice color={palette.dark.textDim} size={19} />}
              label="Facturas"
              onPress={() => router.push('/(tabs)/settings/invoices')}
            />
            <Row
              icon={<IconTrend color={palette.dark.textDim} size={19} />}
              label="Metas del mes"
              onPress={() => router.push('/(tabs)/settings/goals')}
              isLast
            />
          </View>
        </Card>

        {/* Cuenta */}
        <SectionTitle>CUENTA</SectionTitle>
        <Card variant="default" padded={false}>
          <View style={{ paddingHorizontal: 18 }}>
            <Row label="Usuario" value={user?.use_fullname ?? user?.use_username ?? user?.username ?? '—'} />
            <Row label="Empresa" value={buName(bu)} />
            <Row label="Cambiar empresa" onPress={() => router.push('/(auth)/select-business')} />
            <Row
              label="Cambiar sucursal"
              onPress={() => router.push('/(auth)/select-location')}
            />
            <Row
              label="Eliminar cuenta"
              onPress={handleDeleteAccount}
              destructive
              isLast
            />
          </View>
        </Card>

        {/* Seguridad */}
        <SectionTitle>SEGURIDAD</SectionTitle>
        <Card variant="default" padded={false}>
          <View style={{ paddingHorizontal: 18 }}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingVertical: 12,
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: palette.dark.textDim, fontSize: 13, fontWeight: '500' }}>
                  Bloqueo con Face ID / código
                </Text>
                <Text style={{ color: palette.dark.textMuted, fontSize: 11, marginTop: 2 }}>
                  Pide verificación al abrir la app
                </Text>
              </View>
              <Switch
                value={appLockEnabled}
                onValueChange={handleToggleAppLock}
                accessibilityLabel="Bloqueo con Face ID o código"
                trackColor={{ false: palette.dark.soft, true: palette.dark.primary }}
                thumbColor="#fff"
              />
            </View>
          </View>
        </Card>

        {/* App */}
        <SectionTitle>APLICACIÓN</SectionTitle>
        <Card variant="default" padded={false}>
          <View style={{ paddingHorizontal: 18 }}>
            <Row
              label="Notificaciones"
              onPress={() => router.push('/(auth)/notifications-settings')}
            />
            <Row label="Acerca de" onPress={() => router.push('/(auth)/about')} isLast />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
