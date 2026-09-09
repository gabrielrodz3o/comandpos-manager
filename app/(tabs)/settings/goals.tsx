import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Card, Input, Button } from '@components/ui';
import { palette } from '@theme/colors';
import { useGoalsStore, periodKey, goalKey, goalScope, type GoalScope } from '@store/useGoalsStore';
import { useBusinessStore } from '@store/useBusinessStore';
import { showToast } from '@store/useToastStore';
import { filterActiveLocations } from '@/types/business';
import { locName } from '@utils/format';

const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

const shiftMonth = (key: string, delta: number) => {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return periodKey(d);
};

export default function GoalsScreen() {
  const router = useRouter();
  const goals = useGoalsStore((s) => s.goals);
  const setGoal = useGoalsStore((s) => s.setGoal);
  const bu = useBusinessStore((s) => s.activeBusinessUnit);
  const selectedLocationId = useBusinessStore((s) => s.selectedLocationId);

  const locations = useMemo(() => filterActiveLocations(bu?.locations ?? []), [bu]);
  const multi = locations.length > 1;

  const [period, setPeriod] = useState(() => periodKey(new Date()));
  // Arranca en el ámbito que el usuario está viendo en el Dashboard.
  const [scope, setScope] = useState<GoalScope>(() => goalScope(selectedLocationId, locations.length));

  const existing = goals[goalKey(scope, period)];
  const [sales, setSales] = useState(existing ? String(existing.salesGoal) : '');
  const [expense, setExpense] = useState(existing ? String(existing.expenseBudget) : '');

  // Re-sincroniza inputs al cambiar de mes o de ámbito.
  const syncInputs = (nextScope: GoalScope, nextPeriod: string) => {
    const g = goals[goalKey(nextScope, nextPeriod)];
    setSales(g ? String(g.salesGoal) : '');
    setExpense(g ? String(g.expenseBudget) : '');
  };

  const goPrev = () => {
    const next = shiftMonth(period, -1);
    setPeriod(next);
    syncInputs(scope, next);
  };
  const goNext = () => {
    const next = shiftMonth(period, 1);
    setPeriod(next);
    syncInputs(scope, next);
  };
  const changeScope = (next: GoalScope) => {
    setScope(next);
    syncInputs(next, period);
  };

  const parsed = useMemo(
    () => ({
      sales: Number(sales.replace(/[^0-9.]/g, '')) || 0,
      expense: Number(expense.replace(/[^0-9.]/g, '')) || 0,
    }),
    [sales, expense],
  );

  const scopeLabel =
    scope === 'all' ? 'Consolidado' : locName(locations.find((l) => l.id === scope) ?? null);

  const handleSave = () => {
    Keyboard.dismiss();
    setGoal(scope, period, { salesGoal: parsed.sales, expenseBudget: parsed.expense });
    showToast({
      message: `Metas de ${monthLabel(period)}${multi ? ` · ${scopeLabel}` : ''} guardadas`,
      variant: 'success',
    });
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 16 }}>
        <View>
          <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Atrás">
            <Text style={{ color: palette.dark.textMuted, fontSize: 14, fontWeight: '600' }}>‹ Atrás</Text>
          </Pressable>
          <Text style={{ color: palette.dark.text, fontSize: 28, fontWeight: '700', letterSpacing: -0.7, marginTop: 8 }}>
            Metas del mes
          </Text>
          <Text style={{ color: palette.dark.textDim, fontSize: 13, marginTop: 4 }}>
            Define tu meta de ventas y presupuesto de gastos. Verás el progreso en el Dashboard.
          </Text>
        </View>

        {/* Ámbito: consolidado o por sucursal (solo si hay varias) */}
        {multi ? (
          <View>
            <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '700', letterSpacing: 1, marginBottom: 8 }}>
              META PARA
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {([{ id: 'all' as const, label: 'Consolidado' }, ...locations.map((l) => ({ id: l.id, label: locName(l) }))]).map((opt) => {
                const active = scope === opt.id;
                return (
                  <Pressable
                    key={String(opt.id)}
                    onPress={() => changeScope(opt.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => ({
                      backgroundColor: active ? palette.dark.text : palette.dark.surface,
                      borderWidth: 1,
                      borderColor: active ? palette.dark.text : palette.dark.border,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      borderRadius: 999,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <Text style={{ color: active ? '#FFFFFF' : palette.dark.text, fontSize: 13, fontWeight: '600' }}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Selector de mes */}
        <Card variant="default">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Pressable onPress={goPrev} hitSlop={12} accessibilityRole="button" accessibilityLabel="Mes anterior">
              <Text style={{ color: palette.dark.primary, fontSize: 24, fontWeight: '700' }}>‹</Text>
            </Pressable>
            <Text style={{ color: palette.dark.text, fontSize: 16, fontWeight: '700', textTransform: 'capitalize' }}>
              {monthLabel(period)}
            </Text>
            <Pressable onPress={goNext} hitSlop={12} accessibilityRole="button" accessibilityLabel="Mes siguiente">
              <Text style={{ color: palette.dark.primary, fontSize: 24, fontWeight: '700' }}>›</Text>
            </Pressable>
          </View>
        </Card>

        <Card variant="default">
          <View style={{ gap: 16 }}>
            <Input
              label="Meta de ventas (DOP)"
              keyboardType="numeric"
              placeholder="Ej. 500000"
              value={sales}
              onChangeText={setSales}
            />
            <Input
              label="Presupuesto de gastos (DOP)"
              keyboardType="numeric"
              placeholder="Ej. 200000"
              value={expense}
              onChangeText={setExpense}
            />
          </View>
        </Card>

        <Text style={{ color: palette.dark.textMuted, fontSize: 11, lineHeight: 16 }}>
          Las metas se guardan en este dispositivo{multi ? ' por sucursal' : ''}. La sincronización entre
          dispositivos llegará cuando el servidor las almacene.
        </Text>

        <Button onPress={handleSave}>Guardar metas</Button>
      </ScrollView>
    </SafeAreaView>
  );
}
