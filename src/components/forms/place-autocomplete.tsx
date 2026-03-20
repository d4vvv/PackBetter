import { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutDown,
  LinearTransition,
} from "react-native-reanimated";
import {
  HStack,
  Text,
  Caption,
  TextField,
  TextFieldInput,
  TextFieldInputStartContent,
  VStack,
} from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

import {
  searchPlaces,
  type PlaceSuggestion,
} from "@/features/places/geocode";

type PlaceAutocompleteProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSelect: (place: PlaceSuggestion) => void;
  placeholder?: string;
  autoFocus?: boolean;
  suppressSuggestions?: boolean;
};

const DEBOUNCE_MS = 350;

export function PlaceAutocomplete({
  value,
  onChangeText,
  onSelect,
  placeholder = "Search a city…",
  autoFocus,
  suppressSuggestions,
}: PlaceAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const focusedRef = useRef(false);
  const justSelectedRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) abortRef.current.abort();

    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return;
    }

    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      const controller = new AbortController();
      abortRef.current = controller;

      searchPlaces(trimmed, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted && focusedRef.current) {
            setSuggestions(results);
            setShowDropdown(results.length > 0);
          }
        })
        .catch(() => {});
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value]);

  function handleSelect(place: PlaceSuggestion) {
    justSelectedRef.current = true;
    onSelect(place);
    onChangeText(place.displayName);
    setSuggestions([]);
    setShowDropdown(false);
    Keyboard.dismiss();
  }

  return (
    <View>
      <TextField>
        <TextFieldInput
          placeholder={placeholder}
          value={value}
          onChangeText={(text) => {
            onChangeText(text);
          }}
          autoFocus={autoFocus}
          autoCorrect={false}
          returnKeyType="search"
          onFocus={() => { focusedRef.current = true; }}
          onBlur={() => { focusedRef.current = false; setShowDropdown(false); }}
        >
          <TextFieldInputStartContent>
            <IconSymbol name="mappin.and.ellipse" size={18} colorScheme="muted-foreground" />
          </TextFieldInputStartContent>
        </TextFieldInput>
      </TextField>

      <Animated.View
        layout={LinearTransition.springify().damping(22).stiffness(180).mass(0.8)}
        className="mt-2 overflow-hidden rounded-2xl border border-black/[0.06] bg-white dark:border-white/[0.06] dark:bg-white/[0.04]"
        style={
          !showDropdown || suppressSuggestions || suggestions.length === 0
            ? { height: 0, borderWidth: 0, marginTop: 0 }
            : undefined
        }
      >
        {suggestions.map((place, index) => (
          <Animated.View
            key={place.id}
            entering={FadeInDown.delay(index * 40)
              .springify()
              .damping(22)
              .stiffness(180)
              .mass(0.8)}
            exiting={FadeOutDown.duration(150)}
            layout={LinearTransition.duration(200)}
          >
            <Pressable
              onPress={() => handleSelect(place)}
              className={`px-4 py-3 active:bg-primary/10 ${
                index < suggestions.length - 1
                  ? "border-b border-black/[0.06] dark:border-white/[0.06]"
                  : ""
              }`}
            >
              <HStack className="items-center gap-3">
                <View className="h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                  <IconSymbol name="mappin" size={14} colorScheme="primary" />
                </View>
                <VStack className="flex-1">
                  <Text weight="medium" numberOfLines={1}>
                    {place.name}
                  </Text>
                  {place.country ? (
                    <Caption color="muted" numberOfLines={1}>
                      {place.displayName}
                    </Caption>
                  ) : null}
                </VStack>
              </HStack>
            </Pressable>
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
}
