import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import { fmtCurrency, fmtInt } from '@utils/format';
import type { TodayWidgetSnapshot } from './todaySnapshot';

// Colores del theme (colors.ts) copiados: el widget corre en headless JS y no
// conviene arrastrar el theme completo.
const C = { bg: '#FFFFFF', text: '#0A0A0B', dim: '#5C5C66', muted: '#71717A', primary: '#10B981', danger: '#EF4444', soft: '#F5F5F7' } as const;

const hhmm = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Widget Android "Hoy": ventas del día, facturas, ticket, delta vs. ayer y cajas abiertas. */
export function TodayWidget({ snapshot }: { snapshot: TodayWidgetSnapshot | null }) {
  if (!snapshot) {
    return (
      <FlexWidget
        clickAction="OPEN_APP"
        style={{ height: 'match_parent', width: 'match_parent', backgroundColor: C.bg, borderRadius: 20, padding: 14, justifyContent: 'center', alignItems: 'center' }}
      >
        <TextWidget text="ComandPOS" style={{ fontSize: 12, color: C.muted, fontWeight: '700' }} />
        <TextWidget text="Abre la app para cargar el día" style={{ fontSize: 12, color: C.dim, marginTop: 4 }} />
      </FlexWidget>
    );
  }
  const delta = snapshot.deltaPct;
  const deltaText = delta == null ? '' : `${delta >= 0 ? '↑' : '↓'} ${Math.abs(delta).toFixed(1)}% vs ayer`;
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{ height: 'match_parent', width: 'match_parent', backgroundColor: C.bg, borderRadius: 20, padding: 14, flexDirection: 'column', justifyContent: 'space-between' }}
    >
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', width: 'match_parent' }}>
        <TextWidget text="VENTAS HOY" style={{ fontSize: 10, color: C.muted, fontWeight: '700', letterSpacing: 0.1 }} />
        <TextWidget text={snapshot.label} style={{ fontSize: 10, color: C.muted }} maxLines={1} />
      </FlexWidget>
      <TextWidget text={fmtCurrency(snapshot.sales)} style={{ fontSize: 26, color: C.text, fontWeight: '800' }} maxLines={1} />
      <TextWidget text={`${fmtInt(snapshot.invoices)} facturas · ticket ${fmtCurrency(snapshot.avgTicket)}`} style={{ fontSize: 11, color: C.dim }} maxLines={1} />
      <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: 'match_parent' }}>
        {deltaText ? (
          <TextWidget text={deltaText} style={{ fontSize: 11, color: (delta ?? 0) >= 0 ? C.primary : C.danger, fontWeight: '700' }} />
        ) : (
          <TextWidget text=" " style={{ fontSize: 11, color: C.muted }} />
        )}
        <TextWidget text={`${fmtInt(snapshot.openBoxes)} cajas · ${hhmm(snapshot.updatedAt)}`} style={{ fontSize: 10, color: C.muted }} />
      </FlexWidget>
    </FlexWidget>
  );
}
