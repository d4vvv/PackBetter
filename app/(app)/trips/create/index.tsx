import { useState } from "react";
import { Keyboard, Pressable, ScrollView, View, Image, Dimensions } from "react-native";
import RAnimated, { LinearTransition } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Caption,
  HStack,
  Heading,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import { PrimaryButton } from "@/components/primary-button";
import { ScreenGradient } from "@/components/screen-gradient";

import { PlaceAutocomplete } from "@/components/forms/place-autocomplete";
import type { PlaceSuggestion } from "@/features/places/geocode";

const REGIONS = ["All", "Europe", "Asia", "Americas"] as const;
type Region = (typeof REGIONS)[number];

type CuratedDestination = {
  name: string;
  country: string;
  region: Exclude<Region, "All">;
  imageUrl: string;
};

const CURATED_DESTINATIONS: CuratedDestination[] = [
  {
    name: "Paris",
    country: "France",
    region: "Europe",
    imageUrl: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&h=300&fit=crop",
  },
  {
    name: "Kyoto",
    country: "Japan",
    region: "Asia",
    imageUrl: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?w=400&h=300&fit=crop",
  },
  {
    name: "Santorini",
    country: "Greece",
    region: "Europe",
    imageUrl: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?w=400&h=300&fit=crop",
  },
  {
    name: "New York",
    country: "USA",
    region: "Americas",
    imageUrl: "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=400&h=300&fit=crop",
  },
];

const CARD_GAP = 12;
const SCREEN_PADDING = 20;
const screenWidth = Dimensions.get("window").width;
const cardWidth = (screenWidth - SCREEN_PADDING * 2 - CARD_GAP) / 2;

export default function CreateTripDestinationScreen() {
  const router = useRouter();
  const [inputValue, setInputValue] = useState("");
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(null);
  const [activeRegion, setActiveRegion] = useState<Region>("All");

  const destinationName = selectedPlace?.name ?? inputValue.trim();
  const isValid = destinationName.length >= 2;

  const filteredDestinations =
    activeRegion === "All"
      ? CURATED_DESTINATIONS
      : CURATED_DESTINATIONS.filter((d) => d.region === activeRegion);

  function handleSelect(place: PlaceSuggestion) {
    setSelectedPlace(place);
  }

  function handleCuratedSelect(dest: CuratedDestination) {
    setInputValue(`${dest.name}, ${dest.country}`);
    setSelectedPlace({
      id: dest.name.toLowerCase(),
      name: `${dest.name}, ${dest.country}`,
      displayName: `${dest.name}, ${dest.country}`,
      country: dest.country,
      lat: 0,
      lng: 0,
    });
    Keyboard.dismiss();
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
          <Caption weight="semibold" color="primary" className="uppercase tracking-wide">
            Step 1 of 3
          </Caption>
          <Heading variant={1}>Where to?</Heading>
          <Text variant="subhead" color="muted">
            Find your next dream destination or pick from our curated gems.
          </Text>
        </VStack>

        <ScrollView
          className="mt-6 flex-1"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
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
            placeholder="Search cities, countries, or landmarks…"
            autoFocus
            suppressSuggestions={!!selectedPlace}
          />

          {/* Region filter chips */}
          <RAnimated.View layout={LinearTransition.springify().damping(22).stiffness(180).mass(0.8)}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-5"
            contentContainerClassName="gap-2"
          >
            {REGIONS.map((region) => (
              <Pressable
                key={region}
                onPress={() => setActiveRegion(region)}
                className={`rounded-full px-4 py-2 ${
                  activeRegion === region
                    ? "bg-primary"
                    : "border border-black/[0.08] bg-white dark:border-white/[0.1] dark:bg-white/[0.04]"
                }`}
              >
                <Text
                  weight="semibold"
                  variant="caption1"
                  color={activeRegion === region ? "primary-foreground" : "muted"}
                >
                  {region}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          </RAnimated.View>

          {/* Curated destination grid */}
          <RAnimated.View
            layout={LinearTransition.springify().damping(22).stiffness(180).mass(0.8)}
            className="mt-5 flex-row flex-wrap"
            style={{ gap: CARD_GAP }}
          >
            {filteredDestinations.map((dest) => (
              <Pressable
                key={dest.name}
                onPress={() => handleCuratedSelect(dest)}
                style={{ width: cardWidth }}
              >
                <View className="overflow-hidden rounded-2xl">
                  <Image
                    source={{ uri: dest.imageUrl }}
                    style={{ width: cardWidth, height: cardWidth * 0.75 }}
                    resizeMode="cover"
                  />
                  <LinearGradient
                    colors={["transparent", "rgba(0,0,0,0.8)"]}
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: "60%",
                      justifyContent: "flex-end",
                      padding: 12,
                    }}
                  >
                    <Caption weight="bold" className="text-[10px] uppercase tracking-wider text-primary">
                      {dest.region}
                    </Caption>
                    <Text weight="bold" className="text-white">
                      {dest.name}, {dest.country}
                    </Text>
                  </LinearGradient>
                </View>
              </Pressable>
            ))}
          </RAnimated.View>
        </ScrollView>

        <View className="pb-8 pt-3">
          <PrimaryButton disabled={!isValid} onPress={handleContinue}>
            Continue →
          </PrimaryButton>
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
