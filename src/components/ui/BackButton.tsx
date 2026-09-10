import React from 'react';
import { Pressable } from 'react-native';
import { palette } from '@theme/colors';
import { IconChevronLeft } from './icons';

import { radius } from '@theme/spacing';

interface Props {
  onPress: () => void;
  label?: string;
}

/** Botón "atrás" estándar de las pantallas internas: cuadrado suave + chevron SVG. */
export const BackButton: React.FC<Props> = ({ onPress, label = 'Atrás' }) => (
  <Pressable
    onPress={onPress}
    hitSlop={6}
    accessibilityRole="button"
    accessibilityLabel={label}
    style={({ pressed }) => ({
      width: 44,
      height: 44,
      borderRadius: radius.sm,
      backgroundColor: palette.dark.soft,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: pressed ? 0.7 : 1,
    })}
  >
    <IconChevronLeft color={palette.dark.text} size={20} strokeWidth={2.2} />
  </Pressable>
);
