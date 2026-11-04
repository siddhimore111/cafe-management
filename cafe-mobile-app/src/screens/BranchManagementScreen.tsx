import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { branchService } from '../services/cafeApi';
import { CafeBranch } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { GsapScreenWrapper, GsapAnimatedItem } from '../components/GsapScreenWrapper';

export const BranchManagementScreen: React.FC = () => {
  const { businessId, selectedBranchId, setSelectedBranchId } = useAuth();
  const [branches, setBranches] = useState<CafeBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    branchName: '',
    branchCode: '',
    address: '',
    city: 'Pune',
    phone: '',
    managerName: '',
    adminUsername: '',
    adminPassword: '',
  });

  const loadBranches = useCallback(async () => {
    try {
      const data = await branchService.getBranches(businessId);
      setBranches(data || []);
    } catch (e) {
      console.warn('Failed to load branches', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  const handleCreateBranch = async () => {
    if (!form.branchName.trim()) {
      Alert.alert('Required', 'Please enter a branch name');
      return;
    }
    setSaving(true);
    try {
      await branchService.createBranch(businessId, form);
      setModalVisible(false);
      setForm({
        branchName: '',
        branchCode: '',
        address: '',
        city: 'Pune',
        phone: '',
        managerName: '',
        adminUsername: '',
        adminPassword: '',
      });
      loadBranches();
      Alert.alert('Success', 'Branch created and configured successfully');
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message || 'Failed to create branch');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (branch: CafeBranch) => {
    const nextStatus = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await branchService.toggleBranchStatus(branch.id, nextStatus, businessId);
      loadBranches();
    } catch (e) {
      Alert.alert('Error', 'Failed to update branch status');
    }
  };

  const isCurrentOutlet = (id: number) => {
    if (selectedBranchId) return selectedBranchId === id;
    return id === 1; // Default main branch
  };

  const renderBranchItem = ({ item, index }: { item: CafeBranch; index: number }) => {
    const isActive = item.status === 'ACTIVE';
    const isSelected = isCurrentOutlet(item.id);

    return (
      <GsapAnimatedItem index={index}>
        <View style={[styles.branchCard, isSelected && styles.branchCardSelected, SHADOWS.card]}>
          <View style={styles.cardHeader}>
            <View style={[styles.branchIconWrap, isSelected && styles.branchIconWrapSelected]}>
              <Feather name="map-pin" size={18} color={isSelected ? '#FFF8F0' : COLORS.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.branchName}>{item.branchName}</Text>
                {isSelected && (
                  <View style={styles.currentBadge}>
                    <Text style={styles.currentBadgeText}>CURRENT</Text>
                  </View>
                )}
              </View>
              <Text style={styles.branchMeta}>
                {item.city || 'Location'} {item.branchCode ? `• ${item.branchCode}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => handleToggleStatus(item)}
              style={[styles.statusBadge, isActive ? styles.statusActive : styles.statusInactive]}
            >
              <Text style={[styles.statusText, isActive ? styles.statusTextActive : styles.statusTextInactive]}>
                {item.status}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.cardFooter}>
            <View style={styles.footerInfo}>
              <Feather name="user" size={12} color={COLORS.textSecondary} />
              <Text style={styles.footerInfoText}>{item.managerName || 'Manager Assigned'}</Text>
            </View>
            {item.phone ? (
              <View style={styles.footerInfo}>
                <Feather name="phone" size={12} color={COLORS.textSecondary} />
                <Text style={styles.footerInfoText}>{item.phone}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.cardActionRow}>
            {isSelected ? (
              <View style={styles.activePill}>
                <Feather name="check-circle" size={14} color={COLORS.success} />
                <Text style={styles.activePillText}>Active Working Outlet</Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.switchBtn}
                onPress={() => {
                  setSelectedBranchId(item.id);
                  Alert.alert('Outlet Switched', `Active working context set to "${item.branchName}". All orders, tables, and bills now reflect this outlet.`);
                }}
              >
                <Feather name="refresh-cw" size={13} color={COLORS.primary} />
                <Text style={styles.switchBtnText}>Switch to this Outlet</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </GsapAnimatedItem>
    );
  };

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Multi-Branch Outlets"
        subtitle="Manage locations & branch credentials"
        rightAction={
          <TouchableOpacity
            style={styles.addBtn}
            activeOpacity={0.8}
            onPress={() => setModalVisible(true)}
          >
            <Feather name="plus" size={16} color={COLORS.textOnPrimary} />
            <Text style={styles.addBtnText}>Add Branch</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.contentWrap}>
        {/* Branch Limit Banner */}
        <View style={styles.planLimitBanner}>
          <Feather name="layers" size={16} color={COLORS.primary} />
          <Text style={styles.planLimitText}>
            Active Plan Limit: <Text style={{ fontWeight: '800' }}>{branches.length} / 10 Branches</Text>
          </Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={branches}
            keyExtractor={(item) => String(item.id)}
            renderItem={renderBranchItem}
            contentContainerStyle={styles.listContent}
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadBranches();
            }}
          />
        )}
      </View>

      {/* Add Branch Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, SHADOWS.card]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add New Cafe Branch</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Feather name="x" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Branch Name *</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. FC Road Cafe Outlet"
                placeholderTextColor={COLORS.textPlaceholder}
                value={form.branchName}
                onChangeText={(t) => setForm({ ...form, branchName: t })}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={styles.label}>Branch Code</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. FCR-01"
                  placeholderTextColor={COLORS.textPlaceholder}
                  value={form.branchCode}
                  onChangeText={(t) => setForm({ ...form, branchCode: t })}
                />
              </View>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={styles.label}>City</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Pune"
                  placeholderTextColor={COLORS.textPlaceholder}
                  value={form.city}
                  onChangeText={(t) => setForm({ ...form, city: t })}
                />
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Branch Admin Username</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. fcroad_admin"
                autoCapitalize="none"
                placeholderTextColor={COLORS.textPlaceholder}
                value={form.adminUsername}
                onChangeText={(t) => setForm({ ...form, adminUsername: t })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Initial Password</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Branch@123"
                secureTextEntry
                placeholderTextColor={COLORS.textPlaceholder}
                value={form.adminPassword}
                onChangeText={(t) => setForm({ ...form, adminPassword: t })}
              />
            </View>

            <TouchableOpacity
              style={styles.submitBtn}
              activeOpacity={0.8}
              onPress={handleCreateBranch}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.textOnPrimary} />
              ) : (
                <Text style={styles.submitBtnText}>Create Branch</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  contentWrap: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  planLimitBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginVertical: SPACING.sm,
  },
  planLimitText: {
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  listContent: {
    paddingBottom: 40,
    paddingTop: 8,
  },
  branchCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  branchCardSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: '#FCFAF7',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  branchIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  branchIconWrapSelected: {
    backgroundColor: COLORS.primary,
  },
  currentBadge: {
    backgroundColor: 'rgba(193, 133, 83, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  currentBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primary,
  },
  cardActionRow: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  activePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.success,
  },
  switchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(193, 133, 83, 0.1)',
  },
  switchBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  branchName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  branchMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  statusActive: {
    backgroundColor: '#EDF5EE',
  },
  statusInactive: {
    backgroundColor: '#F3F4F6',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  statusTextActive: {
    color: '#218653',
  },
  statusTextInactive: {
    color: '#6B7280',
  },
  cardDivider: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
    marginVertical: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  footerInfoText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    gap: 5,
  },
  addBtnText: {
    color: COLORS.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  formGroup: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  input: {
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  row: {
    flexDirection: 'row',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    marginTop: 8,
  },
  submitBtnText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: 14,
  },
});
