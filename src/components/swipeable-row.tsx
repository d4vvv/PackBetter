import { useRef } from "react";
import { Animated, PanResponder, View, type LayoutChangeEvent } from "react-native";
import { Caption } from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

type SwipeableRowProps = {
  onDelete: () => void;
  children: React.ReactNode;
};

const SWIPE_THRESHOLD_RATIO = 0.35;

export function SwipeableRow({ onDelete, children }: SwipeableRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const rowWidth = useRef(0);
  const deleted = useRef(false);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderMove: (_, gesture) => {
        if (gesture.dx < 0) {
          translateX.setValue(gesture.dx);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        const threshold = rowWidth.current * SWIPE_THRESHOLD_RATIO;

        if (Math.abs(gesture.dx) > threshold || Math.abs(gesture.vx) > 0.8) {
          Animated.timing(translateX, {
            toValue: -rowWidth.current,
            duration: 200,
            useNativeDriver: true,
          }).start(() => {
            if (!deleted.current) {
              deleted.current = true;
              onDelete();
            }
          });
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            damping: 20,
            stiffness: 200,
          }).start();
        }
      },
    })
  ).current;

  function handleLayout(e: LayoutChangeEvent) {
    rowWidth.current = e.nativeEvent.layout.width;
  }

  const backgroundOpacity = translateX.interpolate({
    inputRange: [-200, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <View onLayout={handleLayout} className="overflow-hidden rounded-2xl">
      <Animated.View
        className="absolute inset-0 items-end justify-center rounded-2xl bg-destructive px-5"
        style={{ opacity: backgroundOpacity }}
      >
        <View className="items-center gap-1">
          <IconSymbol name="trash.fill" size={20} color="primary-foreground" />
          <Caption color="primary-foreground" weight="semibold">
            Delete
          </Caption>
        </View>
      </Animated.View>

      <Animated.View
        style={{ transform: [{ translateX }] }}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
}
