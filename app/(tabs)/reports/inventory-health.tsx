import React from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReportHeader } from '@components/reports/ReportHeader';
import { KpiCard } from '@components/dashboard/KpiCard';
import { SectionCard } from '@components/dashboard/SectionCard';
import { Card, LoadingState, InlineFetchingBar, IconBox, IconMoney, IconClock, IconRefresh, IconAlertTriangle, IconTag } from '@components/ui';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { fmtCurrency, fmtInt } from '@utils/format';
import { useDeadStock, useInventoryTurnover } from '@hooks/useAdvancedReports';

const n = (v: unknown) => Number(v ?? 0) || 0;
const VEL: Record<string, { label: string; bg: string; fg: string }> = {
  VERY_FAST: { label: 'Muy rápido', bg: tint.emerald.bg, fg: tint.emerald.text },
  FAST: { label: 'Rápido', bg: tint.emerald.bg, fg: tint.emerald.text },
  NORMAL: { label: 'Normal', bg: palette.dark.soft, fg: palette.dark.textDim },
  SLOW: { label: 'Lento', bg: tint.yellow.bg, fg: tint.yellow.text },
  VERY_SLOW: { label: 'Muy lento', bg: tint.red.bg, fg: tint.red.text },
};
const velOf = (v?: string) => VEL[String(v ?? '').toUpperCase().replace(/\s+/g, '_')] ?? VEL.NORMAL;

