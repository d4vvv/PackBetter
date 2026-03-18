export type WeatherHint = "cold" | "mild" | "hot" | "rainy";

export type DayForecast = {
  date: string;
  tempMin: number;
  tempMax: number;
  conditions: string;
  icon: string;
};

export type WeatherSummary = {
  source: "forecast" | "inferred";
  hint: WeatherHint;
  avgTempMin: number;
  avgTempMax: number;
  days: DayForecast[];
  description: string;
};
