import { SafeAreaView } from "react-native-safe-area-context";
import { View } from "react-native";
import { Heading } from "@byarcadia-app/aether";

import { EmptyState } from "@/components/feedback/empty-state";

export default function ChatsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="px-5 pt-2">
        <Heading variant={1}>Chats</Heading>
        <EmptyState title="Coming soon" description="Trip collaboration chat will appear here." />
      </View>
    </SafeAreaView>
  );
}
