import { useRef } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { Caption } from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

type SwipeableRowProps = {
  onDelete: () => void;
  children: React.ReactNode;
};

const ACTION_WIDTH = 80;

export function SwipeableRow({ onDelete, children }: SwipeableRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);

  function snapOpen() {
    isOpen.current = true;
    Animated.spring(translateX, {
      toValue: -ACTION_WIDTH,
      useNativeDriver: true,
      damping: 20,
      stiffness: 200,
    }).start();
  }

  function snapClosed() {
    isOpen.current = false;
    Animated.spring(translateX, {
      toValue: 0,
      useNativeDriver: true,
      damping: 20,
      stiffness: 200,
    }).start();
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderMove: (_, gesture) => {
        const base = isOpen.current ? -ACTION_WIDTH : 0;
        const raw = base + gesture.dx;
        let next: number;
        if (raw < -ACTION_WIDTH) {
          const over = -raw - ACTION_WIDTH;
          next = -(ACTION_WIDTH + over * 0.3);
        } else {
          next = Math.min(0, raw);
        }
        translateX.setValue(next);
      },
      onPanResponderRelease: (_, gesture) => {
        if (isOpen.current) {
          if (gesture.dx > 20 || gesture.vx > 0.3) {
            snapClosed();
          } else {
            snapOpen();
          }
        } else {
          if (gesture.dx < -30 || gesture.vx < -0.3) {
            snapOpen();
          } else {
            snapClosed();
          }
        }
      },
    })
  ).current;

  function handleDelete() {
    Animated.timing(translateX, {
      toValue: -400,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onDelete();
    });
  }

  const backgroundOpacity = translateX.interpolate({
    inputRange: [-ACTION_WIDTH, 0],
    outputRange: [1, 0],
    extrapolate: "clamp",
  });

  return (
    <View>
      <Animated.View
        className="absolute inset-0 items-end justify-center overflow-hidden rounded-2xl bg-destructive"
        style={{ opacity: backgroundOpacity }}
      >
        <Pressable
          onPress={handleDelete}
          className="h-full items-center justify-center"
          style={{ width: ACTION_WIDTH }}
        >
          <IconSymbol name="trash.fill" size={20} colorScheme="primary-foreground" />
          <Caption color="primary-foreground" weight="semibold" className="mt-1">
            Delete
          </Caption>
        </Pressable>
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
