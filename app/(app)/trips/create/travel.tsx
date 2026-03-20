import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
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
import { TRAVEL_METHODS, type TravelMethod } from "@/types/domain";

const METHOD_CONFIG: Record<TravelMethod, { icon: string; label: string; subtitle: string }> = {
  flying: {
    icon: "airplane",
    label: "Flying",
    subtitle: "Luggage restrictions apply",
  },
  driving: {
    icon: "car.fill",
    label: "Driving",
    subtitle: "More packing flexibility",
  },
  train: {
    icon: "tram.fill",
    label: "Train",
    subtitle: "Moderate luggage space",
  },
  bus: {
    icon: "bus.fill",
    label: "Bus",
    subtitle: "Limited overhead storage",
  },
  cruise: {
    icon: "ferry.fill",
    label: "Cruise / Ferry",
    subtitle: "Generous luggage allowance",
  },
  other: {
    icon: "figure.walk",
    label: "Other",
    subtitle: "Bike, walk, or mixed transport",
  },
};

export default function CreateTripTravelScreen() {
  const router = useRouter();
  const { destination, startDate, endDate } = useLocalSearchParams<{
    destination: string;
    startDate: string;
    endDate: string;
  }>();

  const [travelMethod, setTravelMethod] = useState<TravelMethod>("flying");

  function handleContinue() {
    router.push({
      pathname: "/(app)/trips/create/type",
      params: { destination, startDate, endDate, travelMethod },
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
            Step 3 of 3
          </Caption>
          <Heading variant={1}>How?</Heading>
          <Text variant="subhead" color="muted">
            How are you getting to {destination}?
          </Text>
        </VStack>

        <ScrollView
          className="mt-6 flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-2 pb-4"
        >
          {TRAVEL_METHODS.map((method) => {
            const config = METHOD_CONFIG[method];
            const isSelected = method === travelMethod;

            return (
              <Pressable key={method} onPress={() => setTravelMethod(method)}>
                <View
                  className={`rounded-2xl border p-4 ${
                    isSelected
                      ? "border-primary bg-primary/10"
                      : "border-black/[0.06] bg-white dark:border-white/[0.06] dark:bg-white/[0.03]"
                  }`}
                >
                  <HStack className="items-center gap-3">
                    <View
                      className={`h-10 w-10 items-center justify-center rounded-full ${
                        isSelected ? "bg-primary/20" : "bg-black/[0.04] dark:bg-white/[0.06]"
                      }`}
                    >
                      <IconSymbol
                        name={config.icon}
                        size={20}
                        colorScheme={isSelected ? "primary" : "muted-foreground"}
                      />
                    </View>
                    <VStack className="flex-1">
                      <Text
                        weight="semibold"
                        color={isSelected ? "primary" : "default"}
                      >
                        {config.label}
                      </Text>
                      <Caption color="muted" className="text-xs">
                        {config.subtitle}
                      </Caption>
                    </VStack>
                    {isSelected ? (
                      <IconSymbol
                        name="checkmark.circle.fill"
                        size={24}
                        colorScheme="primary"
                      />
                    ) : null}
                  </HStack>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <View className="pb-8">
          <PrimaryButton onPress={handleContinue}>
            Continue →
          </PrimaryButton>
        </View>
      </View>
    </SafeAreaView>
  );
}
