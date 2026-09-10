import React from 'react';
import { View, Text, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ReportHeader } from '@components/reports/ReportHeader';
import { KpiCard } from '@components/dashboard/KpiCard';
import { SectionCard } from '@components/dashboard/SectionCard';
import { Card, LoadingState, InlineFetchingBar, IconMoney, IconAlertTriangle, IconCheckCircle, IconUsers, IconClock } from '@components/ui';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { fmtCurrency, fmtInt, fmtPct } from '@utils/format';
import { useCashOverShort } from '@hooks/useAdvancedReports';

const n = (v: unknown) => Number(v ?? 0) || 0;
const SEV: Record<string, { bg: string; fg: string }> = {
  CRITICAL: { bg: tint.red.bg, fg: tint.red.text },
  HIGH: { bg: tint.red.bg, fg: tint.red.text },
  MODERATE: { bg: tint.yellow.bg, fg: tint.yellow.text },
  ACCEPTABLE: { bg: tint.emerald.bg, fg: tint.emerald.text },
  PERFECT: { bg: tint.emerald.bg, fg: tint.emerald.text },
};
const BIAS: Record<string, string> = { SHORT: 'tiende a faltante', OVER: 'tiende a sobrante', BALANCED: 'equilibrado' };

/** Descuadres de arqueo por cajero y caja en el período (histórico, no caja por caja). */
export default function CashOverShortScreen() {
  const q = useCashOverShort();
  const d = q.data;
  const k = d?.kpis;
  const prev = d?.kpis_prev;
  const users = (d?.usuarios_problema?.length ? d.usuarios_problema : d?.analisis_por_usuario) ?? [];
  const cases = d?.casos_criticos ?? [];
  const boxes = d?.analisis_por_box ?? [];
  const accDelta = k?.accuracy_rate != null && prev?.accuracy_rate != null ? n(k.accuracy_rate) - n(prev.accuracy_rate) : undefined;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={q.refetch} />}>
        <ReportHeader title="Descuadres de caja" subtitle="Descuadres de arqueo por cajero" />
        <InlineFetchingBar visible={q.isFetching && !q.isLoading} />

        <View style={{ paddingHorizontal: 16, gap: 14 }}>
          {q.isLoading ? (
            <LoadingState label="Revisando arqueos…" hint="Esperado vs. contado por turno, cajero y moneda." variant="centered" />
          ) : q.error ? (
            <Card>
              <Text style={{ color: palette.dark.danger, fontSize: 14, fontWeight: '700' }}>Error</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 4 }}>{(q.error as Error)?.message ?? 'No se pudo cargar.'}</Text>
            </Card>
          ) : !k || k.total_counts === 0 ? (
            <Card>
              <Text style={{ color: palette.dark.text, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>Sin arqueos en el período</Text>
              <Text style={{ color: palette.dark.textDim, fontSize: 12, textAlign: 'center', marginTop: 4 }}>
                {k?.pending_count ? `${fmtInt(k.pending_count)} turno(s) cerrados sin arqueo.` : 'Cambia el rango de fechas o la sucursal.'}
              </Text>
            </Card>
          ) : (
            <>
              <KpiCard
                variant="hero"
                label="Diferencia neta (DOP)"
                value={fmtCurrency(k.total_difference_dop)}
                accent={n(k.total_difference_dop) < 0 ? tint.red.text : undefined}
                icon={IconMoney}
                hint={`${fmtInt(k.total_counts)} arqueos · ${fmtInt(k.count_short)} faltantes · ${fmtInt(k.count_over)} sobrantes · ${fmtInt(k.count_exact)} exactos`}
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="Exactitud" value={k.accuracy_rate == null ? '—' : fmtPct(k.accuracy_rate)} delta={accDelta} icon={IconCheckCircle} hint="vs. período anterior" />
                <KpiCard label="Faltante grave" value={fmtCurrency(k.total_short_serious)} icon={IconAlertTriangle} invertDelta hint={`${fmtInt(n(k.count_high) + n(k.count_critical))} casos altos/críticos`} />
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <KpiCard label="Dif. promedio" value={fmtCurrency(k.avg_absolute_difference)} icon={IconMoney} hint="valor absoluto por arqueo" />
                <KpiCard label="Sin arqueo" value={fmtInt(k.pending_count)} icon={IconClock} hint="turnos cerrados sin conteo" />
              </View>

              {/* Severidad */}
              <SectionCard title="Severidad" subtitle="Cómo se distribuyen los arqueos" icon={IconAlertTriangle}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {(
                    [
                      ['Perfecto', k.count_perfect, tint.emerald],
                      ['Aceptable', k.count_acceptable, tint.emerald],
                      ['Moderado', k.count_moderate, tint.yellow],
                      ['Alto', k.count_high, tint.red],
                      ['Crítico', k.count_critical, tint.red],
                    ] as [string, number, { bg: string; text: string }][]
                  ).map(([label, count, t]) => (
                    <View key={label} style={{ flex: 1, backgroundColor: t.bg, borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' }}>
                      <Text style={{ color: t.text, fontSize: 16, fontWeight: '800' }}>{fmtInt(count)}</Text>
                      <Text style={{ color: t.text, fontSize: 11, fontWeight: '700' }} numberOfLines={1}>{label}</Text>
                    </View>
                  ))}
                </View>
              </SectionCard>

              {users.length ? (
                <SectionCard title="Por cajero" subtitle="Quién descuadra y hacia dónde" icon={IconUsers}>
                  <View style={{ gap: 12 }}>
                    {users.slice(0, 12).map((u, i) => (
                      <View key={`u-${u.user_id ?? i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>{u.user_name}</Text>
                          <Text style={{ color: palette.dark.textMuted, fontSize: 11 }} numberOfLines={1}>
                            {fmtInt(u.num_counts)} arqueos · {fmtInt(u.count_short)} falt. · {fmtInt(u.count_over)} sobr.
                            {u.bias ? ` · ${BIAS[String(u.bias)] ?? String(u.bias).toLowerCase()}` : ''}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={{ color: n(u.total_difference_dop) < 0 ? palette.dark.danger : palette.dark.text, fontSize: 13, fontWeight: '700' }}>
                            {fmtCurrency(u.total_difference_dop)}
                          </Text>
                          {u.accuracy_rate != null ? <Text style={{ color: palette.dark.textMuted, fontSize: 11 }}>{fmtPct(u.accuracy_rate)} exacto</Text> : null}
                        </View>
                      </View>
                    ))}
                  </View>
                </SectionCard>
              ) : null}

              {cases.length ? (
                <SectionCard title="Casos críticos" subtitle={`${cases.length} arqueos a revisar`} icon={IconAlertTriangle}>
                  <View style={{ gap: 12 }}>
                    {cases.slice(0, 15).map((c, i) => {
                      const sev = SEV[String(c.severity_level ?? '').toUpperCase()] ?? SEV.MODERATE;
                      return (
                        <View key={`c-${c.entry_id ?? i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }} numberOfLines={1}>
                              {c.box_name ?? 'Caja'} · {c.user_name ?? '—'}
                            </Text>
                            <Text style={{ color: palette.dark.textMuted, fontSize: 11 }} numberOfLines={1}>
                              {String(c.fecha ?? c.created_at ?? '').slice(0, 10)} · {c.currency_code ?? 'DOP'}
                              {c.discrepancy_cause_name ? ` · ${c.discrepancy_cause_name}` : ' · sin causa registrada'}
                            </Text>
                          </View>
                          <Text style={{ color: n(c.difference_dop ?? c.difference) < 0 ? palette.dark.danger : palette.dark.success, fontSize: 13, fontWeight: '700' }}>
                            {fmtCurrency(c.difference_dop ?? c.difference)}
                          </Text>
                          <View style={{ backgroundColor: sev.bg, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.xs }}>
                            <Text style={{ color: sev.fg, fontSize: 11, fontWeight: '800' }}>{String(c.severity_level ?? '').slice(0, 4)}</Text>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </SectionCard>
              ) : null}

              {boxes.length ? (
                <SectionCard title="Por caja" icon={IconMoney}>
                  <View style={{ gap: 10 }}>
                    {boxes.map((b, i) => (
                      <View key={`b-${i}`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '600' }}>{b.box_name ?? 'Caja'}</Text>
                        <Text style={{ color: palette.dark.textDim, fontSize: 12 }}>
                          {fmtInt(b.num_counts)} arqueos · {fmtInt(b.count_short)} falt. · {fmtInt(b.count_serious)} graves
                        </Text>
                      </View>
                    ))}
                  </View>
                </SectionCard>
              ) : null}
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
