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

export default function SignUpScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignUp() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsSubmitting(true);

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      setErrorMessage(error.message);
      setIsSubmitting(false);
      return;
    }

    setSuccessMessage(
      "You're in! Check your inbox if email confirmation is enabled."
    );
    setIsSubmitting(false);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="coral" />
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
            <View className="h-20 w-20 items-center justify-center rounded-2xl bg-secondary/15">
              <Text className="text-4xl">🌍</Text>
            </View>
            <Heading variant={1} className="text-center">
              Join the adventure
            </Heading>
            <Caption color="muted" className="text-center">
              Pack smarter, travel lighter.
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
                placeholder="At least 6 characters"
                secureTextEntry
                value={password}
              />
            </TextField>

            <ErrorView isInvalid={!!errorMessage}>
              {errorMessage}
            </ErrorView>

            {successMessage ? (
              <Text variant="subhead" color="success">
                {successMessage}
              </Text>
            ) : null}

            <View className="mt-2 overflow-hidden rounded-xl">
              <LinearGradient
                colors={["#E08DAC", "#EB5757"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={{ borderRadius: 12, opacity: isSubmitting || !email.trim() || password.length < 6 ? 0.5 : 1 }}
              >
                <Button
                  variant="ghost"
                  disabled={isSubmitting || !email.trim() || password.length < 6}
                  isLoading={isSubmitting}
                  onPress={handleSignUp}
                  haptics="light"
                  className="w-full"
                >
                  <Text weight="bold" className="text-white">
                    Create Account
                  </Text>
                </Button>
              </LinearGradient>
            </View>
          </VStack>

          <View className="mt-8 flex-row items-center justify-center">
            <Text variant="subhead" color="muted">
              Already have an account?{" "}
            </Text>
            <Link href="/(auth)/login">
              <Text variant="subhead" color="primary" weight="semibold">
                Sign in
              </Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
