import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { COLORS, RADIUS, SPACING } from '../../../theme/cafeTheme';

export const KitchenSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* KOT Status Counters */}
      <View style={styles.countersRow}>
        <Skeleton.Badge width={110} height={32} />
        <Skeleton.Badge width={90} height={32} />
        <Skeleton.Badge width={100} height={32} />
      </View>

      {/* KOT Cards List */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={{ gap: 14 }}>
          {[1, 2, 3].map((i) => (
            <Skeleton.Card key={i} style={{ padding: 16 }}>
              {/* KOT Header */}
              <View style={styles.kotHeader}>
                <View style={{ gap: 4 }}>
                  <Skeleton.Box width={95} height={17} />
                  <Skeleton.Box width={75} height={12} />
                </View>
                <Skeleton.Badge width={68} height={24} />
              </View>

              {/* Order Item Lines */}
              <View style={styles.itemsList}>
                {[1, 2, 3].map((it) => (
                  <View key={it} style={styles.itemRow}>
                    <Skeleton.Box width={18} height={18} borderRadius={4} />
                    <Skeleton.Box width={26} height={18} borderRadius={RADIUS.sm} />
                    <Skeleton.Box width="60%" height={14} />
                  </View>
                ))}
              </View>

              {/* Action Buttons */}
              <View style={styles.actionsRow}>
                <Skeleton.Box width="48%" height={38} borderRadius={RADIUS.md} />
                <Skeleton.Box width="48%" height={38} borderRadius={RADIUS.md} />
              </View>
            </Skeleton.Card>
          ))}
        </View>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  countersRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  kotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemsList: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 10,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
});
