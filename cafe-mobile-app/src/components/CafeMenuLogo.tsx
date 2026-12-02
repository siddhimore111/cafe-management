import React, { useEffect, useState } from 'react';
import { View, Text, Image, StyleSheet, StyleProp, ViewStyle, ImageStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '../theme/cafeTheme';
import { getMenuItemImage } from '../utils/menuImageHelper';

interface CafeMenuLogoProps {
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Warm cafe-themed brand emblem displayed whenever a menu item has no uploaded photo.
 */
export const CafeMenuLogo: React.FC<CafeMenuLogoProps> = ({ compact = false, style }) => {
  return (
    <View style={[styles.logoContainer, compact && styles.logoContainerCompact, style]}>
      <View style={[styles.logoRing, compact && styles.logoRingCompact]}>
        <Feather name="coffee" size={compact ? 18 : 28} color={COLORS.primary} />
      </View>
      {!compact && <Text style={styles.logoLabel}>CAFÉ</Text>}
    </View>
  );
};

interface CafeMenuItemImageProps {
  item: {
    image?: string | null;
    itemName?: string;
    categoryName?: string;
  };
  compact?: boolean;
  style?: StyleProp<ImageStyle>;
  fallbackStyle?: StyleProp<ViewStyle>;
}

/**
 * Renders the user-provided/uploaded item photo or gracefully falls back to CafeMenuLogo.
 */
export const CafeMenuItemImage: React.FC<CafeMenuItemImageProps> = ({
  item,
  compact = false,
  style,
  fallbackStyle,
}) => {
  const uri = getMenuItemImage(item);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [uri]);

  if (!uri || failed) {
    return <CafeMenuLogo compact={compact} style={[style as StyleProp<ViewStyle>, fallbackStyle]} />;
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode="cover"
      onError={() => setFailed(true)}
    />
  );
};

const styles = StyleSheet.create({
  logoContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: '#FAF0E4',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  logoContainerCompact: {
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#EEDFCF',
    gap: 0,
  },
  logoRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F3E3D0',
    borderWidth: 1.5,
    borderColor: '#E5CCB2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoRingCompact: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
  },
  logoLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.8,
    color: '#A57249',
  },
});
