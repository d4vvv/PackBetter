import { useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Caption,
  ErrorView,
  HStack,
  Heading,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import { PrimaryButton } from "@/components/primary-button";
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
            Almost there
          </Caption>
          <Heading variant={1}>What kind?</Heading>
          <Text variant="subhead" color="muted">
            Choose a trip type for {destination}.
          </Text>
        </VStack>

        <ScrollView
          className="mt-6 flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerClassName="gap-2 pb-4"
        >
          {TRIP_TYPES.map((type) => {
            const isSelected = type === tripType;

            return (
              <Pressable key={type} onPress={() => setTripType(type)}>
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
                        name={TYPE_ICONS[type]}
                        size={20}
                        colorScheme={isSelected ? "primary" : "muted-foreground"}
                      />
                    </View>
                    <Text
                      weight="semibold"
                      color={isSelected ? "primary" : "default"}
                      className="flex-1"
                    >
                      {TYPE_LABELS[type]}
                    </Text>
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

          <VStack className="mt-4 gap-1.5">
            <Caption weight="medium" color="muted" className="text-[10px] uppercase tracking-wider">
              Anything specific? (optional)
            </Caption>
            <TextInput
              className="min-h-[100px] rounded-2xl border border-black/[0.08] bg-white px-4 py-3 text-base text-foreground dark:border-white/[0.08] dark:bg-white/[0.04]"
              placeholder="e.g. attending a wedding, bringing camera gear, need formal clothes…"
              placeholderTextColor="#6B7280"
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
              maxLength={500}
            />
            <Caption color="muted" className="self-end text-xs">
              {notes.length}/500
            </Caption>
          </VStack>

          <ErrorView isInvalid={!!error} className="mt-2">
            {error}
          </ErrorView>
        </ScrollView>

        <View className="pb-8">
          <PrimaryButton isLoading={isCreating} onPress={handleCreate}>
            Create Trip
          </PrimaryButton>
        </View>
      </View>
    </SafeAreaView>
  );
}
