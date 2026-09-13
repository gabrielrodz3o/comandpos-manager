import React, { useState } from 'react';
import { useWindowDimensions, View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { KpiCard } from '@components/dashboard/KpiCard';
import {
  Card,
  LoadingState,
  InlineFetchingBar,
  IconTrend,
  IconBox,
  IconSunrise,
  HourRangeSheet,
  fmtTime12,
  IconClock,
} from '@components/ui';
import { palette, shadow } from '@theme/colors';
import { fmtCurrency, fmtInt, fmtPct, buName } from '@utils/format';
import { useTodaySnapshot } from '@hooks/useTodaySnapshot';
import { useTodayWidgetSync } from '@hooks/useTodayWidgetSync';
import { useBusinessStore } from '@store/useBusinessStore';
import { LocationScopeChip } from '@components/dashboard/LocationScopeChip';
import { filterActiveLocations } from '@/types/business';
import AlertsCard from '@/components/AlertsCard';

import { HeaderActions } from '@components/ui/HeaderActions';
import { DataNotice } from '@components/ui/DataNotice';
import { useOnline } from '@hooks/useConnectivity';
import { dataStatus } from '@utils/dataStatus';
import { radius } from '@theme/spacing';

const formatHour = (d: Date): string =>
  d.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit', hour12: true });

const greeting = (): string => {
  const h = new Date().getHours();
  if (h < 12) return 'Buenos días';
  if (h < 19) return 'Buenas tardes';
  return 'Buenas noches';
};

const totalAmount = (
  amounts: Array<{ amount_opened: number; amount_closed: number | null; is_closed: boolean }> | null,
  key: 'amount_opened' | 'amount_closed',
): number => {
  if (!amounts?.length) return 0;
  return amounts.reduce((s, a) => s + Number(a[key] ?? 0), 0);
};

export default function TodayScreen() {
  const largeText = useWindowDimensions().fontScale > 1.3;
  const router = useRouter();
  const bu = useBusinessStore((s) => s.activeBusinessUnit);

  // Franja horaria opcional del día (null = día completo).
  const [startTime, setStartTime] = useState<string | null>(null);
  const [endTime, setEndTime] = useState<string | null>(null);
  const [hourSheetOpen, setHourSheetOpen] = useState(false);

  // Tab Hoy SIEMPRE en modo "today" — vista exclusiva del día actual
  const {
    summary,
    boxes,
    deltaPct,
    prevSales,
    isLoading,
    isFetching,
    isRefetching,
    refetch,
    locationName,
    error,
    dataUpdatedAt,
    previousAvailable,
    previousError,
    boxesError,
    boxesAvailable,
    boxesLoading,
    boxesEnabled,
    boxesConsolidated,
    refreshBoxes,
    boxesUpdatedAt,
  } = useTodaySnapshot('today', { startTime, endTime });

  const online = useOnline();
  const status = dataStatus({ hasData: !!summary, error: !!error, pending: isLoading, online });

  const openBoxes = boxes.filter((b) => b.is_open);
  // Publica el día completo para los widgets (iOS App Group / Android AsyncStorage).
  const widgetBu = useBusinessStore((st) => st.activeBusinessUnit);
  useTodayWidgetSync({
    summary,
    deltaPct,
    prevSales,
    openBoxes: openBoxes.length,
    label: locationName ?? buName(widgetBu),
    enabled: !startTime && !endTime && !error && online && boxesAvailable && !boxesError,
    dataUpdatedAt,
    previousAvailable,
  });
  const closedBoxes = boxes.filter((b) => !b.is_open);
  const sales = summary?.total_sales ?? 0;
  const hasNoSales = !!summary && sales === 0;

  // Ámbito visible: sucursal resuelta o consolidado de todas las activas.
  const activeLocationCount = filterActiveLocations(bu?.locations ?? []).length;
  const branchCount = new Set(boxes.map((b) => b.location_id)).size;
  // En el resumen priorizamos las cajas abiertas: son las que exigen atención hoy.
  const visibleBoxes = [...boxes]
    .sort((a, b) => Number(b.is_open) - Number(a.is_open))
    .slice(0, boxesConsolidated ? 6 : 4);
  const scopeLabel =
    locationName ??
    (activeLocationCount > 1 ? `Consolidado · ${activeLocationCount} sucursales` : 'Sin sucursal');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
      >
        {/* Header */}
        <View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 16 }}>
          <View
            style={{
              flexDirection: largeText ? 'column' : 'row',
              gap: 12,
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ color: palette.dark.textDim, fontSize: 13, fontWeight: '500' }}>
                {greeting()}
              </Text>
              <Text
                style={{
                  color: palette.dark.text,
                  fontSize: 30,
                  fontWeight: '700',
                  marginTop: 2,
                  letterSpacing: -0.8,
                }}
              >
                Hoy
              </Text>
            </View>
            <HeaderActions search />
          </View>
          <View style={{ gap: 5, marginTop: 10 }}>
            <Text style={{ color: palette.dark.textDim, fontSize: 13, fontWeight: '600', lineHeight: 19 }}>
              {buName(bu)}
              {` · ${scopeLabel}`}
            </Text>
            <Text style={{ color: palette.dark.textMuted, fontSize: 12 }}>
              {dataUpdatedAt
                ? `Última respuesta: ${formatHour(new Date(dataUpdatedAt))}`
                : 'Sin datos recibidos todavía'}
              {status === 'cached' ? ' · Datos guardados' : ''}
            </Text>
          </View>

          {/* Ámbito (sucursal / consolidado) + franja horaria del día */}
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 8,
              marginTop: 12,
            }}
          >
            <LocationScopeChip />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Filtrar ventas por horario"
              onPress={() => setHourSheetOpen(true)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                minHeight: 44,
                paddingVertical: 10,
                paddingHorizontal: 12,
                borderRadius: radius.full,
                borderWidth: 1,
                backgroundColor: startTime ? palette.dark.text : palette.dark.surface,
                borderColor: startTime ? palette.dark.text : palette.dark.border,
                opacity: pressed ? 0.85 : 1,
                ...shadow.sm,
              })}
            >
              <IconClock color={startTime ? '#FFFFFF' : palette.dark.text} size={14} strokeWidth={2.2} />
              <Text
                style={{
                  color: startTime ? '#FFFFFF' : palette.dark.text,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {startTime && endTime ? `${fmtTime12(startTime)} – ${fmtTime12(endTime)}` : 'Todo el día'}
              </Text>
            </Pressable>
          </View>
        </View>

        <InlineFetchingBar visible={isFetching && !isLoading} label="Actualizando…" />

        {status === 'loading' ? (
          <View style={{ paddingHorizontal: 16 }}>
            <LoadingState label="Cargando hoy…" hint="Trayendo ventas y cajas en vivo." />
          </View>
        ) : !summary ? (
          <View style={{ paddingHorizontal: 16 }}>
            <DataNotice
              title={online ? 'No pudimos cargar las ventas' : 'No hay datos guardados para este día'}
              message={
                online
                  ? 'No se recibió un resumen válido. Reintenta para consultar ventas y cajas.'
                  : 'Volveremos a consultar automáticamente cuando regrese la conexión.'
              }
              onRetry={refetch}
            />
          </View>
        ) : (
          <View style={{ paddingHorizontal: 16, gap: 14 }}>
            {status === 'cached' ? (
              <DataNotice
                title="Estás viendo datos guardados"
                message={
                  online
                    ? 'La última actualización falló. Los importes corresponden a la última respuesta recibida.'
                    : 'Los importes pueden haber cambiado. Se actualizarán al recuperar la conexión.'
                }
                onRetry={refetch}
              />
            ) : null}
            {/* Hero */}
            <Animated.View entering={FadeInDown.duration(450).springify().damping(16)}>
              <LinearGradient
                colors={['#0A0A0B', '#1F1F23']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{ borderRadius: 24, padding: 24, ...shadow.lg }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Text
                    style={{
                      color: 'rgba(255,255,255,0.72)',
                      fontSize: 12,
                      fontWeight: '700',
                      letterSpacing: 1.4,
                    }}
                  >
                    VENTAS DEL DÍA
                  </Text>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: 'rgba(255,255,255,0.14)',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: radius.full,
                    }}
                  >
                    <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#34D399' }} />
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
                      {status === 'cached' ? 'GUARDADO' : isFetching ? 'ACTUALIZANDO' : 'AL DÍA'}
                    </Text>
                  </View>
                </View>
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 38,
                    fontWeight: '800',
                    letterSpacing: -1.2,
                  }}
                  adjustsFontSizeToFit
                  numberOfLines={1}
                >
                  {fmtCurrency(sales)}
                </Text>

                {previousAvailable && prevSales > 0 ? (
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 8,
                      marginTop: 8,
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: deltaPct >= 0 ? 'rgba(52,211,153,0.18)' : 'rgba(252,165,165,0.18)',
                        paddingHorizontal: 8,
                        paddingVertical: 3,
                        borderRadius: radius.full,
                      }}
                    >
                      <Text
                        style={{
                          color: deltaPct >= 0 ? '#34D399' : '#FCA5A5',
                          fontSize: 12,
                          fontWeight: '800',
                        }}
                      >
                        {deltaPct >= 0 ? '↑' : '↓'} {fmtPct(Math.abs(deltaPct), 1)}
                      </Text>
                    </View>
                    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>
                      vs ayer ({fmtCurrency(prevSales)})
                    </Text>
                  </View>
                ) : null}

                {previousAvailable && prevSales === 0 ? (
                  <Text style={{ color: '#D1D1D6', fontSize: 13, marginTop: 10 }}>
                    Ayer no hubo ventas para comparar.
                  </Text>
                ) : null}
                {!previousAvailable ? (
                  <Text style={{ color: '#D1D1D6', fontSize: 13, marginTop: 10 }}>
                    {previousError
                      ? 'Comparación con ayer no disponible'
                      : 'Preparando comparación con ayer…'}
                  </Text>
                ) : null}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 14 }}>
                  <HeroMini label="FACTURAS" value={fmtInt(summary?.num_facturas ?? 0)} />
                  <HeroMini label="TICKET PROM." value={fmtCurrency(summary?.avg_ticket ?? 0)} />
                </View>
                {/* Venta ya NETA de notas de crédito (server); se informa cuánto restó */}
                {Number(summary?.credit_notes_total) > 0 ? (
                  <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 8 }}>
                    Incluye {fmtInt(summary?.credit_notes_count ?? 0)} nota(s) de crédito: −
                    {fmtCurrency(summary?.credit_notes_total ?? 0)}
                  </Text>
                ) : null}
              </LinearGradient>
            </Animated.View>

            {/* Empty state cuando no hay ventas hoy */}
            {hasNoSales ? (
              <Card variant="default">
                <View style={{ alignItems: 'center', marginBottom: 10 }}>
                  <View
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: radius.lg,
                      backgroundColor: palette.dark.primaryDim,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <IconSunrise color={palette.dark.primary} size={28} />
                  </View>
                </View>
                <Text
                  style={{
                    color: palette.dark.text,
                    fontSize: 15,
                    fontWeight: '700',
                    textAlign: 'center',
                  }}
                >
                  Sin actividad aún
                </Text>
                <Text
                  style={{
                    color: palette.dark.textDim,
                    fontSize: 12,
                    textAlign: 'center',
                    marginTop: 6,
                    lineHeight: 17,
                  }}
                >
                  No se han registrado facturas hoy. La información aparecerá automáticamente cuando comience
                  la operación.
                </Text>
              </Card>
            ) : null}

            {/* KPIs secundarios */}
            {!hasNoSales ? (
              <View style={{ flexDirection: largeText ? 'column' : 'row', gap: 10 }}>
                <KpiCard
                  label="Utilidad Bruta"
                  value={fmtCurrency(summary?.total_profit ?? 0)}
                  icon={<IconTrend color={palette.dark.primary} size={17} />}
                  hint={
                    summary?.total_sales
                      ? `${fmtPct(((summary.total_profit ?? 0) / summary.total_sales) * 100)} margen`
                      : '—'
                  }
                />
                <KpiCard
                  label="Costo"
                  value={fmtCurrency(summary?.total_cost ?? 0)}
                  icon={<IconBox color={palette.dark.primary} size={17} />}
                  hint={
                    summary?.total_sales
                      ? `${fmtPct(((summary.total_cost ?? 0) / summary.total_sales) * 100)} de ventas`
                      : '—'
                  }
                />
              </View>
            ) : null}

            {/* Cajas tiene estado propio: una venta cargada no confirma el arqueo. */}
            {boxesError ? (
              <DataNotice
                title={boxesAvailable ? 'No se actualizaron las cajas' : 'No pudimos cargar las cajas'}
                message={
                  boxesAvailable
                    ? boxesConsolidated
                      ? 'Alguna sucursal no respondió; el conteo puede estar incompleto.'
                      : 'Se conserva la última información de cajas recibida.'
                    : 'Las ventas están disponibles; reintenta para ver el estado de las cajas.'
                }
                onRetry={refreshBoxes}
              />
            ) : null}
            {boxesLoading ? (
              <LoadingState
                variant="inline"
                label={online ? 'Cargando cajas…' : 'Cajas pendientes de conexión'}
              />
            ) : null}
            {!boxesEnabled ? (
              <DataNotice
                title="Sin sucursales activas"
                message="Este negocio no tiene sucursales activas, así que no hay cajas que mostrar."
              />
            ) : null}
            {boxesAvailable && !boxesError && boxes.length === 0 ? (
              <Text style={{ color: palette.dark.textDim, fontSize: 14 }}>
                No hay cajas registradas para este día.
              </Text>
            ) : null}
            {boxes.length > 0 ? (
              <Card variant="default">
                <View
                  style={{
                    flexDirection: 'row',
                    flexWrap: 'wrap',
                    gap: 8,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 12,
                  }}
                >
                  <View>
                    <Text
                      style={{
                        color: palette.dark.text,
                        fontSize: 15,
                        fontWeight: '700',
                        letterSpacing: -0.3,
                      }}
                    >
                      Cajas de hoy
                    </Text>
                    <Text style={{ color: palette.dark.textMuted, fontSize: 12 }}>
                      {fmtInt(openBoxes.length)} abiertas · {fmtInt(closedBoxes.length)} cerradas
                      {boxesConsolidated ? ` · ${fmtInt(branchCount)} sucursales` : ''}
                      {boxesUpdatedAt ? ` · ${formatHour(new Date(boxesUpdatedAt))}` : ''}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Ver todas las cajas"
                    onPress={() => router.push('/(tabs)/reports/boxes')}
                    style={({ pressed }) => ({
                      paddingHorizontal: 10,
                      minHeight: 44,
                      justifyContent: 'center',
                      paddingVertical: 10,
                      borderRadius: 8,
                      backgroundColor: pressed ? palette.dark.soft : 'transparent',
                    })}
                  >
                    <Text style={{ color: palette.dark.primary, fontSize: 12, fontWeight: '700' }}>
                      Ver todas →
                    </Text>
                  </Pressable>
                </View>
                <View style={{ gap: 8 }}>
                  {visibleBoxes.map((b) => {
                    const opened = totalAmount(b.amounts, 'amount_opened');
                    const closed = totalAmount(b.amounts, 'amount_closed');
                    return (
                      <Pressable
                        key={`${b.location_id}-${b.box_entry_id}`}
                        onPress={() => router.push(`/(tabs)/reports/boxes/${b.box_entry_id}`)}
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                          paddingVertical: 6,
                          opacity: pressed ? 0.7 : 1,
                        })}
                      >
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: b.is_open ? palette.dark.warning : palette.dark.success,
                          }}
                        />
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{ color: palette.dark.text, fontSize: 13, fontWeight: '600' }}
                            numberOfLines={1}
                          >
                            {b.box_name} — {b.use_fullname}
                          </Text>
                          <Text style={{ color: palette.dark.textMuted, fontSize: 12 }} numberOfLines={1}>
                            {b.is_open ? 'ABIERTA' : 'CERRADA'} · {b.shift_code ?? '—'}
                            {boxesConsolidated ? ` · ${b.location_name}` : ''}
                          </Text>
                        </View>
                        <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>
                          {fmtCurrency(b.is_open ? opened : closed)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            ) : null}

            {/* Alertas del negocio (vigilante Comandi) */}
            <AlertsCard />
          </View>
        )}
      </ScrollView>

      <HourRangeSheet
        visible={hourSheetOpen}
        startTime={startTime}
        endTime={endTime}
        onClose={() => setHourSheetOpen(false)}
        onApply={(s, e) => {
          setStartTime(s);
          setEndTime(e);
          setHourSheetOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

const HeroMini: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={{ flex: 1, minWidth: 100 }}>
    <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>
      {label}
    </Text>
    <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '700', marginTop: 2 }}>{value}</Text>
  </View>
);
