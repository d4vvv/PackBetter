import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";

interface RequestBody {
  destination: string;
  startDate: string;
  endDate: string;
  tripType: string;
  travelMethod?: string;
  weatherSummary?: string;
  notes?: string;
}

interface AiPackingItem {
  name: string;
  category: string;
  quantity: number;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: "Missing authorization header" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new Response(
      JSON.stringify({ error: "Unauthorized" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const { destination, startDate, endDate, tripType, travelMethod, weatherSummary, notes } =
    (await req.json()) as RequestBody;

  console.log("[generate-packing-list] Received:", { destination, tripType, travelMethod, notes, weatherSummary: !!weatherSummary });

  if (!destination || !startDate || !endDate || !tripType) {
    return new Response(
      JSON.stringify({ error: "Missing required fields: destination, startDate, endDate, tripType" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const startMs = new Date(`${startDate}T00:00:00Z`).getTime();
  const endMs = new Date(`${endDate}T00:00:00Z`).getTime();
  const tripDays = Math.max(1, Math.floor((endMs - startMs) / 86_400_000) + 1);

  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  if (!openaiKey) {
    return new Response(
      JSON.stringify({ error: "OpenAI API key not configured" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const weatherClause = weatherSummary
    ? `\nWeather information for this trip: ${weatherSummary}\nUse this weather data to adjust packing recommendations — add weather-appropriate clothing, rain gear if rainy, sun protection if hot, warm layers if cold.`
    : "\nNo weather data is available. Infer likely weather conditions based on the destination and travel dates, and adjust packing items accordingly.";

  const systemPrompt = `You are a smart travel packing assistant. 
Given the trip details, generate a practical packing list.
Return ONLY a JSON object with a single key "items" containing an array of objects.
Each object must have: "name" (string), "category" (string, one of: clothing, toiletries, electronics, documents, gear, accessories, other), "quantity" (number).
Be practical — consider the destination, trip type, duration, and weather.
Do not include obvious items like "passport" for domestic trips.
Keep quantities realistic based on trip length of ${tripDays} day(s).
IMPORTANT: If the traveler mentions specific items or needs in their notes, you MUST include every single one of those items in the packing list. Treat the traveler's notes as hard requirements — never omit anything they explicitly ask for.${weatherClause}`;

  const travelClause = travelMethod
    ? `\nThe traveler is getting there by ${travelMethod}. Consider luggage constraints for this travel method (e.g. carry-on limits for flying, flexible space for driving).`
    : "";

  const notesClause = notes
    ? `\nCRITICAL — The traveler specifically requested these items/needs and they MUST appear in the list: "${notes}"`
    : "";

  const userPrompt = `Generate a packing list for a ${tripType} trip to ${destination} from ${startDate} to ${endDate} (${tripDays} days).${travelClause}${notesClause}`;

  try {
    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.3,
        max_tokens: 1000,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!openaiRes.ok) {
      const errorBody = await openaiRes.text();
      console.error("OpenAI error:", openaiRes.status, errorBody);
      return new Response(
        JSON.stringify({ error: "Failed to generate packing list from AI" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const completion = await openaiRes.json();
    const content = completion.choices?.[0]?.message?.content;

    if (!content) {
      return new Response(
        JSON.stringify({ error: "Empty response from AI" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const parsed = JSON.parse(content) as { items: AiPackingItem[] };

    if (!Array.isArray(parsed.items)) {
      return new Response(
        JSON.stringify({ error: "Invalid AI response structure" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const items = parsed.items.map((item, index) => ({
      name: String(item.name),
      category: String(item.category),
      quantity: Math.max(1, Math.min(99, Math.round(Number(item.quantity) || 1))),
      sortOrder: index,
    }));

    return new Response(
      JSON.stringify({ items }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err) {
    console.error("Edge function error:", err);
    return new Response(
      JSON.stringify({ error: "Internal error generating packing list" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
