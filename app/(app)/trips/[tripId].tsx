import { useEffect, useMemo, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Button,
  Caption,
  Card,
  CardBody,
  CardHeader,
  ErrorView,
  HStack,
  Heading,
  Skeleton,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import {
  addPackingItem,
  deletePackingItem,
  listPackingItemsByTrip,
  setPackingItemPackedState,
} from "@/features/packing/repository";
import { generateAndSavePackingListForTrip } from "@/features/packing/service";
import { getTripById } from "@/features/trips/repository";
import { TRIP_GRADIENTS } from "@/lib/theme";
import { fetchWeatherForTrip } from "@/features/weather/service";
import type { WeatherSummary } from "@/features/weather/types";
import { SwipeableRow } from "@/components/swipeable-row";
import { useSession } from "@/providers/session-provider";
import type { PackingItem, Trip } from "@/types/domain";

const WEATHER_ICONS: Record<string, string> = {
  Clear: "sun.max.fill",
  Clouds: "cloud.fill",
  Rain: "cloud.rain.fill",
  Drizzle: "cloud.drizzle.fill",
  Thunderstorm: "cloud.bolt.fill",
  Snow: "cloud.snow.fill",
  Mist: "cloud.fog.fill",
  Fog: "cloud.fog.fill",
  Haze: "sun.haze.fill",
};

function sfNameForCondition(condition: string): string {
  return WEATHER_ICONS[condition] ?? "cloud.fill";
}

export default function TripDetailScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { session } = useSession();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [packingItems, setPackingItems] = useState<PackingItem[]>([]);
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [togglingItemIds, setTogglingItemIds] = useState<
    Record<string, boolean>
  >({});
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(
    null
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const packedCount = useMemo(
    () => packingItems.filter((item) => item.isPacked).length,
    [packingItems]
  );

  useEffect(() => {
    async function loadTripAndItems() {
      if (!session?.user.id || !tripId) {
        setLoadErrorMessage("Missing session or trip id.");
        setIsLoading(false);
        return;
      }

      setLoadErrorMessage(null);
      setActionErrorMessage(null);
      setInfoMessage(null);
      setIsLoading(true);
      try {
        const [tripData, itemsData] = await Promise.all([
          getTripById(session.user.id, tripId),
          listPackingItemsByTrip(session.user.id, tripId),
        ]);

        if (!tripData) {
          setLoadErrorMessage("Trip not found.");
          setTrip(null);
          return;
        }

        setTrip(tripData);
        setPackingItems(itemsData);
      } catch (error) {
        setLoadErrorMessage(
          error instanceof Error ? error.message : "Could not load trip."
        );
      } finally {
        setIsLoading(false);
      }
    }

    void loadTripAndItems();
  }, [session?.user.id, tripId]);

  useEffect(() => {
    if (!trip) return;

    let cancelled = false;

    async function loadWeather() {
      setIsLoadingWeather(true);
      try {
        const result = await fetchWeatherForTrip(
          trip!.destination,
          trip!.startDate,
          trip!.endDate
        );
        if (!cancelled) setWeather(result);
      } catch {
        // Weather is non-critical — silently fail
      } finally {
        if (!cancelled) setIsLoadingWeather(false);
      }
    }

    void loadWeather();
    return () => {
      cancelled = true;
    };
  }, [trip]);

  async function handleGenerate() {
    if (!session?.user.id || !trip) return;

    setActionErrorMessage(null);
    setInfoMessage(null);
    setIsGenerating(true);
    try {
      const created = await generateAndSavePackingListForTrip(
        session.user.id,
        trip,
        "smart",
        weather
      );
      setPackingItems(created);
      setInfoMessage("Packing list generated.");
    } catch (error) {
      setActionErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not generate packing list."
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleDeleteItem(item: PackingItem) {
    if (!session?.user.id) return;

    setPackingItems((current) => current.filter((i) => i.id !== item.id));

    try {
      await deletePackingItem({ userId: session.user.id, itemId: item.id });
    } catch (error) {
      setPackingItems((current) => [...current, item].sort((a, b) => a.sortOrder - b.sortOrder));
      setActionErrorMessage(
        error instanceof Error ? error.message : "Could not delete item."
      );
    }
  }

  async function handleAddItem() {
    const trimmed = newItemName.trim();
    if (!trimmed || !session?.user.id || !tripId) return;

    setNewItemName("");
    setActionErrorMessage(null);

    try {
      const created = await addPackingItem({
        userId: session.user.id,
        tripId,
        itemName: trimmed,
        quantity: 1,
      });
      setPackingItems((current) => [...current, created]);
    } catch (error) {
      setActionErrorMessage(
        error instanceof Error ? error.message : "Could not add item."
      );
    }
  }

  async function handleTogglePacked(item: PackingItem) {
    if (!session?.user.id) return;

    const previousItems = packingItems;
    const nextPacked = !item.isPacked;

    setActionErrorMessage(null);
    setInfoMessage(null);
    setTogglingItemIds((current) => ({ ...current, [item.id]: true }));
    setPackingItems((current) =>
      current.map((candidate) =>
        candidate.id === item.id
          ? { ...candidate, isPacked: nextPacked }
          : candidate
      )
    );

    try {
      const updated = await setPackingItemPackedState({
        userId: session.user.id,
        itemId: item.id,
        isPacked: nextPacked,
      });

      setPackingItems((current) =>
        current.map((candidate) =>
          candidate.id === updated.id ? updated : candidate
        )
      );
    } catch (error) {
      setPackingItems(previousItems);
      setActionErrorMessage(
        error instanceof Error
          ? error.message
          : "Could not update item state."
      );
    } finally {
      setTogglingItemIds((current) => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-24 pt-2"
      >
        <Heading variant={1}>Trip Details</Heading>

        {isLoading ? (
          <VStack className="mt-6 gap-3">
            <Skeleton className="h-48 w-full rounded-3xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </VStack>
        ) : loadErrorMessage ? (
          <VStack className="mt-4 gap-2">
            <ErrorView isInvalid>{loadErrorMessage}</ErrorView>
            <Text variant="subhead" color="muted">
              Go back to Trips and open the trip again.
            </Text>
          </VStack>
        ) : trip ? (
          <>
            {/* Trip header card */}
            <LinearGradient
              colors={TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              className="mt-6 rounded-3xl p-5"
            >
              <Caption color="inherit" className="text-white/90">
                {trip.destination}
              </Caption>
              <Heading variant={2} className="mt-2 text-white capitalize">
                {trip.tripType} trip
              </Heading>
              <Text variant="subhead" className="mt-1 text-white/90">
                {trip.startDate} to {trip.endDate}
              </Text>
            </LinearGradient>

            {/* Weather card */}
            <Card isBordered className="mt-4">
              <CardHeader>
                <HStack className="items-center gap-2">
                  <IconSymbol name="cloud.sun.fill" size={18} color="primary" />
                  <Caption weight="semibold" color="muted" className="uppercase tracking-wide">
                    Weather
                  </Caption>
                </HStack>
              </CardHeader>
              <CardBody>
                {isLoadingWeather ? (
                  <VStack className="gap-2">
                    <Skeleton className="h-4 w-3/4 rounded-lg" />
                    <Skeleton className="h-4 w-1/2 rounded-lg" />
                  </VStack>
                ) : weather ? (
                  <VStack className="gap-3">
                    <Text variant="subhead">{weather.description}</Text>

                    {weather.source === "forecast" && weather.days.length > 0 ? (
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerClassName="gap-2"
                      >
                        {weather.days.map((day) => (
                          <View
                            key={day.date}
                            className="items-center rounded-xl bg-surface-secondary px-3 py-2"
                          >
                            <Caption weight="medium">
                              {day.date.slice(5)}
                            </Caption>
                            <IconSymbol
                              name={sfNameForCondition(day.conditions)}
                              size={20}
                              color="primary"
                            />
                            <Caption color="muted">
                              {Math.round(day.tempMin)}–{Math.round(day.tempMax)}°
                            </Caption>
                          </View>
                        ))}
                      </ScrollView>
                    ) : null}

                    {weather.source === "inferred" ? (
                      <Caption color="muted">
                        Based on AI inference (trip is more than a week out)
                      </Caption>
                    ) : (
                      <Caption color="muted">
                        5-day forecast from OpenWeatherMap
                      </Caption>
                    )}
                  </VStack>
                ) : (
                  <Text variant="subhead" color="muted">
                    Weather data unavailable.
                  </Text>
                )}
              </CardBody>
            </Card>

            <Button
              className="mt-4"
              isLoading={isGenerating}
              onPress={handleGenerate}
              haptics="medium"
            >
              {packingItems.length > 0 ? "Regenerate Packing List" : "Generate Packing List"}
            </Button>

            {infoMessage ? (
              <Text variant="subhead" color="success" className="mt-3">
                {infoMessage}
              </Text>
            ) : null}
            <ErrorView isInvalid={!!actionErrorMessage} className="mt-3">
              {actionErrorMessage}
            </ErrorView>

            {/* Packing checklist */}
            <VStack className="mt-7">
              <HStack className="mb-3 items-center justify-between">
                <Caption
                  weight="semibold"
                  color="muted"
                  className="uppercase tracking-wide"
                >
                  Packing Checklist
                </Caption>
                <Text variant="subhead" color="muted" weight="medium">
                  {packedCount}/{packingItems.length} packed
                </Text>
              </HStack>

              <HStack className="mb-3 items-center gap-2">
                <TextInput
                  className="flex-1 rounded-xl border border-border bg-surface-secondary px-4 py-3 text-base text-foreground"
                  placeholder="Add an item…"
                  placeholderTextColor="#9CA3AF"
                  value={newItemName}
                  onChangeText={setNewItemName}
                  returnKeyType="done"
                  onSubmitEditing={handleAddItem}
                />
                <Pressable
                  onPress={handleAddItem}
                  disabled={!newItemName.trim()}
                  className={`h-11 w-11 items-center justify-center rounded-full ${
                    newItemName.trim() ? "bg-primary" : "bg-surface-secondary"
                  }`}
                >
                  <IconSymbol
                    name="plus"
                    size={18}
                    color={newItemName.trim() ? "primary-foreground" : "muted"}
                  />
                </Pressable>
              </HStack>

              {packingItems.length === 0 ? (
                <Card>
                  <CardBody>
                    <Text weight="semibold">No packing items yet.</Text>
                    <Text variant="subhead" color="muted">
                      Generate a list first.
                    </Text>
                  </CardBody>
                </Card>
              ) : (
                <VStack className="gap-2">
                  {packingItems.map((item) => (
                    <SwipeableRow
                      key={item.id}
                      onDelete={() => handleDeleteItem(item)}
                    >
                      <Pressable
                        disabled={Boolean(togglingItemIds[item.id])}
                        onPress={() => handleTogglePacked(item)}
                      >
                        <Card
                          isBordered
                          className={
                            item.isPacked
                              ? "border-success/30 bg-success/5"
                              : ""
                          }
                        >
                          <CardBody>
                            <HStack className="items-center justify-between">
                              <VStack>
                                <Text
                                  weight="medium"
                                  color={item.isPacked ? "success" : "default"}
                                  className={
                                    item.isPacked ? "line-through" : ""
                                  }
                                >
                                  {item.itemName} x{item.quantity}
                                </Text>
                                <Caption
                                  color={item.isPacked ? "success" : "muted"}
                                >
                                  {item.isPacked
                                    ? "Packed"
                                    : "Tap to mark packed"}
                                </Caption>
                              </VStack>
                              {togglingItemIds[item.id] ? (
                                <Skeleton className="h-6 w-6 rounded-full" />
                              ) : (
                                <IconSymbol
                                  name={
                                    item.isPacked
                                      ? "checkmark.circle.fill"
                                      : "circle"
                                  }
                                  size={24}
                                  color={item.isPacked ? "success" : "muted"}
                                />
                              )}
                            </HStack>
                          </CardBody>
                        </Card>
                      </Pressable>
                    </SwipeableRow>
                  ))}
                </VStack>
              )}

            </VStack>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