/** Dinero dormido en el almacén: dead stock (snapshot) + rotación (período). */
export default function InventoryHealthScreen() {
  const dead = useDeadStock();
  const turn = useInventoryTurnover();
  const dk = dead.data?.kpis;
  const tk = turn.data?.kpis;
  const critical = dead.data?.top_critical_items?.length ? dead.data.top_critical_items : (dead.data?.dead_stock_list ?? []).slice(0, 10);
  const promos = dead.data?.promociones_sugeridas ?? [];
  const slow = turn.data?.bottom_rotadores ?? [];
  const fast = turn.data?.top_rotadores ?? [];
  const isLoading = dead.isLoading || turn.isLoading;
  const error = dead.error ?? turn.error;
  const refetch = () => {
    dead.refetch();
    turn.refetch();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} refreshControl={<RefreshControl refreshing={dead.isRefetching || turn.isRefetching} onRefresh={refetch} />}>
        <ReportHeader title="Salud de inventario" subtitle="Inventario sin movimiento y rotación" />
        <InlineFetchingBar visible={(dead.isFetching || turn.isFetching) && !isLoading} />

        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          {isLoading ? (
            <LoadingState label="Revisando el almacén…" hint="Ítems sin movimiento, valor inmovilizado y rotación." variant="centered" />
          ) : error ? (
            <Card>
              <Text style={{ color: palette.dark.danger, fontSize: 14, fontWeight: '700' }}>Error</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 4 }}>{(error as Error)?.message ?? 'No se pudo cargar.'}</Text>
            </Card>
          ) : (
            <>
              {/* Inventario sin movimiento */}
              <KpiCard
                variant="hero"
                label="Valor inmovilizado"
                value={fmtCurrency(dk?.total_inventory_value)}
                accent={n(dk?.critical_items) > 0 ? tint.red.text : undefined}
                icon={IconBox}
                hint={`${fmtInt(dk?.total_items)} ítems · ${fmtInt(dk?.critical_items)} críticos · ${fmtInt(dk?.obsolete_items)} obsoletos`}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="Costo de oportunidad" value={fmtCurrency(dk?.opportunity_cost)} icon={IconMoney} hint="dinero que podría estar vendiendo" />
                <KpiCard label="Días sin movimiento" value={dk?.avg_days_no_movement == null ? '—' : fmtInt(dk.avg_days_no_movement)} icon={IconClock} hint="promedio" />
              </View>

              {critical.length ? (
                <SectionCard title="Ítems críticos" subtitle="Más tiempo sin vender y más valor parado" icon={IconAlertTriangle}>
                  <View style={{ gap: 12 }}>
                    {critical.slice(0, 12).map((it, i) => (
                      <View key={`d-${it.item_id ?? i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>{it.item_name}</Text>
                          <Text style={{ color: palette.dark.textMuted, fontSize: 11 }} numberOfLines={1}>
                            {it.category_name ?? 'Sin categoría'}{it.warehouse_name ? ` · ${it.warehouse_name}` : ''}
                            {it.balance_display ? ` · ${it.balance_display}` : it.current_balance != null ? ` · ${fmtInt(it.current_balance)} ${it.unit_name ?? ''}` : ''}
                          </Text>
                          {it.recommended_action ? <Text style={{ color: palette.dark.textDim, fontSize: 11, marginTop: 2 }}>{String(it.recommended_action)}</Text> : null}
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{fmtCurrency(it.inventory_value)}</Text>
                          <Text style={{ color: palette.dark.danger, fontSize: 11, fontWeight: '700' }}>{fmtInt(it.days_since_last_sale)} días sin venta</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                </SectionCard>
              ) : (
                <Card>
                  <Text style={{ color: palette.dark.textDim, fontSize: 13, textAlign: 'center' }}>Sin ítems críticos en el almacén seleccionado.</Text>
                </Card>
              )}

              {promos.length ? (
                <SectionCard title="Promociones sugeridas" subtitle="Descuento máximo sin perder dinero" icon={IconTag}>
                  <View style={{ gap: 10 }}>
                    {promos.slice(0, 8).map((p, i) => (
                      <View key={`p-${p.item_id ?? i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '600', flex: 1 }} numberOfLines={1}>{p.item_name}</Text>
                        <View style={{ backgroundColor: tint.yellow.bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.xs }}>
                          <Text style={{ color: tint.yellow.text, fontSize: 11, fontWeight: '800' }}>-{fmtInt(p.suggested_discount_pct ?? p.max_discount_without_loss)}%</Text>
                        </View>
                        <Text style={{ color: palette.dark.textDim, fontSize: 12 }}>{fmtCurrency(p.potential_revenue)}</Text>
                      </View>
                    ))}
                  </View>
                </SectionCard>
              ) : null}

              {/* Rotación */}
              <SectionCard title="Rotación del período" subtitle={`${fmtInt(tk?.total_items)} ítems con movimiento`} icon={IconRefresh}>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                  <Mini label="Rotación global" value={tk ? `${n(tk.global_turnover_ratio).toFixed(1)}×` : '—'} />
                  <Mini label="Días de inventario" value={tk?.avg_days_of_inventory == null ? '—' : fmtInt(tk.avg_days_of_inventory)} />
                  <Mini label="COGS" value={fmtCurrency(tk?.total_cogs)} />
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(
                    [
                      ['Rápidos', n(tk?.very_fast_items) + n(tk?.fast_items), tint.emerald],
                      ['Normales', n(tk?.normal_items), { bg: palette.dark.soft, text: palette.dark.textDim }],
                      ['Lentos', n(tk?.slow_items) + n(tk?.very_slow_items), tint.yellow],
                      ['Sin stock', n(tk?.stockout_items), tint.red],
                      ['Sobre-stock', n(tk?.overstock_items), tint.blue],
                    ] as [string, number, { bg: string; text: string }][]
                  ).map(([label, count, t]) => (
                    <View key={label} style={{ flex: 1, backgroundColor: t.bg, borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' }}>
                      <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>{fmtInt(count)}</Text>
                      <Text style={{ color: t.text, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>{label}</Text>
                    </View>
                  ))}
                </View>
              </SectionCard>

              {slow.length ? (
                <SectionCard title="Rotan menos" subtitle="Candidatos a comprar menos" icon={IconClock}>
                  <ItemList items={slow} />
                </SectionCard>
              ) : null}
              {fast.length ? (
                <SectionCard title="Rotan más" subtitle="Cuida que no falten" icon={IconRefresh}>
                  <ItemList items={fast} />
                </SectionCard>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const Mini: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={{ flex: 1 }}>
    <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 }}>{label.toUpperCase()}</Text>
    <Text style={{ color: palette.dark.text, fontSize: 15, fontWeight: '800', marginTop: 3 }} numberOfLines={1}>{value}</Text>
  </View>
);

const ItemList: React.FC<{ items: Array<{ item_id?: number; item_name: string; category_name?: string; turnover_ratio?: number; days_of_inventory?: number; velocity_category?: string; quantity_sold?: number }> }> = ({ items }) => (
  <View style={{ gap: 10 }}>
    {items.slice(0, 10).map((it, i) => {
      const v = velOf(it.velocity_category);
      return (
        <View key={`t-${it.item_id ?? i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{it.item_name}</Text>
            <Text style={{ color: palette.dark.textMuted, fontSize: 11 }} numberOfLines={1}>
              {it.category_name ?? 'Sin categoría'} · {fmtInt(it.quantity_sold)} vendidos · {it.days_of_inventory == null ? '—' : `${fmtInt(it.days_of_inventory)} días de stock`}
            </Text>
          </View>
          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{n(it.turnover_ratio).toFixed(1)}×</Text>
          <View style={{ backgroundColor: v.bg, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.xs }}>
            <Text style={{ color: v.fg, fontSize: 11, fontWeight: '800' }}>{v.label}</Text>
          </View>
        </View>
      );
    })}
  </View>
);
