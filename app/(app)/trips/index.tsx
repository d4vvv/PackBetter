import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, LayoutAnimation, Pressable, ScrollView, View } from "react-native";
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

import {
  TRIP_EMOJI,
  TRIP_GRADIENTS,
  TRIP_TAGLINE,
  daysUntil,
  formatDateRange,
  tripDurationDays,
} from "@/lib/theme";
import { ScreenGradient } from "@/components/screen-gradient";
import { supabase } from "@/lib/supabase";
import { deleteTrip, listTripsByUser } from "@/features/trips/repository";
import {
  getPackingProgressByUser,
  type PackingProgressMap,
} from "@/features/packing/repository";
import { SwipeableRow } from "@/components/swipeable-row";
import { useSession } from "@/providers/session-provider";
import type { Trip } from "@/types/domain";

const AnimatedLinearGradient = Animated.createAnimatedComponent(LinearGradient);

function AnimatedProgressBar({
  pct,
  colors,
}: {
  pct: number;
  colors: readonly [string, string];
}) {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [pct, widthAnim]);

  return (
    <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-secondary">
      <AnimatedLinearGradient
        colors={[...colors]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          width: widthAnim.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
          height: "100%",
          borderRadius: 999,
        }}
      />
    </View>
  );
}

function CountdownBadge({ startDate }: { startDate: string }) {
  const days = daysUntil(startDate);
  if (days < 0) return null;

  const label =
    days === 0 ? "Today!" : days === 1 ? "Tomorrow" : `In ${days}d`;

  return (
    <View className="rounded-lg bg-primary/15 px-2 py-1">
      <Caption weight="bold" color="primary">
        {label}
      </Caption>
    </View>
  );
}

