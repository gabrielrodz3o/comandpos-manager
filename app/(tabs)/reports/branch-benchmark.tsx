import React, { useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReportHeader } from '@components/reports/ReportHeader';
import { ExportButton } from '@components/reports/ExportButton';
import { KpiCard } from '@components/dashboard/KpiCard';
import { SectionCard } from '@components/dashboard/SectionCard';
import { Card, LoadingState, InlineFetchingBar, IconStore, IconMoney, IconTicket, IconTrend, IconTrendDown } from '@components/ui';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { fmtCurrency, fmtInt, fmtPct, buName } from '@utils/format';
import { useBranchBenchmark } from '@hooks/useAdvancedReports';
import { useBusinessStore } from '@store/useBusinessStore';
import { useFiltersStore } from '@store/useFiltersStore';
import type { BenchmarkMode } from '@/types/advanced';

const costColor = (pct: number) => (pct <= 30 ? palette.dark.success : pct <= 38 ? palette.dark.warning : palette.dark.danger);

/** Ranking de sucursales con crecimiento comparable (SSSG) vs. período anterior o año anterior. */
export default function BranchBenchmarkScreen() {
  const [mode, setMode] = useState<BenchmarkMode>('previous');
  const q = useBranchBenchmark(mode);
  const bu = useBusinessStore((s) => s.activeBusinessUnit);
  const startDate = useFiltersStore((s) => s.startDate);
  const endDate = useFiltersStore((s) => s.endDate);
  const d = q.data?.data;
  const branches = d?.branches ?? [];
  const maxSales = Math.max(0, ...branches.map((b) => Number(b.sales) || 0));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}>
        <ReportHeader
          title="Comparativo de Sucursales"
          subtitle="Ranking y crecimiento comparable"
          showLocation={false}
          actions={
            branches.length ? (
              <ExportButton
                title="Comparativo de Sucursales"
                businessName={buName(bu)}
                dateRange={`${startDate} → ${endDate}`}
                sections={[
                  {
                    title: `Sucursales (${d?.comparison.label ?? ''})`,
                    rows: branches.map((b) => ({
                      label: b.location_name,
                      value: `${fmtCurrency(b.sales)} · ${b.sssg_pct == null ? 'n/c' : fmtPct(b.sssg_pct)}`,
                    })),
                  },
                ]}
              />
            ) : null
          }
        />
        <InlineFetchingBar visible={q.isFetching && !q.isLoading} />

        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          {/* Base de comparación */}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(
              [
                { k: 'previous', label: 'vs. período anterior' },
                { k: 'yoy', label: 'vs. año anterior' },
              ] as { k: BenchmarkMode; label: string }[]
            ).map(({ k, label }) => {
              const active = mode === k;
              return (
                <Pressable
                  key={k}
                  onPress={() => setMode(k)}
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

          {q.isLoading ? (
            <LoadingState label="Comparando sucursales…" hint="Ventas, ticket, costo y crecimiento comparable." variant="centered" />
          ) : q.error ? (
            <Card>
              <Text style={{ color: palette.dark.danger, fontSize: 14, fontWeight: '700' }}>Error</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 4 }}>{(q.error as Error)?.message ?? 'No se pudo cargar.'}</Text>
            </Card>
          ) : !d || branches.length === 0 ? (
            <Card>
              <Text style={{ color: palette.dark.text, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>Sin sucursales comparables</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, textAlign: 'center', marginTop: 4, lineHeight: 17 }}>
                Se requieren al menos {fmtInt(d?.minInvoices ?? 100)} facturas en el período. Amplía el rango de fechas.
              </Text>
            </Card>
          ) : (
            <>
              <KpiCard
                variant="hero"
                label="Ventas netas del grupo"
                value={fmtCurrency(d.totals.sales)}
                delta={d.totals.sssg_pct ?? undefined}
                icon={IconStore}
                hint={`${fmtInt(d.totals.invoices)} facturas · ${d.totals.comparable}/${d.totals.branches} comparables · ${d.comparison.label}`}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="Ticket promedio" value={fmtCurrency(d.totals.avg_ticket)} icon={IconTicket} hint="base bruta" />
                <KpiCard label="Costo / ventas" value={fmtPct(d.totals.cost_pct)} icon={IconMoney} hint={`${fmtPct(d.totals.identified_pct)} clientes identificados`} />
              </View>

              <SectionCard title="Ranking" subtitle={`${branches.length} sucursales · ${d.comparison.from} → ${d.comparison.to} como base`} icon={IconTrend}>
                <View style={{ gap: 16 }}>
                  {branches.map((b, idx) => {
                    const pct = maxSales > 0 ? (Number(b.sales) / maxSales) * 100 : 0;
                    const g = b.sssg_pct;
                    return (
                      <View key={b.location_id} style={{ gap: 6 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View style={{ width: 24, height: 24, borderRadius: radius.xs, backgroundColor: idx === 0 ? palette.dark.primaryDim : palette.dark.soft, alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ color: idx === 0 ? palette.dark.primary : palette.dark.text, fontSize: 11, fontWeight: '800' }}>#{idx + 1}</Text>
                          </View>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700', flex: 1 }} numberOfLines={1}>{b.location_name}</Text>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{fmtCurrency(b.sales)}</Text>
                        </View>
                        <View style={{ height: 6, backgroundColor: palette.dark.soft, borderRadius: 3, overflow: 'hidden' }}>
                          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: palette.dark.primary }} />
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          {b.comparable && g != null ? (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: g >= 0 ? tint.emerald.bg : tint.red.bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.xs }}>
                              {g >= 0 ? <IconTrend color={tint.emerald.text} size={12} strokeWidth={2.4} /> : <IconTrendDown color={tint.red.text} size={12} strokeWidth={2.4} />}
                              <Text style={{ color: g >= 0 ? tint.emerald.text : tint.red.text, fontSize: 11, fontWeight: '800' }}>{fmtPct(g)}</Text>
                            </View>
                          ) : (
                            <Text style={{ color: palette.dark.textMuted, fontSize: 11 }}>
                              No comparable{b.first_sale ? ` · opera desde ${String(b.first_sale).slice(0, 10)}` : ''}
                            </Text>
                          )}
                          <Text style={{ color: palette.dark.textMuted, fontSize: 11 }}>· ticket {fmtCurrency(b.avg_ticket)}</Text>
                          <Text style={{ color: costColor(Number(b.cost_pct) || 0), fontSize: 11, fontWeight: '700' }}>· costo {fmtPct(b.cost_pct)}</Text>
                          <Text style={{ color: palette.dark.textMuted, fontSize: 11 }}>· {fmtInt(b.invoices)} fact.</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </SectionCard>

              <Text style={{ color: palette.dark.textMuted, fontSize: 11, lineHeight: 16 }}>
                SSSG (same-store sales growth) compara cada sucursal consigo misma en el período base; solo cuenta si ambos períodos superan {fmtInt(d.minInvoices)} facturas.
              </Text>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
