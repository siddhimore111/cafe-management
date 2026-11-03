import React, { useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, RADIUS, SPACING, SHADOWS } from '../../theme/cafeTheme';
import {
  SkeletonBaseProps,
  SkeletonTextProps,
  SkeletonCircleProps,
  SkeletonCardProps,
  SkeletonBadgeProps,
} from './types';

/**
 * Sweeping Shimmer Highlight across the skeleton element
 */
const ShimmerOverlay: React.FC = () => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(animatedValue, {
        toValue: 1,
        duration: 1400,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [animatedValue]);

  const translateX = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [-260, 260],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          transform: [{ translateX }],
          width: '200%',
        },
      ]}
    >
      <LinearGradient
        colors={[
          'rgba(238, 223, 207, 0)',
          'rgba(255, 255, 255, 0.45)',
          'rgba(238, 223, 207, 0)',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
};

/**
 * Base Composable Skeleton Bone
 */
export const SkeletonBox: React.FC<SkeletonBaseProps> = ({
  width = '100%',
  height = 16,
  borderRadius = RADIUS.sm,
  variant = 'rounded',
  animation = 'shimmer',
  style,
  children,
}) => {
  const pulseAnim = useRef(new Animated.Value(0.42)).current;

  useEffect(() => {
    if (animation === 'pulse') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 0.95,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 0.42,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return () => loop.stop();
    }
  }, [animation, pulseAnim]);

  let resolvedRadius = borderRadius;
  if (variant === 'circular') {
    resolvedRadius = typeof height === 'number' ? height / 2 : 999;
  } else if (variant === 'text') {
    resolvedRadius = 4;
  } else if (variant === 'rectangular') {
    resolvedRadius = 0;
  }

  return (
    <Animated.View
      style={[
        styles.skeletonBase,
        {
          width: width as any,
          height,
          borderRadius: resolvedRadius,
          opacity: animation === 'pulse' ? pulseAnim : 1,
        },
        style,
      ]}
    >
      {animation === 'shimmer' && <ShimmerOverlay />}
      {children}
    </Animated.View>
  );
};

/**
 * Multi-Line Text Skeleton
 */
export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 2,
  lineHeight = 13,
  gap = 6,
  lastLineWidth = '60%',
  style,
}) => {
  return (
    <View style={[{ gap }, style]}>
      {Array.from({ length: lines }).map((_, idx) => {
        const isLast = idx === lines - 1;
        return (
          <SkeletonBox
            key={idx}
            variant="text"
            height={lineHeight}
            width={isLast ? (lastLineWidth as any) : '100%'}
          />
        );
      })}
    </View>
  );
};

/**
 * Circular Avatar / Icon Box Skeleton
 */
export const SkeletonCircle: React.FC<SkeletonCircleProps> = ({ size = 40, style }) => {
  return <SkeletonBox width={size} height={size} variant="circular" style={style} />;
};

/**
 * Standard Themed Card Container for Skeletons
 */
export const SkeletonCard: React.FC<SkeletonCardProps> = ({ style, children }) => {
  return <View style={[styles.cardContainer, style]}>{children}</View>;
};

/**
 * Pill-Shaped Chip / Tag Skeleton
 */
export const SkeletonBadge: React.FC<SkeletonBadgeProps> = ({
  width = 72,
  height = 28,
  style,
}) => {
  return <SkeletonBox width={width} height={height} borderRadius={RADIUS.pill} style={style} />;
};

/**
 * Screen Container with Theme Background
 */
export const SkeletonContainer: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}> = ({ children, style }) => {
  return <View style={[styles.container, style]}>{children}</View>;
};

/**
 * Unified Namespace
 */
export const Skeleton = Object.assign(SkeletonBox, {
  Box: SkeletonBox,
  Text: SkeletonText,
  Circle: SkeletonCircle,
  Card: SkeletonCard,
  Badge: SkeletonBadge,
  Container: SkeletonContainer,
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  skeletonBase: {
    backgroundColor: '#EEDFCF',
    overflow: 'hidden',
    position: 'relative',
  },
  cardContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    ...SHADOWS.card,
  },
});
