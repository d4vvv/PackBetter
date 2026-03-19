import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Button,
  Caption,
  ErrorView,
  Heading,
  Text,
  TextField,
  TextFieldInput,
  TextFieldLabel,
  VStack,
} from "@byarcadia-app/aether";

import { ScreenGradient } from "@/components/screen-gradient";
import { supabase } from "@/lib/supabase";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignIn() {
    setErrorMessage(null);
    setIsSubmitting(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMessage(error.message);
    }

    setIsSubmitting(false);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="warm" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="flex-grow px-5 pb-8 pt-4"
        >
          {/* Hero */}
          <VStack className="items-center py-10 gap-3">
            <View className="h-20 w-20 items-center justify-center rounded-2xl bg-primary/15">
              <Text className="text-4xl">🧳</Text>
            </View>
            <Heading variant={1} className="text-center">
              Smart Packing
            </Heading>
            <Caption color="muted" className="text-center">
              Structure chaos. Focus on what matters.
            </Caption>
          </VStack>

          <VStack className="gap-4">
            <TextField>
              <TextFieldLabel>Email</TextFieldLabel>
              <TextFieldInput
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="you@example.com"
                value={email}
              />
            </TextField>

            <TextField>
              <TextFieldLabel>Password</TextFieldLabel>
              <TextFieldInput
                onChangeText={setPassword}
                placeholder="Your password"
                secureTextEntry
                value={password}
              />
            </TextField>

            <ErrorView isInvalid={!!errorMessage}>
              {errorMessage}
            </ErrorView>

            <View className="mt-2 overflow-hidden rounded-xl">
              <LinearGradient
                colors={["#F2994A", "#EB5757"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ borderRadius: 12, opacity: isSubmitting || !email.trim() || !password ? 0.5 : 1 }}
              >
                <Button
                  variant="ghost"
                  disabled={isSubmitting || !email.trim() || !password}
                  isLoading={isSubmitting}
                  onPress={handleSignIn}
                  haptics="light"
                  className="w-full"
                >
                  <Text weight="bold" className="text-white">
                    Get Started
                  </Text>
                </Button>
              </LinearGradient>
            </View>
          </VStack>

          <View className="mt-8 flex-row items-center justify-center">
            <Text variant="subhead" color="muted">
              First time here?{" "}
            </Text>
            <Link href="/(auth)/signup">
              <Text variant="subhead" color="primary" weight="semibold">
                Create an account
              </Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
