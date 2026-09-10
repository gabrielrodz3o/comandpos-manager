import { useWindowDimensions } from 'react-native';
import { HeaderActions } from '@components/ui/HeaderActions';
import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, IconCart, IconUsers, IconMoney, IconTrend, IconInvoice, IconChevronRight, IconStore, IconStar, IconShield, IconAlertTriangle, IconBox } from '@components/ui';
import { palette, tint } from '@theme/colors';

import { radius } from '@theme/spacing';

interface ReportItem {
  key: string;
  href: Href | null;
  title: string;
  description: string;
  icon: React.ReactNode;
  tint: string;
  group: 'Ventas' | 'Finanzas' | 'Inventario' | 'Control';
  comingSoon?: boolean;
}

const GROUPS: ReportItem['group'][] = ['Ventas', 'Finanzas', 'Inventario', 'Control'];

const REPORTS: ReportItem[] = [
  { key: 'sales',              href: '/(tabs)/reports/sales',          title: 'Ventas',           description: 'Resumen, productos, pagos y caja', icon: <IconCart color={tint.emerald.fg} size={22} />, tint: tint.emerald.bg, group: 'Ventas' },
  { key: 'waiter-sales',       href: '/(tabs)/reports/waiter-sales',   title: 'Por Mesero',       description: 'Rendimiento del equipo de salón',  icon: <IconUsers color={tint.blue.fg} size={22} />, tint: tint.blue.bg, group: 'Ventas' },
  { key: 'branch-benchmark',   href: '/(tabs)/reports/branch-benchmark',   title: 'Comparativo de Sucursales', description: 'Comparación de ventas entre sucursales', icon: <IconStore color={tint.teal.fg} size={22} />, tint: tint.teal.bg, group: 'Ventas' },
  { key: 'menu-engineering',   href: '/(tabs)/reports/menu-engineering',   title: 'Rentabilidad del menú',     description: 'Popularidad y margen de cada producto', icon: <IconStar color={tint.amber.fg} size={22} />, tint: tint.amber.bg, group: 'Ventas' },
  { key: 'tips-analysis',      href: '/(tabs)/reports/tips-analysis',  title: 'Propinas',         description: 'Análisis y distribución',          icon: <IconMoney color={tint.amber.fg} size={22} />, tint: tint.amber.bg, group: 'Ventas' },
  { key: 'profit-loss',        href: '/(tabs)/reports/profit-loss',        title: 'Estado de Resultados', description: 'P&L del período',                  icon: <IconTrend color={tint.violet.fg} size={22} />, tint: tint.violet.bg, group: 'Finanzas' },
  { key: 'cost-analysis',      href: '/(tabs)/reports/cost-analysis',      title: 'Análisis de Costos',   description: 'Costo de alimentos, margen y rentabilidad', icon: <IconTrend color={tint.cyan.fg} size={22} />, tint: tint.cyan.bg, group: 'Finanzas' },
  { key: 'cash-position',      href: '/(tabs)/reports/cash-position',      title: 'Posición de Efectivo', description: 'Cajas, bóveda y bancos consolidados', icon: <IconMoney color={tint.green.fg} size={22} />, tint: tint.emerald.bg, group: 'Finanzas' },
  { key: 'purchases-expenses', href: '/(tabs)/reports/purchases-expenses', title: 'Compras y Gastos',     description: 'Proveedores y categorías',         icon: <IconInvoice color={tint.pink.fg} size={22} />, tint: tint.pink.bg, group: 'Finanzas' },
  { key: 'inventory-health',   href: '/(tabs)/reports/inventory-health',   title: 'Salud de inventario',  description: 'Inventario sin movimiento, valor inmovilizado y rotación', icon: <IconBox color={tint.orange.fg} size={22} />, tint: tint.orange.bg, group: 'Inventario' },
  { key: 'anomalies',          href: '/(tabs)/reports/anomalies',          title: 'Anomalías de POS',     description: 'Cortesías, eliminaciones y anulaciones por usuario', icon: <IconShield color={tint.red.fg} size={22} />, tint: tint.red.bg, group: 'Control' },
  { key: 'cash-over-short',    href: '/(tabs)/reports/cash-over-short',    title: 'Descuadres de caja',      description: 'Descuadres de arqueo por cajero', icon: <IconAlertTriangle color={tint.yellow.fg} size={22} />, tint: tint.yellow.bg, group: 'Control' },
  { key: 'control',            href: '/(tabs)/reports/control',            title: 'Control / Auditoría',  description: 'Descuentos, cortesías, anulados, precios', icon: <IconInvoice color={tint.red.fg} size={22} />, tint: tint.red.bg, group: 'Control' },
  { key: 'boxes',              href: '/(tabs)/reports/boxes',              title: 'Cajas',                description: 'Aperturas, cierres y diferencias', icon: <IconMoney color={tint.teal.fg} size={22} />, tint: tint.teal.bg, group: 'Control' },
];

export default function ReportsIndex() {
  const largeText = useWindowDimensions().fontScale > 1.3;
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }}>
        <View style={{ flexDirection: largeText ? 'column' : 'row', alignItems: largeText ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 12 }}>
        <Text style={{ color: palette.dark.text, flex: 1, fontSize: 28, fontWeight: '700', marginBottom: 4, letterSpacing: -0.7 }}>
          Reportes
        </Text>
          <HeaderActions />
        </View>
        <Text style={{ color: palette.dark.textDim, fontSize: 13, marginBottom: 22, fontWeight: '400' }}>
          Selecciona un reporte para ver el detalle.
        </Text>

        {GROUPS.map((g) => (
          <View key={g} style={{ marginBottom: 22 }}>
            <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 10 }}>
              {g.toUpperCase()}
            </Text>
            <View style={{ gap: 10 }}>
              {REPORTS.filter((r) => r.group === g).map((r) => (
                <Pressable
                  key={r.key}
                  onPress={() => {
                    if (r.href) router.push(r.href);
                  }}
                  disabled={!r.href}
                  accessibilityRole="button"
                  accessibilityLabel={`${r.title}. ${r.description}`}
                  accessibilityState={{ disabled: !r.href }}
                  style={({ pressed }) => ({ opacity: pressed && r.href ? 0.85 : r.href ? 1 : 0.55 })}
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
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Text style={{ color: palette.dark.text, fontSize: 15, fontWeight: '600', letterSpacing: -0.3 }}>
                            {r.title}
                          </Text>
                          {r.comingSoon ? (
                            <View
                              style={{
                                backgroundColor: palette.dark.soft,
                                paddingHorizontal: 6,
                                paddingVertical: 2,
                                borderRadius: radius.xs,
                              }}
                            >
                              <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 0.5 }}>
                                PRONTO
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={{ color: palette.dark.textDim, fontSize: 12, marginTop: 2, fontWeight: '400' }}>
                          {r.description}
                        </Text>
                      </View>
                      <IconChevronRight color={palette.dark.textMuted} size={18} />
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
