import { supabase } from "@/lib/supabase";
import type { WeatherSummary } from "./types";

const FORECAST_HORIZON_DAYS = 7;

function daysUntilTrip(startDate: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const start = new Date(`${startDate}T00:00:00`);
  return Math.floor((start.getTime() - now.getTime()) / 86_400_000);
}

function buildInferredSummary(destination: string, startDate: string, endDate: string): WeatherSummary {
  return {
    source: "inferred",
    hint: "mild",
    avgTempMin: 0,
    avgTempMax: 0,
    days: [],
    description: `Trip to ${destination} is more than a week out — weather will be inferred by AI when generating your packing list.`,
  };
}

export async function fetchWeatherForTrip(
  destination: string,
  startDate: string,
  endDate: string
): Promise<WeatherSummary> {
  const daysAway = daysUntilTrip(startDate);

  if (daysAway > FORECAST_HORIZON_DAYS) {
    return buildInferredSummary(destination, startDate, endDate);
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  const { data, error } = await supabase.functions.invoke("get-weather", {
    body: { destination, startDate, endDate },
    headers: session?.access_token
      ? { Authorization: `Bearer ${session.access_token}` }
      : undefined,
  });

  if (error || !data?.hint) {
    return buildInferredSummary(destination, startDate, endDate);
  }

  return data as WeatherSummary;
}
