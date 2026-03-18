import { Pressable } from "react-native";
import { Caption, Text, VStack } from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

type DatePickerFieldProps = {
  label: string;
  value: string;
  isActive?: boolean;
  onPress: () => void;
  placeholder?: string;
};

function formatDisplay(iso: string): string {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00`);
  if (isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function DatePickerField({
  label,
  value,
  isActive,
  onPress,
  placeholder = "Select date",
}: DatePickerFieldProps) {
  return (
    <VStack className="gap-1.5">
      <Caption weight="medium" color="muted">
        {label}
      </Caption>

      <Pressable
        onPress={onPress}
        className={`flex-row items-center justify-between rounded-xl border px-4 py-3 ${
          isActive
            ? "border-primary bg-primary/5"
            : "border-border bg-surface-secondary"
        }`}
      >
        <Text variant="callout" color={value ? "default" : "muted"}>
          {value ? formatDisplay(value) : placeholder}
        </Text>
        <IconSymbol
          name="calendar"
          size={18}
          color={isActive ? "primary" : "muted"}
        />
      </Pressable>
    </VStack>
  );
}

export function parseOrToday(iso: string): Date {
  if (!iso) return new Date();
  const parsed = new Date(`${iso}T00:00:00`);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function toLocalIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
