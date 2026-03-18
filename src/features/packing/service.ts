import { generatePackingListWithAI } from "@/features/packing/ai-generator";
import { generatePackingList } from "@/features/packing/generator";
import { replacePackingItemsForTrip } from "@/features/packing/repository";
import type { WeatherSummary } from "@/features/weather/types";
import type { Database } from "@/types/database";
import type { Trip } from "@/types/domain";

function tripLengthDays(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00Z`).getTime();
  const end = new Date(`${endDate}T00:00:00Z`).getTime();
  const diff = end - start;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(days, 1);
}

type GenerationMode = "quick" | "smart";

export async function generateAndSavePackingListForTrip(
  userId: string,
  trip: Trip,
  mode: GenerationMode = "quick",
  weather?: WeatherSummary | null
) {
  let payload: Database["public"]["Tables"]["packing_items"]["Insert"][];

  if (mode === "smart") {
    try {
      const weatherDesc =
        weather?.source === "forecast"
          ? weather.description
          : undefined;

      const aiInput = {
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        tripType: trip.tripType,
        travelMethod: trip.travelMethod,
        weatherSummary: weatherDesc,
        notes: trip.notes,
      };
      console.log("[PackingService] AI input:", JSON.stringify(aiInput, null, 2));
      const aiItems = await generatePackingListWithAI(aiInput);

      payload = aiItems.map((item) => ({
        trip_id: trip.id,
        user_id: userId,
        item_name: item.name,
        quantity: item.quantity,
        is_packed: false,
        sort_order: item.sortOrder,
        weather_tag: item.category,
      }));
    } catch (err) {
      console.warn("[PackingService] AI generation failed, falling back to deterministic:", err);
      payload = buildDeterministicPayload(userId, trip, weather);
    }
  } else {
    payload = buildDeterministicPayload(userId, trip, weather);
  }

  return replacePackingItemsForTrip(userId, trip.id, payload);
}

function buildDeterministicPayload(
  userId: string,
  trip: Trip,
  weather?: WeatherSummary | null
): Database["public"]["Tables"]["packing_items"]["Insert"][] {
  const generated = generatePackingList({
    tripType: trip.tripType,
    tripLengthDays: tripLengthDays(trip.startDate, trip.endDate),
    destination: trip.destination,
    startDate: trip.startDate,
    endDate: trip.endDate,
    weatherHint: weather?.hint,
  });

  return generated.map((item) => ({
    trip_id: trip.id,
    user_id: userId,
    item_name: item.itemName,
    quantity: item.quantity,
    is_packed: false,
    sort_order: item.sortOrder,
    weather_tag: item.weatherTag ?? null,
  }));
}
