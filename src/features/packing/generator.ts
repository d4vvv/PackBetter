import type { TripType } from "@/types/domain";

export type GenerationContext = {
  tripType: TripType;
  tripLengthDays: number;
  destination: string;
  startDate: string;
  endDate: string;
  weatherHint?: "cold" | "mild" | "hot" | "rainy";
};

export type PackingTemplateItem = {
  key: string;
  baseQuantity: number;
  perDayMultiplier?: number;
  minQuantity?: number;
  weatherTags?: string[];
};

export type GeneratedPackingItem = {
  itemName: string;
  quantity: number;
  weatherTag?: string;
  sortOrder: number;
};

const TEMPLATES: Record<TripType, PackingTemplateItem[]> = {
  city: [
    { key: "T-shirts", baseQuantity: 2, perDayMultiplier: 0.7 },
    { key: "Pants", baseQuantity: 1, perDayMultiplier: 0.3 },
    { key: "Sneakers", baseQuantity: 1 },
    { key: "Phone charger", baseQuantity: 1 },
  ],
  beach: [
    { key: "Swimsuit", baseQuantity: 1, perDayMultiplier: 0.4 },
    { key: "Flip-flops", baseQuantity: 1 },
    { key: "Sunscreen", baseQuantity: 1, weatherTags: ["hot"] },
    { key: "T-shirts", baseQuantity: 2, perDayMultiplier: 0.8 },
  ],
  hiking: [
    { key: "Hiking socks (pair)", baseQuantity: 2, perDayMultiplier: 0.8 },
    { key: "Hiking pants", baseQuantity: 1, perDayMultiplier: 0.4 },
    { key: "Trail shoes", baseQuantity: 1 },
    { key: "Water bottle", baseQuantity: 1 },
  ],
  business: [
    { key: "Shirts", baseQuantity: 2, perDayMultiplier: 0.8 },
    { key: "Formal pants", baseQuantity: 1, perDayMultiplier: 0.4 },
    { key: "Blazer", baseQuantity: 1 },
    { key: "Laptop charger", baseQuantity: 1 },
  ],
  weekend: [
    { key: "T-shirts", baseQuantity: 2, perDayMultiplier: 0.5 },
    { key: "Pants", baseQuantity: 1 },
    { key: "Sneakers", baseQuantity: 1 },
    { key: "Toiletry kit", baseQuantity: 1 },
  ],
};

const WEATHER_EXTRAS: Record<string, PackingTemplateItem[]> = {
  cold: [
    { key: "Warm jacket", baseQuantity: 1, weatherTags: ["cold"] },
    { key: "Thermal layers", baseQuantity: 1, perDayMultiplier: 0.3, weatherTags: ["cold"] },
    { key: "Gloves", baseQuantity: 1, weatherTags: ["cold"] },
    { key: "Scarf", baseQuantity: 1, weatherTags: ["cold"] },
  ],
  hot: [
    { key: "Sunscreen", baseQuantity: 1, weatherTags: ["hot"] },
    { key: "Sunglasses", baseQuantity: 1, weatherTags: ["hot"] },
    { key: "Hat / Cap", baseQuantity: 1, weatherTags: ["hot"] },
    { key: "Extra water bottle", baseQuantity: 1, weatherTags: ["hot"] },
  ],
  rainy: [
    { key: "Rain jacket", baseQuantity: 1, weatherTags: ["rainy"] },
    { key: "Compact umbrella", baseQuantity: 1, weatherTags: ["rainy"] },
    { key: "Waterproof bag", baseQuantity: 1, weatherTags: ["rainy"] },
  ],
};

function clampTripLength(days: number) {
  if (days < 1) return 1;
  if (days > 30) return 30;
  return days;
}

function quantityFor(template: PackingTemplateItem, days: number) {
  const variable = template.perDayMultiplier ? days * template.perDayMultiplier : 0;
  const raw = template.baseQuantity + variable;
  const rounded = Math.ceil(raw);
  return Math.max(template.minQuantity ?? 1, rounded);
}

export function generatePackingList(context: GenerationContext): GeneratedPackingItem[] {
  const safeLength = clampTripLength(context.tripLengthDays);
  const baseTemplate = TEMPLATES[context.tripType];

  const weatherItems =
    context.weatherHint && context.weatherHint !== "mild"
      ? WEATHER_EXTRAS[context.weatherHint] ?? []
      : [];

  const combined = [...baseTemplate, ...weatherItems];

  // Deduplicate by key (weather extras may overlap with base template, e.g. sunscreen)
  const seen = new Set<string>();
  const deduplicated: PackingTemplateItem[] = [];
  for (const item of combined) {
    if (!seen.has(item.key)) {
      seen.add(item.key);
      deduplicated.push(item);
    }
  }

  return deduplicated.map((item, index) => ({
    itemName: item.key,
    quantity: quantityFor(item, safeLength),
    weatherTag: item.weatherTags?.[0],
    sortOrder: index,
  }));
}
