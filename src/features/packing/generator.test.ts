import { describe, expect, it } from "vitest";

import { generatePackingList } from "@/features/packing/generator";

describe("generatePackingList", () => {
  it("returns deterministic items with expected quantity growth", () => {
    const result = generatePackingList({
      tripType: "city",
      tripLengthDays: 3,
      destination: "Berlin",
      startDate: "2026-03-10",
      endDate: "2026-03-12",
    });

    expect(result).toHaveLength(4);
    expect(result[0]).toMatchObject({
      itemName: "T-shirts",
      quantity: 5,
      sortOrder: 0,
    });
    expect(result[1]).toMatchObject({
      itemName: "Pants",
      quantity: 2,
      sortOrder: 1,
    });
  });

  it("clamps extremely short and long trips to safe bounds", () => {
    const oneDay = generatePackingList({
      tripType: "weekend",
      tripLengthDays: 0,
      destination: "Krakow",
      startDate: "2026-05-01",
      endDate: "2026-05-01",
    });

    const longTrip = generatePackingList({
      tripType: "weekend",
      tripLengthDays: 120,
      destination: "Krakow",
      startDate: "2026-05-01",
      endDate: "2026-08-29",
    });

    expect(oneDay[0].quantity).toBe(3);
    expect(longTrip[0].quantity).toBe(17);
  });
});
