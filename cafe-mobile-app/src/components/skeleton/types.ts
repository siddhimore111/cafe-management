import { StyleProp, ViewStyle } from 'react-native';

export type SkeletonVariant = 'text' | 'circular' | 'rectangular' | 'rounded';
export type SkeletonAnimation = 'shimmer' | 'pulse' | 'none';

export interface SkeletonBaseProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  variant?: SkeletonVariant;
  animation?: SkeletonAnimation;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export interface SkeletonTextProps {
  lines?: number;
  lineHeight?: number;
  gap?: number;
  lastLineWidth?: number | string;
  style?: StyleProp<ViewStyle>;
}

export interface SkeletonCircleProps {
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export interface SkeletonCardProps {
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export interface SkeletonBadgeProps {
  width?: number | string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}
