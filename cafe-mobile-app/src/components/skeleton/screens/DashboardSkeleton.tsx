import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { COLORS, RADIUS, SPACING } from '../../../theme/cafeTheme';

export const DashboardSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Top Header Placeholder */}
      <View style={styles.header}>
        <View style={{ gap: 6 }}>
          <Skeleton.Box width={160} height={20} borderRadius={RADIUS.md} />
          <Skeleton.Box width={110} height={12} borderRadius={RADIUS.sm} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Skeleton.Circle size={38} />
          <Skeleton.Circle size={38} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top 4 KPI Metrics Grid */}
        <View style={styles.metricsGrid}>
          {[1, 2, 3, 4].map((i) => (
            <Skeleton.Card key={i} style={styles.metricCard}>
              <View style={styles.metricTopRow}>
                <Skeleton.Box width={34} height={34} borderRadius={RADIUS.md} />
                <Skeleton.Badge width={44} height={18} />
              </View>
              <Skeleton.Box width={70} height={11} style={{ marginBottom: 6 }} />
              <Skeleton.Box width={105} height={22} borderRadius={RADIUS.md} />
            </Skeleton.Card>
          ))}
        </View>

        {/* 7-Day Sales Analytics Chart Card */}
        <Skeleton.Card style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View style={{ gap: 4 }}>
              <Skeleton.Box width={140} height={16} />
              <Skeleton.Box width={90} height={11} />
            </View>
            <Skeleton.Badge width={64} height={22} />
          </View>

          {/* Bar Chart Mockup */}
          <View style={styles.barsArea}>
            {[45, 80, 35, 95, 60, 110, 85].map((h, idx) => (
              <View key={idx} style={styles.barCol}>
                <Skeleton.Box width={26} height={h} borderRadius={RADIUS.sm} />
                <Skeleton.Box width={20} height={10} style={{ marginTop: 8 }} />
              </View>
            ))}
          </View>
        </Skeleton.Card>

        {/* Table Occupancy Status Bar Card */}
        <Skeleton.Card style={{ marginTop: 14, padding: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
            <Skeleton.Box width={120} height={15} />
            <Skeleton.Box width={60} height={15} />
          </View>
          <Skeleton.Box width="100%" height={8} borderRadius={RADIUS.pill} style={{ marginBottom: 12 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Skeleton.Box width={70} height={12} />
            <Skeleton.Box width={70} height={12} />
            <Skeleton.Box width={70} height={12} />
          </View>
        </Skeleton.Card>

        {/* Top Selling Items / Fast Movers */}
        <Skeleton.Card style={{ marginTop: 14, padding: 16 }}>
          <Skeleton.Box width={130} height={16} style={{ marginBottom: 14 }} />
          {[1, 2, 3].map((i) => (
            <View key={i} style={styles.dishRow}>
              <Skeleton.Box width={40} height={40} borderRadius={RADIUS.md} />
              <View style={{ flex: 1, marginLeft: 12, gap: 5 }}>
                <Skeleton.Box width="65%" height={14} />
                <Skeleton.Box width="35%" height={11} />
              </View>
              <Skeleton.Box width={50} height={16} />
            </View>
          ))}
        </Skeleton.Card>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    minWidth: '46%',
    padding: 14,
  },
  metricTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  chartCard: {
    marginTop: 14,
    padding: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  barsArea: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 125,
    paddingTop: 10,
  },
  barCol: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    flex: 1,
  },
  dishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
});
