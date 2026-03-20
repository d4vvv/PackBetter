import { useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  PanResponder,
  Pressable,
  View,
} from "react-native";
import * as Haptics from "expo-haptics";
import { Caption } from "@byarcadia-app/aether";
import { IconSymbol } from "@byarcadia-app/aether/icons";

type SwipeableRowProps = {
  onDelete: () => void;
  children: React.ReactNode;
};

const ACTION_WIDTH = 80;
const SCREEN_WIDTH = Dimensions.get("window").width;
const FULL_SWIPE_THRESHOLD = SCREEN_WIDTH * 0.4;

export function SwipeableRow({ onDelete, children }: SwipeableRowProps) {
  const translateX = useRef(new Animated.Value(0)).current;
  const isOpen = useRef(false);
  const crossedThreshold = useRef(false);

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

  function performDelete() {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Animated.timing(translateX, {
      toValue: -SCREEN_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onDelete();
    });
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 10 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderGrant: () => {
        crossedThreshold.current = false;
      },
      onPanResponderMove: (_, gesture) => {
        const base = isOpen.current ? -ACTION_WIDTH : 0;
        const raw = base + gesture.dx;
        const clamped = Math.min(0, raw);
        translateX.setValue(clamped);

        if (-clamped >= FULL_SWIPE_THRESHOLD && !crossedThreshold.current) {
          crossedThreshold.current = true;
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        } else if (-clamped < FULL_SWIPE_THRESHOLD && crossedThreshold.current) {
          crossedThreshold.current = false;
        }
      },
      onPanResponderRelease: (_, gesture) => {
        const base = isOpen.current ? -ACTION_WIDTH : 0;
        const displacement = -(base + gesture.dx);

        if (displacement >= FULL_SWIPE_THRESHOLD || gesture.vx < -1.5) {
          performDelete();
          return;
        }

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
    performDelete();
  }

  const backgroundOpacity = translateX.interpolate({
    inputRange: [-FULL_SWIPE_THRESHOLD, -ACTION_WIDTH, 0],
    outputRange: [1, 1, 0],
    extrapolate: "clamp",
  });

  const iconScale = translateX.interpolate({
    inputRange: [-FULL_SWIPE_THRESHOLD, -ACTION_WIDTH, 0],
    outputRange: [1.3, 1, 0.6],
    extrapolate: "clamp",
  });

  return (
    <View>
      <Animated.View
        className="absolute inset-0 items-end justify-center overflow-hidden rounded-2xl bg-destructive"
        style={{ opacity: backgroundOpacity }}
      >
        <Animated.View
          className="h-full items-center justify-center"
          style={{ width: ACTION_WIDTH, transform: [{ scale: iconScale }] }}
        >
          <Pressable
            onPress={handleDelete}
            className="items-center justify-center"
          >
            <IconSymbol name="trash.fill" size={20} colorScheme="primary-foreground" />
            <Caption color="primary-foreground" weight="semibold" className="mt-1">
              Delete
            </Caption>
          </Pressable>
        </Animated.View>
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