export default function TripsScreen() {
  const router = useRouter();
  const { session } = useSession();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [packingProgress, setPackingProgress] = useState<PackingProgressMap>({});
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [tripFilter, setTripFilter] = useState<"upcoming" | "past">("upcoming");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasLoadedOnce = useRef(false);

  const filteredTrips = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return trips.filter((trip) => {
      const isUpcoming = trip.endDate >= today;
      return tripFilter === "upcoming" ? isUpcoming : !isUpcoming;
    });
  }, [tripFilter, trips]);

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

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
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

  async function handleSignOut() {
    setErrorMessage(null);
    setIsSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) setErrorMessage(error.message);
    setIsSigningOut(false);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScreenGradient variant="amber" />
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-24 pt-2">
        {/* Header */}
        <HStack className="items-center justify-between">
          <VStack>
            <Heading variant={1}>Trips</Heading>
            <Text variant="footnote" color="muted">
              You have{" "}
              <Text variant="footnote" weight="bold" color="primary">
                {filteredTrips.length}
              </Text>{" "}
              {tripFilter} {filteredTrips.length === 1 ? "trip" : "trips"}
            </Text>
          </VStack>
          <Button
            variant="ghost"
            isIconOnly
            isRounded
            isLoading={isSigningOut}
            onPress={handleSignOut}
          >
            <IconSymbol name="gearshape" size={22} colorScheme="muted-foreground" />
          </Button>
        </HStack>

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

        {/* Filter pills */}
        <HStack className="mt-5 rounded-xl bg-surface-secondary p-1">
          <Pressable
            className={`flex-1 items-center rounded-lg py-2 ${
              tripFilter === "upcoming" ? "bg-primary" : ""
            }`}
            onPress={() => setTripFilter("upcoming")}
          >
            <Text
              weight="semibold"
              variant="subhead"
              color={tripFilter === "upcoming" ? "primary-foreground" : "muted"}
            >
              Upcoming
            </Text>
          </Pressable>
          <Pressable
            className={`flex-1 items-center rounded-lg py-2 ${
              tripFilter === "past" ? "bg-primary" : ""
            }`}
            onPress={() => setTripFilter("past")}
          >
            <Text
              weight="semibold"
              variant="subhead"
              color={tripFilter === "past" ? "primary-foreground" : "muted"}
            >
              Past
            </Text>
          </Pressable>
        </HStack>

        {/* Trip cards */}
        <VStack className="mt-5">
          {isLoadingTrips ? (
            <VStack className="gap-3">
              <Skeleton className="h-36 w-full rounded-2xl" />
              <Skeleton className="h-36 w-full rounded-2xl" />
            </VStack>
          ) : filteredTrips.length === 0 ? (
            <Card>
              <CardBody>
                <VStack className="items-center py-8 gap-3">
                  <Text className="text-5xl">
                    {tripFilter === "upcoming" ? "🌍" : "📸"}
                  </Text>
                  <Text weight="bold" className="text-lg">
                    {tripFilter === "upcoming"
                      ? "No upcoming trips"
                      : "No past trips yet"}
                  </Text>
                  <Text variant="subhead" color="muted" className="text-center">
                    {tripFilter === "upcoming"
                      ? "Your next adventure is one tap away."
                      : "Your travel memories will appear here."}
                  </Text>
                </VStack>
              </CardBody>
            </Card>
          ) : (
            <VStack className="gap-3">
              {filteredTrips.map((trip) => {
                const gradientColors = TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city;
                const emoji = TRIP_EMOJI[trip.tripType] ?? "✈️";
                const tagline = TRIP_TAGLINE[trip.tripType] ?? "";
                const duration = tripDurationDays(trip.startDate, trip.endDate);
                const progress = packingProgress[trip.id];
                const pct = progress && progress.total > 0
                  ? Math.round((progress.packed / progress.total) * 100)
                  : 0;

                return (
                  <SwipeableRow
                    key={trip.id}
                    onDelete={() => handleDeleteTrip(trip)}
                  >
                    <Pressable
                      onPress={() => router.push(`/(app)/trips/${trip.id}`)}
                    >
                      <Card>
                        <CardBody>
                          <HStack className="items-start justify-between">
                            <HStack className="flex-1 items-center gap-3">
                              <LinearGradient
                                colors={gradientColors}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                                style={{
                                  width: 48,
                                  height: 48,
                                  borderRadius: 14,
                                  alignItems: "center",
                                  justifyContent: "center",
                                }}
                              >
                                <Text className="text-xl">{emoji}</Text>
                              </LinearGradient>

                              <VStack className="flex-1 gap-0.5">
                                <Text weight="bold" className="text-base">
                                  {trip.destination}
                                </Text>
                                <Caption color="muted">{tagline}</Caption>
                              </VStack>
                            </HStack>
                            <CountdownBadge startDate={trip.startDate} />
                          </HStack>

                          <HStack className="mt-4 items-center justify-between">
                            <HStack className="items-center gap-1.5">
                              <IconSymbol name="calendar" size={13} colorScheme="muted-foreground" />
                              <Caption color="muted">
                                {formatDateRange(trip.startDate, trip.endDate)}
                              </Caption>
                            </HStack>
                            <View className="rounded-lg bg-surface-secondary px-2.5 py-1">
                              <Caption weight="semibold" color="muted">
                                {duration}d
                              </Caption>
                            </View>
                          </HStack>

                          {progress && progress.total > 0 && (
                            <HStack className="mt-3 items-center gap-2">
                              <AnimatedProgressBar
                                pct={pct}
                                colors={pct === 100 ? ["#4CAF50", "#66BB6A"] : gradientColors}
                              />
                              <Caption weight="semibold" color={pct === 100 ? "success" : "primary"} className="w-10 text-right">
                                {pct}%
                              </Caption>
                            </HStack>
                          )}
                        </CardBody>
                      </Card>
                    </Pressable>
                  </SwipeableRow>
                );
              })}
            </VStack>
          )}
        </VStack>
      </ScrollView>

      {/* FAB */}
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
          onPress={() => router.push("/(app)/trips/create")}
          className="h-full w-full"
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
    </SafeAreaView>
  );
}
