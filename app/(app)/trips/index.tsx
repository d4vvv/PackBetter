import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, Pressable, ScrollView, View } from "react-native";
import * as Haptics from "expo-haptics";
import RAnimated, {
  FadeInDown,
  FadeOutUp,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import {
  Button,
  Caption,
  Card,
  CardBody,
  ErrorView,
  HStack,
  Heading,
  Skeleton,
  Text,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import { useColorScheme } from "@byarcadia-app/aether";

import {
  TRIP_EMOJI,
  TRIP_GRADIENTS,
  daysUntil,
  formatDateRange,
} from "@/lib/theme";
import { ScreenGradient } from "@/components/screen-gradient";
import { lightCardShadow } from "@/lib/light-card-shadow";

import { deleteTrip, listTripsByUser } from "@/features/trips/repository";
import {
  getPackingProgressByUser,
  type PackingProgressMap,
} from "@/features/packing/repository";
import { useSession } from "@/providers/session-provider";
import { useTheme } from "@/providers/theme-provider";
import type { Trip } from "@/types/domain";

function AnimatedProgressBar({
  pct,
  colors,
}: {
  pct: number;
  colors: readonly [string, string];
}) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(pct, { duration: 600 });
  }, [pct, progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
    height: "100%",
    borderRadius: 999,
  }));

  return (
    <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/10">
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

function TripStatusBadge({ trip }: { trip: Trip }) {
  const today = new Date().toISOString().slice(0, 10);
  const days = daysUntil(trip.startDate);

  if (trip.endDate < today) {
    return (
      <View className="rounded-md bg-emerald-500/20 px-2 py-0.5">
        <Caption weight="bold" className="text-[10px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Completed
        </Caption>
      </View>
    );
  }

  if (days <= 7 && days >= 0) {
    return (
      <View className="rounded-md bg-primary/20 px-2 py-0.5">
        <Caption weight="bold" className="text-[10px] uppercase tracking-wider text-primary">
          Upcoming
        </Caption>
      </View>
    );
  }

  return (
    <View className="rounded-md bg-blue-500/20 px-2 py-0.5">
        <Caption weight="bold" className="text-[10px] uppercase tracking-wider text-blue-600 dark:text-blue-400">
        Planning
      </Caption>
    </View>
  );
}

function TripCard({
  trip,
  packing,
  onPress,
  onDelete,
}: {
  trip: Trip;
  packing?: { packed: number; total: number };
  onPress: () => void;
  onDelete: () => void;
}) {
  const { isDarkTheme } = useColorScheme();
  const gradientColors = TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city;
  const emoji = TRIP_EMOJI[trip.tripType] ?? "✈️";
  const pct =
    packing && packing.total > 0
      ? Math.round((packing.packed / packing.total) * 100)
      : 0;

  const scale = useRef(new Animated.Value(1)).current;

  function handleLongPress() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    Animated.timing(scale, {
      toValue: 0.96,
      duration: 100,
      useNativeDriver: true,
    }).start(() => {
      Animated.spring(scale, {
        toValue: 1,
        damping: 12,
        stiffness: 200,
        useNativeDriver: true,
      }).start();
    });
    Alert.alert("Delete Trip", `Remove "${trip.destination}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]);
  }

  return (
    <RAnimated.View
      layout={LinearTransition.duration(250)}
      entering={FadeInDown.duration(300)}
      exiting={FadeOutUp.duration(200)}
    >
      <Animated.View style={{ transform: [{ scale }] }}>
        <Pressable onPress={onPress} onLongPress={handleLongPress} delayLongPress={400}>
          <View
            className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/[0.06] dark:bg-[#161616]/90"
            style={isDarkTheme ? undefined : lightCardShadow}
          >
            <HStack className="items-start justify-between">
              <HStack className="flex-1 items-center gap-3">
                <LinearGradient
                  colors={gradientColors}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text className="text-lg">{emoji}</Text>
                </LinearGradient>
                <VStack className="flex-1 gap-0.5">
                  <Text weight="bold" className="text-[15px]">
                    {trip.destination}
                  </Text>
                  <Caption color="muted" className="text-xs">
                    {formatDateRange(trip.startDate, trip.endDate)}
                  </Caption>
                </VStack>
              </HStack>
              <TripStatusBadge trip={trip} />
            </HStack>

            <VStack className="mt-3 gap-1.5">
              <HStack className="items-center justify-between">
                <Caption color="muted" className="text-[10px] uppercase tracking-wider">
                  Packing Progress
                </Caption>
                <Caption weight="bold" color={pct === 100 ? "success" : "primary"} className="text-xs">
                  {pct}%
                </Caption>
              </HStack>
              <AnimatedProgressBar
                pct={pct}
                colors={pct === 100 ? ["#4CAF50", "#66BB6A"] : gradientColors}
              />
            </VStack>
          </View>
        </Pressable>
      </Animated.View>
    </RAnimated.View>
  );
}

export default function TripsScreen() {
  const router = useRouter();
  const { session } = useSession();
  const { isDark, toggle } = useTheme();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [packingProgress, setPackingProgress] = useState<PackingProgressMap>({});
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasLoadedOnce = useRef(false);

  const upcomingTrips = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return trips.filter((trip) => trip.endDate >= today);
  }, [trips]);

  const completedTrips = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return trips.filter((trip) => trip.endDate < today);
  }, [trips]);

  const uniqueCountries = useMemo(() => {
    const set = new Set(trips.map((t) => t.destination.split(",").pop()?.trim()));
    return set.size;
  }, [trips]);

  const loadTrips = useCallback(async () => {
    if (!session?.user.id) return;
    setErrorMessage(null);
    if (!hasLoadedOnce.current) setIsLoadingTrips(true);
    try {
      const [data, progress] = await Promise.all([
        listTripsByUser(session.user.id),
        getPackingProgressByUser(session.user.id),
      ]);
      setTrips(data);
      setPackingProgress(progress);
      hasLoadedOnce.current = true;
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load trips."
      );
    } finally {
      setIsLoadingTrips(false);
    }
  }, [session?.user.id]);

  useFocusEffect(
    useCallback(() => {
      void loadTrips();
    }, [loadTrips])
  );

  async function handleDeleteTrip(trip: Trip) {
    if (!session?.user.id) return;

    setTrips((current) => current.filter((t) => t.id !== trip.id));

    try {
      await deleteTrip(session.user.id, trip.id);
    } catch (error) {
      setTrips((current) =>
        [...current, trip].sort(
          (a, b) => a.startDate.localeCompare(b.startDate)
        )
      );
      setErrorMessage(
        error instanceof Error ? error.message : "Could not delete trip."
      );
    }
  }

  function handleToggleTheme() {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggle();
  }

  function renderTripCard(trip: Trip) {
    return (
      <TripCard
        key={trip.id}
        trip={trip}
        packing={packingProgress[trip.id]}
        onPress={() => router.push(`/(app)/trips/${trip.id}`)}
        onDelete={() => handleDeleteTrip(trip)}
      />
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="amber" />
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-24 pt-2">
        <VStack>
          <HStack className="items-center justify-between">
            <VStack>
              <Heading variant={1}>My Journeys</Heading>
              <Text variant="footnote" color="muted" className="mt-1">
                Organize your next adventures
              </Text>
            </VStack>
            <HStack className="items-center gap-2">
              <Pressable
                className="h-9 w-9 items-center justify-center rounded-lg bg-black/[0.04] dark:bg-white/[0.06]"
                onPress={handleToggleTheme}
              >
                <IconSymbol
                  name={isDark ? "moon.fill" : "sun.max.fill"}
                  size={16}
                  colorScheme="muted-foreground"
                />
              </Pressable>
              <Pressable
                className="h-9 w-9 items-center justify-center rounded-lg bg-primary"
                onPress={() => router.push("/(app)/trips/create")}
              >
                <IconSymbol name="plus" size={16} colorScheme="primary-foreground" />
              </Pressable>
            </HStack>
          </HStack>
        </VStack>

        <ErrorView isInvalid={!!errorMessage} className="mt-3">
          {errorMessage}
        </ErrorView>

        {errorMessage ? (
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 self-start"
            onPress={() => void loadTrips()}
          >
            Retry
          </Button>
        ) : null}

        <RAnimated.View className="mt-5 gap-3" layout={LinearTransition.duration(250)}>
          {isLoadingTrips ? (
            <VStack className="gap-3">
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </VStack>
          ) : trips.length === 0 ? (
            <Card>
              <CardBody>
                <VStack className="items-center py-8 gap-3">
                  <Text className="text-5xl">🌍</Text>
                  <Text weight="bold" className="text-lg">
                    No journeys yet
                  </Text>
                  <Text variant="subhead" color="muted" className="text-center">
                    Your next adventure is one tap away.
                  </Text>
                </VStack>
              </CardBody>
            </Card>
          ) : (
            <>
              {upcomingTrips.map(renderTripCard)}
              {completedTrips.length > 0 && upcomingTrips.length > 0 ? (
                <Caption color="muted" className="mt-2 text-[10px] uppercase tracking-wider">
                  Past journeys
                </Caption>
              ) : null}
              {completedTrips.map(renderTripCard)}
            </>
          )}
        </RAnimated.View>

        {/* Bottom stats */}
        {trips.length > 0 ? (
          <HStack
            className="mt-6 items-center justify-center gap-8 rounded-2xl border border-black/[0.06] bg-white px-6 py-4 dark:border-white/[0.06] dark:bg-[#161616]/90"
            style={isDark ? undefined : lightCardShadow}
          >
            <VStack className="items-center gap-1">
              <Caption color="muted" className="text-[10px] uppercase tracking-wider">
                Total Trips
              </Caption>
              <Text weight="bold" color="primary" className="text-xl">
                {trips.length}
              </Text>
            </VStack>
            <View className="h-8 w-px bg-black/[0.06] dark:bg-white/10" />
            <VStack className="items-center gap-1">
              <Caption color="muted" className="text-[10px] uppercase tracking-wider">
                Countries
              </Caption>
              <Text weight="bold" color="primary" className="text-xl">
                {uniqueCountries}
              </Text>
            </VStack>
          </HStack>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
