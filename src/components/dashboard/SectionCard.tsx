import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Card, IconChevronRight, type IconComponent, IconTrend } from '@components/ui';
import { palette } from '@theme/colors';

import { radius } from '@theme/spacing';

interface Props {
  title: string;
  subtitle?: string;
  /** Icono SVG del set: un componente (`icon={IconTrend}`) o un elemento ya configurado. */
  icon?: React.ReactNode | IconComponent;
  /** Si se pasa, el encabezado es tocable y muestra "Ver ›" para ir al detalle. */
  onPress?: () => void;
  children: React.ReactNode;
}

export const SectionCard: React.FC<Props> = ({ title, subtitle, icon, onPress, children }) => (
  <Card variant="default">
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
        gap: 10,
        opacity: pressed && onPress ? 0.6 : 1,
      })}
    >
      {icon ? (
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: radius.sm,
            backgroundColor: palette.dark.primaryDim,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {typeof icon === 'function' ? React.createElement(icon, { color: palette.dark.primary, size: 18 }) : icon}
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={{ color: palette.dark.text, fontSize: 15, fontWeight: '700', letterSpacing: -0.3 }}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ color: palette.dark.textDim, fontSize: 11, fontWeight: '500', marginTop: 1 }}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {onPress ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ color: palette.dark.primary, fontSize: 12, fontWeight: '700' }}>Ver</Text>
          <IconChevronRight color={palette.dark.primary} size={14} strokeWidth={2.4} />
        </View>
      ) : null}
    </Pressable>
    {children}
  </Card>
);
