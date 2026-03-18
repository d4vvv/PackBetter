export const COLORS = {
  primaryAmber: "hsla(25, 95%, 55%, 1)",
  primaryAmberHex: "#F08C28",
  secondaryCoral: "hsla(12, 80%, 65%, 1)",
  primaryAmberDark: "hsla(25, 95%, 60%, 1)",
  secondaryCoralDark: "hsla(12, 75%, 60%, 1)",
} as const;

export const TRIP_GRADIENTS: Record<string, [string, string]> = {
  city: ["#F2994A", "#F2C572"],
  beach: ["#EB5757", "#F2994A"],
  hiking: ["#8BA888", "#B5C9A8"],
  business: ["#7C6E8A", "#A99ABF"],
  weekend: ["#E08DAC", "#F2C572"],
};
