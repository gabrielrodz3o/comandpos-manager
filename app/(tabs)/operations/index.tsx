import { useWindowDimensions } from 'react-native';
import { HeaderActions } from '@components/ui/HeaderActions';
import { DataNotice } from '@components/ui/DataNotice';
import { useOnline } from '@hooks/useConnectivity';
import { countLabel } from '@utils/dataStatus';
import React from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Card,
  IconCalendar,
  IconCart,
  IconBox,
  IconUsers,
  IconCard,
  IconMoon,
  IconBot,
  IconChevronRight,
} from '@components/ui';
import { palette, tint } from '@theme/colors';
import { fmtInt } from '@utils/format';
import { useInventory, useEmployees } from '@hooks/useOperations';
import { useVacations, usePurchaseSuggestions } from '@hooks/useApprovals';

import { radius } from '@theme/spacing';

interface OpItem {
  key: string;
  href: Href;
  title: string;
  description: string;
  icon: React.ReactNode;
  tint: string;
  status?: string;
  retry?: () => unknown;
  badge?: { label: string; color: string; bg: string };
}

export default function OperationsIndex() {
  const largeText = useWindowDimensions().fontScale > 1.3;
  const router = useRouter();

  const invQ = useInventory(null);
  const empQ = useEmployees();
  const vacQ = useVacations('PENDIENTE');
  const reqQ = usePurchaseSuggestions('PENDING');

  const online = useOnline();
  const statusOf = (hasData: boolean, error: unknown, pending: boolean) => {
    if (error)
      return hasData
        ? 'Datos guardados. No se pudo actualizar este bloque.'
        : 'No se pudo cargar este bloque.';
    if (!online) return hasData ? 'Datos guardados sin conexión.' : 'Pendiente de conexión.';
    if (!hasData) return pending ? 'Cargando información…' : 'Selecciona una sucursal para consultar.';
    return undefined;
  };
  const inventoryStatus = statusOf(invQ.hasData, invQ.error, invQ.isPending && !!invQ.eff.locationId);
  const employeeStatus = statusOf(empQ.data !== undefined, empQ.error, empQ.isPending);
  const vacationStatus = statusOf(vacQ.data !== undefined, vacQ.error, vacQ.isPending);
  const requestStatus = statusOf(
    reqQ.data !== undefined,
    reqQ.error,
    reqQ.isPending && !!reqQ.eff.locationId,
  );
  const approvalsAvailable = vacQ.data !== undefined && reqQ.data !== undefined;
  const items = invQ.items ?? [];
  const lowStockCount = items.filter(
    (i) => i.stock_status === 'CRITICAL' || i.stock_status === 'SIN_STOCK' || i.stock_status === 'LOW',
  ).length;

  const totalEmps = empQ.data?.length ?? 0;
  const pendingVacations = vacQ.data?.length ?? 0;
  const pendingReqs = reqQ.data?.length ?? 0;
  const totalApprovals = pendingVacations + pendingReqs;

  const approvals: OpItem[] = [
    {
      key: 'vacations',
      status: vacationStatus,
      retry: vacQ.error ? vacQ.refetch : undefined,
      href: '/(tabs)/operations/vacations',
      title: 'Vacaciones',
      description: 'Solicitudes de empleados',
      icon: <IconCalendar color={tint.emerald.fg} size={22} />,
      tint: tint.emerald.bg,
      badge:
        vacQ.data !== undefined
          ? { label: `${pendingVacations} pendientes`, color: tint.yellow.text, bg: tint.yellow.bg }
          : undefined,
    },
    {
      key: 'requisitions',
      status: requestStatus,
      retry: reqQ.error ? reqQ.refetch : undefined,
      href: '/(tabs)/operations/requisitions',
      title: 'Sugerencias de Compra',
      description: 'Recomendaciones automáticas del sistema',
      icon: <IconCart color={tint.orange.fg} size={22} />,
      tint: tint.orange.bg,
      badge:
        reqQ.data !== undefined
          ? { label: `${pendingReqs} pendientes`, color: tint.yellow.text, bg: tint.yellow.bg }
          : undefined,
    },
  ];

  const operations: OpItem[] = [
    {
      key: 'inventory',
      status: inventoryStatus,
      retry: invQ.error ? invQ.refetch : undefined,
      href: '/(tabs)/operations/inventory',
      title: 'Inventario',
      description: 'Stock por almacén con alertas',
      icon: <IconBox color={tint.amber.fg} size={22} />,
      tint: tint.amber.bg,
      badge: invQ.hasData
        ? { label: `${lowStockCount} bajos`, color: tint.yellow.text, bg: tint.yellow.bg }
        : undefined,
    },
    {
      key: 'kardex',
      href: '/(tabs)/operations/kardex',
      title: 'Movimientos (Kardex)',
      description: 'Transacciones de inventario del día',
      icon: <IconBox color={tint.cyan.fg} size={22} />,
      tint: tint.cyan.bg,
    },
    {
      key: 'employees',
      status: employeeStatus,
      retry: empQ.error ? empQ.refetch : undefined,
      href: '/(tabs)/operations/employees',
      title: 'Empleados',
      description: 'Lista de empleados activos',
      icon: <IconUsers color={tint.blue.fg} size={22} />,
      tint: tint.blue.bg,
      badge:
        empQ.data !== undefined
          ? { label: `${totalEmps}`, color: tint.blueSoft.text, bg: tint.blueSoft.bg }
          : undefined,
    },
    {
      key: 'receivables',
      href: '/(tabs)/operations/receivables',
      title: 'Cuentas por Cobrar',
      description: 'Clientes con saldo pendiente',
      icon: <IconCard color={tint.pink.fg} size={22} />,
      tint: tint.pink.bg,
    },
    {
      key: 'payables',
      href: '/(tabs)/operations/payables',
      title: 'Cuentas por Pagar',
      description: 'Proveedores y vencimientos',
      icon: <IconCard color={tint.red.fg} size={22} />,
      tint: tint.red.bg,
    },
    {
      key: 'shifts',
      href: '/(tabs)/operations/shifts',
      title: 'Calendario de turnos',
      description: 'Vista semanal del equipo',
      icon: <IconCalendar color={tint.blue.fg} size={22} />,
      tint: tint.blue.bg,
    },
    {
      key: 'day-closure',
      href: '/(tabs)/operations/day-closure',
      title: 'Cierre del día',
      description: 'Cierre operativo paso a paso',
      icon: <IconMoon color={tint.sky.fg} size={22} />,
      tint: tint.sky.bg,
    },
    {
      key: 'comandi',
      href: '/(tabs)/comandi',
      title: 'Comandi',
      description: 'Pregunta por texto o voz; ejecuta acciones con tu confirmación',
      icon: <IconBot color={tint.violet.fg} size={22} />,
      tint: tint.violet.bg,
    },
  ];

  const onRefresh = () => {
    invQ.refetch();
    empQ.refetch();
    vacQ.refetch();
    reqQ.refetch();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 140 }}
        refreshControl={
          <RefreshControl
            refreshing={invQ.isRefetching || empQ.isRefetching || vacQ.isRefetching || reqQ.isRefetching}
            onRefresh={onRefresh}
          />
        }
      >
        <View
          style={{
            flexDirection: largeText ? 'column' : 'row',
            alignItems: largeText ? 'flex-start' : 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <Text
            style={{
              color: palette.dark.text,
              flex: 1,
              fontSize: 28,
              fontWeight: '700',
              marginBottom: 4,
              letterSpacing: -0.7,
            }}
          >
            Operaciones
          </Text>
          <HeaderActions />
        </View>
        <Text style={{ color: palette.dark.textDim, fontSize: 13, marginBottom: 22 }}>
          Pendientes, inventario y equipo
        </Text>

        {/* Approvals section */}
        <View style={{ marginBottom: 22 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <Text
              style={{
                color: palette.dark.textMuted,
                fontSize: 12,
                fontWeight: '700',
                letterSpacing: 1,
              }}
            >
              APROBACIONES
            </Text>
            {approvalsAvailable && totalApprovals > 0 ? (
              <View
                style={{
                  backgroundColor: tint.yellow.bg,
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: tint.yellow.text, fontSize: 12, fontWeight: '800' }}>
                  {totalApprovals} esperando tu decisión
                </Text>
              </View>
            ) : null}
          </View>

          <View style={{ gap: 10 }}>
            {approvals.map((r) => (
              <OpCard key={r.key} item={r} onPress={() => router.push(r.href)} />
            ))}
          </View>
        </View>

        {/* Operations section */}
        <View>
          <Text
            style={{
              color: palette.dark.textMuted,
              fontSize: 12,
              fontWeight: '700',
              letterSpacing: 1,
              marginBottom: 10,
            }}
          >
            INFORMACIÓN
          </Text>
          <View style={{ gap: 10 }}>
            {operations.map((r) => (
              <OpCard key={r.key} item={r} onPress={() => router.push(r.href)} />
            ))}
          </View>
        </View>

        {/* Stats */}
        {
          <View style={{ marginTop: 24 }}>
            <Text
              style={{
                color: palette.dark.textMuted,
                fontSize: 12,
                fontWeight: '700',
                letterSpacing: 1,
                marginBottom: 10,
              }}
            >
              ESTADO ACTUAL
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              <Stat
                label="A APROBAR"
                value={countLabel(totalApprovals, approvalsAvailable)}
                color={totalApprovals > 0 ? palette.dark.warning : palette.dark.text}
                hint={approvalsAvailable ? 'pendientes' : 'sin confirmar'}
              />
              <Stat
                label="STOCK BAJO"
                value={countLabel(lowStockCount, invQ.hasData)}
                color={lowStockCount > 0 ? palette.dark.warning : palette.dark.text}
                hint={invQ.hasData ? `de ${fmtInt(items.length)}` : 'sin confirmar'}
              />
              <Stat
                label="EMPLEADOS"
                value={countLabel(totalEmps, empQ.data !== undefined)}
                color={palette.dark.success}
                hint={empQ.data !== undefined ? 'activos' : 'sin confirmar'}
              />
            </View>
          </View>
        }
      </ScrollView>
    </SafeAreaView>
  );
}

const Stat: React.FC<{ label: string; value: string; color: string; hint: string }> = ({
  label,
  value,
  color,
  hint,
}) => (
  <View
    style={{
      flex: 1,
      minWidth: 125,
      backgroundColor: palette.dark.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: palette.dark.border,
      padding: 12,
    }}
  >
    <Text style={{ color: palette.dark.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }}>
      {label}
    </Text>
    <Text style={{ color, fontSize: 18, fontWeight: '800', marginTop: 4 }}>{value}</Text>
    <Text style={{ color: palette.dark.textMuted, fontSize: 13, marginTop: 2 }}>{hint}</Text>
  </View>
);

const OpCard: React.FC<{ item: OpItem; onPress: () => void }> = ({ item: r, onPress }) => (
  <View style={{ gap: 6 }}>
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        r.badge ? `${r.title}, ${r.badge.label}. ${r.description}` : `${r.title}. ${r.description}`
      }
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <Card variant="default">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: radius.md,
              backgroundColor: r.tint,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {r.icon}
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
              <Text
                style={{
                  flexShrink: 1,
                  color: palette.dark.text,
                  fontSize: 16,
                  fontWeight: '600',
                  letterSpacing: -0.3,
                }}
              >
                {r.title}
              </Text>
              {r.badge ? (
                <View
                  style={{
                    backgroundColor: r.badge.bg,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: radius.xs,
                  }}
                >
                  <Text style={{ color: r.badge.color, fontSize: 12, fontWeight: '800' }}>
                    {r.badge.label}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={{ color: palette.dark.textDim, fontSize: 13, marginTop: 2 }}>{r.description}</Text>
          </View>
          <IconChevronRight color={palette.dark.textMuted} size={18} />
        </View>
      </Card>
    </Pressable>
    {r.status ? (
      r.retry ? (
        <DataNotice title={r.title} message={r.status} onRetry={r.retry} />
      ) : (
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: palette.dark.textDim, fontSize: 13, marginHorizontal: 12 }}
        >
          {r.status}
        </Text>
      )
    ) : null}
  </View>
);
