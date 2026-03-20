export const COLORS = {
  primaryAmber: "hsla(25, 95%, 55%, 1)",
  primaryAmberHex: "#F08C28",
  secondaryCoral: "hsla(12, 80%, 65%, 1)",
  secondaryCoralHex: "#E07A5F",
  primaryAmberDark: "hsla(25, 95%, 60%, 1)",
  secondaryCoralDark: "hsla(12, 75%, 60%, 1)",
  muted: "#9CA3AF",
} as const;

export const ICON_COLOR = {
  primary: COLORS.primaryAmberHex,
  secondary: COLORS.secondaryCoralHex,
  muted: COLORS.muted,
} as const;

export const SCREEN_GRADIENT = {
  dark: {
    amber: ["rgba(240, 140, 40, 0.18)", "rgba(240, 140, 40, 0.06)", "transparent"] as const,
    coral: ["rgba(235, 87, 87, 0.14)", "rgba(235, 87, 87, 0.04)", "transparent"] as const,
    warm: ["rgba(240, 140, 40, 0.16)", "rgba(235, 87, 87, 0.06)", "transparent"] as const,
  },
  light: {
    amber: ["rgba(240, 140, 40, 0.08)", "rgba(240, 140, 40, 0.03)", "transparent"] as const,
    coral: ["rgba(235, 87, 87, 0.06)", "rgba(235, 87, 87, 0.02)", "transparent"] as const,
    warm: ["rgba(240, 140, 40, 0.07)", "rgba(235, 87, 87, 0.03)", "transparent"] as const,
  },
} as const;

export const TRIP_GRADIENTS: Record<string, [string, string]> = {
  city: ["#F2994A", "#F2C572"],
  beach: ["#EB5757", "#F2994A"],
  hiking: ["#8BA888", "#B5C9A8"],
  business: ["#7C6E8A", "#A99ABF"],
  weekend: ["#E08DAC", "#F2C572"],
};

export const TRIP_EMOJI: Record<string, string> = {
  city: "🏙️",
  beach: "🏖️",
  hiking: "🥾",
  business: "💼",
  weekend: "✨",
};

export const TRIP_TAGLINE: Record<string, string> = {
  city: "Explore the streets",
  beach: "Sun, sand & waves",
  hiking: "Into the wild",
  business: "All business",
  weekend: "Quick getaway",
};

export function formatDateRange(startDate: string, endDate: string): string {
  const fmt = (iso: string) => {
    const d = new Date(`${iso}T00:00:00`);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };
  return `${fmt(startDate)} – ${fmt(endDate)}`;
}

export function daysUntil(startDate: string): number {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const start = new Date(`${startDate}T00:00:00`);
  return Math.ceil((start.getTime() - now.getTime()) / 86_400_000);
}

export function tripDurationDays(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00`).getTime();
  const e = new Date(`${endDate}T00:00:00`).getTime();
  return Math.max(1, Math.floor((e - s) / 86_400_000) + 1);
}
