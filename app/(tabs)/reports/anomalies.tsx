import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReportHeader } from '@components/reports/ReportHeader';
import { KpiCard } from '@components/dashboard/KpiCard';
import { SectionCard } from '@components/dashboard/SectionCard';
import { Card, LoadingState, InlineFetchingBar, IconShield, IconMoney, IconUsers, IconAlertCircle } from '@components/ui';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { fmtCurrency, fmtInt } from '@utils/format';
import { useLossPrevention } from '@hooks/useAdvancedReports';
import type { RiskLevel } from '@/types/advanced';

const RISK: Record<RiskLevel, { label: string; bg: string; fg: string }> = {
  alto: { label: 'Revisar', bg: tint.red.bg, fg: tint.red.text },
  medio: { label: 'Observar', bg: tint.yellow.bg, fg: tint.yellow.text },
  bajo: { label: 'Normal', bg: palette.dark.soft, fg: palette.dark.textMuted },
};
type Filter = 'all' | 'alto' | 'medio';

/**
 * Anomalías de POS: cortesías, ítems eliminados, cambios de precio y
 * anulaciones por usuario, con score de desviación frente al equipo.
 * Filtra por EMPRESA (el backend resuelve las sucursales del alcance).
 */
export default function AnomaliesScreen() {
  const q = useLossPrevention();
  const [filter, setFilter] = useState<Filter>('all');
  const totals = q.data?.data.totals;
  const users = useMemo(() => {
    const all = [...(q.data?.data.users ?? [])].sort((a, b) => b.score - a.score);
    if (filter === 'alto') return all.filter((u) => u.risk === 'alto');
    if (filter === 'medio') return all.filter((u) => u.risk !== 'bajo');
    return all;
  }, [q.data, filter]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}>
        <ReportHeader title="Anomalías de POS" subtitle="Quién descuenta, elimina y anula fuera de patrón" showLocation={false} />
        <InlineFetchingBar visible={q.isFetching && !q.isLoading} />

        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          {q.isLoading ? (
            <LoadingState label="Buscando anomalías…" hint="Cruzando cortesías, eliminaciones, precios y anulaciones por usuario." variant="centered" />
          ) : q.error ? (
            <Card>
              <Text style={{ color: palette.dark.danger, fontSize: 14, fontWeight: '700' }}>Error</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 4 }}>{(q.error as Error)?.message ?? 'No se pudo cargar.'}</Text>
            </Card>
          ) : !totals ? null : (
            <>
              <KpiCard
                variant="hero"
                label="Monto en eventos sensibles"
                value={fmtCurrency(totals.amount)}
                accent={totals.high_risk > 0 ? tint.red.text : undefined}
                icon={IconShield}
                hint={`${fmtInt(totals.events)} eventos · ${fmtInt(totals.users)} usuarios`}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="En revisión" value={fmtInt(totals.high_risk)} icon={IconAlertCircle} hint="usuarios con riesgo alto" />
                <KpiCard label="Cortesías" value={fmtInt(totals.courtesies)} icon={IconMoney} hint={`${fmtInt(totals.deletions)} ítems eliminados`} />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="Cambios de precio" value={fmtInt(totals.price_changes)} icon={IconUsers} />
                <KpiCard label="Anulaciones" value={fmtInt(totals.cancellations)} icon={IconAlertCircle} />
              </View>

              {/* Filtro */}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(
                  [
                    { k: 'all', label: 'Todos' },
                    { k: 'alto', label: 'Revisar' },
                    { k: 'medio', label: 'Revisar + observar' },
                  ] as { k: Filter; label: string }[]
                ).map(({ k, label }) => {
                  const active = filter === k;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setFilter(k)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => ({
                        flex: 1,
                        backgroundColor: active ? palette.dark.text : palette.dark.surface,
                        borderWidth: 1,
                        borderColor: active ? palette.dark.text : palette.dark.border,
                        paddingVertical: 9,
                        borderRadius: radius.sm,
                        alignItems: 'center',
                        opacity: pressed ? 0.85 : 1,
                      })}
                    >
                      <Text style={{ color: active ? '#FFFFFF' : palette.dark.text, fontSize: 12, fontWeight: '700' }}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <SectionCard title="Por usuario" subtitle="Ordenado por desviación frente al equipo" icon={IconUsers}>
                {users.length === 0 ? (
                  <Text style={{ color: palette.dark.textMuted, fontSize: 12, fontStyle: 'italic' }}>Sin usuarios en este filtro.</Text>
                ) : (
                  <View style={{ gap: 14 }}>
                    {users.map((u) => {
                      const r = RISK[u.risk] ?? RISK.bajo;
                      const barPct = Math.min(100, (Number(u.score) / 3) * 100);
                      return (
                        <View key={u.use_id} style={{ gap: 6 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                            <View style={{ flex: 1 }}>
                              <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>{u.user_name || u.username}</Text>
                              <Text style={{ color: palette.dark.textMuted, fontSize: 11 }} numberOfLines={1}>
                                {u.location_name ?? 'Sin sucursal'} · {fmtInt(u.events)} eventos
                              </Text>
                            </View>
                            <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{fmtCurrency(u.amount)}</Text>
                            <View style={{ backgroundColor: r.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.xs }}>
                              <Text style={{ color: r.fg, fontSize: 11, fontWeight: '800' }}>{r.label}</Text>
                            </View>
                          </View>
                          <View style={{ height: 6, backgroundColor: palette.dark.soft, borderRadius: 3, overflow: 'hidden' }}>
                            <View style={{ width: `${barPct}%`, height: '100%', backgroundColor: u.risk === 'alto' ? palette.dark.danger : u.risk === 'medio' ? palette.dark.warning : palette.dark.primary }} />
                          </View>
                          <Text style={{ color: palette.dark.textMuted, fontSize: 11 }}>
                            {fmtInt(u.courtesies)} cortesías · {fmtInt(u.deletions)} eliminados · {fmtInt(u.price_changes)} precios · {fmtInt(u.cancellations)} anulaciones · score {Number(u.score).toFixed(2)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                )}
              </SectionCard>

              <Text style={{ color: palette.dark.textMuted, fontSize: 11, lineHeight: 16 }}>
                El score mide cuánto se aleja cada usuario del promedio del equipo en cantidad y monto (0 = igual al equipo, 3 = muy por encima). "Revisar" no es culpa: es dónde mirar primero.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
