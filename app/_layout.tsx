import { useEffect } from "react";
import { ActivityIndicator, Appearance, LogBox, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { AetherProvider, useInterFonts } from "@byarcadia-app/aether";

import {
  configureReanimatedLogger,
  ReanimatedLogLevel,
} from "react-native-reanimated";

import { COLORS } from "@/lib/theme";
import { useSession, SessionProvider } from "@/providers/session-provider";

import "../global.css";

LogBox.ignoreLogs(["[Reanimated]"]);

Appearance.setColorScheme("dark");

configureReanimatedLogger({
  level: ReanimatedLogLevel.error,
  strict: false,
});

function RootNavigation() {
  const { session, isLoading } = useSession();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!session && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (session && inAuthGroup) {
      router.replace("/(app)/trips");
    }
  }, [isLoading, router, segments, session]);

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#0A0A0A" },
      }}
    />
  );
}

export default function RootLayout() {
  const { fontsLoaded, fontError } = useInterFonts();

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AetherProvider
      colorPalette={{
        light: {
          primary: COLORS.primaryAmber,
          secondary: COLORS.secondaryCoral,
        },
        dark: {
          primary: COLORS.primaryAmberDark,
          secondary: COLORS.secondaryCoralDark,
        },
      }}
    >
      <SessionProvider>
        <RootNavigation />
      </SessionProvider>
    </AetherProvider>
  );
}
