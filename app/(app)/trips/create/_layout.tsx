import { Stack } from "expo-router";

export default function CreateTripLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        gestureEnabled: true,
        contentStyle: { backgroundColor: "#0A0A0A" },
      }}
    />
  );
}
