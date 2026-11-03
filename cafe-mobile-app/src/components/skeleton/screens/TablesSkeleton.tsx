import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { RADIUS, SPACING } from '../../../theme/cafeTheme';

export const TablesSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Floor Status Chips */}
      <View style={styles.filterRow}>
        {[80, 100, 90, 85].map((w, idx) => (
          <Skeleton.Badge key={idx} width={w} height={32} />
        ))}
      </View>

      {/* Tables Grid */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.tableGrid}>
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton.Card key={i} style={styles.tableCard}>
              <View style={styles.tableTopRow}>
                <Skeleton.Box width={46} height={20} borderRadius={RADIUS.sm} />
                <Skeleton.Badge width={64} height={18} />
              </View>

              <View style={{ marginVertical: 14, gap: 5 }}>
                <Skeleton.Box width={75} height={12} />
                <Skeleton.Box width={95} height={11} />
              </View>

              <Skeleton.Box width="100%" height={30} borderRadius={RADIUS.md} />
            </Skeleton.Card>
          ))}
        </View>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  tableGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tableCard: {
    flex: 1,
    minWidth: '46%',
    padding: 14,
    minHeight: 130,
    justifyContent: 'space-between',
  },
  tableTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
