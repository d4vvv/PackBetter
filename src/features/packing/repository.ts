import { supabase } from "@/lib/supabase";
import type { Database } from "@/types/database";
import type { PackingItem } from "@/types/domain";

type PackingItemRow = Database["public"]["Tables"]["packing_items"]["Row"];
type PackingItemInsert = Database["public"]["Tables"]["packing_items"]["Insert"];

function mapPackingItem(row: PackingItemRow): PackingItem {
  return {
    id: row.id,
    tripId: row.trip_id,
    itemName: row.item_name,
    quantity: row.quantity,
    isPacked: row.is_packed,
    sortOrder: row.sort_order,
    weatherTag: row.weather_tag,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export type PackingProgressMap = Record<string, { packed: number; total: number }>;

export async function getPackingProgressByUser(userId: string): Promise<PackingProgressMap> {
  const { data, error } = await supabase
    .from("packing_items")
    .select("trip_id, is_packed")
    .eq("user_id", userId);

  if (error) throw new Error(error.message);

  const map: PackingProgressMap = {};
  for (const row of data ?? []) {
    const tripId = row.trip_id as string;
    if (!map[tripId]) map[tripId] = { packed: 0, total: 0 };
    map[tripId].total += 1;
    if (row.is_packed) map[tripId].packed += 1;
  }
  return map;
}

export async function listPackingItemsByTrip(userId: string, tripId: string): Promise<PackingItem[]> {
  const { data, error } = await supabase
    .from("packing_items")
    .select("*")
    .eq("user_id", userId)
    .eq("trip_id", tripId)
    .order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as PackingItemRow[];
  return rows.map(mapPackingItem);
}

export async function replacePackingItemsForTrip(
  userId: string,
  tripId: string,
  items: PackingItemInsert[],
): Promise<PackingItem[]> {
  const { error: deleteError } = await supabase
    .from("packing_items")
    .delete()
    .eq("user_id", userId)
    .eq("trip_id", tripId);

  if (deleteError) {
    throw new Error(deleteError.message);
  }

  if (items.length === 0) {
    return [];
  }

  const { data, error } = await supabase.from("packing_items").insert(items).select("*").order("sort_order", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as PackingItemRow[];
  return rows.map(mapPackingItem);
}

export async function addPackingItem(args: {
  userId: string;
  tripId: string;
  itemName: string;
  quantity: number;
  weatherTag?: string | null;
}): Promise<PackingItem> {
  const { data, error } = await supabase
    .from("packing_items")
    .insert({
      user_id: args.userId,
      trip_id: args.tripId,
      item_name: args.itemName,
      quantity: args.quantity,
      is_packed: false,
      sort_order: Math.floor(Date.now() / 1000) % 2_147_483_647,
      ...(args.weatherTag ? { weather_tag: args.weatherTag } : {}),
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapPackingItem(data as PackingItemRow);
}

export async function deletePackingItem(args: {
  userId: string;
  itemId: string;
}): Promise<void> {
  const { error } = await supabase
    .from("packing_items")
    .delete()
    .eq("id", args.itemId)
    .eq("user_id", args.userId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function setPackingItemPackedState(args: {
  userId: string;
  itemId: string;
  isPacked: boolean;
}): Promise<PackingItem> {
  const { data, error } = await supabase
    .from("packing_items")
    .update({ is_packed: args.isPacked })
    .eq("id", args.itemId)
    .eq("user_id", args.userId)
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapPackingItem(data as PackingItemRow);
}
