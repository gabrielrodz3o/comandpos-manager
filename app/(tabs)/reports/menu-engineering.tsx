import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReportHeader } from '@components/reports/ReportHeader';
import { ExportButton } from '@components/reports/ExportButton';
import { KpiCard } from '@components/dashboard/KpiCard';
import { SectionCard } from '@components/dashboard/SectionCard';
import { Card, LoadingState, InlineFetchingBar, IconStar, IconMoney, IconGrid, IconBox } from '@components/ui';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { fmtCurrency, fmtInt, fmtPct, buName } from '@utils/format';
import { useMenuEngineering } from '@hooks/useAdvancedReports';
import { useBusinessStore } from '@store/useBusinessStore';
import type { MenuQuadrant } from '@/types/advanced';

const QUAD: Record<MenuQuadrant, { label: string; tip: string; bg: string; fg: string }> = {
  star: { label: 'Estrellas', tip: 'Populares y rentables: protégelos, no les toques el precio a la ligera.', bg: tint.emerald.bg, fg: tint.emerald.text },
  plowhorse: { label: 'Caballos', tip: 'Se venden mucho pero dejan poco: sube precio con cuidado o baja el costo de la receta.', bg: tint.blue.bg, fg: tint.blue.text },
  puzzle: { label: 'Puzzles', tip: 'Rentables pero se venden poco: destácalos en el menú y capacita al equipo para sugerirlos.', bg: tint.yellow.bg, fg: tint.yellow.text },
  dog: { label: 'Perros', tip: 'Ni se venden ni dejan margen: candidatos a salir del menú o rediseñarse.', bg: tint.red.bg, fg: tint.red.text },
};
const ORDER: MenuQuadrant[] = ['star', 'plowhorse', 'puzzle', 'dog'];

/** Matriz popularidad × margen (Kasavana–Smith) sobre las ventas del período. */
export default function MenuEngineeringScreen() {
  const q = useMenuEngineering();
  const bu = useBusinessStore((s) => s.activeBusinessUnit);
  const [filter, setFilter] = useState<MenuQuadrant | 'all'>('all');
  const d = q.data?.data;
  const items = useMemo(() => {
    const all = [...(d?.items ?? [])].sort((a, b) => b.profit - a.profit);
    return filter === 'all' ? all : all.filter((i) => i.category === filter);
  }, [d, filter]);
  const s = d?.summary;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}>
        <ReportHeader
          title="Rentabilidad del menú"
          subtitle="Qué sube de precio, qué se promueve y qué sale"
          actions={
            s && d?.items.length ? (
              <ExportButton
                title="Rentabilidad del menú"
                businessName={buName(bu)}
                dateRange={`${q.scope.startDate} → ${q.scope.endDate}`}
                sections={ORDER.map((k) => ({
                  title: QUAD[k].label,
                  rows: (d.items.filter((i) => i.category === k)).map((i) => ({
                    label: `${i.name} (${fmtInt(i.quantity)} u.)`,
                    value: `${fmtCurrency(i.profit)} · ${fmtPct(i.margin_pct)}`,
                  })),
                }))}
              />
            ) : null
          }
        />
        <InlineFetchingBar visible={q.isFetching && !q.isLoading} />

        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          {q.isLoading ? (
            <LoadingState label="Clasificando el menú…" hint="Popularidad y margen de contribución por producto." variant="centered" />
          ) : q.error ? (
            <Card>
              <Text style={{ color: palette.dark.danger, fontSize: 14, fontWeight: '700' }}>Error</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 4 }}>{(q.error as Error)?.message ?? 'No se pudo cargar.'}</Text>
            </Card>
          ) : !s || !d?.items.length ? (
            <Card>
              <Text style={{ color: palette.dark.textDim, fontSize: 13, textAlign: 'center' }}>Sin ventas de productos en este período.</Text>
            </Card>
          ) : (
            <>
              <KpiCard
                variant="hero"
                label="Utilidad del menú"
                value={fmtCurrency(s.total_profit)}
                icon={IconStar}
                hint={`${fmtPct(s.avg_margin_pct)} margen prom. · ${fmtInt(s.item_count)} productos · ${fmtInt(s.total_units)} unidades`}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="Ingresos" value={fmtCurrency(s.total_revenue)} icon={IconMoney} hint={`costo ${fmtCurrency(s.total_cost)}`} />
                <KpiCard label="CM unitario prom." value={fmtCurrency(s.avg_cm)} icon={IconBox} hint={`popular si mix ≥ ${fmtPct(s.pop_threshold_pct)}`} />
              </View>

              {/* Matriz 2×2 */}
              <SectionCard title="Matriz" subtitle="Toca un cuadrante para filtrar" icon={IconGrid}>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {ORDER.map((k) => {
                    const active = filter === k;
                    return (
                      <Pressable
                        key={k}
                        onPress={() => setFilter(active ? 'all' : k)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => ({
                          width: '48%',
                          flexGrow: 1,
                          backgroundColor: QUAD[k].bg,
                          borderRadius: radius.md,
                          padding: 12,
                          borderWidth: 2,
                          borderColor: active ? QUAD[k].fg : 'transparent',
                          opacity: pressed ? 0.85 : 1,
                        })}
                      >
                        <Text style={{ color: QUAD[k].fg, fontSize: 22, fontWeight: '800' }}>{fmtInt(s.counts[k] ?? 0)}</Text>
                        <Text style={{ color: QUAD[k].fg, fontSize: 12, fontWeight: '700' }}>{QUAD[k].label}</Text>
                        <Text style={{ color: QUAD[k].fg, fontSize: 11, marginTop: 4, lineHeight: 15, opacity: 0.9 }}>{QUAD[k].tip}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </SectionCard>

              <SectionCard title={filter === 'all' ? 'Todos los productos' : QUAD[filter].label} subtitle={`${items.length} productos · por utilidad`} icon={IconStar}>
                <View style={{ gap: 12 }}>
                  {items.slice(0, 40).map((it) => {
                    const qd = QUAD[it.category] ?? QUAD.dog;
                    return (
                      <View key={it.item_id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={{ width: 8, height: 36, borderRadius: 4, backgroundColor: qd.fg }} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>{it.name}</Text>
                          <Text style={{ color: palette.dark.textMuted, fontSize: 11 }} numberOfLines={1}>
                            {fmtInt(it.quantity)} u. · mix {fmtPct(it.menu_mix_pct)} · CM {fmtCurrency(it.unit_cm)} · {fmtPct(it.margin_pct)}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{fmtCurrency(it.profit)}</Text>
                          <Text style={{ color: qd.fg, fontSize: 11, fontWeight: '700' }}>{qd.label}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </SectionCard>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
