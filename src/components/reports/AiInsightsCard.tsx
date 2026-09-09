import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { SectionCard } from '@components/dashboard/SectionCard';
import { Button, LoadingState, IconSparkles, IconAlertCircle, IconAlertTriangle, IconInfo, IconCheckCircle } from '@components/ui';
import { palette, tint } from '@theme/colors';
import { radius } from '@theme/spacing';
import { fmtCurrency } from '@utils/format';
import { useAiInsights } from '@hooks/useAdvancedReports';
import type { Prioridad, Semaforo } from '@/types/advanced';

interface Props {
  /** Etiqueta libre del dominio (sales, profit_loss, dashboard…). */
  domain: string;
  /** El reporte ya calculado que tiene la pantalla; null → no se muestra la card. */
  report: unknown;
  period?: { from?: string; to?: string } | null;
  endpoint?: 'generic' | 'cost';
  subtitle?: string;
}

const SEMAFORO: Record<Semaforo, { bg: string; fg: string; label: string }> = {
  verde: { bg: tint.emerald.bg, fg: tint.emerald.text, label: 'Saludable' },
  amarillo: { bg: tint.yellow.bg, fg: tint.yellow.text, label: 'Atención' },
  rojo: { bg: tint.red.bg, fg: tint.red.text, label: 'Crítico' },
};
const PRIO: Record<Prioridad, { color: string; label: string }> = {
  alta: { color: palette.dark.danger, label: 'Alta' },
  media: { color: palette.dark.warning, label: 'Media' },
  baja: { color: palette.dark.textMuted, label: 'Baja' },
};
const SevIcon: React.FC<{ s: Prioridad }> = ({ s }) =>
  s === 'alta' ? (
    <IconAlertCircle color={PRIO.alta.color} size={16} strokeWidth={2.2} />
  ) : s === 'media' ? (
    <IconAlertTriangle color={PRIO.media.color} size={16} strokeWidth={2.2} />
  ) : (
    <IconInfo color={PRIO.baja.color} size={16} strokeWidth={2.2} />
  );

/**
 * "Análisis de Comandi": manda el reporte ya cargado al motor de IA de la
 * empresa y muestra semáforo, hallazgos y recomendaciones con montos. Se
 * dispara a demanda (botón) — no en cada carga.
 */
export const AiInsightsCard: React.FC<Props> = ({ domain, report, period, endpoint, subtitle }) => {
  const q = useAiInsights({ domain, report, period, endpoint });
  if (!report) return null;

  const data = q.data;
  const insights = data?.insights;

  return (
    <SectionCard title="Análisis de Comandi" subtitle={subtitle ?? 'IA sobre este reporte'} icon={IconSparkles}>
      {q.isFetching ? (
        <LoadingState label="Comandi está analizando…" hint="Puede tardar hasta un minuto." />
      ) : q.isError ? (
        <View style={{ gap: 10 }}>
          <Text style={{ color: palette.dark.danger, fontSize: 12 }}>
            {(q.error as Error)?.message ?? 'No se pudo obtener el análisis.'}
          </Text>
          <Button variant="secondary" size="sm" onPress={() => q.run()}>Reintentar</Button>
        </View>
      ) : data && !data.enabled ? (
        <Text style={{ color: palette.dark.textDim, fontSize: 12, lineHeight: 17 }}>
          {data.message ?? 'Comandi no está activado para esta empresa (Ajustes → Inteligencia Artificial en la web).'}
        </Text>
      ) : insights ? (
        <View style={{ gap: 14 }}>
          {/* Semáforo + score */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ backgroundColor: SEMAFORO[insights.semaforo].bg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.full }}>
              <Text style={{ color: SEMAFORO[insights.semaforo].fg, fontSize: 11, fontWeight: '800', letterSpacing: 0.5 }}>
                {SEMAFORO[insights.semaforo].label.toUpperCase()}
              </Text>
            </View>
            <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>Salud {insights.score}/100</Text>
            {insights.oportunidad_total_dop > 0 ? (
              <Text style={{ color: palette.dark.textDim, fontSize: 11, marginLeft: 'auto' }}>
                Oportunidad {fmtCurrency(insights.oportunidad_total_dop)}
              </Text>
            ) : null}
          </View>

          <Text style={{ color: palette.dark.textDim, fontSize: 13, lineHeight: 19 }}>{insights.resumen_ejecutivo}</Text>

          {insights.hallazgos.length ? (
            <View style={{ gap: 10 }}>
              <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>HALLAZGOS</Text>
              {insights.hallazgos.map((h, i) => (
                <View key={`h-${i}`} style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ marginTop: 1 }}><SevIcon s={h.severidad} /></View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{h.titulo}</Text>
                    <Text style={{ color: palette.dark.textDim, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{h.detalle}</Text>
                    {h.impacto_dop > 0 ? (
                      <Text style={{ color: PRIO[h.severidad].color, fontSize: 11, fontWeight: '700', marginTop: 3 }}>
                        Impacto {fmtCurrency(h.impacto_dop)}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {insights.recomendaciones.length ? (
            <View style={{ gap: 10 }}>
              <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>QUÉ HACER</Text>
              {insights.recomendaciones.map((r, i) => (
                <View key={`r-${i}`} style={{ flexDirection: 'row', gap: 10, backgroundColor: palette.dark.soft, borderRadius: radius.sm, padding: 12 }}>
                  <IconCheckCircle color={PRIO[r.prioridad].color} size={16} strokeWidth={2.2} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: palette.dark.text, fontSize: 13, fontWeight: '700' }}>{r.accion}</Text>
                    <Text style={{ color: palette.dark.textDim, fontSize: 12, lineHeight: 17, marginTop: 2 }}>{r.impacto}</Text>
                    <Text style={{ color: palette.dark.textMuted, fontSize: 11, marginTop: 3 }}>
                      Prioridad {PRIO[r.prioridad].label}
                      {r.ahorro_dop > 0 ? ` · ahorro estimado ${fmtCurrency(r.ahorro_dop)}` : ''}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <Pressable onPress={() => q.run()} accessibilityRole="button" accessibilityLabel="Actualizar análisis" hitSlop={8}>
            <Text style={{ color: palette.dark.textMuted, fontSize: 11, textAlign: 'right' }}>
              {data?.model ? `${data.model} · ` : ''}Actualizar análisis
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          <Text style={{ color: palette.dark.textDim, fontSize: 12, lineHeight: 17 }}>
            Comandi lee este reporte con el motor de IA de tu empresa y te dice qué está pasando y qué hacer, con montos.
          </Text>
          <Button variant="primary" size="sm" onPress={() => q.run()} disabled={!q.canRun}>
            Analizar con Comandi
          </Button>
        </View>
      )}
    </SectionCard>
  );
};
