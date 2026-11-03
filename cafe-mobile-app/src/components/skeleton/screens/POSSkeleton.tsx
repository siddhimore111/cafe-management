import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { COLORS, RADIUS, SPACING } from '../../../theme/cafeTheme';

export const POSSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Search Input Box */}
      <View style={styles.searchBarWrap}>
        <Skeleton.Box width="100%" height={44} borderRadius={RADIUS.lg} />
      </View>

      {/* Category Pills Horizontal List */}
      <View style={styles.pillsRow}>
        {[75, 95, 85, 110, 90].map((w, idx) => (
          <Skeleton.Badge key={idx} width={w} height={34} />
        ))}
      </View>

      {/* Menu Cards 2-Column Grid */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.foodGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton.Card key={i} style={styles.foodCard}>
              {/* Product Thumbnail */}
              <Skeleton.Box width="100%" height={90} borderRadius={RADIUS.md} style={{ marginBottom: 10 }} />
              {/* Dish Name & Description */}
              <Skeleton.Box width="85%" height={14} style={{ marginBottom: 5 }} />
              <Skeleton.Box width="55%" height={11} style={{ marginBottom: 12 }} />
              {/* Price & Add Button */}
              <View style={styles.priceRow}>
                <Skeleton.Box width={55} height={17} />
                <Skeleton.Box width={32} height={32} borderRadius={RADIUS.md} />
              </View>
            </Skeleton.Card>
          ))}
        </View>
      </ScrollView>

      {/* Floating Bottom Cart Bar Placeholder */}
      <View style={styles.bottomCartBar}>
        <View style={{ gap: 4 }}>
          <Skeleton.Box width={100} height={14} />
          <Skeleton.Box width={70} height={11} />
        </View>
        <Skeleton.Box width={120} height={38} borderRadius={RADIUS.md} />
      </View>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  searchBarWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  pillsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 85,
  },
  foodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  foodCard: {
    flex: 1,
    minWidth: '46%',
    padding: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  bottomCartBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
