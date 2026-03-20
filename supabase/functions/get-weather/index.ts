import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

interface RequestBody {
  destination: string;
  startDate: string;
  endDate: string;
}

interface GeoResult {
  lat: number;
  lon: number;
  name: string;
  country: string;
}

interface OwmForecastEntry {
  dt: number;
  main: { temp_min: number; temp_max: number };
  weather: { main: string; icon: string }[];
}

interface DayForecast {
  date: string;
  tempMin: number;
  tempMax: number;
  conditions: string;
  icon: string;
}

type WeatherHint = "freezing" | "cold" | "cool" | "mild" | "warm" | "hot" | "rainy";

function deriveHint(
  avgTempMin: number,
  avgTempMax: number,
  conditions: string[]
): WeatherHint {
  const hasRain = conditions.some((c) =>
    /rain|drizzle|thunderstorm/i.test(c)
  );
  if (hasRain) return "rainy";

  const avgTemp = (avgTempMin + avgTempMax) / 2;
  if (avgTemp <= 0) return "freezing";
  if (avgTemp <= 10) return "cold";
  if (avgTemp <= 17) return "cool";
  if (avgTemp <= 25) return "mild";
  if (avgTemp <= 32) return "warm";
  return "hot";
}

function buildDescription(
  hint: WeatherHint,
  avgMin: number,
  avgMax: number
): string {
  const temp = `${Math.round(avgMin)}–${Math.round(avgMax)}°C`;
  switch (hint) {
    case "freezing":
      return `Freezing conditions expected, ${temp}. Pack heavy insulation and thermal layers.`;
    case "cold":
      return `Cold weather expected, ${temp}. Pack warm layers and a winter coat.`;
    case "cool":
      return `Cool weather expected, ${temp}. Bring a jacket and layers.`;
    case "warm":
      return `Warm weather expected, ${temp}. Pack light clothing and stay hydrated.`;
    case "hot":
      return `Hot weather expected, ${temp}. Pack light clothing and sun protection.`;
    case "rainy":
      return `Rain likely, ${temp}. Bring waterproof gear.`;
    case "mild":
      return `Mild weather expected, ${temp}. A light layer will do.`;
  }
}

const JSON_HEADERS = { ...corsHeaders, "Content-Type": "application/json" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: "Missing authorization header" }),
      { status: 401, headers: JSON_HEADERS }
    );
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  const { destination, startDate, endDate } =
    (await req.json()) as RequestBody;

  if (!destination || !startDate || !endDate) {
    return new Response(
      JSON.stringify({
        error: "Missing required fields: destination, startDate, endDate",
      }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const owmKey = Deno.env.get("OPENWEATHERMAP_API_KEY");
  if (!owmKey) {
    return new Response(
      JSON.stringify({ error: "OpenWeatherMap API key not configured" }),
      { status: 500, headers: JSON_HEADERS }
    );
  }

  try {
    // Geocode the destination
    const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(destination)}&limit=1&appid=${owmKey}`;
    const geoRes = await fetch(geoUrl);

    if (!geoRes.ok) {
      return new Response(
        JSON.stringify({ error: "Failed to geocode destination" }),
        { status: 502, headers: JSON_HEADERS }
      );
    }

    const geoData = (await geoRes.json()) as GeoResult[];
    if (geoData.length === 0) {
      return new Response(
        JSON.stringify({ error: `Could not find location: ${destination}` }),
        { status: 404, headers: JSON_HEADERS }
      );
    }

    const { lat, lon } = geoData[0];

    // Fetch 5-day / 3-hour forecast
    const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${owmKey}`;
    const forecastRes = await fetch(forecastUrl);

    if (!forecastRes.ok) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch weather forecast" }),
        { status: 502, headers: JSON_HEADERS }
      );
    }

    const forecastData = (await forecastRes.json()) as {
      list: OwmForecastEntry[];
    };

    // Aggregate 3-hour entries into daily summaries
    const dailyMap = new Map<
      string,
      { mins: number[]; maxes: number[]; conditions: string[]; icons: string[] }
    >();

    for (const entry of forecastData.list) {
      const date = new Date(entry.dt * 1000).toISOString().slice(0, 10);

      // Only include days within the trip range
      if (date < startDate || date > endDate) continue;

      if (!dailyMap.has(date)) {
        dailyMap.set(date, { mins: [], maxes: [], conditions: [], icons: [] });
      }
      const day = dailyMap.get(date)!;
      day.mins.push(entry.main.temp_min);
      day.maxes.push(entry.main.temp_max);
      if (entry.weather[0]) {
        day.conditions.push(entry.weather[0].main);
        day.icons.push(entry.weather[0].icon);
      }
    }

    const days: DayForecast[] = [];
    for (const [date, data] of dailyMap.entries()) {
      days.push({
        date,
        tempMin: Math.round(Math.min(...data.mins) * 10) / 10,
        tempMax: Math.round(Math.max(...data.maxes) * 10) / 10,
        conditions: mostFrequent(data.conditions),
        icon: mostFrequent(data.icons),
      });
    }

    days.sort((a, b) => a.date.localeCompare(b.date));

    if (days.length === 0) {
      return new Response(
        JSON.stringify({
          error: "No forecast data available for this trip's date range",
        }),
        { status: 404, headers: JSON_HEADERS }
      );
    }

    const avgTempMin =
      Math.round((days.reduce((s, d) => s + d.tempMin, 0) / days.length) * 10) / 10;
    const avgTempMax =
      Math.round((days.reduce((s, d) => s + d.tempMax, 0) / days.length) * 10) / 10;

    const allConditions = days.map((d) => d.conditions);
    const hint = deriveHint(avgTempMin, avgTempMax, allConditions);
    const description = buildDescription(hint, avgTempMin, avgTempMax);

    return new Response(
      JSON.stringify({
        source: "forecast",
        hint,
        avgTempMin,
        avgTempMax,
        days,
        description,
      }),
      { status: 200, headers: JSON_HEADERS }
    );
  } catch (err) {
    console.error("get-weather error:", err);
    return new Response(
      JSON.stringify({ error: "Internal error fetching weather" }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
});

function mostFrequent(items: string[]): string {
  const counts = new Map<string, number>();
  for (const item of items) {
    counts.set(item, (counts.get(item) ?? 0) + 1);
  }
  let best = items[0] ?? "Clear";
  let bestCount = 0;
  for (const [key, count] of counts) {
    if (count > bestCount) {
      best = key;
      bestCount = count;
    }
  }
  return best;
}
