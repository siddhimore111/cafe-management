import { ThemedValidatedInput } from '../components/ThemedValidatedInput';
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
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../context/AuthContext';
import { menuService, clearCafeApiCache } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeMenuItem } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
import { toast } from '../services/cafeToastService';
import { CafeMenuItemImage } from '../components/CafeMenuLogo';
import {
  isNonEmpty,
  isPositiveNumber,
  isNonNegativeNumber,
  isValidPercentage,
} from '../utils/validation';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable } from '../components/GsapScreenWrapper';
import { MenuManagementSkeleton } from '../components/CafeSkeleton';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import {
  CustomizationGroup,
  CustomizationOption,
  getDefaultPresetsForCategory,
  getItemCustomizations,
  saveItemCustomizations,
} from '../config/customizationConfig';

const STANDARD_CATEGORIES = [
  'ALL',
  'Coffee',
  'Tea & Beverages',
  'Sandwiches & Burgers',
  'Sides & Snacks',
  'Pizzas & Pastas',
  'Bakery & Pastries',
  'Desserts',
];

export const MenuManagementScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { businessId, token, user, selectedBranchId } = useAuth();
  const { language, tr, t, tDb } = useCafeLanguage();
  const isOwner = user?.role === 'OWNER' || user?.role === 'ADMIN' || user?.role === 'ADMIN_OWNER' || user?.role === 'ROLE_OWNER' || user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_ADMIN_OWNER';
  const effectiveBranchId = useMemo(() => {
    if (selectedBranchId != null) return Number(selectedBranchId);
    if (user?.branchId != null && !isOwner) return Number(user.branchId);
    return undefined;
  }, [user?.branchId, user?.role, selectedBranchId, isOwner]);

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
  const [formCategory, setFormCategory] = useState('Coffee');
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [formPrice, setFormPrice] = useState('');
  const [formVeg, setFormVeg] = useState(true);
  const [formHsn, setFormHsn] = useState('996331');
  const [formTaxRate, setFormTaxRate] = useState('5');
  const [formPrepTime, setFormPrepTime] = useState('5');
  const [formDesc, setFormDesc] = useState('');
  const [formImage, setFormImage] = useState('');
  const [saving, setSaving] = useState(false);

  // Customization Form State
  const [formHasCustomizations, setFormHasCustomizations] = useState(false);
  const [customizationGroups, setCustomizationGroups] = useState<CustomizationGroup[]>([]);
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupType, setNewGroupType] = useState<'single' | 'multiple'>('single');
  const [newOptionInputs, setNewOptionInputs] = useState<Record<string, { name: string; price: string }>>({});

  const loadMenu = useCallback(async () => {
    try {
      const data = await menuService.getMenuItems(businessId, undefined, effectiveBranchId, true);
      setItems(data || []);
    } catch (e) {
      console.warn('Failed to load menu items', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId]);

  useRealTimeSync(
    ['MENU_UPDATED', 'BRANCH_UPDATED'],
    () => {
      loadMenu();
    },
    [loadMenu]
  );

  useEffect(() => {
    loadMenu();
  }, [loadMenu, token]);

  useFocusEffect(
    useCallback(() => {
      loadMenu();
    }, [loadMenu])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      clearCafeApiCache(businessId);
      await loadMenu();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to refresh menu items');
    } finally {
      setRefreshing(false);
    }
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
      toast.error(err.message || 'Could not update item availability.');
    }
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory('Coffee');
    setFormPrice('');
    setFormVeg(true);
    setFormHsn('996331');
    setFormTaxRate('5');
    setFormPrepTime('5');
    setFormDesc('');
    setFormImage('');
    setFormHasCustomizations(false);
    setCustomizationGroups([]);
    setAddingGroup(false);
    setNewGroupName('');
    setNewGroupType('single');
    setNewOptionInputs({});
    setShowCategoryDropdown(false);
    setIsCustomCategory(false);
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
    setFormImage(item.image || '');

    // Check customizations
    const rawCust = item.customizations?.trim();
    const isExplicitlyDisabled = !rawCust || rawCust === '[]' || rawCust === 'none' || rawCust === 'disabled';
    const parsedGroups = getItemCustomizations(item);

    if (!isExplicitlyDisabled && parsedGroups.length > 0) {
      setFormHasCustomizations(true);
      setCustomizationGroups(parsedGroups);
    } else {
      setFormHasCustomizations(false);
      setCustomizationGroups([]);
    }

    setAddingGroup(false);
    setNewGroupName('');
    setNewGroupType('single');
    setNewOptionInputs({});
    setShowCategoryDropdown(false);
    setIsCustomCategory(false);
    setModalVisible(true);
  };

  const availableCategories = useMemo(() => {
    const base = STANDARD_CATEGORIES.filter((c) => c !== 'ALL');
    const fromItems = Array.from(
      new Set(items.map((it) => (it.categoryName || '').trim()).filter(Boolean))
    );
    return Array.from(new Set([...base, ...fromItems]));
  }, [items]);

  const filterCategories = useMemo(() => ['ALL', ...availableCategories], [availableCategories]);

  const handleCategorySelect = (cat: string) => {
    setFormCategory(cat);
    setIsCustomCategory(false);
    setShowCategoryDropdown(false);
    if (formHasCustomizations && customizationGroups.length === 0) {
      setCustomizationGroups(getDefaultPresetsForCategory(cat));
    }
  };

  const handleSelectCustomCategory = () => {
    setIsCustomCategory(true);
    setShowCategoryDropdown(false);
    if (availableCategories.includes(formCategory)) {
      setFormCategory('');
    }
  };

  const handlePickImageFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Please allow Photo Library / Gallery permission to pick a menu item photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.65,
        base64: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        const mime = asset.mimeType || 'image/jpeg';
        const dataUri = asset.base64 ? `data:${mime};base64,${asset.base64}` : asset.uri;
        setFormImage(dataUri);
        toast.saved('Gallery photo selected');
      }
    } catch (e: any) {
      toast.error(e?.message || 'Could not pick image from gallery');
    }
  };

  const handleToggleCustomizations = (enabled: boolean) => {
    setFormHasCustomizations(enabled);
    if (enabled && customizationGroups.length === 0) {
      const presets = getDefaultPresetsForCategory(formCategory);
      setCustomizationGroups(presets);
    }
  };

  const handleLoadCategoryPresets = () => {
    const presets = getDefaultPresetsForCategory(formCategory);
    setCustomizationGroups(presets);
    toast.info(`Standard options loaded for ${formCategory}`);
  };

  const handleToggleGroupType = (groupIndex: number) => {
    setCustomizationGroups((prev) =>
      prev.map((grp, idx) =>
        idx === groupIndex
          ? { ...grp, type: grp.type === 'single' ? 'multiple' : 'single' }
          : grp
      )
    );
  };

  const handleRemoveGroup = (groupIndex: number) => {
    setCustomizationGroups((prev) => prev.filter((_, idx) => idx !== groupIndex));
  };

  const handleConfirmAddGroup = () => {
    if (!isNonEmpty(newGroupName, 2)) {
      toast.warning('Please enter a group title with at least 2 characters.');
      return;
    }
    const newGrp: CustomizationGroup = {
      id: `grp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: newGroupName.trim(),
      type: newGroupType,
      options: [],
    };
    setCustomizationGroups((prev) => [...prev, newGrp]);
    setNewGroupName('');
    setAddingGroup(false);
  };

  const handleOptionInputChange = (groupId: string, field: 'name' | 'price', val: string) => {
    setNewOptionInputs((prev) => ({
      ...prev,
      [groupId]: {
        name: field === 'name' ? val : prev[groupId]?.name || '',
        price: field === 'price' ? val : prev[groupId]?.price || '',
      },
    }));
  };

  const handleAddOption = (groupIndex: number, groupId: string) => {
    const currentInput = newOptionInputs[groupId] || { name: '', price: '' };
    if (!isNonEmpty(currentInput.name, 2)) {
      toast.warning('Please enter an option name with at least 2 characters.');
      return;
    }
    if (currentInput.price && !isNonNegativeNumber(currentInput.price)) {
      toast.warning('Option extra price cannot be negative.');
      return;
    }
    const optPrice = parseFloat(currentInput.price) || 0;
    const newOption: CustomizationOption = {
      id: `opt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: currentInput.name.trim(),
      price: optPrice,
    };

    setCustomizationGroups((prev) =>
      prev.map((grp, idx) =>
        idx === groupIndex ? { ...grp, options: [...grp.options, newOption] } : grp
      )
    );

    setNewOptionInputs((prev) => ({
      ...prev,
      [groupId]: { name: '', price: '' },
    }));
  };

  const handleRemoveOption = (groupIndex: number, optionIndex: number) => {
    setCustomizationGroups((prev) =>
      prev.map((grp, idx) =>
        idx === groupIndex
          ? { ...grp, options: grp.options.filter((_, oIdx) => oIdx !== optionIndex) }
          : grp
      )
    );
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
              toast.deleted(item.itemName, {
                onUndo: async () => {
                  try {
                    await menuService.createMenuItem(item);
                    setItems((prev) => [item, ...prev]);
                    toast.saved(`${item.itemName} restored`);
                  } catch (err: any) {
                    toast.error('Could not restore item');
                  }
                },
              });
            } catch (e: any) {
              toast.error(e.message || 'Could not delete item.');
            }
          },
        },
      ]
    );
  };

  const handleSave = async () => {
    if (!isNonEmpty(formName, 2)) {
      toast.warning('Item name must be at least 2 characters.');
      return;
    }
    if (!isNonEmpty(formCategory, 2)) {
      toast.warning('Please select or enter a category name (min 2 characters).');
      return;
    }
    if (!isPositiveNumber(formPrice)) {
      toast.warning('Please enter a valid price greater than 0.');
      return;
    }
    const priceNum = parseFloat(formPrice);
    if (priceNum > 50000) {
      toast.warning('Price cannot exceed ₹50,000.');
      return;
    }
    if (!isValidPercentage(formTaxRate, 0, 40)) {
      toast.warning('GST Tax Rate must be between 0% and 40%.');
      return;
    }
    const prepNum = parseInt(formPrepTime, 10);
    if (isNaN(prepNum) || prepNum < 1 || prepNum > 180) {
      toast.warning('Preparation time must be between 1 and 180 minutes.');
      return;
    }

    const trimmedImg = formImage.trim();
    if (
      trimmedImg.length > 0 &&
      !/^https?:\/\/.+/i.test(trimmedImg) &&
      !trimmedImg.startsWith('data:image/') &&
      !trimmedImg.startsWith('file://') &&
      !trimmedImg.startsWith('content://') &&
      !trimmedImg.startsWith('/')
    ) {
      toast.warning('Enter a valid image URL (http:// or https://) or upload from gallery.');
      return;
    }

    setSaving(true);
    try {
      const serializedCustomizations = formHasCustomizations ? JSON.stringify(customizationGroups) : '[]';

      const payload: Partial<CafeMenuItem> = {
        businessId,
        branchId: effectiveBranchId || 1,
        itemName: formName.trim(),
        categoryName: formCategory.trim(),
        price: priceNum,
        vegetarian: formVeg,
        hsnCode: formHsn,
        taxRate: parseFloat(formTaxRate) || 5,
        preparationTimeMins: parseInt(formPrepTime) || 5,
        description: formDesc.trim(),
        image: trimmedImg.length > 0 ? trimmedImg : null,
        available: editingItem ? editingItem.available : true,
        customizations: serializedCustomizations,
      };

      if (editingItem) {
        const updated = await menuService.updateMenuItem(editingItem.id, payload);
        const resolvedUpdated: CafeMenuItem = {
          ...editingItem,
          ...payload,
          ...(updated || {}),
          customizations: serializedCustomizations,
        } as CafeMenuItem;
        await saveItemCustomizations(editingItem.id, formHasCustomizations ? customizationGroups : []);
        setItems((prev) => prev.map((it) => (it.id === editingItem.id ? resolvedUpdated : it)));
        toast.edited(editingItem.itemName);
      } else {
        const created = await menuService.createMenuItem(payload);
        const resolvedCreated: CafeMenuItem = {
          ...payload,
          ...(created || {}),
          customizations: serializedCustomizations,
        } as CafeMenuItem;
        if (created?.id) {
          await saveItemCustomizations(created.id, formHasCustomizations ? customizationGroups : []);
        }
        setItems((prev) => [resolvedCreated, ...prev]);
        toast.saved(formName.trim());
      }
      setModalVisible(false);
    } catch (e: any) {
      toast.error(e.message || 'Could not save menu item.');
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
        title={tr('Menu & Pricing')}
        subtitle={`${items.length} ${tr('Items')} • ${availableCount} ${tr('In Stock')}`}
        rightAction={
          <CafeRefreshButton
            refreshing={refreshing}
            onRefresh={onRefresh}
            accessibilityLabel="Refresh Menu Items"
          />
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={14}>
        {/* Search & Category Filter */}
      <View style={styles.topFilterBar}>
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color={COLORS.textPlaceholder} />
          <TextInput
            style={styles.searchInput}
            placeholder={tr('Search...')}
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
          {filterCategories.map((cat) => (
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
                {cat === 'ALL' ? tr('All') : tDb(cat)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Items List */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>{tr('Loading...')}</Text>
        </View>
      ) : (
        <FlatList
          key="menu-management-grid-2"
          data={filteredItems}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.menuList}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Feather name="coffee" size={44} color={COLORS.textPlaceholder} />
              <Text style={styles.emptyTitle}>{tr('No Menu Items Found')}</Text>
              <Text style={styles.emptySubtitle}>{tr('No menu items found.')}</Text>
            </View>
          }
          renderItem={({ item, index }) => {
            const rawCust = item.customizations?.trim();
            const isExplicitlyDisabled = !rawCust || rawCust === '[]' || rawCust === 'none' || rawCust === 'disabled';
            const custGroups = getItemCustomizations(item);
            const isCustomizable = !isExplicitlyDisabled && custGroups.length > 0;

            return (
              <GsapAnimatedItem index={index} style={{ flex: 1 }}>
                <View style={[styles.menuCard, SHADOWS.card, !item.available && styles.cardUnavailable]}>
                  {/* Food / Beverage Image Banner or Cafe Logo Placeholder */}
                  <View style={styles.cardImageContainer}>
                    <CafeMenuItemImage
                      item={item}
                      style={[styles.cardImage, !item.available && { opacity: 0.65 }]}
                    />
                    <View style={styles.cardImageOverlayTop}>
                      <View style={styles.vegIndicatorFloating}>
                        <View
                          style={[
                            styles.vegDot,
                            { backgroundColor: item.vegetarian ? COLORS.success : COLORS.error },
                          ]}
                        />
                      </View>
                      <View style={styles.priceBadgeFloating}>
                        <Text style={styles.priceBadgeTextFloating}>₹{item.price}</Text>
                      </View>
                    </View>

                    {isCustomizable && (
                      <View style={styles.customBadgeFloating}>
                        <Text style={styles.customBadgeTextFloating}>{tr('Custom')}</Text>
                      </View>
                    )}

                    {!item.available && (
                      <View style={styles.soldOutOverlay}>
                        <View style={styles.soldOutBadge}>
                          <Text style={styles.soldOutText}>{tr('Out of Stock')}</Text>
                        </View>
                      </View>
                    )}
                  </View>

                  {/* Card Content Body */}
                  <View style={styles.cardBody}>
                    <Text style={styles.menuName} numberOfLines={2}>
                      {tDb(item.itemName)}
                    </Text>

                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardCategoryText} numberOfLines={1}>
                        {tDb(item.categoryName)}
                      </Text>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        style={[
                          styles.stockPill,
                          item.available ? styles.stockPillAvailable : styles.stockPillUnavailable,
                        ]}
                        onPress={() => handleToggleAvailability(item)}
                        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                      >
                        <View
                          style={[
                            styles.stockDot,
                            { backgroundColor: item.available ? COLORS.success : COLORS.error },
                          ]}
                        />
                        <Text
                          style={[
                            styles.stockPillText,
                            { color: item.available ? COLORS.success : COLORS.error },
                          ]}
                        >
                          {item.available ? tr('In Stock') : tr('Out of Stock')}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {/* Action Buttons: Edit & Delete */}
                    <View style={styles.cardActionRow}>
                      <GsapPressable
                        style={styles.btnActionEdit}
                        onPress={() => handleOpenEdit(item)}
                        scaleDown={0.92}
                      >
                        <Feather name="edit-2" size={12} color={COLORS.textOnPrimary} />
                        <Text style={styles.btnActionEditText}>{tr('Edit')}</Text>
                      </GsapPressable>

                      <GsapPressable
                        style={styles.btnActionDelete}
                        onPress={() => handleDelete(item)}
                        scaleDown={0.92}
                      >
                        <Feather name="trash-2" size={12} color={COLORS.error} />
                        <Text style={styles.btnActionDeleteText}>{tr('Delete')}</Text>
                      </GsapPressable>
                    </View>
                  </View>
                </View>
              </GsapAnimatedItem>
            );
          }}
        />
      )}
      </GsapScreenWrapper>

      {/* Floating Add New Dish Button */}
      <TouchableOpacity
        style={[styles.fabBtn, { bottom: Math.max(insets.bottom, SPACING.md) + 76 }]}
        onPress={handleOpenAdd}
        activeOpacity={0.85}
      >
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

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <ThemedValidatedInput
                label="Item Name *"
                placeholder="e.g. Vanilla Caramel Latte"
                value={formName}
                onChangeText={setFormName}
                error={!formName.trim() ? "Item name is required" : null}
                isValid={Boolean(formName.trim())}
                required
                leftIcon="coffee"
              />

              <Text style={styles.fieldLabel}>Category *</Text>
              <TouchableOpacity
                style={[
                  styles.catDropdownTrigger,
                  showCategoryDropdown && styles.catDropdownTriggerOpen,
                ]}
                onPress={() => setShowCategoryDropdown((prev) => !prev)}
                activeOpacity={0.75}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Feather name="tag" size={15} color={COLORS.textSecondary} />
                  <Text style={styles.catDropdownTriggerText} numberOfLines={1}>
                    {isCustomCategory
                      ? formCategory.trim()
                        ? `Custom: ${formCategory}`
                        : 'Custom Category'
                      : formCategory || 'Select Category'}
                  </Text>
                </View>
                <Feather
                  name={showCategoryDropdown ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>

              {showCategoryDropdown && (
                <View style={styles.catDropdownMenu}>
                  {availableCategories.map((cat) => {
                    const isActive = !isCustomCategory && formCategory === cat;
                    return (
                      <TouchableOpacity
                        key={cat}
                        style={[
                          styles.catDropdownOption,
                          isActive && styles.catDropdownOptionActive,
                        ]}
                        onPress={() => handleCategorySelect(cat)}
                      >
                        <Text
                          style={[
                            styles.catDropdownOptionText,
                            isActive && styles.catDropdownOptionTextActive,
                          ]}
                        >
                          {cat}
                        </Text>
                        {isActive && <Feather name="check" size={14} color={COLORS.primary} />}
                      </TouchableOpacity>
                    );
                  })}
                  <View style={styles.catDropdownDivider} />
                  <TouchableOpacity
                    style={styles.catDropdownCustomBtn}
                    onPress={handleSelectCustomCategory}
                  >
                    <Feather name="plus-circle" size={14} color={COLORS.primary} />
                    <Text style={styles.catDropdownCustomText}>+ Custom Category...</Text>
                  </TouchableOpacity>
                </View>
              )}

              {isCustomCategory && (
                <ThemedValidatedInput
                  label="Custom Category *"
                  placeholder="e.g. Mocktails, Smoothies, Combos"
                  value={formCategory}
                  onChangeText={setFormCategory}
                  error={!formCategory.trim() ? 'Custom category name is required' : null}
                  isValid={Boolean(formCategory.trim().length >= 2)}
                  required
                  leftIcon="plus-circle"
                />
              )}

              <Text style={styles.fieldLabel}>Item Photo (Optional)</Text>
              <View style={styles.imagePickerRow}>
                <TouchableOpacity
                  style={styles.galleryPickerBtn}
                  onPress={handlePickImageFromGallery}
                  activeOpacity={0.8}
                >
                  <Feather name="image" size={15} color={COLORS.primary} />
                  <Text style={styles.galleryPickerBtnText}>Upload from Gallery</Text>
                </TouchableOpacity>
                {formImage.trim().length > 0 && (
                  <TouchableOpacity
                    style={styles.clearImageActionBtn}
                    onPress={() => setFormImage('')}
                  >
                    <Feather name="trash-2" size={14} color={COLORS.error} />
                    <Text style={styles.clearImageActionText}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ThemedValidatedInput
                label="Or Paste Online Image URL (Optional)"
                placeholder="https://example.com/dish.jpg"
                value={formImage.startsWith('data:image/') ? '' : formImage}
                onChangeText={setFormImage}
                leftIcon="link"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {formImage.trim().length > 5 && (
                <View style={styles.imagePreviewWrap}>
                  <Image
                    source={{ uri: formImage.trim() }}
                    style={styles.imagePreviewThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.imagePreviewLabel}>Photo Preview</Text>
                    <Text style={styles.imagePreviewHint} numberOfLines={1}>
                      {formImage.startsWith('data:image/') ||
                      formImage.startsWith('file://') ||
                      formImage.startsWith('content://')
                        ? 'Gallery photo selected'
                        : formImage.trim()}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setFormImage('')}
                    style={styles.btnClearImage}
                  >
                    <Feather name="x" size={16} color={COLORS.textSecondary} />
                  </TouchableOpacity>
                </View>
              )}

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <ThemedValidatedInput
                  label="Price (₹) *"
                  keyboardType="numeric"
                  placeholder="e.g. 180"
                  value={formPrice}
                  onChangeText={setFormPrice}
                  error={formPrice !== '' && (isNaN(parseFloat(formPrice)) || parseFloat(formPrice) <= 0) ? "Price must be greater than 0" : (!formPrice ? "Price is required" : null)}
                  isValid={Boolean(formPrice && parseFloat(formPrice) > 0)}
                  required
                  leftIcon="dollar-sign"
                  containerStyle={{ flex: 1 }}
                />
                <ThemedValidatedInput
                  label="Tax Rate (%)"
                  keyboardType="numeric"
                  placeholder="5"
                  value={formTaxRate}
                  onChangeText={setFormTaxRate}
                  error={formTaxRate !== '' && (isNaN(parseFloat(formTaxRate)) || parseFloat(formTaxRate) < 0 || parseFloat(formTaxRate) > 100) ? "Tax rate must be between 0 and 100" : null}
                  isValid={Boolean(formTaxRate && !isNaN(parseFloat(formTaxRate)) && parseFloat(formTaxRate) >= 0 && parseFloat(formTaxRate) <= 100)}
                  leftIcon="percent"
                  containerStyle={{ flex: 1 }}
                />
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <ThemedValidatedInput
                  label="HSN Code"
                  placeholder="996331"
                  value={formHsn}
                  onChangeText={setFormHsn}
                  leftIcon="hash"
                  containerStyle={{ flex: 1 }}
                />
                <ThemedValidatedInput
                  label="Prep Time (mins)"
                  keyboardType="numeric"
                  placeholder="5"
                  value={formPrepTime}
                  onChangeText={setFormPrepTime}
                  error={formPrepTime !== '' && (isNaN(parseInt(formPrepTime, 10)) || parseInt(formPrepTime, 10) < 0) ? "Prep time must be 0 or more" : null}
                  isValid={Boolean(formPrepTime && parseInt(formPrepTime, 10) >= 0)}
                  leftIcon="clock"
                  containerStyle={{ flex: 1 }}
                />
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

              {/* Customization Toggle */}
              <View style={styles.customizationToggleRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Feather name="sliders" size={15} color={COLORS.primary} />
                    <Text style={styles.customizationToggleTitle}>Item Customizations</Text>
                  </View>
                  <Text style={styles.customizationToggleSub}>Configure modifiers, sizes, milk types, or add-ons</Text>
                </View>
                <Switch
                  value={formHasCustomizations}
                  onValueChange={handleToggleCustomizations}
                  trackColor={{ false: '#CBD5E1', true: '#FED7AA' }}
                  thumbColor={formHasCustomizations ? COLORS.primary : '#64748B'}
                />
              </View>

              {/* Collapsible Customization Form */}
              {formHasCustomizations && (
                <View style={styles.customizationContainer}>
                  <View style={styles.customizationHeaderBar}>
                    <Text style={styles.customizationSectionTitle}>
                      Modifier Groups ({customizationGroups.length})
                    </Text>
                    <TouchableOpacity
                      style={styles.btnPresetLoad}
                      onPress={handleLoadCategoryPresets}
                    >
                      <Feather name="rotate-ccw" size={11} color={COLORS.primary} />
                      <Text style={styles.btnPresetLoadText}>Load Presets</Text>
                    </TouchableOpacity>
                  </View>

                  {customizationGroups.length === 0 ? (
                    <View style={styles.emptyGroupsBox}>
                      <Text style={styles.emptyGroupsText}>No modifier groups added yet.</Text>
                      <TouchableOpacity
                        style={styles.btnQuickPresets}
                        onPress={handleLoadCategoryPresets}
                      >
                        <Text style={styles.btnQuickPresetsText}>Load standard {formCategory} presets</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    customizationGroups.map((group, gIdx) => {
                      const inputVal = newOptionInputs[group.id] || { name: '', price: '' };
                      return (
                        <View key={group.id} style={styles.groupCard}>
                          {/* Group Header */}
                          <View style={styles.groupCardHeader}>
                            <View style={{ flex: 1 }}>
                              <Text style={styles.groupNameText}>{group.name}</Text>
                              <TouchableOpacity
                                style={styles.groupTypeToggle}
                                onPress={() => handleToggleGroupType(gIdx)}
                              >
                                <Text style={styles.groupTypeToggleText}>
                                  {group.type === 'single' ? 'Single Choice (Radio)' : 'Multiple Choices (Checkbox)'}
                                </Text>
                                <Feather name="refresh-cw" size={10} color={COLORS.textSecondary} />
                              </TouchableOpacity>
                            </View>
                            <TouchableOpacity
                              style={styles.btnDeleteGroup}
                              onPress={() => handleRemoveGroup(gIdx)}
                            >
                              <Feather name="trash-2" size={14} color={COLORS.error} />
                            </TouchableOpacity>
                          </View>

                          {/* Options List */}
                          <View style={styles.optionsWrap}>
                            {group.options.length === 0 ? (
                              <Text style={styles.noOptionsText}>No options in this group yet.</Text>
                            ) : (
                              group.options.map((opt, oIdx) => (
                                <View key={opt.id} style={styles.optionChip}>
                                  <Text style={styles.optionChipName}>{opt.name}</Text>
                                  <Text style={styles.optionChipPrice}>
                                    {opt.price > 0 ? `+₹${opt.price}` : 'Free'}
                                  </Text>
                                  <TouchableOpacity
                                    style={styles.optionChipRemove}
                                    onPress={() => handleRemoveOption(gIdx, oIdx)}
                                  >
                                    <Feather name="x" size={12} color={COLORS.textSecondary} />
                                  </TouchableOpacity>
                                </View>
                              ))
                            )}
                          </View>

                          {/* Inline Add Option */}
                          <View style={styles.addOptionRow}>
                            <TextInput
                              style={[styles.optionInput, { flex: 2 }]}
                              placeholder="Option (e.g. Oat Milk)"
                              placeholderTextColor={COLORS.textPlaceholder}
                              value={inputVal.name}
                              onChangeText={(val) => handleOptionInputChange(group.id, 'name', val)}
                            />
                            <TextInput
                              style={[styles.optionInput, { flex: 1 }]}
                              placeholder="+₹ price"
                              placeholderTextColor={COLORS.textPlaceholder}
                              keyboardType="numeric"
                              value={inputVal.price}
                              onChangeText={(val) => handleOptionInputChange(group.id, 'price', val)}
                            />
                            <TouchableOpacity
                              style={styles.btnAddOption}
                              onPress={() => handleAddOption(gIdx, group.id)}
                            >
                              <Feather name="plus" size={13} color={COLORS.textOnPrimary} />
                              <Text style={styles.btnAddOptionText}>Add</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )}

                  {/* Add Group Section */}
                  {addingGroup ? (
                    <View style={styles.newGroupCard}>
                      <Text style={styles.newGroupTitle}>New Modifier Group</Text>
                      <TextInput
                        style={styles.textInput}
                        placeholder="e.g. Size, Crust, Extras"
                        placeholderTextColor={COLORS.textPlaceholder}
                        value={newGroupName}
                        onChangeText={setNewGroupName}
                      />
                      <View style={styles.groupTypeSelectRow}>
                        <TouchableOpacity
                          style={[
                            styles.groupTypeSelectPill,
                            newGroupType === 'single' && styles.groupTypeSelectPillActive,
                          ]}
                          onPress={() => setNewGroupType('single')}
                        >
                          <Text
                            style={[
                              styles.groupTypeSelectText,
                              newGroupType === 'single' && styles.groupTypeSelectTextActive,
                            ]}
                          >Single Choice</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.groupTypeSelectPill,
                            newGroupType === 'multiple' && styles.groupTypeSelectPillActive,
                          ]}
                          onPress={() => setNewGroupType('multiple')}
                        >
                          <Text
                            style={[
                              styles.groupTypeSelectText,
                              newGroupType === 'multiple' && styles.groupTypeSelectTextActive,
                            ]}
                          >Multiple Choices</Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.newGroupBtnRow}>
                        <TouchableOpacity
                          style={styles.btnCancelNewGroup}
                          onPress={() => {
                            setAddingGroup(false);
                            setNewGroupName('');
                          }}
                        >
                          <Text style={styles.btnCancelNewGroupText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.btnConfirmNewGroup}
                          onPress={handleConfirmAddGroup}
                        >
                          <Text style={styles.btnConfirmNewGroupText}>Save Group</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.btnOpenAddGroup}
                      onPress={() => setAddingGroup(true)}
                    >
                      <Feather name="plus-circle" size={15} color={COLORS.primary} />
                      <Text style={styles.btnOpenAddGroupText}>Add Custom Modifier Group</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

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
  menuList: {
    padding: SPACING.xs,
    paddingBottom: 120,
  },
  menuCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    margin: SPACING.xs,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    justifyContent: 'space-between',
  },
  cardUnavailable: {
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  cardImageContainer: {
    width: '100%',
    height: 135,
    backgroundColor: COLORS.subtle,
    position: 'relative',
    overflow: 'hidden',
    borderTopLeftRadius: RADIUS.lg - 1,
    borderTopRightRadius: RADIUS.lg - 1,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImageOverlayTop: {
    position: 'absolute',
    top: 6,
    left: 6,
    right: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  vegIndicatorFloating: {
    width: 16,
    height: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.95)',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
    elevation: 2,
  },
  vegDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priceBadgeFloating: {
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 3,
  },
  priceBadgeTextFloating: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  customBadgeFloating: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  customBadgeTextFloating: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  soldOutOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  soldOutBadge: {
    backgroundColor: 'rgba(220, 38, 38, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  soldOutText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  cardBody: {
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    justifyContent: 'flex-start',
  },
  menuName: {
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 16,
    color: COLORS.textPrimary,
    marginTop: 0,
    marginBottom: 4,
    minHeight: 32,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 4,
  },
  cardCategoryText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
    flex: 1,
  },
  stockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  stockPillAvailable: {
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.25)',
  },
  stockPillUnavailable: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  stockDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  stockPillText: {
    fontSize: 9,
    fontWeight: '700',
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  btnActionEdit: {
    flex: 1,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  btnActionEditText: {
    color: COLORS.textOnPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  btnActionDelete: {
    flex: 1,
    backgroundColor: COLORS.errorBg,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  btnActionDeleteText: {
    color: COLORS.error,
    fontSize: 11,
    fontWeight: '800',
  },
  imagePreviewWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.md,
    padding: 8,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  imagePreviewThumb: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.sm,
    backgroundColor: '#E2E8F0',
  },
  imagePreviewLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  imagePreviewHint: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  btnClearImage: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(0,0,0,0.06)',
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
    bottom: 108,
    right: 20,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 20,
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
    maxHeight: 480,
  },
  customBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  customBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.primary,
  },
  customizationToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  customizationToggleTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  customizationToggleSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  customizationContainer: {
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginBottom: 10,
  },
  customizationHeaderBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  customizationSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  btnPresetLoad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  btnPresetLoadText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyGroupsBox: {
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.sm,
    marginVertical: 4,
  },
  emptyGroupsText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  btnQuickPresets: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
  },
  btnQuickPresetsText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  groupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 8,
  },
  groupCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  groupNameText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  groupTypeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  groupTypeToggleText: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  btnDeleteGroup: {
    padding: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.errorBg,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  noOptionsText: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    fontStyle: 'italic',
    paddingVertical: 2,
  },
  optionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  optionChipName: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  optionChipPrice: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  optionChipRemove: {
    padding: 2,
    marginLeft: 2,
  },
  addOptionRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    marginTop: 2,
  },
  optionInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 11,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
    height: 32,
  },
  btnAddOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    height: 32,
    borderRadius: RADIUS.sm,
    justifyContent: 'center',
  },
  btnAddOptionText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  newGroupCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    marginTop: 4,
  },
  newGroupTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    marginBottom: 6,
  },
  groupTypeSelectRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  groupTypeSelectPill: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  groupTypeSelectPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  groupTypeSelectText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  groupTypeSelectTextActive: {
    color: COLORS.textOnPrimary,
  },
  newGroupBtnRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'flex-end',
  },
  btnCancelNewGroup: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
  },
  btnCancelNewGroupText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  btnConfirmNewGroup: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
  },
  btnConfirmNewGroupText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  btnOpenAddGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: 'dashed',
    backgroundColor: COLORS.surface,
    marginTop: 4,
  },
  btnOpenAddGroupText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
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
  catDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    marginBottom: 10,
  },
  catDropdownTriggerOpen: {
    borderColor: COLORS.primary,
  },
  catDropdownTriggerText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flex: 1,
  },
  catDropdownMenu: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 6,
    marginBottom: 12,
    ...SHADOWS.card,
  },
  catDropdownOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  catDropdownOptionActive: {
    backgroundColor: COLORS.subtle,
  },
  catDropdownOptionText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  catDropdownOptionTextActive: {
    fontWeight: '700',
    color: COLORS.primary,
  },
  catDropdownDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 4,
  },
  catDropdownCustomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.canvas,
  },
  catDropdownCustomText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  imagePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  galleryPickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    paddingVertical: 11,
    paddingHorizontal: SPACING.md,
  },
  galleryPickerBtnText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.primary,
  },
  clearImageActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 11,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.errorBg,
  },
  clearImageActionText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.error,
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
