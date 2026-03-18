import { SafeAreaView } from "react-native-safe-area-context";
import { View } from "react-native";
import { Heading } from "@byarcadia-app/aether";

import { EmptyState } from "@/components/feedback/empty-state";

export default function CostsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-2">
        <Heading variant={1}>Costs</Heading>
        <EmptyState title="Coming soon" description="Budget and spend tracking will appear here." />
      </View>
    </SafeAreaView>
  );
}
