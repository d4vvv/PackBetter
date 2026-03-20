import { ActivityIndicator, Pressable } from "react-native";
import { Text } from "@byarcadia-app/aether";
import * as Haptics from "expo-haptics";

type PrimaryButtonProps = {
  children: string;
  onPress: () => void;
  disabled?: boolean;
  isLoading?: boolean;
};

export function PrimaryButton({
  children,
  onPress,
  disabled = false,
  isLoading = false,
}: PrimaryButtonProps) {
  const isDisabled = disabled || isLoading;

  function handlePress() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      className="items-center rounded-full py-4"
      style={{
        backgroundColor: isDisabled ? "rgba(240,140,40,0.35)" : "#F08C28",
      }}
    >
      {isLoading ? (
        <ActivityIndicator color="#1a1a1a" />
      ) : (
        <Text weight="bold" className="text-base" style={{ color: "#1a1a1a" }}>
          {children}
        </Text>
      )}
    </Pressable>
  );
}
