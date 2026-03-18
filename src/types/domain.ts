export const TRIP_TYPES = ["city", "beach", "hiking", "business", "weekend"] as const;

export type TripType = (typeof TRIP_TYPES)[number];

export const TRAVEL_METHODS = ["flying", "driving", "train", "bus", "cruise", "other"] as const;

export type TravelMethod = (typeof TRAVEL_METHODS)[number];

export type Trip = {
  id: string;
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  tripType: TripType;
  travelMethod: TravelMethod | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PackingItem = {
  id: string;
  tripId: string;
  itemName: string;
  quantity: number;
  isPacked: boolean;
  sortOrder: number;
  weatherTag?: string | null;
  createdAt: string;
  updatedAt: string;
};
