import { Stack } from "expo-router";
import { useColorScheme } from "@byarcadia-app/aether";

export default function CreateTripLayout() {
  const { isDarkTheme } = useColorScheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
        contentStyle: { backgroundColor: isDarkTheme ? "#0A0A0A" : "#F5F5F5" },
      }}
    />
  );
}
