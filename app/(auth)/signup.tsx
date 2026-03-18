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
      "Account created. If email confirmation is enabled, verify your inbox first."
    );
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
          <Heading variant={1}>Create account</Heading>
          <Text variant="callout" color="muted" className="mt-2">
            Start planning smarter trips in seconds.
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

                <Button
                  disabled={isSubmitting || !email.trim() || password.length < 6}
                  isLoading={isSubmitting}
                  onPress={handleSignUp}
                  haptics="light"
                >
                  Create Account
                </Button>
              </VStack>
            </CardBody>
          </Card>

          <View className="mt-6 flex-row items-center justify-center">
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
