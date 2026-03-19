import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { SCREEN_GRADIENT } from "@/lib/theme";

type ScreenGradientProps = {
  variant?: "warm" | "amber" | "coral";
  /** Custom gradient color stops — overrides `variant` */
  colors?: readonly [string, string, string];
};

/**
 * Renders two crossing, very-low-opacity LinearGradients that produce a
 * subtle ambient glow behind screen content.  Absolutely positioned so it
 * doesn't affect layout.
 */
export function ScreenGradient({
  variant = "warm",
  colors,
}: ScreenGradientProps) {
  const primary = colors
    ? ([...colors] as [string, string, string])
    : ([...SCREEN_GRADIENT[variant]] as [string, string, string]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Main top-to-center glow */}
      <LinearGradient
        colors={primary}
        locations={[0, 0.45, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 0.55 }}
        style={StyleSheet.absoluteFill}
      />
      {/* Secondary diagonal accent */}
      <LinearGradient
        colors={[primary[0], "transparent"]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 0.6 }}
        style={[StyleSheet.absoluteFill, { opacity: 0.7 }]}
      />
    </View>
  );
}
