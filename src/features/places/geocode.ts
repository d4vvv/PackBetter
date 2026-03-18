export type PlaceSuggestion = {
  id: string;
  name: string;
  displayName: string;
  country: string;
};

const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const PLACE_TYPES = new Set([
  "city",
  "town",
  "village",
  "municipality",
  "hamlet",
  "suburb",
  "borough",
  "administrative",
]);

type NominatimResult = {
  place_id: number;
  type: string;
  display_name: string;
  name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
};

function buildDisplayName(result: NominatimResult): string {
  const addr = result.address;
  if (!addr) return result.display_name.split(",").slice(0, 2).join(",").trim();

  const place = addr.city ?? addr.town ?? addr.village ?? result.name;
  const parts = [place];
  if (addr.state) parts.push(addr.state);
  if (addr.country) parts.push(addr.country);
  return parts.join(", ");
}

export async function searchPlaces(
  query: string,
  signal?: AbortSignal
): Promise<PlaceSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    q: trimmed,
    format: "jsonv2",
    addressdetails: "1",
    limit: "8",
    "accept-language": "en",
  });

  const res = await fetch(`${NOMINATIM_URL}?${params}`, {
    headers: { "User-Agent": "SmartPackingListApp/1.0" },
    signal,
  });

  if (!res.ok) return [];

  const data = (await res.json()) as NominatimResult[];

  const seen = new Set<string>();

  return data
    .filter((r) => PLACE_TYPES.has(r.type))
    .reduce<PlaceSuggestion[]>((acc, r) => {
      const display = buildDisplayName(r);
      if (seen.has(display)) return acc;
      seen.add(display);
      acc.push({
        id: String(r.place_id),
        name: r.address?.city ?? r.address?.town ?? r.address?.village ?? r.name,
        displayName: display,
        country: r.address?.country ?? "",
      });
      return acc;
    }, [])
    .slice(0, 5);
}
