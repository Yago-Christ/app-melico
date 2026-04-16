import { Tabs } from 'expo-router'
import { Text } from 'react-native'

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarStyle: { backgroundColor: '#0F2D14', borderTopColor: '#1a3d1f' },
      tabBarActiveTintColor: '#F59E0B',
      tabBarInactiveTintColor: '#4a6b50',
    }}>
      <Tabs.Screen name="feed" options={{ tabBarLabel: 'Feed', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🏠</Text> }} />
      <Tabs.Screen name="explore" options={{ tabBarLabel: 'Explorar', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>🔍</Text> }} />
      <Tabs.Screen name="messages" options={{ tabBarLabel: 'Mensagens', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>💬</Text> }} />
      <Tabs.Screen name="profile" options={{ tabBarLabel: 'Perfil', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 18 }}>👤</Text> }} />
    </Tabs>
  )
}
