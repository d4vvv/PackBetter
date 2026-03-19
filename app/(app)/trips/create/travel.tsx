import { useState } from "react";
import { Pressable, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Button,
  Caption,
  HStack,
  Heading,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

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
          <Caption
            weight="semibold"
            color="primary"
            className="uppercase tracking-wide"
          >
            Step 3 of 4
          </Caption>
          <Heading variant={1}>How?</Heading>
          <Text variant="subhead" color="muted">
            How are you getting to {destination}?
          </Text>
        </VStack>

        <VStack className="mt-8 gap-3">
          {TRAVEL_METHODS.map((method) => {
            const config = METHOD_CONFIG[method];
            const isSelected = method === travelMethod;

            return (
              <Pressable key={method} onPress={() => setTravelMethod(method)}>
                <View
                  className={`rounded-2xl border-2 p-4 ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-surface-secondary"
                  }`}
                >
                  <HStack className="items-center gap-3">
                    <View
                      className={`h-10 w-10 items-center justify-center rounded-full ${
                        isSelected ? "bg-primary/15" : "bg-background"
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
                      <Caption color="muted">{config.subtitle}</Caption>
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
        </VStack>

        <View className="mt-auto pb-8">
          <Button onPress={handleContinue} haptics="light">
            Continue
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
