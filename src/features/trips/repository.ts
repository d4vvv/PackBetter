import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";
import type { TravelMethod, Trip, TripType } from "@/types/domain";

type TripRow = Database["public"]["Tables"]["trips"]["Row"];

export type CreateTripInput = {
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  tripType: TripType;
  travelMethod?: TravelMethod | null;
  notes?: string | null;
};

function mapTrip(row: TripRow): Trip {
  return {
    id: row.id,
    userId: row.user_id,
    destination: row.destination,
    startDate: row.start_date,
    endDate: row.end_date,
    tripType: row.trip_type,
    travelMethod: (row.travel_method as TravelMethod) ?? null,
    notes: row.notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listTripsByUser(userId: string): Promise<Trip[]> {
  const { data, error } = await supabase
    .from("trips")
    .select("*")
    .eq("user_id", userId)
    .order("start_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as TripRow[];
  return rows.map(mapTrip);
}

export async function getTripById(userId: string, tripId: string): Promise<Trip | null> {
  const { data, error } = await supabase
    .from("trips")
    .select("*")
    .eq("id", tripId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return mapTrip(data as TripRow);
}

export async function deleteTrip(userId: string, tripId: string): Promise<void> {
  const { error } = await supabase
    .from("trips")
    .delete()
    .eq("id", tripId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function createTrip(input: CreateTripInput): Promise<Trip> {
  const { data, error } = await supabase
    .from("trips")
    .insert({
      user_id: input.userId,
      destination: input.destination,
      start_date: input.startDate,
      end_date: input.endDate,
      trip_type: input.tripType,
      travel_method: input.travelMethod ?? null,
      notes: input.notes ?? null,
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapTrip(data as TripRow);
}
