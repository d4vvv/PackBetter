import { ActivityIndicator } from "react-native";
import { HStack, Text } from "@byarcadia-app/aether";

type LoadingStateProps = {
  label?: string;
};

export function LoadingState({ label = "Loading..." }: LoadingStateProps) {
  return (
    <HStack className="mt-4 items-center gap-3 rounded-2xl bg-surface-secondary p-4">
      <ActivityIndicator />
      <Text variant="subhead" color="muted">
        {label}
      </Text>
    </HStack>
  );
}
