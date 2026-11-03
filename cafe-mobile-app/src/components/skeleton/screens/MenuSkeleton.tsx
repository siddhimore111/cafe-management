import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { RADIUS, SPACING } from '../../../theme/cafeTheme';

export const MenuSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Category Filter Pills */}
      <View style={styles.categoryRow}>
        {[65, 95, 90, 85, 90].map((w, idx) => (
          <Skeleton.Badge key={idx} width={w} height={32} />
        ))}
      </View>

      {/* Dish Items List */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 12 }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton.Card key={i} style={styles.dishCard}>
              {/* Veg / Non-Veg Indicator Icon Box */}
              <Skeleton.Box width={14} height={14} borderRadius={3} />

              <View style={styles.dishInfo}>
                <Skeleton.Box width="70%" height={15} />
                <Skeleton.Box width="45%" height={11} />
                <Skeleton.Box width={60} height={14} style={{ marginTop: 2 }} />
              </View>

              {/* In-Stock Toggle & Edit Actions */}
              <View style={styles.dishActions}>
                <Skeleton.Badge width={44} height={24} />
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Skeleton.Box width={28} height={28} borderRadius={RADIUS.sm} />
                  <Skeleton.Box width={28} height={28} borderRadius={RADIUS.sm} />
                </View>
              </View>
            </Skeleton.Card>
          ))}
        </View>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  categoryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  dishCard: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dishInfo: {
    flex: 1,
    marginLeft: 12,
    gap: 5,
  },
  dishActions: {
    alignItems: 'flex-end',
    gap: 8,
  },
});
