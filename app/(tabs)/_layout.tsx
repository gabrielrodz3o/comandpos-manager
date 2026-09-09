import { Tabs } from 'expo-router';
import { View, Image } from 'react-native';
import { palette } from '@theme/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconBolt, IconGrid, IconTrend, IconBox, IconSettings, type IconProps } from '@components/ui';

import { radius } from '@theme/spacing';

const ComandiTabIcon = ({ focused }: { focused: boolean }) => (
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
    <Image source={require('../../assets/comandi.png')} style={{ width: 26, height: 26, borderRadius: 7 }} resizeMode="contain" />
  </View>
);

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
  const bottom = Math.max(insets.bottom - 8, 10);
  return (
    <Tabs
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
          fontSize: 11,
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
          title: 'Dashboard',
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
      <Tabs.Screen
        name="comandi"
        options={{
          title: 'Comandi',
          tabBarIcon: ({ focused }) => <ComandiTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="operations"
        options={{
          title: 'Operación',
          tabBarIcon: ({ color, focused }) => <TabIcon icon={IconBox} color={color} focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Ajustes',
          tabBarIcon: ({ color, focused }) => <TabIcon icon={IconSettings} color={color} focused={focused} />,
        }}
      />
    </Tabs>
  );
}
