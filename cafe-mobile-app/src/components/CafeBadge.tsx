import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FONT_SIZES, RADIUS, TABLE_STATUS_COLOR } from '../theme/cafeTheme';
import { useCafeLanguage } from '../utils/useCafeLanguage';

interface BadgeProps {
  status: string;
  label?: string;
}

export const CafeBadge: React.FC<BadgeProps> = ({ status, label }) => {
  const { tr } = useCafeLanguage();
  const meta = TABLE_STATUS_COLOR[status] || {
    bg: '#FAF0E4',
    text: '#7B6252',
    border: '#EEDFCF',
  };

  return (
    <View style={[styles.badge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
      <Text style={[styles.text, { color: meta.text }]}>{tr(label || status)}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
