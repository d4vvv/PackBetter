import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
  Button,
  Caption,
  ErrorView,
  Heading,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import { ScreenGradient } from "@/components/screen-gradient";
import {
  DatePickerField,
  parseOrToday,
  toLocalIso,
} from "@/components/forms/date-picker-field";

type ActiveField = "start" | "end" | null;

export default function CreateTripDatesScreen() {
  const router = useRouter();
  const { destination } = useLocalSearchParams<{ destination: string }>();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [activeField, setActiveField] = useState<ActiveField>(null);
  const [error, setError] = useState<string | null>(null);

  const isValid = startDate.length > 0 && endDate.length > 0;

  function handleToggle(field: ActiveField) {
    setActiveField((prev) => (prev === field ? null : field));
    setError(null);
  }

  function handlePickerChange(
    _event: DateTimePickerEvent,
    selectedDate?: Date
  ) {
    if (!selectedDate || !activeField) return;

    const iso = toLocalIso(selectedDate);

    if (activeField === "start") {
      setStartDate(iso);
      if (endDate && iso > endDate) setEndDate("");
    } else {
      setEndDate(iso);
    }
    setError(null);
  }

  function handleContinue() {
    setError(null);
    if (!startDate || !endDate) return;

    const start = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    if (end < start) {
      setError("End date must be on or after start date.");
      return;
    }

    router.push({
      pathname: "/(app)/trips/create/travel",
      params: { destination, startDate, endDate },
    });
  }

  const pickerValue =
    activeField === "start"
      ? parseOrToday(startDate)
      : parseOrToday(endDate);

  const pickerMinDate =
    activeField === "end" && startDate
      ? new Date(`${startDate}T00:00:00`)
      : new Date();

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
            Step 2 of 4
          </Caption>
          <Heading variant={1}>When?</Heading>
          <Text variant="subhead" color="muted">
            Pick the dates for your trip to {destination}.
          </Text>
        </VStack>

        <ScrollView
          className="mt-8 flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerClassName="gap-4 pb-4"
        >
          <DatePickerField
            label="Start date"
            value={startDate}
            isActive={activeField === "start"}
            onPress={() => handleToggle("start")}
            placeholder="When does your trip start?"
          />
          <DatePickerField
            label="End date"
            value={endDate}
            isActive={activeField === "end"}
            onPress={() => handleToggle("end")}
            placeholder="When does it end?"
          />

          {activeField ? (
            <DateTimePicker
              value={pickerValue}
              mode="date"
              display="inline"
              onChange={handlePickerChange}
              minimumDate={pickerMinDate}
              accentColor="#F08C28"
            />
          ) : null}

          <ErrorView isInvalid={!!error} className="mt-2">
            {error}
          </ErrorView>
        </ScrollView>

        <View className="pb-8">
          <Button
            disabled={!isValid}
            onPress={handleContinue}
            haptics="light"
          >
            Continue
          </Button>
        </View>
      </View>
    </SafeAreaView>
  );
}
