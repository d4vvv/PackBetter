import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Dimensions,
  Keyboard,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from "react-native";
import RAnimated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { Caption, Text } from "@byarcadia-app/aether";

const CATEGORIES = [
  { key: "clothing", emoji: "👕", label: "Clothing" },
  { key: "toiletries", emoji: "🧴", label: "Toiletries" },
  { key: "electronics", emoji: "📱", label: "Tech" },
  { key: "documents", emoji: "📄", label: "Documents" },
  { key: "gear", emoji: "🎒", label: "Gear" },
  { key: "accessories", emoji: "🧣", label: "Accessories" },
  { key: "other", emoji: "📦", label: "Other" },
] as const;

type CategoryKey = (typeof CATEGORIES)[number]["key"];

type AddItemDrawerProps = {
  visible: boolean;
  onClose: () => void;
  onAdd: (name: string, category: CategoryKey) => void;
};

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const DISMISS_THRESHOLD = 100;
const BASE_BOTTOM_PADDING = 40;

const SPRING_CONFIG = { damping: 24, stiffness: 200, mass: 0.8 };

export function AddItemDrawer({ visible, onClose, onAdd }: AddItemDrawerProps) {
  const translateY = useSharedValue(SCREEN_HEIGHT);
  const backdrop = useSharedValue(0);
  const kbOffset = useSharedValue(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState<CategoryKey>("other");
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      kbOffset.value = withTiming(e.endCoordinates.height, {
        duration: (e as any).duration ?? 250,
      });
    });
    const hideSub = Keyboard.addListener(hideEvent, (e) => {
      kbOffset.value = withTiming(0, {
        duration: (e as any).duration ?? 250,
      });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [kbOffset]);

  const finishClose = useCallback(() => {
    setModalVisible(false);
    onClose();
  }, [onClose]);

  const animateClose = useCallback(() => {
    Keyboard.dismiss();
    translateY.value = withTiming(SCREEN_HEIGHT, { duration: 250 }, (done) => {
      if (done) runOnJS(finishClose)();
    });
    backdrop.value = withTiming(0, { duration: 200 });
  }, [translateY, backdrop, finishClose]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) {
            translateY.value = gesture.dy;
            backdrop.value = Math.max(
              0,
              1 - gesture.dy / (SCREEN_HEIGHT * 0.4)
            );
          }
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dy > DISMISS_THRESHOLD || gesture.vy > 0.5) {
            animateClose();
          } else {
            translateY.value = withSpring(0, SPRING_CONFIG);
            backdrop.value = withTiming(1, { duration: 150 });
          }
        },
      }),
    [translateY, backdrop, animateClose]
  );

  useEffect(() => {
    if (visible) {
      setItemName("");
      setCategory("other");
      setModalVisible(true);
      translateY.value = withSpring(0, SPRING_CONFIG);
      backdrop.value = withTiming(1, { duration: 200 });
      setTimeout(() => inputRef.current?.focus(), 350);
    } else if (modalVisible) {
      animateClose();
    }
  }, [visible]);

  function handleSubmit() {
    const trimmed = itemName.trim();
    if (!trimmed) return;
    onAdd(trimmed, category);
    animateClose();
  }

  const isValid = itemName.trim().length > 0;

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    paddingBottom: kbOffset.value + BASE_BOTTOM_PADDING,
    maxHeight: SCREEN_HEIGHT * 0.9,
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdrop.value,
  }));

  return (
    <Modal visible={modalVisible} transparent animationType="none" onRequestClose={animateClose}>
      <View className="flex-1 justify-end">
        <RAnimated.View
          style={[
            {
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
            },
            backdropStyle,
          ]}
        >
          <Pressable className="flex-1" onPress={animateClose} />
        </RAnimated.View>

        <RAnimated.View
          style={drawerStyle}
          className="rounded-t-3xl border-t border-black/[0.08] bg-white dark:border-white/[0.08] dark:bg-[#161616]/90"
        >
          <View {...panResponder.panHandlers} className="px-5 pb-4 pt-3">
            <View className="mb-4 h-1.5 w-12 self-center rounded-full bg-black/15 dark:bg-white/25" />
            <Text weight="bold" className="text-lg">
              Add Item
            </Text>
            <Caption color="muted" className="mt-1">
              Name your item and pick a category.
            </Caption>
          </View>

          <ScrollView
            className="px-5"
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <TextInput
              ref={inputRef}
              className="mt-2 rounded-xl border border-black/[0.08] bg-gray-50 px-4 py-3.5 text-base text-foreground dark:border-white/[0.08] dark:bg-white/[0.04]"
              placeholder="Item name…"
              placeholderTextColor="#6B7280"
              value={itemName}
              onChangeText={setItemName}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
              autoCorrect={false}
            />

            <Caption weight="medium" color="muted" className="mb-3 mt-5 text-[10px] uppercase tracking-wider">
              Category
            </Caption>
            <View className="flex-row flex-wrap gap-2">
              {CATEGORIES.map((cat) => {
                const isSelected = category === cat.key;
                return (
                  <Pressable
                    key={cat.key}
                    onPress={() => setCategory(cat.key)}
                    className={`flex-row items-center gap-2 rounded-full px-3.5 py-2.5 ${
                      isSelected
                        ? "border border-primary bg-primary/15"
                        : "border border-black/[0.08] bg-gray-50 dark:border-white/[0.08] dark:bg-white/[0.04]"
                    }`}
                  >
                    <Text className="text-sm">{cat.emoji}</Text>
                    <Text
                      weight="medium"
                      variant="caption1"
                      color={isSelected ? "primary" : "muted"}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={!isValid}
              className="mt-6 items-center rounded-full py-4"
              style={{
                backgroundColor: isValid ? "#F08C28" : "rgba(240,140,40,0.35)",
              }}
            >
              <Text
                weight="bold"
                className="text-base"
                style={{ color: "#1a1a1a" }}
              >
                Add Item
              </Text>
            </Pressable>
          </ScrollView>
        </RAnimated.View>
      </View>
    </Modal>
  );
}
