import React from 'react';
import { ScrollView, Pressable, Text } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useFiltersStore } from '@store/useFiltersStore';
import { datePresets } from '@utils/dates';
import { palette } from '@theme/colors';
import { IconCalendar } from '@components/ui/icons';

import { radius } from '@theme/spacing';

interface PresetChipsProps {
  onChange?: () => void;
  /** Si se pasa, agrega al final un chip de calendario para el rango personalizado. */
  onCustomPress?: () => void;
  customActive?: boolean;
}

export const PresetChips: React.FC<PresetChipsProps> = ({ onChange, onCustomPress, customActive }) => {
  const active = useFiltersStore((s) => s.activePresetDays);
  const apply = useFiltersStore((s) => s.applyPreset);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
    >
      {datePresets.map((p) => {
        const isActive = active === p.days;
        return (
          <Pressable
            key={p.key}
            accessibilityRole="button"
            accessibilityLabel={`Período: ${p.label}`}
            accessibilityState={{ selected: isActive }}
            onPress={() => {
              Haptics.selectionAsync();
              apply(p.days);
              onChange?.();
            }}
            style={({ pressed }) => ({
              backgroundColor: isActive ? palette.dark.text : palette.dark.surface,
              borderWidth: 1,
              borderColor: isActive ? palette.dark.text : palette.dark.border,
              paddingVertical: 8,
              paddingHorizontal: 16,
              borderRadius: radius.full,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Text
              style={{
                color: isActive ? '#FFFFFF' : palette.dark.text,
                fontSize: 13,
                fontWeight: '600',
                letterSpacing: -0.1,
              }}
            >
              {p.label}
            </Text>
          </Pressable>
        );
      })}
      {onCustomPress ? (
        <Pressable
          onPress={() => {
            Haptics.selectionAsync();
            onCustomPress();
          }}
          accessibilityRole="button"
          accessibilityLabel="Rango personalizado"
          accessibilityState={{ selected: !!customActive }}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            backgroundColor: customActive ? palette.dark.text : palette.dark.surface,
            borderWidth: 1,
            borderColor: customActive ? palette.dark.text : palette.dark.border,
            paddingVertical: 8,
            paddingHorizontal: 14,
            borderRadius: radius.full,
            opacity: pressed ? 0.85 : 1,
          })}
        >
          <IconCalendar color={customActive ? '#FFFFFF' : palette.dark.text} size={15} strokeWidth={2} />
          <Text style={{ color: customActive ? '#FFFFFF' : palette.dark.text, fontSize: 13, fontWeight: '600' }}>
            Rango
          </Text>
        </Pressable>
      ) : null}
    </ScrollView>
  );
};
