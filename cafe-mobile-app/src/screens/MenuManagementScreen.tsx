import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Switch,
  Alert,
  ScrollView,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { menuService } from '../services/cafeApi';
import { CafeMenuItem } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable } from '../components/GsapScreenWrapper';

const STANDARD_CATEGORIES = [
  'ALL',
  'Hot Coffee',
  'Cold Coffee',
  'Beverages',
  'Sides',
  'Sandwich',
  'Pizza',
  'Bakery',
  'Desserts',
];

export const MenuManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token } = useAuth();
  const [items, setItems] = useState<CafeMenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Add / Edit Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<CafeMenuItem | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Hot Coffee');
  const [formPrice, setFormPrice] = useState('');
  const [formVeg, setFormVeg] = useState(true);
  const [formHsn, setFormHsn] = useState('996331');
  const [formTaxRate, setFormTaxRate] = useState('5');
  const [formPrepTime, setFormPrepTime] = useState('5');
  const [formDesc, setFormDesc] = useState('');
  const [saving, setSaving] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      const data = await menuService.getMenuItems(businessId);
      setItems(data || []);
    } catch (e) {
      console.warn('Failed to load menu items', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu, token]);

  useFocusEffect(
    useCallback(() => {
      loadMenu();
    }, [loadMenu])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadMenu();
  };

  const handleToggleAvailability = async (item: CafeMenuItem) => {
    const nextState = !item.available;
    // Optimistic UI update
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, available: nextState } : it))
    );

    try {
      const updated = await menuService.updateAvailability(item.id, nextState);
      if (updated && typeof updated.available === 'boolean') {
        setItems((prev) =>
          prev.map((it) => (it.id === item.id ? { ...it, available: updated.available } : it))
        );
      }
    } catch (err: any) {
      // Revert on error
      setItems((prev) =>
        prev.map((it) => (it.id === item.id ? { ...it, available: !nextState } : it))
      );
      Alert.alert('Update Failed', err.message || 'Could not update item availability.');
    }
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory('Hot Coffee');
    setFormPrice('');
    setFormVeg(true);
    setFormHsn('996331');
    setFormTaxRate('5');
    setFormPrepTime('5');
    setFormDesc('');
    setModalVisible(true);
  };

  const handleOpenEdit = (item: CafeMenuItem) => {
    setEditingItem(item);
    setFormName(item.itemName);
    setFormCategory(item.categoryName);
    setFormPrice(String(item.price));
    setFormVeg(item.vegetarian);
    setFormHsn(item.hsnCode || '996331');
    setFormTaxRate(String(item.taxRate || 5));
    setFormPrepTime(String(item.preparationTimeMins || 5));
    setFormDesc(item.description || '');
    setModalVisible(true);
  };

  const handleDelete = (item: CafeMenuItem) => {
    Alert.alert(
      'Delete Item',
      `Are you sure you want to remove "${item.itemName}" from the menu?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await menuService.deleteMenuItem(item.id);
              setItems((prev) => prev.filter((it) => it.id !== item.id));
              Alert.alert('Deleted', `${item.itemName} removed from menu.`);
            } catch (e: any) {
              Alert.alert('Delete Failed', e.message || 'Could not delete item.');
            }
          },
        },
      ]
    );
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      Alert.alert('Validation Error', 'Item Name is required.');
      return;
    }
    const priceNum = parseFloat(formPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid price.');
      return;
    }

    setSaving(true);
    try {
      const payload: Partial<CafeMenuItem> = {
        businessId,
        itemName: formName.trim(),
        categoryName: formCategory,
        price: priceNum,
        vegetarian: formVeg,
        hsnCode: formHsn,
        taxRate: parseFloat(formTaxRate) || 5,
        preparationTimeMins: parseInt(formPrepTime) || 5,
        description: formDesc.trim(),
        available: editingItem ? editingItem.available : true,
      };

      if (editingItem) {
        const updated = await menuService.updateMenuItem(editingItem.id, payload);
        setItems((prev) => prev.map((it) => (it.id === editingItem.id ? updated : it)));
        Alert.alert('Success', 'Menu item updated successfully.');
      } else {
        const created = await menuService.createMenuItem(payload);
        setItems((prev) => [created, ...prev]);
        Alert.alert('Success', 'New dish added to menu.');
      }
      setModalVisible(false);
    } catch (e: any) {
      Alert.alert('Save Failed', e.message || 'Could not save menu item.');
    } finally {
      setSaving(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      const matchCat =
        selectedCategory === 'ALL' ||
        it.categoryName?.toLowerCase() === selectedCategory.toLowerCase();

      const q = searchQuery.toLowerCase();
      const matchSearch =
        !q ||
        it.itemName.toLowerCase().includes(q) ||
        it.categoryName?.toLowerCase().includes(q);

      return matchCat && matchSearch;
    });
  }, [items, selectedCategory, searchQuery]);

  const availableCount = items.filter((it) => it.available).length;

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Menu & Item Catalog"
        subtitle={`${items.length} Total Items • ${availableCount} In-Stock`}
        onBack={() => navigation.goBack()}
        rightAction={
          <TouchableOpacity onPress={onRefresh} style={styles.refreshBtn}>
            <Feather name="refresh-cw" size={18} color={COLORS.primary} />
          </TouchableOpacity>
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* Search & Category Filter */}
      <View style={styles.topFilterBar}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={COLORS.textPlaceholder} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search dish, beverage, coffee..."
            placeholderTextColor={COLORS.textPlaceholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Feather name="x" size={15} color={COLORS.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={{ alignItems: 'center' }}
        >
          {STANDARD_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[
                styles.categoryPill,
                selectedCategory === cat && styles.categoryPillActive,
              ]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text
                style={[
                  styles.categoryPillText,
                  selectedCategory === cat && styles.categoryPillTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Items List */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading menu catalog...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="coffee" size={44} color={COLORS.textPlaceholder} />
              <Text style={styles.emptyTitle}>No Items Found</Text>
              <Text style={styles.emptySubtitle}>No dishes or drinks match your filter.</Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <GsapAnimatedItem index={index}>
              <View style={[styles.itemCard, SHADOWS.card]}>
                <View style={styles.itemMainRow}>
                  {/* Veg/Non-Veg Dot */}
                  <View
                    style={[
                      styles.vegDot,
                      { backgroundColor: item.vegetarian ? COLORS.success : COLORS.error },
                    ]}
                  />

                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.itemName}>{item.itemName}</Text>
                    <Text style={styles.itemMeta}>
                      {item.categoryName} • HSN: {item.hsnCode || '996331'} • Tax: {item.taxRate || 5}%
                    </Text>
                    {item.description ? (
                      <Text style={styles.itemDesc} numberOfLines={1}>
                        {item.description}
                      </Text>
                    ) : null}
                  </View>

                  <View style={{ alignItems: 'flex-end', marginLeft: 8 }}>
                    <Text style={styles.itemPrice}>₹{item.price}</Text>
                    {/* Availability Toggle Switch */}
                    <View style={styles.switchWrap}>
                      <Text style={[styles.switchLabel, { color: item.available ? COLORS.success : COLORS.error }]}>
                        {item.available ? 'In Stock' : 'Sold Out'}
                      </Text>
                      <Switch
                        value={item.available}
                        onValueChange={() => handleToggleAvailability(item)}
                        trackColor={{ false: '#E2E8F0', true: COLORS.successBg }}
                        thumbColor={item.available ? COLORS.success : '#94A3B8'}
                      />
                    </View>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.itemActions}>
                  <GsapPressable
                    style={styles.actionBtnEdit}
                    onPress={() => handleOpenEdit(item)}
                  >
                    <Feather name="edit-2" size={14} color={COLORS.primary} />
                    <Text style={styles.actionBtnEditText}>Edit</Text>
                  </GsapPressable>

                  <GsapPressable
                    style={styles.actionBtnDelete}
                    onPress={() => handleDelete(item)}
                  >
                    <Feather name="trash-2" size={14} color={COLORS.error} />
                    <Text style={styles.actionBtnDeleteText}>Delete</Text>
                  </GsapPressable>
                </View>
              </View>
            </GsapAnimatedItem>
          )}
        />
      )}
      </GsapScreenWrapper>

      {/* Floating Add New Dish Button */}
      <TouchableOpacity style={styles.fabBtn} onPress={handleOpenAdd} activeOpacity={0.85}>
        <Feather name="plus" size={24} color={COLORS.textOnPrimary} />
      </TouchableOpacity>

      {/* Add / Edit Menu Item Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.formModal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editingItem ? 'Edit Menu Item' : 'Add New Dish / Drink'}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Item Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Vanilla Caramel Latte"
                placeholderTextColor={COLORS.textPlaceholder}
                value={formName}
                onChangeText={setFormName}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {STANDARD_CATEGORIES.filter((c) => c !== 'ALL').map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.catSelectPill,
                      formCategory === cat && styles.catSelectPillActive,
                    ]}
                    onPress={() => setFormCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.catSelectText,
                        formCategory === cat && styles.catSelectTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Price (₹) *</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    placeholder="e.g. 180"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formPrice}
                    onChangeText={setFormPrice}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Tax Rate (%)</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    placeholder="5"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formTaxRate}
                    onChangeText={setFormTaxRate}
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>HSN Code</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="996331"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formHsn}
                    onChangeText={setFormHsn}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Prep Time (mins)</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    placeholder="5"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={formPrepTime}
                    onChangeText={setFormPrepTime}
                  />
                </View>
              </View>

              {/* Vegetarian Toggle */}
              <View style={styles.vegToggleRow}>
                <View>
                  <Text style={styles.vegToggleTitle}>Vegetarian Item</Text>
                  <Text style={styles.vegToggleSub}>Green marker for veg, red for non-veg</Text>
                </View>
                <Switch
                  value={formVeg}
                  onValueChange={setFormVeg}
                  trackColor={{ false: '#CBD5E1', true: COLORS.successBg }}
                  thumbColor={formVeg ? COLORS.success : '#64748B'}
                />
              </View>

              <Text style={styles.fieldLabel}>Description (Optional)</Text>
              <TextInput
                style={[styles.textInput, { height: 60, textAlignVertical: 'top' }]}
                placeholder="Ingredients, flavors, allergen information..."
                placeholderTextColor={COLORS.textPlaceholder}
                multiline
                value={formDesc}
                onChangeText={setFormDesc}
              />
            </ScrollView>

            {/* Modal Actions */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.btnCancel}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.btnCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.btnSave, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color={COLORS.textOnPrimary} />
                ) : (
                  <Text style={styles.btnSaveText}>{editingItem ? 'Save Changes' : 'Add to Menu'}</Text>
                )}
              </TouchableOpacity>
            </View>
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
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  refreshBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  topFilterBar: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: SPACING.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 40,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  categoryScroll: {
    flexGrow: 0,
  },
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  categoryPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  categoryPillTextActive: {
    color: COLORS.textOnPrimary,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: 110,
  },
  itemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vegDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  itemName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  itemMeta: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  itemDesc: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.primary,
  },
  switchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  switchLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  itemActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  actionBtnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
  },
  actionBtnEditText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  actionBtnDelete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.errorBg,
  },
  actionBtnDeleteText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.error,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  fabBtn: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
    elevation: 6,
  },
  /* Modal Styling */
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  formModal: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '90%',
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: SPACING.sm,
  },
  modalTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  modalBody: {
    maxHeight: 400,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  textInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
    marginBottom: 10,
  },
  catSelectPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    marginRight: 6,
  },
  catSelectPillActive: {
    backgroundColor: COLORS.primary,
  },
  catSelectText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  catSelectTextActive: {
    color: COLORS.textOnPrimary,
  },
  vegToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginVertical: 10,
  },
  vegToggleTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  vegToggleSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  btnCancel: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
  },
  btnCancelText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  btnSave: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
  },
  btnSaveText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
});
