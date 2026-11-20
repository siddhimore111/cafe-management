import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  Image,
} from 'react-native';
import { getMenuItemImage } from '../utils/menuImageHelper';
import { CafeMenuItem } from '../types';
import {
  CustomizationGroup,
  SelectedCustomization,
  getItemCustomizations,
} from '../config/customizationConfig';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import { GsapModalContent, GsapPressable, GsapPop } from './GsapScreenWrapper';

interface Props {
  item: CafeMenuItem | null;
  visible: boolean;
  onClose: () => void;
  onAddToCart: (
    item: CafeMenuItem,
    customizations: SelectedCustomization[],
    notes: string,
    quantity: number,
    finalPrice: number
  ) => void;
}

export const ItemCustomizationModal: React.FC<Props> = ({
  item,
  visible,
  onClose,
  onAddToCart,
}) => {
  const { language, tr, tDb } = useCafeLanguage();
  const [selectedMap, setSelectedMap] = useState<Record<string, SelectedCustomization[]>>({});
  const [specialNotes, setSpecialNotes] = useState('');
  const [quantity, setQuantity] = useState(1);

  const groups: CustomizationGroup[] = useMemo(() => {
    if (!item) return [];
    return getItemCustomizations(item);
  }, [item]);

  // Initialize defaults on item change
  useEffect(() => {
    if (!item) return;
    const initial: Record<string, SelectedCustomization[]> = {};
    groups.forEach((g) => {
      if (g.type === 'single' && g.options.length > 0) {
        // default to first 0 price option or first option
        const defaultOpt = g.options.find((o) => o.price === 0) || g.options[0];
        initial[g.id] = [
          {
            groupId: g.id,
            groupName: g.name,
            optionId: defaultOpt.id,
            optionName: defaultOpt.name,
            price: defaultOpt.price,
          },
        ];
      } else {
        initial[g.id] = [];
      }
    });
    setSelectedMap(initial);
    setSpecialNotes('');
    setQuantity(1);
  }, [item, groups]);

  if (!item) return null;

  const handleSelectOption = (group: CustomizationGroup, opt: { id: string; name: string; price: number }) => {
    setSelectedMap((prev) => {
      const current = prev[group.id] || [];
      if (group.type === 'single') {
        return {
          ...prev,
          [group.id]: [
            {
              groupId: group.id,
              groupName: group.name,
              optionId: opt.id,
              optionName: opt.name,
              price: opt.price,
            },
          ],
        };
      } else {
        // multiple toggle
        const exists = current.some((c) => c.optionId === opt.id);
        if (exists) {
          return {
            ...prev,
            [group.id]: current.filter((c) => c.optionId !== opt.id),
          };
        } else {
          return {
            ...prev,
            [group.id]: [
              ...current,
              {
                groupId: group.id,
                groupName: group.name,
                optionId: opt.id,
                optionName: opt.name,
                price: opt.price,
              },
            ],
          };
        }
      }
    });
  };

  const allSelected: SelectedCustomization[] = Object.values(selectedMap).flat();
  const extraTotal = allSelected.reduce((sum, c) => sum + c.price, 0);
  const unitPrice = (item.price || 0) + extraTotal;
  const grandTotal = unitPrice * quantity;

  const handleAdd = () => {
    onAddToCart(item, allSelected, specialNotes, quantity, unitPrice);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />
        <GsapModalContent visible={visible} style={styles.container} slideFrom={130}>
          {/* Top Grab Handle */}
          <View style={styles.grabHandle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Image
                source={{ uri: getMenuItemImage(item) }}
                style={styles.modalItemThumb}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <View
                    style={[
                      styles.vegDot,
                      { backgroundColor: item.vegetarian ? COLORS.success : COLORS.error },
                    ]}
                  />
                  <Text style={styles.itemName} numberOfLines={1}>
                    {tDb(item.itemName)}
                  </Text>
                </View>
                <Text style={styles.basePrice}>{tr('Base Price')}: ₹{item.price}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name="x" size={18} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Body Groups */}
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {groups.map((group) => {
              const selectedList = selectedMap[group.id] || [];

              return (
                <View key={group.id} style={styles.groupCard}>
                  <View style={styles.groupHeader}>
                    <Text style={styles.groupTitle}>{tr(group.name)}</Text>
                    <View style={styles.groupSubBadge}>
                      <Text style={styles.groupSub}>
                        {group.type === 'single' ? tr('Select 1') : tr('Multi-select')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.optionsWrap}>
                    {group.options.map((opt) => {
                      const isSelected = selectedList.some((s) => s.optionId === opt.id);

                      return (
                        <GsapPressable
                          key={opt.id}
                          style={[
                            styles.optPill,
                            isSelected && styles.optPillSelected,
                          ]}
                          onPress={() => handleSelectOption(group, opt)}
                        >
                          <Text
                            style={[
                              styles.optName,
                              isSelected && styles.optNameSelected,
                            ]}
                          >
                            {tDb(opt.name)}
                          </Text>
                          {opt.price > 0 ? (
                            <Text
                              style={[
                                styles.optPrice,
                                isSelected && styles.optPriceSelected,
                              ]}
                            >
                              +₹{opt.price}
                            </Text>
                          ) : null}
                        </GsapPressable>
                      );
                    })}
                  </View>
                </View>
              );
            })}

            {/* Special Instructions */}
            <View style={styles.notesCard}>
              <View style={styles.notesHeader}>
                <Feather name="edit-3" size={13} color={COLORS.primary} />
                <Text style={styles.notesTitle}>{tr('Special Kitchen Note / Instruction')}</Text>
              </View>
              <TextInput
                style={styles.notesInput}
                placeholder={tr("e.g. Extra hot, Less sugar, No ice, Allergies...")}
                placeholderTextColor={COLORS.textPlaceholder}
                value={specialNotes}
                onChangeText={setSpecialNotes}
              />
            </View>
          </ScrollView>

          {/* Footer with Qty & Add to Cart */}
          <View style={styles.footer}>
            <View style={styles.qtyBox}>
              <GsapPressable
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.qtyBtn}
                scaleDown={0.88}
              >
                <Feather name="minus" size={16} color={COLORS.textPrimary} />
              </GsapPressable>
              <GsapPop triggerKey={quantity}>
                <Text style={styles.qtyVal}>{quantity}</Text>
              </GsapPop>
              <GsapPressable
                onPress={() => setQuantity((q) => q + 1)}
                style={styles.qtyBtn}
                scaleDown={0.88}
              >
                <Feather name="plus" size={16} color={COLORS.textPrimary} />
              </GsapPressable>
            </View>

            <GsapPressable style={styles.btnAdd} onPress={handleAdd}>
              <Feather name="shopping-bag" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.btnAddText}>{tr('Add to Cart')} • ₹{grandTotal}</Text>
            </GsapPressable>
          </View>
        </GsapModalContent>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(51, 34, 24, 0.45)', // Warm espresso tinted backdrop
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: Platform.OS === 'ios' ? 28 : 18,
    ...SHADOWS.card,
  },
  grabHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E0D4C5',
    alignSelf: 'center',
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  modalItemThumb: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.subtle,
  },
  headerIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vegDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  itemName: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  basePrice: {
    fontSize: FONT_SIZES.xs + 1,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.subtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  body: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  groupCard: {
    marginBottom: SPACING.md,
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  groupTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  groupSubBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  groupSub: {
    fontSize: 10,
    color: COLORS.secondary,
    fontWeight: '700',
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  optPillSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  optName: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  optNameSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  optPrice: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  optPriceSelected: {
    color: '#FFEEDD',
  },
  notesCard: {
    marginBottom: SPACING.xl,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  notesTitle: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '800',
    color: COLORS.primary,
  },
  notesInput: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    gap: SPACING.md,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  qtyBtn: {
    padding: 8,
  },
  qtyVal: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
    paddingHorizontal: 8,
  },
  btnAdd: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  btnAddText: {
    fontSize: FONT_SIZES.sm + 1,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
});
