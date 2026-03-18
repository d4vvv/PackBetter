import { supabase } from "@/lib/supabase";
import { env } from "@/lib/env";
import type { TripType } from "@/types/domain";

export type AiGenerationInput = {
  destination: string;
  startDate: string;
  endDate: string;
  tripType: TripType;
  travelMethod?: string | null;
  weatherSummary?: string;
  notes?: string | null;
};

export type AiGeneratedItem = {
  name: string;
  category: string;
  quantity: number;
  sortOrder: number;
};

export async function generatePackingListWithAI(
  input: AiGenerationInput
): Promise<AiGeneratedItem[]> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("No active session — please sign in again");
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Session expired — please sign in again");
  }

  console.log("[AI Generator] Token preview:", session.access_token.substring(0, 20) + "...");
  console.log("[AI Generator] Token length:", session.access_token.length);

  const url = `${env.supabaseUrl}/functions/v1/generate-packing-list`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
      apikey: env.supabaseAnonKey,
    },
    body: JSON.stringify(input),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("[AI Generator] Edge function error:", res.status, body);
    throw new Error(`Edge function error ${res.status}: ${body}`);
  }

  const data = await res.json();

  if (!data?.items || !Array.isArray(data.items)) {
    throw new Error("Invalid response from AI service");
  }

  return data.items as AiGeneratedItem[];
}
