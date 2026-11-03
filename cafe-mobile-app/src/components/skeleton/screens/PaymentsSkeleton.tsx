import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { COLORS, RADIUS, SPACING } from '../../../theme/cafeTheme';

export const PaymentsSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Revenue Top Summary Cards */}
      <View style={styles.topCardsRow}>
        <Skeleton.Card style={{ flex: 1, padding: 12 }}>
          <Skeleton.Box width={85} height={12} style={{ marginBottom: 6 }} />
          <Skeleton.Box width={115} height={20} borderRadius={RADIUS.md} />
        </Skeleton.Card>
        <Skeleton.Card style={{ flex: 1, padding: 12 }}>
          <Skeleton.Box width={85} height={12} style={{ marginBottom: 6 }} />
          <Skeleton.Box width={75} height={20} borderRadius={RADIUS.md} />
        </Skeleton.Card>
      </View>

      {/* Search & Filter Dropdown Row */}
      <View style={styles.searchRow}>
        <Skeleton.Box width="72%" height={42} borderRadius={RADIUS.md} />
        <Skeleton.Box width="25%" height={42} borderRadius={RADIUS.md} />
      </View>

      {/* Bills Cards List */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 12 }}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton.Card key={i} style={{ padding: 14 }}>
              <View style={styles.billTopRow}>
                <Skeleton.Box width={95} height={16} />
                <Skeleton.Badge width={64} height={20} />
              </View>
              <Skeleton.Box width="60%" height={12} style={{ marginBottom: 10 }} />
              <View style={styles.billBottomRow}>
                <Skeleton.Box width={85} height={18} />
                <Skeleton.Box width={90} height={32} borderRadius={RADIUS.md} />
              </View>
            </Skeleton.Card>
          ))}
        </View>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  topCardsRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    flexDirection: 'row',
    gap: 12,
  },
  searchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  billTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  billBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
});
