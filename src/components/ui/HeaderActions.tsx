import React from 'react';
import { View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SearchButton } from './SearchButton';
import { IconBot, IconSettings } from './icons';
import { palette } from '@theme/colors';

export function HeaderActions({ search = false }: { search?: boolean }) {
  const router = useRouter();
  return (
    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      {search ? <SearchButton /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir Comandi, asistente del negocio"
        onPress={() => router.navigate('/(tabs)/comandi')}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.dark.primaryDim,
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <IconBot size={21} color={palette.dark.brandDeep} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir ajustes de la cuenta"
        onPress={() => router.navigate('/(tabs)/settings')}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: palette.dark.soft,
          opacity: pressed ? 0.65 : 1,
        })}
      >
        <IconSettings size={21} color={palette.dark.textDim} />
      </Pressable>
    </View>
  );
}
