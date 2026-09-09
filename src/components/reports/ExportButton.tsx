import React, { useState } from 'react';
import { Pressable, Text, ActivityIndicator, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { palette } from '@theme/colors';
import { IconInvoice } from '@components/ui/icons';
import { exportAndSharePdf, type PdfSection } from '@utils/exportPdf';
import { exportAndShareCsv } from '@utils/exportCsv';

import { radius } from '@theme/spacing';

interface Props {
  title: string;
  subtitle?: string;
  businessName?: string;
  locationName?: string;
  dateRange?: string;
  sections: PdfSection[];
}

type Format = 'pdf' | 'csv';

export const ExportButton: React.FC<Props> = (props) => {
  const [loading, setLoading] = useState<Format | null>(null);

  const run = async (fmt: Format) => {
    if (loading) return;
    setLoading(fmt);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (fmt === 'pdf') await exportAndSharePdf(props);
      else await exportAndShareCsv(props);
    } catch (e) {
      Alert.alert('Error', fmt === 'pdf' ? 'No se pudo generar el PDF.' : 'No se pudo generar el CSV.');
    } finally {
      setLoading(null);
    }
  };

  // PDF para compartir/imprimir; CSV para que contabilidad lo cruce en Excel.
  const pick = () => {
    if (loading) return;
    Alert.alert('Exportar reporte', '¿En qué formato?', [
      { text: 'PDF', onPress: () => run('pdf') },
      { text: 'CSV (Excel)', onPress: () => run('csv') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <Pressable
      onPress={pick}
      disabled={!!loading}
      accessibilityRole="button"
      accessibilityLabel="Exportar reporte"
      accessibilityHint="Elige PDF o CSV para compartir"
      accessibilityState={{ disabled: !!loading, busy: !!loading }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: radius.full,
        backgroundColor: pressed ? palette.dark.soft : palette.dark.surface,
        borderWidth: 1,
        borderColor: palette.dark.border,
        opacity: loading ? 0.6 : 1,
      })}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.dark.text} />
      ) : (
        <IconInvoice color={palette.dark.text} size={14} />
      )}
      <Text style={{ color: palette.dark.text, fontSize: 11, fontWeight: '700' }}>
        {loading ? `Generando ${loading.toUpperCase()}…` : 'Exportar'}
      </Text>
    </Pressable>
  );
};
