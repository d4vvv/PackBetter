import { describe, expect, it } from "vitest";

import { validateIsoDate, validateTripInput } from "@/features/trips/validation";

describe("validateIsoDate", () => {
  it("accepts valid ISO date", () => {
    expect(validateIsoDate("2026-03-10")).toBe(true);
  });

  it("rejects invalid calendar date", () => {
    expect(validateIsoDate("2026-02-30")).toBe(false);
  });
});

describe("validateTripInput", () => {
  it("returns null for valid trip payload", () => {
    const result = validateTripInput({
      destination: "Tokyo",
      startDate: "2026-03-10",
      endDate: "2026-03-12",
    });

    expect(result).toBeNull();
  });

  it("returns descriptive error for end date before start date", () => {
    const result = validateTripInput({
      destination: "Tokyo",
      startDate: "2026-03-12",
      endDate: "2026-03-10",
    });

    expect(result).toBe("End date must be on or after start date.");
  });
});
