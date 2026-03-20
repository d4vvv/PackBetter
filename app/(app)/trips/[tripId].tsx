import { useEffect, useMemo, useRef, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";
import RAnimated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import {
  Caption,
  Card,
  CardBody,
  ErrorView,
  HStack,
  Heading,
  Skeleton,
  Text,
  VStack,
  useColorScheme,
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
import { lightCardShadow } from "@/lib/light-card-shadow";

import { AddItemDrawer } from "@/components/add-item-drawer";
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

const CATEGORY_META: Record<string, { emoji: string; label: string }> = {
  clothing: { emoji: "👕", label: "Clothing & Layers" },
  toiletries: { emoji: "🧴", label: "Toiletries" },
  electronics: { emoji: "📱", label: "Technology" },
  documents: { emoji: "📄", label: "Documents" },
  gear: { emoji: "🎒", label: "Gear & Equipment" },
  accessories: { emoji: "🧣", label: "Accessories" },
  other: { emoji: "📦", label: "Other Items" },
};

function PackingProgressBar({
  pct,
  colors,
}: {
  pct: number;
  colors: readonly [string, string];
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(pct, { duration: 400 });
  }, [pct, progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
    height: "100%",
    borderRadius: 999,
  }));

  return (
    <View className="h-2 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
      <RAnimated.View style={barStyle}>
        <LinearGradient
          colors={[...colors]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ flex: 1, borderRadius: 999 }}
        />
      </RAnimated.View>
    </View>
  );
}

const WEATHER_TIPS: Record<string, string> = {
  freezing: "Sub-zero temperatures! Pack heavy insulation, thermal base layers, and moisture-wicking fabrics.",
  cold: "It'll be cold — bring a warm coat, layers, and don't forget gloves and a hat.",
  cool: "Expect cool weather — a jacket and a few layers should keep you comfortable.",
  mild: "Pleasant temperatures ahead — a light layer for mornings and evenings is all you need.",
  warm: "It'll be warm! Pack breathable fabrics, sunglasses, and sunscreen.",
  hot: "Expect heat — pack light, airy clothing, sun protection, and stay hydrated.",
  rainy: "Rain expected — pack waterproof layers, an umbrella, and quick-dry clothing.",
};

const FILTER_OPTIONS = ["All Items", "Essentials", "Clothing", "Tech"] as const;
type FilterOption = (typeof FILTER_OPTIONS)[number];

const FILTER_TO_CATEGORIES: Record<FilterOption, string[] | null> = {
  "All Items": null,
  Essentials: ["documents", "toiletries"],
  Clothing: ["clothing", "accessories"],
  Tech: ["electronics"],
};

