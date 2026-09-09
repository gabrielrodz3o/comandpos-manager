import React from 'react';
import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { palette, shadow } from '@theme/colors';

import { type IconComponent, IconMoney } from '@components/ui';

import { radius } from '@theme/spacing';

interface KpiCardProps {
  label: string;
  value: string;
  /** Icono SVG del set: componente (`icon={IconMoney}`) o elemento ya configurado. */
  icon?: React.ReactNode | IconComponent;
  delta?: number;
  /** Si es true, un delta positivo es malo (ej. gastos): se pinta en rojo. */
  invertDelta?: boolean;
  hint?: string;
  accent?: string;
  variant?: 'default' | 'hero';
}

const isHeroVariant = (v: KpiCardProps['variant']) => v === 'hero';

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  icon,
  delta,
  invertDelta,
  hint,
  accent,
  variant = 'default',
}) => {
  const c = palette.dark;
  const iconEl = typeof icon === 'function' ? React.createElement(icon, { color: isHeroVariant(variant) ? '#FFFFFF' : c.primary, size: 16 }) : icon;
  const isHero = variant === 'hero';
  const showDelta = typeof delta === 'number' && Number.isFinite(delta);
  const positive = (delta ?? 0) >= 0;
  // Dirección "buena": normalmente subir es bueno; con invertDelta, bajar es bueno.
  const good = invertDelta ? (delta ?? 0) <= 0 : positive;

  const heroGradient: [string, string] = [accent ?? '#0A0A0B', '#1F1F23'];

  if (isHero) {
    return (
      <LinearGradient
        colors={heroGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 22,
          padding: 22,
          minHeight: 138,
          ...shadow.lg,
        }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text
            style={{
              color: 'rgba(255,255,255,0.72)',
              fontSize: 11,
              fontWeight: '600',
              letterSpacing: 1.4,
              textTransform: 'uppercase',
            }}
          >
            {label}
          </Text>
          {iconEl ? (
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: radius.sm,
                backgroundColor: 'rgba(255,255,255,0.14)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {iconEl}
            </View>
          ) : null}
        </View>

        <Text
          style={{
            color: '#FFFFFF',
            fontSize: 32,
            fontWeight: '800',
            letterSpacing: -1,
            marginTop: 10,
          }}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 }}>
          {showDelta ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: 'rgba(255,255,255,0.14)',
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: radius.full,
                gap: 3,
              }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                {positive ? '↑' : '↓'} {Math.abs(delta!).toFixed(1)}%
              </Text>
            </View>
          ) : null}
          {hint ? (
            <Text
              style={{ color: 'rgba(255,255,255,0.72)', fontSize: 11.5, fontWeight: '500', flex: 1 }}
              numberOfLines={1}
            >
              {hint}
            </Text>
          ) : null}
        </View>
      </LinearGradient>
    );
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.surface,
        borderRadius: radius.lg,
        padding: 16,
        borderWidth: 1,
        borderColor: c.border,
        minHeight: 110,
        ...shadow.sm,
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text
          style={{
            color: c.textDim,
            fontSize: 11,
            fontWeight: '600',
            letterSpacing: 1.2,
            textTransform: 'uppercase',
          }}
          numberOfLines={1}
        >
          {label}
        </Text>
        {iconEl ? (
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: radius.sm,
              backgroundColor: c.primaryDim,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {iconEl}
          </View>
        ) : null}
      </View>

      <Text
        style={{
          color: c.text,
          fontSize: 20,
          fontWeight: '700',
          letterSpacing: -0.5,
          marginTop: 8,
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 6 }}>
        {showDelta ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: good ? '#ECFDF5' : '#FEF2F2',
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: radius.xs,
            }}
          >
            <Text
              style={{
                color: good ? c.success : c.danger,
                fontSize: 11,
                fontWeight: '700',
              }}
            >
              {positive ? '↑' : '↓'} {Math.abs(delta!).toFixed(1)}%
            </Text>
          </View>
        ) : null}
        {hint ? (
          <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '500', flex: 1 }} numberOfLines={1}>
            {hint}
          </Text>
        ) : null}
      </View>
    </View>
  );
};
