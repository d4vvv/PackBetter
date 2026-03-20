import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { Caption, HStack, Text, useColorScheme } from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

type CalendarPickerProps = {
  startDate: string | null;
  endDate: string | null;
  onSelectDate: (iso: string) => void;
  minDate?: Date;
};

const DAY_LABELS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function toIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMonthDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const startDow = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: (number | null)[] = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function CalendarPicker({
  startDate,
  endDate,
  onSelectDate,
  minDate,
}: CalendarPickerProps) {
  const { isDarkTheme } = useColorScheme();
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const minIso = minDate ? toIso(minDate) : null;

  const cells = useMemo(
    () => getMonthDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  function handlePrev() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNext() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    rows.push(cells.slice(i, i + 7));
  }

  function isoForDay(day: number) {
    return `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  const rangeBandColor = isDarkTheme ? "rgba(240,140,40,0.12)" : "rgba(240,140,40,0.10)";
  const disabledColor = isDarkTheme ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.2)";
  const defaultDayColor = isDarkTheme ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.85)";
  const todayBorderColor = isDarkTheme ? "rgba(240,140,40,0.3)" : "rgba(240,140,40,0.4)";

  return (
    <View
      className="rounded-3xl border border-black/[0.06] bg-white px-3 pb-5 pt-5 dark:border-white/[0.06] dark:bg-white/[0.04]"
      style={isDarkTheme ? undefined : { shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8 }}
    >
      {/* Month header */}
      <HStack className="mb-6 items-center justify-between px-2">
        <Pressable onPress={handlePrev} hitSlop={16}>
          <IconSymbol name="chevron.left" size={18} colorScheme="muted-foreground" />
        </Pressable>
        <Text weight="bold" className="text-lg">
          {MONTH_NAMES[viewMonth]} {viewYear}
        </Text>
        <Pressable onPress={handleNext} hitSlop={16}>
          <IconSymbol name="chevron.right" size={18} colorScheme="muted-foreground" />
        </Pressable>
      </HStack>

      {/* Day of week headers */}
      <HStack className="mb-3 px-1">
        {DAY_LABELS.map((label) => (
          <View key={label} className="flex-1 items-center">
            <Caption weight="bold" color="muted" className="text-[11px] tracking-widest">
              {label}
            </Caption>
          </View>
        ))}
      </HStack>

      {/* Day grid */}
      {rows.map((row, rowIdx) => (
        <HStack key={rowIdx} className="px-1">
          {row.map((day, colIdx) => {
            if (day == null) {
              return <View key={`e-${colIdx}`} className="flex-1 py-3" />;
            }

            const iso = isoForDay(day);
            const isStart = startDate === iso;
            const isEnd = endDate === iso;
            const hasRange = !!startDate && !!endDate;
            const inRange = hasRange && iso > startDate! && iso < endDate!;
            const isSelected = isStart || isEnd;
            const isToday = toIso(now) === iso;
            const isDisabled = minIso != null && iso < minIso;

            const isRangeStart = isStart && hasRange;
            const isRangeEnd = isEnd && hasRange;
            const showRangeBand = inRange || isRangeStart || isRangeEnd;

            return (
              <View key={iso} className="flex-1">
                {showRangeBand ? (
                  <View
                    className="absolute h-11"
                    style={{
                      backgroundColor: rangeBandColor,
                      top: 6,
                      left: isRangeStart ? "50%" : 0,
                      right: isRangeEnd ? "50%" : 0,
                      borderTopLeftRadius: (colIdx === 0 || isRangeStart) ? 10 : 0,
                      borderBottomLeftRadius: (colIdx === 0 || isRangeStart) ? 10 : 0,
                      borderTopRightRadius: (colIdx === 6 || isRangeEnd) ? 10 : 0,
                      borderBottomRightRadius: (colIdx === 6 || isRangeEnd) ? 10 : 0,
                    }}
                  />
                ) : null}

                <Pressable
                  onPress={() => !isDisabled && onSelectDate(iso)}
                  disabled={isDisabled}
                  className="items-center self-center py-1.5"
                  style={{ width: 44 }}
                >
                  <View
                    className="h-11 w-11 items-center justify-center rounded-full"
                    style={
                      isSelected
                        ? { backgroundColor: "#F08C28" }
                        : isToday && !inRange
                          ? { borderWidth: 1.5, borderColor: todayBorderColor }
                          : undefined
                    }
                  >
                    <Text
                      weight={isSelected || isToday ? "bold" : "medium"}
                      className="text-[15px]"
                      style={{
                        color: isSelected
                          ? "#1a1a1a"
                          : isDisabled
                            ? disabledColor
                            : inRange
                              ? "#F08C28"
                              : defaultDayColor,
                      }}
                    >
                      {day}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </HStack>
      ))}
    </View>
  );
}
