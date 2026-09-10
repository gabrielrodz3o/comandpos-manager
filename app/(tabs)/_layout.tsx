import { Redirect, Tabs } from 'expo-router';
import { View } from 'react-native';
import { palette } from '@theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconBolt, IconGrid, IconTrend, IconBox, type IconProps } from '@components/ui';

import { useAuthStore } from '@store/useAuthStore';
import { LoadingState } from '@components/ui';
import { OfflineBanner } from '@components/ui/DataNotice';
import { radius } from '@theme/spacing';

// Iconos SVG del set de la app (icons.tsx) en vez de emoji: mismo trazo en iOS y
// Android y respetan el tint activo/inactivo del tab bar.
const TabIcon = ({
  icon: Icon,
  color,
  focused,
}: {
  icon: (p: IconProps) => React.JSX.Element;
  color: string;
  focused: boolean;
}) => (
  <View
    style={{
      width: 40,
      height: 34,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: focused ? palette.dark.primaryDim : 'transparent',
    }}
  >
    <Icon color={color} size={21} strokeWidth={focused ? 2.2 : 1.8} />
  </View>
);

export default function TabsLayout() {
  // Antes: height 84 / paddingBottom 24 fijos → sobraba en iPhone SE/Android con
  // botones y faltaba con gestos. Ahora sigue al inset real del dispositivo.
  const insets = useSafeAreaInsets();
  const { token, hydrated } = useAuthStore();
  const bottom = Math.max(insets.bottom - 8, 10);
  if (!hydrated) return <LoadingState label="Restaurando sesión…" />;
  if (!token) return <Redirect href="/(auth)/login" />;
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: palette.dark.primary,
          tabBarInactiveTintColor: palette.dark.textMuted,
          tabBarStyle: {
            backgroundColor: palette.dark.surface,
            borderTopColor: palette.dark.border,
            borderTopWidth: 1,
            height: 60 + bottom,
            paddingTop: 6,
            paddingBottom: bottom,
            shadowOpacity: 0,
            elevation: 0,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
            letterSpacing: -0.1,
          },
        }}
      >
        <Tabs.Screen
          name="today"
          options={{
            title: 'Hoy',
            tabBarIcon: ({ color, focused }) => <TabIcon icon={IconBolt} color={color} focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'Resumen',
            tabBarIcon: ({ color, focused }) => <TabIcon icon={IconGrid} color={color} focused={focused} />,
          }}
        />
        <Tabs.Screen
          name="reports"
          options={{
            title: 'Reportes',
            tabBarIcon: ({ color, focused }) => <TabIcon icon={IconTrend} color={color} focused={focused} />,
          }}
        />
        <Tabs.Screen name="comandi" options={{ href: null, title: 'Comandi' }} />
        <Tabs.Screen
          name="operations"
          options={{
            title: 'Operación',
            tabBarIcon: ({ color, focused }) => <TabIcon icon={IconBox} color={color} focused={focused} />,
          }}
        />
        <Tabs.Screen name="settings" options={{ href: null, title: 'Ajustes' }} />
      </Tabs>
      <OfflineBanner />
    </View>
  );
}
