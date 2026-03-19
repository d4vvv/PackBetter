import { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import Animated, {
  FadeInDown,
  FadeOutUp,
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
};

const DEBOUNCE_MS = 350;

export function PlaceAutocomplete({
  value,
  onChangeText,
  onSelect,
  placeholder = "Search a city…",
  autoFocus,
}: PlaceAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (abortRef.current) abortRef.current.abort();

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
          if (!controller.signal.aborted) {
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
            if (text.trim().length >= 2) setShowDropdown(true);
          }}
          autoFocus={autoFocus}
          autoCorrect={false}
          returnKeyType="search"
        >
          <TextFieldInputStartContent>
            <IconSymbol name="mappin.and.ellipse" size={18} colorScheme="muted-foreground" />
          </TextFieldInputStartContent>
        </TextFieldInput>
      </TextField>

      {showDropdown && suggestions.length > 0 ? (
        <Animated.View
          entering={FadeInDown.springify().damping(22).stiffness(180).mass(0.8)}
          exiting={FadeOutUp.duration(120)}
          layout={LinearTransition.duration(200)}
          className="mt-2 overflow-hidden rounded-2xl border border-border bg-surface-secondary"
        >
          {suggestions.map((place, index) => (
            <Animated.View
              key={place.id}
              entering={FadeInDown.delay(index * 25).springify().damping(22).stiffness(180).mass(0.8)}
              layout={LinearTransition.duration(200)}
            >
              <Pressable
                onPress={() => handleSelect(place)}
                className={`px-4 py-3 active:bg-primary/10 ${
                  index < suggestions.length - 1
                    ? "border-b border-border"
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
      ) : null}
    </View>
  );
}
