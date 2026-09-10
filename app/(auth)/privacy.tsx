import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { palette } from '@theme/colors';

import { BackButton } from '@components/ui';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <View style={{ marginBottom: 20 }}>
    <Text
      style={{
        color: palette.dark.text,
        fontSize: 15,
        fontWeight: '700',
        letterSpacing: -0.3,
        marginBottom: 6,
      }}
    >
      {title}
    </Text>
    <Text style={{ color: palette.dark.textDim, fontSize: 13, lineHeight: 20 }}>{children}</Text>
  </View>
);

export default function PrivacyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.dark.bg }} edges={['top']}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 12,
          gap: 12,
        }}
      >
        <BackButton onPress={() => router.back()} />
        <Text style={{ color: palette.dark.text, fontSize: 22, fontWeight: '700', letterSpacing: -0.6 }}>
          Privacidad
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Text style={{ color: palette.dark.textMuted, fontSize: 11, fontWeight: '600', marginBottom: 16 }}>
          Última actualización: {new Date().toLocaleDateString('es-DO')}
        </Text>

        <Section title="1. Información que recopilamos">
          Recopilamos información de autenticación (email, nombre, foto) cuando inicias sesión, y
          datos operativos de tu negocio (ventas, empleados, inventario, finanzas) necesarios para
          mostrar los reportes solicitados.
        </Section>

        <Section title="2. Cómo usamos tu información">
          Usamos tu información exclusivamente para: (1) autenticar tu acceso, (2) mostrar los
          datos de tu negocio en la aplicación móvil, (3) enviar notificaciones push relevantes
          que tú hayas habilitado, y (4) mejorar la experiencia de la aplicación.
        </Section>

        <Section title="3. Almacenamiento local">
          El token de autenticación se guarda en el almacenamiento seguro del dispositivo.
          Los últimos reportes se conservan hasta 24 horas en una caché separada por servidor,
          usuario y sesión. Al cerrar sesión se eliminan la credencial, la caché de reportes y
          los datos del widget. Las preferencias de la aplicación se conservan en el dispositivo.
        </Section>

        <Section title="4. Compartir con terceros">
          No vendemos ni compartimos tu información personal con terceros. Los datos transitan
          entre tu dispositivo y el servidor de tu empresa de forma cifrada (HTTPS/TLS).
        </Section>

        <Section title="5. Análisis de errores">
          Si está habilitado, usamos Sentry para registrar errores técnicos de forma anónima. No
          se registran datos financieros ni personales identificables.
        </Section>

        <Section title="6. Notificaciones push">
          Si habilitas notificaciones, tu dispositivo recibe un token único de Expo. Este token se
          guarda en el servidor de tu empresa exclusivamente para enviarte alertas operativas.
        </Section>

        <Section title="7. Tus derechos">
          Puedes desactivar notificaciones, cerrar sesión (lo cual elimina todos los datos locales)
          o solicitar la eliminación de tu cuenta contactando al administrador de tu empresa.
        </Section>

        <Section title="8. Contacto">
          Para preguntas sobre privacidad: soporte@comandpos.com
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}
