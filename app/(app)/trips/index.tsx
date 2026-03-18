import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useRouter } from "expo-router";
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

import { TRIP_GRADIENTS } from "@/lib/theme";
import { supabase } from "@/lib/supabase";
import { listTripsByUser } from "@/features/trips/repository";
import { useSession } from "@/providers/session-provider";
import type { Trip } from "@/types/domain";

export default function TripsScreen() {
  const router = useRouter();
  const { session } = useSession();

  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const [tripFilter, setTripFilter] = useState<"upcoming" | "past">("upcoming");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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
    setIsLoadingTrips(true);
    try {
      const data = await listTripsByUser(session.user.id);
      setTrips(data);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Could not load trips."
      );
    } finally {
      setIsLoadingTrips(false);
    }
  }, [session?.user.id]);

  useEffect(() => {
    void loadTrips();
  }, [loadTrips]);

  async function handleSignOut() {
    setErrorMessage(null);
    setIsSigningOut(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setErrorMessage(error.message);
    }
    setIsSigningOut(false);
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-24 pt-2">
        <HStack className="items-center justify-between">
          <VStack>
            <Heading variant={2}>Smart Packing</Heading>
            <Text variant="footnote" color="muted">
              Plan better, pack smarter
            </Text>
          </VStack>
          <Button
            variant="ghost"
            isIconOnly
            isRounded
            isLoading={isSigningOut}
            onPress={handleSignOut}
          >
            <IconSymbol name="gearshape" size={22} color="muted" />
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
            Retry loading trips
          </Button>
        ) : null}

        {/* Trips list */}
        <VStack className="mt-6">
          <HStack className="mb-3 items-center justify-between">
            <Heading variant={3}>My Trips</Heading>
            <HStack className="rounded-full bg-surface-secondary p-1">
              <Pressable
                className={`rounded-full px-3 py-1.5 ${
                  tripFilter === "upcoming" ? "bg-primary" : ""
                }`}
                onPress={() => setTripFilter("upcoming")}
              >
                <Caption
                  weight="semibold"
                  color={tripFilter === "upcoming" ? "primary-foreground" : "muted"}
                >
                  Upcoming
                </Caption>
              </Pressable>
              <Pressable
                className={`rounded-full px-3 py-1.5 ${
                  tripFilter === "past" ? "bg-primary" : ""
                }`}
                onPress={() => setTripFilter("past")}
              >
                <Caption
                  weight="semibold"
                  color={tripFilter === "past" ? "primary-foreground" : "muted"}
                >
                  Past
                </Caption>
              </Pressable>
            </HStack>
          </HStack>

          {isLoadingTrips ? (
            <VStack className="gap-3">
              <Skeleton className="h-40 w-full rounded-3xl" />
              <Skeleton className="h-40 w-full rounded-3xl" />
            </VStack>
          ) : filteredTrips.length === 0 ? (
            <Card>
              <CardBody>
                <VStack className="items-center py-6 gap-3">
                  <View className="h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                    <IconSymbol name="airplane" size={28} color="primary" />
                  </View>
                  <Text weight="semibold">No trips yet</Text>
                  <Text variant="subhead" color="muted" className="text-center">
                    Tap the + button to plan your first adventure.
                  </Text>
                </VStack>
              </CardBody>
            </Card>
          ) : (
            <VStack className="gap-3">
              {filteredTrips.map((trip) => {
                const colors = TRIP_GRADIENTS[trip.tripType] ?? TRIP_GRADIENTS.city;
                return (
                  <Pressable
                    key={trip.id}
                    onPress={() => router.push(`/(app)/trips/${trip.id}`)}
                  >
                    <LinearGradient
                      colors={colors}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      className="rounded-3xl p-5"
                    >
                      <HStack className="items-center justify-between">
                        <Caption color="inherit" className="text-white/90">
                          {trip.destination}
                        </Caption>
                        <View className="rounded-full bg-white/25 px-2 py-1">
                          <Caption color="inherit" className="text-white">
                            {trip.tripType}
                          </Caption>
                        </View>
                      </HStack>
                      <Heading variant={2} className="mt-2 text-white">
                        {trip.tripType === "weekend"
                          ? "Weekend Escape"
                          : `${trip.tripType[0].toUpperCase()}${trip.tripType.slice(1)} Trip`}
                      </Heading>
                      <Text variant="subhead" className="mt-2 text-white/90">
                        {trip.startDate} — {trip.endDate}
                      </Text>
                      <HStack className="mt-4 items-center justify-end">
                        <Caption weight="semibold" color="inherit" className="text-white">
                          Open ›
                        </Caption>
                      </HStack>
                    </LinearGradient>
                  </Pressable>
                );
              })}
            </VStack>
          )}
        </VStack>
      </ScrollView>

      {/* Floating action button */}
      <Pressable
        onPress={() => router.push("/(app)/trips/create")}
        className="absolute bottom-28 right-5 h-14 w-14 items-center justify-center rounded-full bg-primary shadow-lg"
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.25,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        <IconSymbol name="plus" size={24} color="primary-foreground" />
      </Pressable>
    </SafeAreaView>
  );
}
