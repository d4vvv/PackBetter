import { SafeAreaView } from "react-native-safe-area-context";
import { View } from "react-native";
import { Heading } from "@byarcadia-app/aether";

import { EmptyState } from "@/components/feedback/empty-state";

export default function ProfileScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-2">
        <Heading variant={1}>Profile</Heading>
        <EmptyState title="Coming soon" description="Profile and settings will be available here." />
      </View>
    </SafeAreaView>
  );
}
