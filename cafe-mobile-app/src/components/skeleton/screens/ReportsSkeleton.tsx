import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { RADIUS, SPACING } from '../../../theme/cafeTheme';

export const ReportsSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Dual Dropdowns Controls Bar Skeleton */}
      <View style={styles.controlsRow}>
        <Skeleton.Box width="48%" height={46} borderRadius={RADIUS.md} />
        <Skeleton.Box width="48%" height={46} borderRadius={RADIUS.md} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 4 KPI Summary Cards */}
        <View style={styles.kpiGrid}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton.Card key={i} style={styles.kpiCard}>
              <Skeleton.Box width={85} height={12} style={{ marginBottom: 6 }} />
              <Skeleton.Box width={105} height={22} borderRadius={RADIUS.md} style={{ marginBottom: 8 }} />
              <Skeleton.Badge width={65} height={14} />
            </Skeleton.Card>
          ))}
        </View>

        {/* Big Analytics Chart Card */}
        <Skeleton.Card style={{ marginTop: 14, padding: 16 }}>
          <View style={styles.chartHeader}>
            <Skeleton.Box width={125} height={16} />
            <Skeleton.Box width={75} height={14} />
          </View>
          <View style={styles.chartBars}>
            {[45, 75, 55, 95, 70, 115, 90].map((h, idx) => (
              <View key={idx} style={styles.chartCol}>
                <Skeleton.Box width={26} height={h} borderRadius={RADIUS.sm} />
                <Skeleton.Box width={20} height={10} style={{ marginTop: 6 }} />
              </View>
            ))}
          </View>
        </Skeleton.Card>

        {/* Category Breakdown Placeholder */}
        <Skeleton.Card style={{ marginTop: 14, padding: 16 }}>
          <Skeleton.Box width={135} height={16} style={{ marginBottom: 14 }} />
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.categoryItem}>
              <View style={{ flex: 1, gap: 5 }}>
                <Skeleton.Box width="60%" height={14} />
                <Skeleton.Box width="40%" height={10} />
              </View>
              <Skeleton.Box width={65} height={15} />
            </View>
          ))}
        </Skeleton.Card>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 10,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    flex: 1,
    minWidth: '46%',
    padding: 14,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 125,
    paddingTop: 10,
  },
  chartCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
});
