import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { branchService } from '../services/cafeApi';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { GsapScreenWrapper, GsapAnimatedItem } from '../components/GsapScreenWrapper';

export const OwnerDashboardScreen: React.FC = () => {
  const { businessId } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = async () => {
    try {
      const res = await branchService.getDashboard(businessId);
      setData(res?.data || res || null);
    } catch (e) {
      console.warn('Failed to load owner dashboard', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [businessId]);

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Owner Multi-Branch Suite"
        subtitle="Consolidated business intelligence & outlets"
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            tintColor={COLORS.primary}
          />
        }
      >
        <GsapScreenWrapper duration={0.4} slideDistance={14}>
          {loading ? (
            <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
          ) : (
            <>
              {/* Consolidated Hero KPI Card */}
              <GsapAnimatedItem index={0}>
                <View style={[styles.heroCard, SHADOWS.card]}>
                  <View style={styles.heroHeader}>
                    <Text style={styles.heroTitle}>Total Business Revenue</Text>
                    <View style={styles.activeBranchBadge}>
                      <Text style={styles.activeBranchBadgeText}>
                        {data?.activeBranches || 1} / {data?.totalBranches || 1} Active
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.heroRevenue}>
                    ₹{(data?.todayTotalSales || 0).toLocaleString('en-IN')}
                  </Text>
                  <Text style={styles.heroSubtitle}>
                    Aggregated across all registered branch outlets
                  </Text>
                </View>
              </GsapAnimatedItem>

              {/* Profit & Orders Secondary Metrics */}
              <GsapAnimatedItem index={1}>
                <View style={styles.kpiRow}>
                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <Text style={styles.kpiLabel}>Gross Profit (Est.)</Text>
                    <Text style={[styles.kpiValue, { color: COLORS.success }]}>
                      ₹{(data?.estimatedGrossProfit || 0).toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.kpiSub}>~62% Margin</Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <Text style={styles.kpiLabel}>Total Orders</Text>
                    <Text style={styles.kpiValue}>{data?.todayTotalOrders || 0}</Text>
                    <Text style={styles.kpiSub}>All Outlets</Text>
                  </View>
                </View>
              </GsapAnimatedItem>

              {/* Branch Rankings Leaderboard */}
              <GsapAnimatedItem index={2}>
                <View style={[styles.sectionCard, SHADOWS.card]}>
                  <View style={styles.sectionHeader}>
                    <Feather name="award" size={18} color={COLORS.primary} />
                    <Text style={styles.sectionTitle}>Branch Performance Leaderboard</Text>
                  </View>

                  {(!data?.branchRankings || data.branchRankings.length === 0) ? (
                    <Text style={styles.emptyText}>No branch sales recorded yet.</Text>
                  ) : (
                    data.branchRankings.map((b: any, idx: number) => (
                      <View key={b.branchId} style={styles.rankRow}>
                        <View style={[styles.rankBadge, idx === 0 && styles.rankBadgeFirst]}>
                          <Text style={[styles.rankText, idx === 0 && styles.rankTextFirst]}>
                            #{idx + 1}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.branchName}>{b.branchName}</Text>
                          <Text style={styles.branchCity}>{b.city || 'Pune'} • {b.totalOrders} tickets</Text>
                          <View style={styles.progressBar}>
                            <View
                              style={[
                                styles.progressFill,
                                { width: `${Math.min(100, b.salesSharePercent || 0)}%` },
                              ]}
                            />
                          </View>
                        </View>
                        <View style={{ alignItems: 'flex-end', marginLeft: 12 }}>
                          <Text style={styles.branchSales}>
                            ₹{(b.totalSales || 0).toLocaleString('en-IN')}
                          </Text>
                          <Text style={styles.branchShare}>{b.salesSharePercent}% share</Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              </GsapAnimatedItem>
            </>
          )}
        </GsapScreenWrapper>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#332218',
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 13,
    color: '#BFA898',
    fontWeight: '600',
  },
  activeBranchBadge: {
    backgroundColor: 'rgba(193, 133, 83, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  activeBranchBadgeText: {
    fontSize: 10,
    color: '#FFF8F0',
    fontWeight: '700',
  },
  heroRevenue: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFF8F0',
    letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 11,
    color: '#8E7363',
    marginTop: 6,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SPACING.md,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  kpiLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginVertical: 4,
  },
  kpiSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.textPlaceholder,
    textAlign: 'center',
    paddingVertical: 20,
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rankBadgeFirst: {
    backgroundColor: COLORS.primary,
  },
  rankText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  rankTextFirst: {
    color: COLORS.textOnPrimary,
  },
  branchName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  branchCity: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  progressBar: {
    height: 4,
    backgroundColor: COLORS.subtle,
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 2,
  },
  branchSales: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  branchShare: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
});
