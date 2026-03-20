import { Stack } from "expo-router";
import { useColorScheme } from "@byarcadia-app/aether";

export default function TripsLayout() {
  const { isDarkTheme } = useColorScheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: isDarkTheme ? "#0A0A0A" : "#F5F5F5" },
      }}
    />
  );
}
