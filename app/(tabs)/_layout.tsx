import { Tabs } from 'expo-router';
import { TabBar } from '../../src/components/nav/TabBar';

// Four tabs (Forecast · Tonight · Map · Interests) with ClearNight's own tab
// bar, which also carries the night vision toggle.
export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Forecast' }} />
      <Tabs.Screen name="tonight" options={{ title: 'Tonight' }} />
      <Tabs.Screen name="map" options={{ title: 'Map' }} />
      <Tabs.Screen name="interests" options={{ title: 'Interests' }} />
    </Tabs>
  );
}
