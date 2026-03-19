import { useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Button,
  Caption,
  ErrorView,
  HStack,
  Heading,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import { TRIP_GRADIENTS } from "@/lib/theme";
import { ScreenGradient } from "@/components/screen-gradient";
import { createTrip } from "@/features/trips/repository";
import { useSession } from "@/providers/session-provider";
import { TRIP_TYPES, type TravelMethod, type TripType } from "@/types/domain";

const TYPE_ICONS: Record<TripType, string> = {
  city: "building.2.fill",
  beach: "beach.umbrella.fill",
  hiking: "figure.hiking",
  business: "briefcase.fill",
  weekend: "cup.and.saucer.fill",
};

const TYPE_LABELS: Record<TripType, string> = {
  city: "City Break",
  beach: "Beach",
  hiking: "Hiking",
  business: "Business",
  weekend: "Weekend",
};

export default function CreateTripTypeScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { destination, startDate, endDate, travelMethod } =
    useLocalSearchParams<{
      destination: string;
      startDate: string;
      endDate: string;
      travelMethod: string;
    }>();

  const [tripType, setTripType] = useState<TripType>("city");
  const [notes, setNotes] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate() {
    if (!session?.user.id || !destination || !startDate || !endDate) return;

    setError(null);
    setIsCreating(true);
    try {
      const trimmedNotes = notes.trim() || null;
      const trip = await createTrip({
        userId: session.user.id,
        destination,
        startDate,
        endDate,
        tripType,
        travelMethod: (travelMethod as TravelMethod) ?? null,
        notes: trimmedNotes,
      });
      router.dismissAll();
      router.replace(`/(app)/trips/${trip.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create trip."
      );
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="warm" />
      <View className="flex-1 px-5 pt-2">
        <Pressable onPress={() => router.back()} className="mb-4 self-start">
          <IconSymbol name="chevron.left" size={20} colorScheme="primary" />
        </Pressable>

        <VStack className="gap-2">
          <Caption weight="semibold" color="primary" className="uppercase tracking-wide">
            Step 4 of 4
          </Caption>
          <Heading variant={1}>What kind?</Heading>
          <Text variant="subhead" color="muted">
            Choose a trip type for {destination}.
          </Text>
        </VStack>

        <ScrollView
          className="mt-8 flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerClassName="gap-3 pb-4"
        >
          {TRIP_TYPES.map((type) => {
            const isSelected = type === tripType;
            const colors = TRIP_GRADIENTS[type] ?? TRIP_GRADIENTS.city;

            return (
              <Pressable key={type} onPress={() => setTripType(type)}>
                <LinearGradient
                  colors={isSelected ? colors : ["transparent", "transparent"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className={`rounded-2xl border-2 p-4 ${
                    isSelected ? "border-transparent" : "border-border"
                  }`}
                >
                  <HStack className="items-center gap-3">
                    <View
                      className={`h-10 w-10 items-center justify-center rounded-full ${
                        isSelected ? "bg-white/30" : "bg-surface-secondary"
                      }`}
                    >
                      <IconSymbol
                        name={TYPE_ICONS[type]}
                        size={20}
                        colorScheme={isSelected ? "primary-foreground" : "muted-foreground"}
                      />
                    </View>
                    <VStack>
                      <Text
                        weight="semibold"
                        className={isSelected ? "text-white" : ""}
                      >
                        {TYPE_LABELS[type]}
                      </Text>
                    </VStack>
                    {isSelected ? (
                      <View className="ml-auto">
                        <IconSymbol
                          name="checkmark.circle.fill"
                          size={24}
                          colorScheme="primary-foreground"
                        />
                      </View>
                    ) : null}
                  </HStack>
                </LinearGradient>
              </Pressable>
            );
          })}

          <VStack className="mt-3 gap-1.5">
            <Caption weight="medium" color="muted">
              Anything specific? (optional)
            </Caption>
            <TextInput
              className="min-h-[100px] rounded-xl border border-border bg-surface-secondary px-4 py-3 text-base text-foreground"
              placeholder="e.g. attending a wedding, bringing camera gear, need formal clothes…"
              placeholderTextColor="#9CA3AF"
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />
            <Caption color="muted" className="self-end">
              {notes.length}/500
            </Caption>
          </VStack>

          <ErrorView isInvalid={!!error} className="mt-2">
            {error}
          </ErrorView>
        </ScrollView>

        <View className="pb-8">
          <Button
            isLoading={isCreating}
            onPress={handleCreate}
            haptics="medium"
          >
            Create Trip
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
