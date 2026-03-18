import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorView,
  Heading,
  Text,
  TextField,
  TextFieldInput,
  TextFieldLabel,
  VStack,
} from "@byarcadia-app/aether";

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
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerClassName="flex-grow px-5 pb-8 pt-4"
        >
          <Heading variant={1}>Welcome back</Heading>
          <Text variant="callout" color="muted" className="mt-2">
            Sign in to manage your trips and packing checklists.
          </Text>

          <Card className="mt-8">
            <CardHeader>
              <Text variant="footnote" color="muted" weight="semibold" className="uppercase tracking-wide">
                Account
              </Text>
            </CardHeader>
            <CardBody>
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

                <Button
                  disabled={isSubmitting || !email.trim() || !password}
                  isLoading={isSubmitting}
                  onPress={handleSignIn}
                  haptics="light"
                >
                  Sign In
                </Button>
              </VStack>
            </CardBody>
          </Card>

          <View className="mt-6 flex-row items-center justify-center">
            <Text variant="subhead" color="muted">
              No account yet?{" "}
            </Text>
            <Link href="/(auth)/signup">
              <Text variant="subhead" color="primary" weight="semibold">
                Create one
              </Text>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
