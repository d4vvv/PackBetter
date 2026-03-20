import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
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

import { CalendarPicker } from "@/components/calendar-picker";
import { PrimaryButton } from "@/components/primary-button";
import { ScreenGradient } from "@/components/screen-gradient";
import { tripDurationDays } from "@/lib/theme";

function formatShortDate(iso: string): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

type SelectionPhase = "start" | "end";

export default function CreateTripDatesScreen() {
  const router = useRouter();
  const { destination } = useLocalSearchParams<{ destination: string }>();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [phase, setPhase] = useState<SelectionPhase>("start");
  const [error, setError] = useState<string | null>(null);

  const isValid = startDate.length > 0 && endDate.length > 0;

  function handleDateSelect(iso: string) {
    setError(null);

    if (phase === "start") {
      setStartDate(iso);
      if (endDate && iso > endDate) setEndDate("");
      setPhase("end");
    } else {
      if (iso < startDate) {
        setStartDate(iso);
        setEndDate("");
        setPhase("end");
      } else {
        setEndDate(iso);
        setPhase("start");
      }
    }
  }

  function handleContinue() {
    setError(null);
    if (!startDate || !endDate) return;

    if (endDate < startDate) {
      setError("End date must be on or after start date.");
      return;
    }

    router.push({
      pathname: "/(app)/trips/create/travel",
      params: { destination, startDate, endDate },
    });
  }

  const duration =
    startDate && endDate ? tripDurationDays(startDate, endDate) : null;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="amber" />
      <View className="flex-1 px-5 pt-2">
        <Pressable onPress={() => router.back()} className="mb-4 self-start">
          <IconSymbol name="chevron.left" size={20} colorScheme="primary" />
        </Pressable>

        <VStack className="gap-2">
          <Caption weight="semibold" color="primary" className="uppercase tracking-wide">
            Step 2 of 3
          </Caption>
          <Heading variant={1}>
            When does the{"\n"}Voyage begin?
          </Heading>
          <Text variant="subhead" color="muted">
            Select your journey window to {destination}.
          </Text>
        </VStack>

        {/* Side-by-side date fields */}
        <HStack className="mt-6 gap-3">
          <Pressable
            onPress={() => setPhase("start")}
            className={`flex-1 rounded-xl border px-4 py-3 ${
              phase === "start"
                ? "border-primary bg-primary/10"
                : "border-black/[0.08] bg-white dark:border-white/[0.1] dark:bg-white/[0.04]"
            }`}
          >
            <Caption
              weight="medium"
              color={phase === "start" ? "primary" : "muted"}
              className="text-[10px] uppercase tracking-wider"
            >
              Departure
            </Caption>
            <HStack className="mt-1 items-center gap-2">
              <IconSymbol
                name="calendar"
                size={14}
                colorScheme={phase === "start" ? "primary" : "muted-foreground"}
              />
              <Text
                weight="semibold"
                color={startDate ? "default" : "muted"}
              >
                {startDate ? formatShortDate(startDate) : "Select"}
              </Text>
            </HStack>
          </Pressable>

          <Pressable
            onPress={() => setPhase("end")}
            className={`flex-1 rounded-xl border px-4 py-3 ${
              phase === "end"
                ? "border-primary bg-primary/10"
                : "border-black/[0.08] bg-white dark:border-white/[0.1] dark:bg-white/[0.04]"
            }`}
          >
            <Caption
              weight="medium"
              color={phase === "end" ? "primary" : "muted"}
              className="text-[10px] uppercase tracking-wider"
            >
              Return
            </Caption>
            <HStack className="mt-1 items-center gap-2">
              <IconSymbol
                name="calendar"
                size={14}
                colorScheme={phase === "end" ? "primary" : "muted-foreground"}
              />
              <Text
                weight="semibold"
                color={endDate ? "default" : "muted"}
              >
                {endDate ? formatShortDate(endDate) : "Select"}
              </Text>
            </HStack>
          </Pressable>
        </HStack>

        <ScrollView
          className="mt-4 flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="pb-4"
        >
          <CalendarPicker
            startDate={startDate || null}
            endDate={endDate || null}
            onSelectDate={handleDateSelect}
            minDate={new Date()}
          />

          <ErrorView isInvalid={!!error} className="mt-3">
            {error}
          </ErrorView>

          {isValid && duration ? (
            <HStack className="mt-4 items-start gap-3 rounded-xl bg-primary/10 p-4">
              <IconSymbol name="info.circle.fill" size={16} colorScheme="primary" />
              <Text variant="subhead" className="flex-1" color="primary">
                Traveling between {formatShortDate(startDate)} – {formatShortDate(endDate)}{" "}
                ({duration} {duration === 1 ? "day" : "days"})
              </Text>
            </HStack>
          ) : null}
        </ScrollView>

        <View className="pb-8">
          <PrimaryButton disabled={!isValid} onPress={handleContinue}>
            Confirm Dates →
          </PrimaryButton>
        </View>
      </View>
    </SafeAreaView>
  );
}
