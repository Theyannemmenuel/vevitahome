import { Tabs } from 'expo-router';
import { Colors } from '../../constants/Colors';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarStyle: { backgroundColor: Colors.white, borderTopColor: Colors.border },
        headerStyle: { backgroundColor: Colors.white },
        headerTintColor: Colors.text,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Annonces', tabBarLabel: 'Annonces' }} />
      <Tabs.Screen name="candidatures" options={{ title: 'Candidatures', tabBarLabel: 'Candidatures' }} />
      <Tabs.Screen name="profil" options={{ title: 'Mon profil', tabBarLabel: 'Profil' }} />
    </Tabs>
  );
}
