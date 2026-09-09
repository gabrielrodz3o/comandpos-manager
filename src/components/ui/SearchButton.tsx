import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { palette } from '@theme/colors';
import { GlobalSearch } from '@components/search/GlobalSearch';
import { IconSearch } from './icons';

import { radius } from '@theme/spacing';

export const SearchButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Buscar"
        style={({ pressed }) => ({
          width: 38,
          height: 38,
          borderRadius: radius.sm,
          backgroundColor: palette.dark.soft,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <IconSearch color={palette.dark.text} size={18} strokeWidth={2} />
      </Pressable>
      <GlobalSearch visible={open} onClose={() => setOpen(false)} />
    </>
  );
};
