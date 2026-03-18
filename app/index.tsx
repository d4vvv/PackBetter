import { Redirect } from "expo-router";

import { useSession } from "@/providers/session-provider";

export default function IndexScreen() {
  const { session } = useSession();

  if (session) {
    return <Redirect href="/(app)/trips" />;
  }

  return <Redirect href="/(auth)/login" />;
}
