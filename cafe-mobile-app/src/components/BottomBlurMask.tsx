import React from 'react';
import { View, StyleSheet, Platform, StyleProp, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../theme/cafeTheme';

interface BottomBlurMaskProps {
  height?: number;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
}

/**
 * BottomBlurMask
 * Creates an ultra-smooth frosted glass blur and gradient alpha mask at the bottom of the screen.
 * Configured with pointerEvents="none" so user scrolls and touches pass straight through.
 */
export const BottomBlurMask: React.FC<BottomBlurMaskProps> = ({
  height = 110,
  style,
  intensity = Platform.OS === 'ios' ? 45 : 30,
}) => {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.container,
        { height },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint="light"
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[
          'rgba(255, 248, 240, 0)',
          'rgba(255, 248, 240, 0.35)',
          'rgba(255, 248, 240, 0.78)',
          COLORS.canvas,
        ]}
        locations={[0, 0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 5,
    overflow: 'hidden',
  },
});
