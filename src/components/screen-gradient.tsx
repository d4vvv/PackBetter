import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useColorScheme } from "@byarcadia-app/aether";

import { SCREEN_GRADIENT } from "@/lib/theme";

type ScreenGradientProps = {
  variant?: "warm" | "amber" | "coral";
  colors?: readonly [string, string, string];
};

export function ScreenGradient({
  variant = "warm",
  colors,
}: ScreenGradientProps) {
  const { isDarkTheme } = useColorScheme();
  const palette = isDarkTheme ? SCREEN_GRADIENT.dark : SCREEN_GRADIENT.light;

  const primary = colors
    ? ([...colors] as [string, string, string])
    : ([...palette[variant]] as [string, string, string]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={primary}
        locations={[0, 0.45, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 0.55 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[primary[0], "transparent"]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={[StyleSheet.absoluteFill, { opacity: 0.7 }]}
      />
    </View>
  );
}
