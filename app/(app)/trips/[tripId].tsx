import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Animated, LayoutAnimation, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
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
import {
  TRIP_EMOJI,
  TRIP_GRADIENTS,
  TRIP_TAGLINE,
  daysUntil,
  formatDateRange,
  tripDurationDays,
} from "@/lib/theme";
import { fetchWeatherForTrip } from "@/features/weather/service";
import type { WeatherSummary } from "@/features/weather/types";
import { ScreenGradient } from "@/components/screen-gradient";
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

const CATEGORY_EMOJI: Record<string, string> = {
  clothing: "👕",
  toiletries: "🧴",
  electronics: "🔌",
  documents: "📄",
  gear: "🎒",
  accessories: "🕶️",
  other: "📦",
};

function PackingProgress({
  packed,
  total,
}: {
  packed: number;
  total: number;
}) {
  if (total === 0) return null;
  const pct = Math.round((packed / total) * 100);
  const isComplete = packed === total;

  return (
    <Card>
      <CardBody>
        <HStack className="items-center justify-between">
          <HStack className="items-center gap-2">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-primary/15">
              <Text className="text-sm">
                {isComplete ? "🎉" : "📦"}
              </Text>
            </View>
            <VStack>
              <Text weight="bold" variant="subhead">
                {isComplete ? "All packed!" : "Packing progress"}
              </Text>
              <Caption color="muted">
                {packed} of {total} items
              </Caption>
            </VStack>
          </HStack>
          <Text weight="bold" color="primary" variant="subhead">
            {pct}%
          </Text>
        </HStack>
        <View className="mt-3 h-2 overflow-hidden rounded-full bg-surface-secondary">
          <View style={{ width: `${pct}%` }}>
            <LinearGradient
              colors={isComplete ? ["#4CAF50", "#66BB6A"] : ["#F2994A", "#EB5757"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              className="h-2 rounded-full"
            />
          </View>
        </View>
      </CardBody>
    </Card>
  );
}

function AnimatedPackingItem({
  item,
  isToggling,
  catEmoji,
  onToggle,
  onDelete,
}: {
  item: PackingItem;
  isToggling: boolean;
  catEmoji: string;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const cardScale = useRef(new Animated.Value(1)).current;
  const packedAnim = useRef(new Animated.Value(item.isPacked ? 1 : 0)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const packed = item.isPacked;

    Animated.sequence([
      Animated.timing(cardScale, {
        toValue: 0.993,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(cardScale, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }),
    ]).start();

    Animated.timing(packedAnim, {
      toValue: packed ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [item.isPacked, cardScale, packedAnim]);

  return (
    <SwipeableRow onDelete={onDelete}>
      <Animated.View style={{ transform: [{ scale: cardScale }] }}>
        <Pressable disabled={isToggling} onPress={onToggle}>
          <Card>
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                borderRadius: 16,
                backgroundColor: "rgba(240, 140, 40, 0.12)",
                opacity: packedAnim,
              }}
              pointerEvents="none"
            />
            <CardBody>
              <HStack className="items-center justify-between">
                <HStack className="flex-1 items-center gap-3">
                  <View className="h-9 w-9 items-center justify-center rounded-lg">
                    <View className="absolute inset-0 rounded-lg bg-surface-secondary" />
                    <Animated.View
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        borderRadius: 8,
                        backgroundColor: "rgba(240, 140, 40, 0.3)",
                        opacity: packedAnim,
                      }}
                    />
                    <Text className="text-sm">{catEmoji}</Text>
                  </View>
                  <VStack className="flex-1">
                    <Text
                      weight="medium"
                      color={item.isPacked ? "primary" : "default"}
                      className={item.isPacked ? "line-through" : ""}
                    >
                      {item.itemName}
                      {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                    </Text>
                    <Caption color={item.isPacked ? "primary" : "muted"}>
                      {item.isPacked ? "Packed" : item.weatherTag ?? "other"}
                    </Caption>
                  </VStack>
                </HStack>
                {isToggling ? (
                  <Skeleton className="h-6 w-6 rounded-full" />
                ) : (
                  <IconSymbol
                    name={
                      item.isPacked
                        ? "checkmark.circle.fill"
                        : "circle"
                    }
                    size={24}
                    colorScheme={
                      item.isPacked ? "primary" : "muted-foreground"
                    }
                  />
                )}
              </HStack>
            </CardBody>
          </Card>
        </Pressable>
      </Animated.View>
    </SwipeableRow>
  );
}

export default function TripDetailScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { session } = useSession();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [packingItems, setPackingItems] = useState<PackingItem[]>([]);
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [togglingItemIds, setTogglingItemIds] = useState<
    Record<string, boolean>
  >({});
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(
    null
  );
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
        // Weather is non-critical
      } finally {
        if (!cancelled) setIsLoadingWeather(false);
      }
    }

    void loadWeather();
    return () => {
      cancelled = true;
    };
  }, [trip]);

  const isGeneratingRef = useRef(false);

  useEffect(() => {
    if (
      !session?.user.id ||
      !trip ||
      isLoading ||
      isLoadingWeather ||
      isGeneratingRef.current ||
      packingItems.length > 0
    )
      return;

    isGeneratingRef.current = true;
    setIsGenerating(true);

    generateAndSavePackingListForTrip(
      session.user.id,
      trip,
      "smart",
      weather
    )
      .then((created) => {
        setPackingItems(created);
      })
      .catch((error: unknown) => {
        setActionErrorMessage(
          error instanceof Error
            ? error.message
            : "Could not generate packing list."
        );
      })
      .finally(() => {
        isGeneratingRef.current = false;
        setIsGenerating(false);
      });
  }, [session?.user.id, trip, isLoading, isLoadingWeather, packingItems.length, weather]);

  async function handleDeleteItem(item: PackingItem) {
    if (!session?.user.id) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setPackingItems((current) => current.filter((i) => i.id !== item.id));

    try {
      await deletePackingItem({ userId: session.user.id, itemId: item.id });
    } catch (error) {
      setPackingItems((current) =>
        [...current, item].sort((a, b) => a.sortOrder - b.sortOrder)
      );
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

  const tripGradientColors = trip
    ? (() => {
        const [c1, c2] = TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city;
        const toRgba = (hex: string, a: number) => {
          const r = parseInt(hex.slice(1, 3), 16);
          const g = parseInt(hex.slice(3, 5), 16);
          const b = parseInt(hex.slice(5, 7), 16);
          return `rgba(${r},${g},${b},${a})`;
        };
        return [toRgba(c1, 0.18), toRgba(c2, 0.06), "transparent"] as const;
      })()
    : undefined;

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient colors={tripGradientColors} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-24 pt-2"
      >
        {isLoading ? (
          <VStack className="mt-6 gap-3">
            <Skeleton className="h-32 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-2xl" />
          </VStack>
        ) : loadErrorMessage ? (
          <VStack className="mt-4 gap-2">
            <ErrorView isInvalid>{loadErrorMessage}</ErrorView>
            <Text variant="subhead" color="muted">
              Go back and try again.
            </Text>
          </VStack>
        ) : trip ? (
          <>
            {/* Trip header card */}
            <Card className="mt-2">
              <CardBody>
                <HStack className="items-start gap-4">
                  <LinearGradient
                    colors={TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 16,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text className="text-2xl">
                      {TRIP_EMOJI[trip.tripType] ?? "✈️"}
                    </Text>
                  </LinearGradient>

                  <VStack className="flex-1 gap-1">
                    <Heading variant={2}>{trip.destination}</Heading>
                    <Caption color="muted">
                      {TRIP_TAGLINE[trip.tripType] ?? ""}
                    </Caption>
                  </VStack>

                  {daysUntil(trip.startDate) >= 0 ? (
                    <View className="rounded-lg bg-primary/15 px-2.5 py-1">
                      <Caption weight="bold" color="primary">
                        {daysUntil(trip.startDate) === 0
                          ? "Today!"
                          : daysUntil(trip.startDate) === 1
                            ? "Tomorrow"
                            : `${daysUntil(trip.startDate)}d`}
                      </Caption>
                    </View>
                  ) : null}
                </HStack>

                <HStack className="mt-4 items-center gap-4">
                  <HStack className="items-center gap-1.5">
                    <IconSymbol name="calendar" size={13} colorScheme="primary" />
                    <Caption color="muted">
                      {formatDateRange(trip.startDate, trip.endDate)}
                    </Caption>
                  </HStack>
                  <HStack className="items-center gap-1.5">
                    <IconSymbol name="clock" size={13} colorScheme="primary" />
                    <Caption color="muted">
                      {tripDurationDays(trip.startDate, trip.endDate)} days
                    </Caption>
                  </HStack>
                </HStack>
              </CardBody>
            </Card>

            {/* Weather card */}
            <Card className="mt-3">
              <CardHeader>
                <HStack className="items-center gap-2">
                  <View className="h-7 w-7 items-center justify-center rounded-lg bg-secondary/15">
                    <IconSymbol name="cloud.sun.fill" size={14} colorScheme="secondary" />
                  </View>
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

                    {weather.source === "forecast" &&
                    weather.days.length > 0 ? (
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
                              colorScheme="primary"
                            />
                            <Caption color="muted">
                              {Math.round(day.tempMin)}–
                              {Math.round(day.tempMax)}°
                            </Caption>
                          </View>
                        ))}
                      </ScrollView>
                    ) : null}

                    <Caption color="muted">
                      {weather.source === "inferred"
                        ? "AI inference (trip is 5+ days out)"
                        : "5-day forecast via OpenWeatherMap"}
                    </Caption>
                  </VStack>
                ) : (
                  <Text variant="subhead" color="muted">
                    Weather data unavailable.
                  </Text>
                )}
              </CardBody>
            </Card>

            <ErrorView isInvalid={!!actionErrorMessage} className="mt-3">
              {actionErrorMessage}
            </ErrorView>

            {/* Packing section */}
            <VStack className="mt-5 gap-3">
              <PackingProgress
                packed={packedCount}
                total={packingItems.length}
              />

              {/* Add item row */}
              <HStack className="items-center gap-2">
                <TextInput
                  className="flex-1 rounded-xl border border-border bg-surface-secondary px-4 py-3 text-base text-foreground"
                  placeholder="Add an item…"
                  placeholderTextColor="#6B7280"
                  value={newItemName}
                  onChangeText={setNewItemName}
                  returnKeyType="done"
                  onSubmitEditing={handleAddItem}
                />
                <Pressable
                  onPress={handleAddItem}
                  disabled={!newItemName.trim()}
                  className={`h-11 w-11 items-center justify-center rounded-xl ${
                    newItemName.trim() ? "bg-primary" : "bg-surface-secondary"
                  }`}
                >
                  <IconSymbol
                    name="plus"
                    size={18}
                    colorScheme={newItemName.trim() ? "primary-foreground" : "muted-foreground"}
                  />
                </Pressable>
              </HStack>

              {isGenerating ? (
                <Card>
                  <CardBody>
                    <VStack className="items-center py-8 gap-3">
                      <ActivityIndicator size="large" color="#F08C28" />
                      <Text weight="bold">Generating your list…</Text>
                      <Text
                        variant="subhead"
                        color="muted"
                        className="text-center"
                      >
                        Thinking about what you'll need.
                      </Text>
                    </VStack>
                  </CardBody>
                </Card>
              ) : packingItems.length === 0 ? (
                <Card>
                  <CardBody>
                    <VStack className="items-center py-6 gap-3">
                      <Text className="text-4xl">🎒</Text>
                      <Text weight="bold">No items yet</Text>
                      <Text
                        variant="subhead"
                        color="muted"
                        className="text-center"
                      >
                        Add items manually using the field above.
                      </Text>
                    </VStack>
                  </CardBody>
                </Card>
              ) : (
                <VStack className="gap-2">
                  {packingItems.map((item) => {
                    const catEmoji =
                      CATEGORY_EMOJI[item.weatherTag ?? "other"] ?? "📦";

                    return (
                      <AnimatedPackingItem
                        key={item.id}
                        item={item}
                        isToggling={Boolean(togglingItemIds[item.id])}
                        catEmoji={catEmoji}
                        onToggle={() => handleTogglePacked(item)}
                        onDelete={() => handleDeleteItem(item)}
                      />
                    );
                  })}
                </VStack>
              )}
            </VStack>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
