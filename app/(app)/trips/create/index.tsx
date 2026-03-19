import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  Caption,
  Heading,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import { ScreenGradient } from "@/components/screen-gradient";
import { PlaceAutocomplete } from "@/components/forms/place-autocomplete";
import type { PlaceSuggestion } from "@/features/places/geocode";

export default function CreateTripDestinationScreen() {
  const router = useRouter();
  const [inputValue, setInputValue] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(
    null
  );

  const destinationName = selectedPlace?.name ?? inputValue.trim();
  const isValid = destinationName.length >= 2;

  function handleSelect(place: PlaceSuggestion) {
    setSelectedPlace(place);
  }

  function handleContinue() {
    if (!isValid) return;
    router.push({
      pathname: "/(app)/trips/create/dates",
      params: { destination: destinationName },
    });
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="amber" />
      <View className="flex-1 px-5 pt-2">
        <Pressable onPress={() => router.back()} className="mb-4 self-start">
          <IconSymbol name="chevron.left" size={20} colorScheme="primary" />
        </Pressable>

        <VStack className="gap-2">
          <Caption
            weight="semibold"
            color="primary"
            className="uppercase tracking-wide"
          >
            Step 1 of 4
          </Caption>
          <Heading variant={1}>Where to?</Heading>
          <Text variant="subhead" color="muted">
            Search for a city or enter a destination.
          </Text>
        </VStack>

        <ScrollView
          className="mt-8 flex-1"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <PlaceAutocomplete
            value={inputValue}
            onChangeText={(text) => {
              setInputValue(text);
              if (selectedPlace && text !== selectedPlace.displayName) {
                setSelectedPlace(null);
              }
            }}
            onSelect={handleSelect}
            placeholder="e.g. Barcelona, Tokyo, New York…"
            autoFocus
          />
        </ScrollView>

        <View className="pb-8">
          <Button disabled={!isValid} onPress={handleContinue} haptics="light">
            Continue
          </Button>
          {!isValid && inputValue.trim().length > 0 ? (
            <Caption color="destructive" className="mt-2 text-center">
              Destination must be at least 2 characters.
            </Caption>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
