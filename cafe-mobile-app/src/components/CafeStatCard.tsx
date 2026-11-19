import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useCafeLanguage } from '../utils/useCafeLanguage';

interface StatCardProps {
  label: string;
  value: string | number;
  iconName: keyof typeof Feather.glyphMap;
  subtitle?: string;
  variant?: 'primary' | 'success' | 'warning' | 'info';
  onPress?: () => void;
}

export const CafeStatCard: React.FC<StatCardProps> = ({
  label,
  value,
  iconName,
  subtitle,
  variant = 'primary',
  onPress,
}) => {
  const { tr } = useCafeLanguage();
  const iconColor =
    variant === 'success'
      ? COLORS.success
      : variant === 'warning'
      ? COLORS.warning
      : variant === 'info'
      ? COLORS.info
      : COLORS.primary;

  return (
    <TouchableOpacity
      activeOpacity={onPress ? 0.75 : 1}
      onPress={onPress}
      style={[styles.card, SHADOWS.card]}
    >
      <View style={styles.topRow}>
        <Text style={styles.label}>{tr(label)}</Text>
        <View style={[styles.iconBox, { backgroundColor: COLORS.subtle }]}>
          <Feather name={iconName} size={18} color={iconColor} />
        </View>
      </View>
      <Text style={styles.value}>{value}</Text>
      {subtitle ? <Text style={styles.subtitle}>{tr(subtitle)}</Text> : null}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    flex: 1,
    minWidth: 140,
    margin: SPACING.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  label: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
    flex: 1,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: 4,
  },
});
