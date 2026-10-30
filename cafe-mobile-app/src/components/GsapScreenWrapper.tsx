import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleProp,
  ViewStyle,
  StyleSheet,
  TouchableOpacity,
  TouchableOpacityProps,
  Platform,
} from 'react-native';
import { gsap } from 'gsap';
import { useIsFocused } from '@react-navigation/native';

// ============================================================================
// 1. GsapScreenWrapper
// Smooth screen-level entrance with subtle vertical drift, scale settle, and opacity
// ============================================================================
interface GsapScreenWrapperProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  delay?: number;
  duration?: number;
  ease?: string;
  slideDistance?: number;
}

export const GsapScreenWrapper: React.FC<GsapScreenWrapperProps> = ({
  children,
  style,
  delay = 0,
  duration = 0.38,
  ease = 'power3.out',
  slideDistance = 14,
}) => {
  const isFocused = useIsFocused();
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(slideDistance)).current;
  const scaleAnim = useRef(new Animated.Value(0.988)).current;

  useEffect(() => {
    if (!isFocused) return;

    opacityAnim.setValue(0);
    translateYAnim.setValue(slideDistance);
    scaleAnim.setValue(0.988);

    const proxy = { opacity: 0, y: slideDistance, scale: 0.988 };
    const tween = gsap.to(proxy, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration,
      delay,
      ease,
      onUpdate: () => {
        opacityAnim.setValue(proxy.opacity);
        translateYAnim.setValue(proxy.y);
        scaleAnim.setValue(proxy.scale);
      },
    });

    return () => {
      tween.kill();
    };
  }, [isFocused, delay, duration, ease, slideDistance]);

  return (
    <Animated.View
      style={[
        styles.wrapper,
        style,
        {
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

// ============================================================================
// 2. GsapAnimatedItem
// Staggered index-based item entrance for lists, cards, and KPI grids
// ============================================================================
interface GsapAnimatedItemProps {
  children: React.ReactNode;
  index?: number;
  delay?: number;
  duration?: number;
  ease?: string;
  style?: StyleProp<ViewStyle>;
}

export const GsapAnimatedItem: React.FC<GsapAnimatedItemProps> = ({
  children,
  index = 0,
  delay = 0,
  duration = 0.32,
  ease = 'back.out(1.25)',
  style,
}) => {
  const isFocused = useIsFocused();
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateYAnim = useRef(new Animated.Value(12)).current;
  const scaleAnim = useRef(new Animated.Value(0.965)).current;

  useEffect(() => {
    if (!isFocused) return;

    opacityAnim.setValue(0);
    translateYAnim.setValue(12);
    scaleAnim.setValue(0.965);

    const staggerDelay = delay + Math.min(index * 0.035, 0.28);
    const proxy = { opacity: 0, y: 12, scale: 0.965 };

    const tween = gsap.to(proxy, {
      opacity: 1,
      y: 0,
      scale: 1,
      duration,
      delay: staggerDelay,
      ease,
      onUpdate: () => {
        opacityAnim.setValue(proxy.opacity);
        translateYAnim.setValue(proxy.y);
        scaleAnim.setValue(proxy.scale);
      },
    });

    return () => {
      tween.kill();
    };
  }, [isFocused, index, delay, duration, ease]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }, { scale: scaleAnim }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// ============================================================================
// 3. GsapPressable (Micro-Interaction Tactile Button / Card)
// Ultra-snappy spring micro-bounce on press down and release
// Direct AnimatedTouchable preserves 100% natural layout (flexDirection: row, gap, etc.)
// ============================================================================
interface GsapPressableProps extends TouchableOpacityProps {
  scaleDown?: number;
  springBack?: number;
  children: React.ReactNode;
}

export const GsapPressable: React.FC<GsapPressableProps> = ({
  children,
  style,
  scaleDown = 0.958,
  springBack = 2.6,
  onPress,
  onPressIn,
  onPressOut,
  disabled,
  activeOpacity = 0.88,
  ...rest
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const tweenRef = useRef<gsap.core.Tween | null>(null);

  const handlePressIn = (e: any) => {
    if (disabled) return;
    if (tweenRef.current) tweenRef.current.kill();

    const proxy = { s: (scaleAnim as any)._value || 1 };
    tweenRef.current = gsap.to(proxy, {
      s: scaleDown,
      duration: 0.1,
      ease: 'power2.out',
      onUpdate: () => scaleAnim.setValue(proxy.s),
    });

    onPressIn?.(e);
  };

  const handlePressOut = (e: any) => {
    if (disabled) return;
    if (tweenRef.current) tweenRef.current.kill();

    const proxy = { s: (scaleAnim as any)._value || scaleDown };
    tweenRef.current = gsap.to(proxy, {
      s: 1,
      duration: 0.26,
      ease: `back.out(${springBack})`,
      onUpdate: () => scaleAnim.setValue(proxy.s),
    });

    onPressOut?.(e);
  };

  return (
    <AnimatedTouchable
      activeOpacity={activeOpacity}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[{ transform: [{ scale: scaleAnim }] }, style]}
      {...rest}
    >
      {children}
    </AnimatedTouchable>
  );
};

// ============================================================================
// 4. GsapPop (Micro-Pop on state change like quantity, badge counts, switches)
// ============================================================================
interface GsapPopProps {
  triggerKey: any;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleMax?: number;
}

export const GsapPop: React.FC<GsapPopProps> = ({
  triggerKey,
  children,
  style,
  scaleMax = 1.22,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    scaleAnim.setValue(scaleMax);
    const proxy = { s: scaleMax };
    const tween = gsap.to(proxy, {
      s: 1,
      duration: 0.28,
      ease: 'back.out(3.5)',
      onUpdate: () => scaleAnim.setValue(proxy.s),
    });

    return () => {
      tween.kill();
    };
  }, [triggerKey]);

  return (
    <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>
      {children}
    </Animated.View>
  );
};

// ============================================================================
// 5. GsapPulse (Gentle looping micro-pulse for live/active states)
// e.g. Table OCCUPIED, Kitchen Ticket COOKING, Active Bills
// ============================================================================
interface GsapPulseProps {
  children: React.ReactNode;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const GsapPulse: React.FC<GsapPulseProps> = ({
  children,
  active = true,
  style,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active) {
      scaleAnim.setValue(1);
      opacityAnim.setValue(1);
      return;
    }

    const proxy = { s: 1, o: 1 };
    const tween = gsap.to(proxy, {
      s: 1.05,
      o: 0.88,
      duration: 0.9,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
      onUpdate: () => {
        scaleAnim.setValue(proxy.s);
        opacityAnim.setValue(proxy.o);
      },
    });

    return () => {
      tween.kill();
    };
  }, [active]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

// ============================================================================
// 6. GsapModalContent (Micro-Spring Entrance for Bottom Sheets & Modals)
// ============================================================================
interface GsapModalContentProps {
  children: React.ReactNode;
  visible?: boolean;
  style?: StyleProp<ViewStyle>;
  slideFrom?: number;
}

export const GsapModalContent: React.FC<GsapModalContentProps> = ({
  children,
  visible = true,
  style,
  slideFrom = 100,
}) => {
  const translateYAnim = useRef(new Animated.Value(slideFrom)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    translateYAnim.setValue(slideFrom);
    opacityAnim.setValue(0);

    const proxy = { y: slideFrom, o: 0 };
    const tween = gsap.to(proxy, {
      y: 0,
      o: 1,
      duration: 0.36,
      ease: 'power3.out',
      onUpdate: () => {
        translateYAnim.setValue(proxy.y);
        opacityAnim.setValue(proxy.o);
      },
    });

    return () => {
      tween.kill();
    };
  }, [visible, slideFrom]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
});