function AnimatedPackingItem({
  item,
  isToggling,
  catEmoji,
  isDark,
  onToggle,
  onDelete,
}: {
  item: PackingItem;
  isToggling: boolean;
  catEmoji: string;
  isDark: boolean;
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
      toValue: item.isPacked ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [item.isPacked, cardScale, packedAnim]);

  function confirmDelete() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Animated.timing(cardScale, {
      toValue: 0.96,
      duration: 100,
      useNativeDriver: true,
    }).start(() => {
      Animated.spring(cardScale, {
        toValue: 1,
        damping: 12,
        stiffness: 200,
        useNativeDriver: true,
      }).start();
    });
    Alert.alert("Delete Item", `Remove "${item.itemName}" from your list?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]);
  }

  return (
    <Animated.View style={{ transform: [{ scale: cardScale }] }}>
      <Pressable disabled={isToggling} onPress={onToggle} onLongPress={confirmDelete} delayLongPress={400}>
        <View
          className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white px-4 py-3 dark:border-white/[0.06] dark:bg-[#161616]/90"
          style={isDark ? undefined : lightCardShadow}
        >
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: "rgba(240, 140, 40, 0.08)",
                opacity: packedAnim,
              }}
              pointerEvents="none"
            />
            <HStack className="items-center justify-between">
              <HStack className="flex-1 items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-lg">
                  <View className="absolute inset-0 rounded-lg bg-black/[0.04] dark:bg-white/[0.06]" />
                  <Animated.View
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      borderRadius: 8,
                      backgroundColor: "rgba(240, 140, 40, 0.2)",
                      opacity: packedAnim,
                    }}
                  />
                  <Text className="text-sm">{catEmoji}</Text>
                </View>
                <VStack className="flex-1">
                  <Text
                    weight="medium"
                    color={item.isPacked ? "primary" : "default"}
                  >
                    {item.itemName}
                    {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                  </Text>
                  <Caption color={item.isPacked ? "primary" : "muted"} className="text-xs">
                    {item.isPacked ? "Packed" : item.weatherTag ?? "other"}
                  </Caption>
                </VStack>
              </HStack>
              {isToggling ? (
                <Skeleton className="h-6 w-6 rounded-full" />
              ) : (
                <IconSymbol
                  name={item.isPacked ? "checkmark.circle.fill" : "circle"}
                  size={24}
                  colorScheme={item.isPacked ? "primary" : "muted-foreground"}
                />
              )}
            </HStack>
          </View>
        </Pressable>
      </Animated.View>
  );
}

export default function TripDetailScreen() {
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { session } = useSession();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [packingItems, setPackingItems] = useState<PackingItem[]>([]);
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [togglingItemIds, setTogglingItemIds] = useState<Record<string, boolean>>({});
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All Items");

  const packedCount = useMemo(
    () => packingItems.filter((item) => item.isPacked).length,
    [packingItems]
  );

  const pct =
    packingItems.length > 0
      ? Math.round((packedCount / packingItems.length) * 100)
      : 0;

  const filteredItems = useMemo(() => {
    const cats = FILTER_TO_CATEGORIES[activeFilter];
    if (!cats) return packingItems;
    return packingItems.filter((item) =>
      cats.includes(item.weatherTag ?? "other")
    );
  }, [packingItems, activeFilter]);

  const groupedItems = useMemo(() => {
    const groups: Record<string, PackingItem[]> = {};
    for (const item of filteredItems) {
      const cat = item.weatherTag ?? "other";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    }
    return groups;
  }, [filteredItems]);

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

    generateAndSavePackingListForTrip(session.user.id, trip, "smart", weather)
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

  async function handleAddItem(name: string, category: string) {
    if (!name || !session?.user.id || !tripId) return;

    setActionErrorMessage(null);

    try {
      const created = await addPackingItem({
        userId: session.user.id,
        tripId,
        itemName: name,
        quantity: 1,
        weatherTag: category,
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

  const { isDarkTheme } = useColorScheme();

  const tripGradientColors = trip
    ? (() => {
        const [c1, c2] = TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city;
        const toRgba = (hex: string, a: number) => {
          const r = parseInt(hex.slice(1, 3), 16);
          const g = parseInt(hex.slice(3, 5), 16);
          const b = parseInt(hex.slice(5, 7), 16);
          return `rgba(${r},${g},${b},${a})`;
        };
        const a1 = isDarkTheme ? 0.18 : 0.08;
        const a2 = isDarkTheme ? 0.06 : 0.03;
        return [toRgba(c1, a1), toRgba(c2, a2), "transparent"] as const;
      })()
    : undefined;

  const weatherTip = weather ? WEATHER_TIPS[weather.hint] : null;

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
            {/* Back + Brand header */}
            <HStack className="items-center justify-between">
              <Pressable
                onPress={() => router.back()}
                className="flex-row items-center gap-2"
              >
                <IconSymbol name="chevron.left" size={16} colorScheme="primary" />
                <Text weight="semibold" color="primary">
                  {trip.destination}
                </Text>
              </Pressable>
              <View className="h-8 w-8 items-center justify-center rounded-full bg-primary">
                <IconSymbol name="person.fill" size={14} colorScheme="primary-foreground" />
              </View>
            </HStack>

            {/* Trip type label */}
            <Caption
              weight="bold"
              color="muted"
              className="mt-4 text-[10px] uppercase tracking-widest"
            >
              {TRIP_TAGLINE[trip.tripType] ?? "Adventure"}
            </Caption>

            {/* Packing Assistant heading with progress */}
            <HStack className="mt-1 items-start justify-between">
              <Heading variant={1}>
                Packing{"\n"}Assistant
              </Heading>
              <VStack className="items-end">
                <Text weight="bold" color="primary" className="text-2xl">
                  {pct}%
                </Text>
                <Caption color="muted" className="text-[10px] uppercase tracking-wider">
                  Completed
                </Caption>
              </VStack>
            </HStack>

            {/* Packing progress bar */}
            <View className="mt-3">
              <PackingProgressBar
                pct={pct}
                colors={
                  pct === 100
                    ? ["#4CAF50", "#66BB6A"]
                    : (TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city)
                }
              />
            </View>
            <HStack className="mt-1.5 items-center justify-between">
              <Caption color="muted" className="text-xs">
                {packedCount} of {packingItems.length} items packed
              </Caption>
              <Caption color="muted" className="text-xs">
                {formatDateRange(trip.startDate, trip.endDate)}
              </Caption>
            </HStack>

            {/* Weather card */}
            <View
              className="mt-5 rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/[0.06] dark:bg-[#161616]/90"
              style={isDarkTheme ? undefined : lightCardShadow}
            >
              {isLoadingWeather ? (
                <VStack className="gap-2">
                  <Skeleton className="h-4 w-3/4 rounded-lg" />
                  <Skeleton className="h-4 w-1/2 rounded-lg" />
                </VStack>
              ) : weather ? (
                <HStack className="items-center gap-4">
                  <View className="h-12 w-12 items-center justify-center rounded-xl bg-primary/15">
                    <IconSymbol
                      name={
                        weather.days.length > 0
                          ? sfNameForCondition(weather.days[0].conditions)
                          : "cloud.sun.fill"
                      }
                      size={24}
                      colorScheme="primary"
                    />
                  </View>
                  <VStack className="flex-1 gap-0.5">
                    <Caption color="muted" className="text-xs">
                      {trip.destination} Weather
                    </Caption>
                    <HStack className="items-baseline gap-2">
                      <Text weight="bold" className="text-xl">
                        {Math.round(weather.avgTempMin)}–{Math.round(weather.avgTempMax)}°C
                      </Text>
                      <Caption color="muted">
                        {weather.days.length > 0
                          ? weather.days[0].conditions
                          : weather.hint}
                      </Caption>
                    </HStack>
                  </VStack>
                </HStack>
              ) : (
                <Text variant="subhead" color="muted">
                  Weather data unavailable.
                </Text>
              )}
            </View>

            {/* AI tips */}
            {isLoadingWeather ? (
              <Skeleton className="mt-3 h-20 w-full rounded-2xl" />
            ) : weatherTip ? (
              <View className="mt-3 rounded-2xl bg-primary/10 p-4">
                <HStack className="items-start gap-3">
                  <IconSymbol name="sparkles" size={16} colorScheme="primary" />
                  <Text variant="subhead" className="flex-1" color="primary">
                    {weatherTip}
                  </Text>
                </HStack>
              </View>
            ) : null}

            <ErrorView isInvalid={!!actionErrorMessage} className="mt-3">
              {actionErrorMessage}
            </ErrorView>

            {/* Category filter chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mt-5"
              contentContainerClassName="gap-2"
            >
              {FILTER_OPTIONS.map((option) => (
                <Pressable
                  key={option}
                  onPress={() => setActiveFilter(option)}
                  className={`rounded-full px-4 py-2 ${
                    activeFilter === option
                      ? "bg-primary"
                      : "border border-black/[0.08] bg-white dark:border-white/[0.1] dark:bg-[#161616]/90"
                  }`}
                >
                  <Text
                    weight="semibold"
                    variant="caption1"
                    color={activeFilter === option ? "primary-foreground" : "muted"}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Packing items grouped by category */}
            {isGenerating ? (
              <Card className="mt-4">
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
            ) : filteredItems.length === 0 ? (
              <Card className="mt-4">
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
              <RAnimated.View
                className="mt-6 gap-5"
                layout={LinearTransition.duration(250)}
              >
                {Object.entries(groupedItems).map(([category, items]) => {
                  const meta = CATEGORY_META[category] ?? CATEGORY_META.other;
                  return (
                    <RAnimated.View
                      key={category}
                      className="gap-2"
                      layout={LinearTransition.duration(250)}
                      entering={FadeInDown.duration(250)}
                      exiting={FadeOutUp.duration(200)}
                    >
                      <HStack className="items-center justify-between">
                        <HStack className="items-center gap-2">
                          <Text className="text-sm">{meta.emoji}</Text>
                          <Text weight="bold" variant="subhead">
                            {meta.label}
                          </Text>
                        </HStack>
                        <Caption color="muted" className="text-[10px] uppercase tracking-wider">
                          {items.length} {items.length === 1 ? "item" : "items"}
                        </Caption>
                      </HStack>
                      {items.map((item) => {
                        const catEmoji = meta.emoji;
                        return (
                          <RAnimated.View
                            key={item.id}
                            layout={LinearTransition.duration(250)}
                            entering={FadeInDown.duration(250)}
                            exiting={FadeOutUp.duration(200)}
                          >
                            <AnimatedPackingItem
                              item={item}
                              isToggling={Boolean(togglingItemIds[item.id])}
                              catEmoji={catEmoji}
                              isDark={isDarkTheme}
                              onToggle={() => handleTogglePacked(item)}
                              onDelete={() => handleDeleteItem(item)}
                            />
                          </RAnimated.View>
                        );
                      })}
                    </RAnimated.View>
                  );
                })}
              </RAnimated.View>
            )}
          </>
        ) : null}
      </ScrollView>

      {/* FAB to open add-item drawer */}
      {trip && !isLoading ? (
        <View
          className="absolute bottom-28 right-5 h-14 w-14 overflow-hidden rounded-full"
          style={{
            shadowColor: "#F08C28",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.4,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <Pressable
            className="h-full w-full"
            onPress={() => setIsDrawerOpen(true)}
          >
            <LinearGradient
              colors={["#F2994A", "#EB5757"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            >
              <IconSymbol name="plus" size={26} colorScheme="primary-foreground" />
            </LinearGradient>
          </Pressable>
        </View>
      ) : null}

      <AddItemDrawer
        visible={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onAdd={handleAddItem}
      />
    </SafeAreaView>
  );
}
