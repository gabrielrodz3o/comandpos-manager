import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, Modal, ScrollView } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useBusinessStore } from '@store/useBusinessStore';
import { palette, shadow } from '@theme/colors';
import { IconCheck, IconLayers, IconPin, IconStore } from '@components/ui';
import { locName } from '@utils/format';
import { filterActiveLocations } from '@/types/business';
import { radius } from '@theme/spacing';

interface Props {
  /** Se dispara tras cambiar el ámbito (sucursal o consolidado). */
  onChange?: () => void;
}

/**
 * Chip compacto de ámbito para headers (tab Hoy): alterna entre consolidado
 * (todas las sucursales) y una sucursal concreta. Se oculta si la BU activa
 * tiene menos de dos sucursales: sin alternativa no hay nada que elegir.
 */
export const LocationScopeChip: React.FC<Props> = ({ onChange }) => {
  const activeBu = useBusinessStore((s) => s.activeBusinessUnit);
  const selectedId = useBusinessStore((s) => s.selectedLocationId);
  const setSelected = useBusinessStore((s) => s.setSelectedLocation);
  const [open, setOpen] = useState(false);

  const available = useMemo(
    () => filterActiveLocations(activeBu?.locations ?? []),
    [activeBu],
  );

  if (available.length < 2) return null;

  const selectedLoc = selectedId ? available.find((l) => l.id === selectedId) ?? null : null;
  const label = selectedLoc ? locName(selectedLoc) : 'Consolidado';
  const isScoped = !!selectedLoc;

  const pick = (id: number | null) => {
    Haptics.selectionAsync();
    setSelected(id);
    setOpen(false);
    onChange?.();
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cambiar sucursal. Mostrando ${label}`}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          flexShrink: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          minHeight: 44,
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderRadius: radius.full,
          borderWidth: 1,
          backgroundColor: isScoped ? palette.dark.text : palette.dark.surface,
          borderColor: isScoped ? palette.dark.text : palette.dark.border,
          opacity: pressed ? 0.85 : 1,
          ...shadow.sm,
        })}
      >
        {isScoped ? (
          <IconPin color="#FFFFFF" size={14} strokeWidth={2.2} />
        ) : (
          <IconLayers color={palette.dark.text} size={14} strokeWidth={2.2} />
        )}
        <Text
          numberOfLines={1}
          style={{
            flexShrink: 1,
            color: isScoped ? '#FFFFFF' : palette.dark.text,
            fontSize: 12,
            fontWeight: '700',
          }}
        >
          {label}
        </Text>
        <Text style={{ color: isScoped ? '#FFFFFF' : palette.dark.textDim, fontSize: 10 }}>▼</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: palette.dark.overlay, justifyContent: 'flex-end' }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: palette.dark.surface,
              borderTopLeftRadius: radius.xl,
              borderTopRightRadius: radius.xl,
              paddingTop: 14,
              paddingBottom: 36,
              maxHeight: '75%',
            }}
          >
            <View
              style={{
                width: 40,
                height: 5,
                borderRadius: 3,
                backgroundColor: palette.dark.borderHi,
                alignSelf: 'center',
                marginBottom: 16,
              }}
            />
            <Text
              style={{
                color: palette.dark.text,
                fontSize: 18,
                fontWeight: '800',
                paddingHorizontal: 22,
                letterSpacing: -0.4,
              }}
            >
              Ver ventas de
            </Text>
            <Text
              style={{
                color: palette.dark.textMuted,
                fontSize: 12,
                paddingHorizontal: 22,
                marginTop: 2,
                marginBottom: 14,
              }}
            >
              El detalle de cajas requiere una sucursal concreta.
            </Text>

            <ScrollView contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 12 }}>
              <ScopeRow
                title="Consolidado"
                subtitle={`Todas las sucursales (${available.length})`}
                selected={selectedId == null}
                onPress={() => pick(null)}
                icon={<IconLayers color={palette.dark.textDim} size={18} />}
              />
              {available.map((loc) => (
                <ScopeRow
                  key={loc.id}
                  title={locName(loc)}
                  subtitle={loc.code ?? undefined}
                  selected={selectedId === loc.id}
                  onPress={() => pick(loc.id)}
                  icon={<IconStore color={palette.dark.textDim} size={18} />}
                />
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const ScopeRow: React.FC<{
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  icon: React.ReactNode;
}> = ({ title, subtitle, selected, onPress, icon }) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected }}
    onPress={onPress}
    style={({ pressed }) => ({
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: radius.md,
      backgroundColor: selected
        ? palette.dark.primaryDim
        : pressed
        ? palette.dark.soft
        : 'transparent',
      borderWidth: 1,
      borderColor: selected ? palette.dark.primary : 'transparent',
      marginBottom: 6,
    })}
  >
    <View
      style={{
        width: 38,
        height: 38,
        borderRadius: radius.sm,
        backgroundColor: palette.dark.surface,
        borderWidth: 1,
        borderColor: palette.dark.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon}
    </View>
    <View style={{ flex: 1 }}>
      <Text style={{ color: palette.dark.text, fontSize: 14, fontWeight: '600', letterSpacing: -0.2 }}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ color: palette.dark.textMuted, fontSize: 11, marginTop: 2 }}>{subtitle}</Text>
      ) : null}
    </View>
    {selected ? <IconCheck color={palette.dark.primary} size={20} strokeWidth={2.6} /> : null}
  </Pressable>
);
