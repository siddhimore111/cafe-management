import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  Alert,
  Platform,
  Image,
} from 'react-native';
import { getMenuItemImage } from '../utils/menuImageHelper';
import { useAuth } from '../context/AuthContext';
import { menuService, tableService, orderService, kotService, billService, settingsService, addSettingsChangeListener, clearCafeApiCache } from '../services/cafeApi';
import { useRealTimeSync } from '../services/realTimeSyncService';
import { CafeMenuItem, CafeTable, CafeOrder, CafeBill, CafeSettingsConfig } from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { CafeRefreshButton } from '../components/CafeRefreshButton';
import { ItemCustomizationModal } from '../components/ItemCustomizationModal';
import { getItemCustomizations, SelectedCustomization } from '../config/customizationConfig';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING, TABLE_STATUS_COLOR } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useRoute, useNavigation, useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GsapScreenWrapper, GsapAnimatedItem, GsapPressable, GsapPop } from '../components/GsapScreenWrapper';
import { SettleBillModal } from '../components/SettleBillModal';
import { ThermalReceiptModal } from '../components/ThermalReceiptModal';
import { thermalPrinterManager } from '../services/thermalPrinterManager';
import { POSSkeleton } from '../components/CafeSkeleton';
import { toast } from '../services/cafeToastService';
import { useCafeLanguage } from '../utils/useCafeLanguage';

interface CartItem {
  id: string;
  item: CafeMenuItem;
  quantity: number;
  notes?: string;
  customizations?: SelectedCustomization[];
  unitPrice: number;
}

export const POSScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const bottomOffset = Math.max(insets.bottom, SPACING.md);
  const cartBarBottom = 64 + bottomOffset + 12;

  const { businessId, token, user, selectedBranchId } = useAuth();
  const effectiveBranchId = useMemo(() => {
    if (user?.branchId != null) return Number(user.branchId);
    if (selectedBranchId != null) return Number(selectedBranchId);
    return 1;
  }, [user?.branchId, selectedBranchId]);
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const { language, tr, t, tDb } = useCafeLanguage();

  const [menuItems, setMenuItems] = useState<CafeMenuItem[]>(() => menuService.getInstantMenuItems(businessId));
  const [tables, setTables] = useState<CafeTable[]>(() => tableService.getInstantTables(businessId));
  const [loading, setLoading] = useState(() => menuService.getInstantMenuItems(businessId).length === 0);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & State
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryDropdownVisible, setCategoryDropdownVisible] = useState(false);
  const [selectedTable, setSelectedTable] = useState<CafeTable | null>(
    () => route.params?.selectedTable || (tableService.getInstantTables(businessId).length > 0 ? tableService.getInstantTables(businessId)[0] : null)
  );
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');

  // Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartModalVisible, setCartModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [customizingItem, setCustomizingItem] = useState<CafeMenuItem | null>(null);

  // Auto-reset cart whenever a new table is selected so it always starts at 0 items
  const prevTableIdRef = useRef<number | string | null>(selectedTable?.id ?? null);
  useEffect(() => {
    const currId = selectedTable?.id ?? null;
    if (prevTableIdRef.current !== currId) {
      prevTableIdRef.current = currId;
      setCart([]);
      setPlacedOrder(null);
      setPlacedBill(null);
      setCartModalVisible(false);
    }
  }, [selectedTable?.id]);

  // Post-Order & Settle State
  const [settings, setSettings] = useState<CafeSettingsConfig | null>(null);
  const [placedOrder, setPlacedOrder] = useState<CafeOrder | null>(null);
  const [placedBill, setPlacedBill] = useState<CafeBill | null>(null);
  const [settleModalVisible, setSettleModalVisible] = useState(false);
  const [receiptModalVisible, setReceiptModalVisible] = useState(false);
  const [paymentInfo, setPaymentInfo] = useState<{
    method?: string;
    amount?: number;
    tendered?: number;
    change?: number;
    txnRef?: string;
  } | undefined>(undefined);

  const loadInitial = useCallback(async (isManualRefresh = false) => {
    try {
      const [mList, tList, cfg, bList, oList] = await Promise.all([
        menuService.getMenuItems(businessId, undefined, effectiveBranchId, isManualRefresh).catch(() => []),
        tableService.getTables(businessId, undefined, effectiveBranchId, isManualRefresh).catch(() => []),
        settingsService.getSettings(businessId).catch(() => null),
        billService.getBills(businessId, undefined, effectiveBranchId, isManualRefresh).catch(() => []),
        orderService.getOrders(businessId, undefined, undefined, effectiveBranchId, isManualRefresh).catch(() => []),
      ]);
      if (Array.isArray(mList) && mList.length > 0) setMenuItems(mList);

      let resolvedTables = Array.isArray(tList) ? tList : [];
      if (resolvedTables.length > 0) {
        setTables(resolvedTables);
        const incomingId = route.params?.selectedTable?.id || route.params?.tableId;
        if (incomingId) {
          const matched = resolvedTables.find((t) => t.id === incomingId);
          if (matched) {
            setSelectedTable(matched);
          } else {
            setSelectedTable(resolvedTables[0]);
          }
        } else {
          setSelectedTable((prev) => {
            if (prev) {
              const matched = resolvedTables.find((t) => t.id === prev.id || t.tableNumber === prev.tableNumber);
              return matched || resolvedTables[0];
            }
            return resolvedTables[0];
          });
        }
      }
      if (cfg) setSettings(cfg);
    } catch (e) {
      console.warn('POS load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId, effectiveBranchId, route.params?.selectedTable?.id, route.params?.tableId]);

  useRealTimeSync(
    [
      'TABLE_UPDATED',
      'TABLES_SEEDED',
      'ORDER_CREATED',
      'ORDER_UPDATED',
      'KOT_CREATED',
      'KOT_UPDATED',
      'BILL_CREATED',
      'BILL_UPDATED',
      'PAYMENT_RECORDED',
      'MENU_UPDATED',
      'SETTINGS_UPDATED',
      'BRANCH_UPDATED',
    ],
    () => {
      loadInitial(false);
    },
    [loadInitial]
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      clearCafeApiCache(businessId);
      await loadInitial(true);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to refresh POS data');
    } finally {
      setRefreshing(false);
    }
  };

  // Sync incoming table from route navigation (e.g. from TablesScreen "Take Order")
  useEffect(() => {
    const incoming = route.params?.selectedTable as CafeTable | undefined;
    if (incoming) {
      setSelectedTable(incoming);
      setOrderType('DINE_IN');
      toast.info(`Table ${incoming.tableNumber} selected. Choose items to order.`);
    }
  }, [route.params?.selectedTable, route.params?.timestamp]);

  useEffect(() => {
    const unsub = addSettingsChangeListener((newCfg) => {
      setSettings(newCfg);
    });
    return unsub;
  }, []);

  // Refresh menu and tables automatically whenever POS screen comes into focus
  useFocusEffect(
    useCallback(() => {
      const incoming = route.params?.selectedTable as CafeTable | undefined;
      if (incoming) {
        const instantTables = tableService.getInstantTables(businessId);
        const liveMatch = instantTables.find((t) => t.id === incoming.id || t.tableNumber === incoming.tableNumber);
        setSelectedTable(liveMatch || incoming);
        setOrderType('DINE_IN');
      }
      loadInitial();
      const interval = setInterval(loadInitial, 4000);
      return () => clearInterval(interval);
    }, [loadInitial, route.params?.selectedTable, route.params?.timestamp, businessId])
  );

  // Auto-reconcile table status if selected table has an active order or unsettled bill
  useEffect(() => {
    if (orderType === 'DINE_IN' && selectedTable) {
      const orderNum = selectedTable.currentOrderNumber;
      const orderId = selectedTable.currentOrderId;
      const tblId = selectedTable.id;
      const tblNum = selectedTable.tableNumber;

      Promise.all([
        billService.getBills(businessId, undefined, effectiveBranchId).catch(() => []),
        orderService.getOrders(businessId, undefined, undefined, effectiveBranchId).catch(() => []),
      ])
        .then(([bills, orders]) => {
          const activeOrder = (orders || []).find(
            (o: CafeOrder) =>
              (o.status === 'OPEN' || o.status === 'PREPARING' || o.status === 'READY' || o.status === 'SERVED' || o.status === 'BILL_REQUESTED') &&
              ((orderNum && o.orderNumber === orderNum) ||
                (orderId && o.id === Number(orderId)) ||
                (tblNum && o.tableNumber === tblNum) ||
                (tblId && o.tableId === tblId))
          );

          const unsettledBill = (bills || []).find(
            (b: CafeBill) =>
              b.status !== 'PAID' && b.status !== 'CANCELLED' &&
              ((orderNum && b.orderNumber === orderNum) ||
                (orderId && b.orderId === Number(orderId)) ||
                (tblNum && b.tableNumber === tblNum) ||
                (tblId && b.tableId === tblId) ||
                (activeOrder && (b.orderId === activeOrder.id || b.orderNumber === activeOrder.orderNumber)))
          );

          if (activeOrder || unsettledBill) {
            const newStatus = (unsettledBill || activeOrder?.status === 'BILL_REQUESTED') ? 'BILLING' : 'OCCUPIED';
            const currOrdId = activeOrder?.id || (unsettledBill?.orderId ? Number(unsettledBill.orderId) : undefined);
            const currOrdNum = activeOrder?.orderNumber || unsettledBill?.orderNumber || undefined;

            if (selectedTable.status !== newStatus || selectedTable.currentOrderNumber !== currOrdNum) {
              setSelectedTable((prev) =>
                prev && (prev.id === tblId || prev.tableNumber === tblNum)
                  ? { ...prev, status: newStatus, currentOrderId: currOrdId, currentOrderNumber: currOrdNum }
                  : prev
              );
              setTables((prev) =>
                prev.map((t) =>
                  t.id === tblId || (tblNum && t.tableNumber === tblNum)
                    ? { ...t, status: newStatus, currentOrderId: currOrdId, currentOrderNumber: currOrdNum }
                    : t
                )
              );
            }
          } else if (selectedTable.status === 'OCCUPIED' || selectedTable.status === 'BILLING') {
            // Never destructively free an occupied/billing table from a read effect;
            // backend payment settlement & explicit table actions own table release.
          }
        })
        .catch(() => null);
    }
  }, [
    orderType,
    selectedTable?.id,
    selectedTable?.status,
    selectedTable?.currentOrderNumber,
    selectedTable?.currentOrderId,
    selectedTable?.tableNumber,
    businessId,
    effectiveBranchId,
  ]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    menuItems.forEach((m) => {
      // Only show categories that have available items
      if (m.available !== false && m.categoryName) {
        set.add(m.categoryName);
      }
    });
    return ['ALL', ...Array.from(set)];
  }, [menuItems]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    menuItems.forEach((m) => {
      if (m.available !== false) {
        const cat = m.categoryName || 'Other';
        map.set(cat, (map.get(cat) || 0) + 1);
      }
    });
    return map;
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((m) => {
      // Do not show disabled or sold-out items in POS terminal
      if (m.available === false) return false;
      const matchCat = selectedCategory === 'ALL' || m.categoryName === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        m.itemName.toLowerCase().includes(q) ||
        m.categoryName.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const handleItemPress = (item: CafeMenuItem) => {
    if (item.available === false) {
      Alert.alert('Item Unavailable', `${item.itemName} is currently out of stock.`);
      return;
    }
    const custs = getItemCustomizations(item);
    if (custs.length > 0) {
      setCustomizingItem(item);
    } else {
      addToCartDirect(item);
    }
  };

  const addToCartDirect = (item: CafeMenuItem) => {
    if (item.available === false) {
      Alert.alert('Item Unavailable', `${item.itemName} is currently out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find(
        (c) => c.item.id === item.id && (!c.customizations || c.customizations.length === 0)
      );
      if (existing) {
        return prev.map((c) =>
          c.id === existing.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [
        ...prev,
        {
          id: `${item.id}_${Date.now()}`,
          item,
          quantity: 1,
          unitPrice: item.price,
        },
      ];
    });
  };

  const handleAddCustomizedItem = (
    item: CafeMenuItem,
    customizations: SelectedCustomization[],
    notes: string,
    quantity: number,
    finalPrice: number
  ) => {
    setCart((prev) => [
      ...prev,
      {
        id: `${item.id}_${Date.now()}`,
        item,
        quantity,
        notes,
        customizations,
        unitPrice: finalPrice,
      },
    ]);
  };

  const removeFromCart = (cartId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === cartId);
      if (existing && existing.quantity > 1) {
        return prev.map((c) => (c.id === cartId ? { ...c, quantity: c.quantity - 1 } : c));
      }
      return prev.filter((c) => c.id !== cartId);
    });
  };

  const totalCartAmount = useMemo(() => {
    return cart.reduce((sum, c) => sum + (c.unitPrice || c.item.price || 0) * c.quantity, 0);
  }, [cart]);

  const totalCartCount = useMemo(() => {
    return cart.reduce((sum, c) => sum + c.quantity, 0);
  }, [cart]);

  const handlePlaceOrder = async (autoSendKot = true) => {
    if (cart.length === 0) {
      Alert.alert('Empty Cart', 'Please add at least one menu item before placing an order.');
      return;
    }

    setSubmitting(true);
    try {
      const itemsPayload = cart.map((c) => {
        const custStr =
          c.customizations && c.customizations.length > 0
            ? c.customizations.map((x) => x.optionName).join(', ')
            : '';
        const instruction = [custStr, c.notes].filter(Boolean).join(' • ');

        return {
          menuItemId: c.item.id,
          itemName: c.item.itemName,
          quantity: c.quantity,
          unitPrice: c.unitPrice || c.item.price,
          totalPrice: (c.unitPrice || c.item.price) * c.quantity,
          specialInstructions: instruction,
          notes: '',
          variant: c.customizations?.[0]?.optionName || 'Regular',
        };
      });

      const isDineIn = orderType === 'DINE_IN';
      let existingOrderId: number | null = null;

      if (isDineIn && selectedTable) {
        if (selectedTable.currentOrderId) {
          existingOrderId = Number(selectedTable.currentOrderId);
        } else if (selectedTable.status === 'OCCUPIED' || selectedTable.status === 'BILLING') {
          try {
            const activeOrd = await orderService.getOrderByTable(selectedTable.id, selectedTable.tableNumber);
            if (activeOrd && activeOrd.id && activeOrd.status !== 'PAID' && activeOrd.status !== 'COMPLETED' && activeOrd.status !== 'CANCELLED') {
              existingOrderId = Number(activeOrd.id);
            }
          } catch (e) {
            // ignore
          }
        }
      }

      let order: CafeOrder;
      let billData: CafeBill | null = null;

      if (existingOrderId) {
        // Additional menu items are added to an occupied table:
        // Prevent duplicate payment receipt/bill generation by adding round to existing order
        order = await orderService.addRound(existingOrderId, itemsPayload);
        try {
          billData = await billService.getBillByOrderId(existingOrderId);
        } catch (err) {
          try {
            billData = await billService.generateBill(existingOrderId);
          } catch (err2) {
            billData = null;
          }
        }
      } else {
        // New order for available table or takeaway/delivery
        order = await orderService.placeOrder({
          businessId,
          branchId: effectiveBranchId,
          tableId: isDineIn ? selectedTable?.id || null : null,
          tableNumber: isDineIn ? selectedTable?.tableNumber || null : null,
          orderType,
          items: itemsPayload,
        });

        // When table is selected, items added, and sent to KOT, make table OCCUPIED immediately
        if (isDineIn && selectedTable) {
          tableService.updateTableStatus(selectedTable.id, 'OCCUPIED').catch(() => null);
          setSelectedTable((prev) =>
            prev ? { ...prev, status: 'OCCUPIED', currentOrderId: order.id, currentOrderNumber: order.orderNumber } : prev
          );
          setTables((prev) =>
            prev.map((t) =>
              t.id === selectedTable.id
                ? { ...t, status: 'OCCUPIED', currentOrderId: order.id, currentOrderNumber: order.orderNumber }
                : t
            )
          );
        }

        try {
          billData = await Promise.race([
            billService.generateBill(order.id),
            new Promise<null>((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500)),
          ]);
        } catch (err) {
          billData = null;
        }
      }

      // If billData is null, build fallback
      if (!billData) {
        const subtotal = totalCartAmount;
        const gstRate = Number(settings?.gstRate ?? settings?.taxRate ?? 5);
        const isTaxInclusive = Boolean((settings as any)?.taxInclusivePricing ?? settings?.taxInclusive);
        const taxableAmount = isTaxInclusive && gstRate > 0
          ? Number((subtotal / (1 + gstRate / 100)).toFixed(2))
          : subtotal;
        const gstAmount = isTaxInclusive && gstRate > 0
          ? Number((subtotal - taxableAmount).toFixed(2))
          : Number(((subtotal * gstRate) / 100).toFixed(2));
        const grandTotal = isTaxInclusive ? subtotal : Number((subtotal + gstAmount).toFixed(2));
        billData = {
          id: String(order.id),
          businessId,
          orderId: order.id,
          orderNumber: order.orderNumber || `ORD-${order.id}`,
          billNumber: (order as any).billId || `${settings?.invoicePrefix || 'INV'}-${order.id}`,
          tableNumber: order.tableNumber || undefined,
          orderType: order.orderType,
          subtotal,
          taxableAmount,
          gstRate,
          gstAmount,
          serviceChargeRate: 0,
          serviceChargeAmount: 0,
          discountAmount: 0,
          roundOff: 0,
          grandTotal,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
          items: cart.map((c) => ({
            id: c.item.id,
            menuItemId: c.item.id,
            itemName: c.item.itemName,
            quantity: c.quantity,
            unitPrice: c.unitPrice || c.item.price,
            totalPrice: (c.unitPrice || c.item.price) * c.quantity,
          })),
        };
      }

      setPlacedOrder(order);
      setPlacedBill(billData);
      setSubmitting(false);
      toast.saved(`Order #${order.orderNumber} sent to kitchen!`);

      // Run background refreshes and printing asynchronously without delaying UI confirmation
      tableService.getTables(businessId, undefined, effectiveBranchId).then(setTables).catch(() => null);
      if (autoSendKot) {
        clearCafeApiCache(businessId);
        kotService.getKOTs(businessId, undefined, undefined, effectiveBranchId, true).catch(() => null);
      }

      // Always directly auto-dispatch thermal KOT print to connected printer
      if (order?.id) {
        const kotPayload = {
          id: String(order.id),
          businessId,
          orderId: order.id,
          orderNumber: order.orderNumber,
          kotNumber: order.orderNumber,
          tableId: order.tableId,
          tableNumber: order.tableNumber,
          orderType: order.orderType,
          status: 'PENDING' as const,
          items: (order.items || []).map((it: any) => ({
            menuItemId: it.menuItemId || 0,
            itemName: it.itemName,
            quantity: it.quantity,
            specialInstructions: it.specialInstructions,
            notes: it.notes,
          })),
          createdAt: new Date().toISOString(),
        };
        thermalPrinterManager.printKot(kotPayload, settings)
          .then((res: any) => {
            if (res?.success) {
              toast.saved(`KOT printed on ${res.printerName || 'printer'} 🖨️`);
            }
          })
          .catch((err: any) => {
            console.warn('[POSScreen] Auto-dispatch thermal KOT print failed:', err);
          });
      }
    } catch (e: any) {
      Alert.alert('Order Failed', e.message || 'Could not place order');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSettle = async () => {
    let bill = placedBill;
    if (!bill && placedOrder) {
      try {
        bill = await billService.getBillByOrderId(Number(placedOrder.id));
      } catch (e) {}
      if (!bill) {
        try {
          bill = await billService.generateBill(Number(placedOrder.id));
        } catch (e) {}
      }
      if (!bill) {
        const subtotal = totalCartAmount || Number(placedOrder.totalAmount || placedOrder.subtotal || 0);
        const gstRate = Number(settings?.gstRate ?? settings?.taxRate ?? 5);
        const isTaxInclusive = Boolean((settings as any)?.taxInclusivePricing ?? settings?.taxInclusive);
        const taxableAmount = isTaxInclusive && gstRate > 0
          ? Number((subtotal / (1 + gstRate / 100)).toFixed(2))
          : subtotal;
        const gstAmount = isTaxInclusive && gstRate > 0
          ? Number((subtotal - taxableAmount).toFixed(2))
          : Number(((subtotal * gstRate) / 100).toFixed(2));
        const grandTotal = isTaxInclusive ? subtotal : Number((subtotal + gstAmount).toFixed(2));
        bill = {
          id: String(placedOrder.id),
          businessId,
          orderId: placedOrder.id,
          orderNumber: placedOrder.orderNumber || `ORD-${placedOrder.id}`,
          billNumber: (placedOrder as any).billId || `${settings?.invoicePrefix || 'INV'}-${placedOrder.id}`,
          tableNumber: placedOrder.tableNumber || undefined,
          orderType: placedOrder.orderType,
          subtotal,
          taxableAmount,
          gstRate,
          gstAmount,
          serviceChargeRate: 0,
          serviceChargeAmount: 0,
          discountAmount: 0,
          roundOff: 0,
          grandTotal,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
          items: (cart.length > 0 ? cart : (placedOrder.items || [])).map((c: any) => ({
            id: c.item?.id || c.id || c.menuItemId,
            menuItemId: c.item?.id || c.menuItemId || c.id,
            itemName: c.item?.itemName || c.itemName || 'Item',
            quantity: c.quantity || 1,
            unitPrice: c.unitPrice || c.item?.price || c.price || 0,
            totalPrice: (c.unitPrice || c.item?.price || c.price || 0) * (c.quantity || 1),
          })),
        } as any;
      }
    }

    if (!bill && selectedTable?.currentOrderId) {
      try {
        bill = await billService.getBillByOrderId(Number(selectedTable.currentOrderId));
      } catch (e) {}
    }

    if (bill) {
      setPlacedBill(bill);
    }

    // CRITICAL FOR IOS: In React Native on iOS, two native Modals cannot be presented simultaneously.
    // Dismiss the Cart / Order Confirmed modal first before presenting SettleBillModal.
    setCartModalVisible(false);

    // Give iOS time to complete dismiss animation so SettleBillModal presents cleanly
    setTimeout(() => {
      setSettleModalVisible(true);
    }, Platform.OS === 'ios' ? 350 : 50);
  };

  const handleOpenReceipt = () => {
    // Dismiss Cart modal first so iOS allows presenting ThermalReceiptModal
    setCartModalVisible(false);
    setTimeout(() => {
      setReceiptModalVisible(true);
    }, Platform.OS === 'ios' ? 350 : 50);
  };

  const handleFreeOccupiedTable = async (tableToFree = selectedTable) => {
    if (!tableToFree) return;
    try {
      await tableService.freeTable(tableToFree.id);
      if (tableToFree.tableNumber) {
        await tableService.freeTableByNumber(tableToFree.tableNumber, businessId);
      }
      setSelectedTable((prev) =>
        prev && (prev.id === tableToFree.id || prev.tableNumber === tableToFree.tableNumber)
          ? {
              ...prev,
              status: 'AVAILABLE',
              currentOrderId: undefined,
              currentOrderNumber: undefined,
              note: undefined,
              time: undefined,
            }
          : prev
      );
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableToFree.id || t.tableNumber === tableToFree.tableNumber
            ? {
                ...t,
                status: 'AVAILABLE',
                currentOrderId: undefined,
                currentOrderNumber: undefined,
                note: undefined,
                time: undefined,
              }
            : t
        )
      );
      toast.saved(`Table ${tableToFree.tableNumber} is now marked Available.`);
    } catch (err: any) {
      toast.error('Could not free table');
    }
  };

  const handleQuickSettleTable = async () => {
    if (!selectedTable) return;
    try {
      // 1. Check if order or bill already settled
      let billToSettle: CafeBill | null = null;
      if (selectedTable.currentOrderId) {
        try {
          billToSettle = await billService.getBillByOrderId(Number(selectedTable.currentOrderId));
        } catch (e) {}
      }
      if (!billToSettle && selectedTable.currentOrderId) {
        try {
          billToSettle = await billService.generateBill(Number(selectedTable.currentOrderId));
        } catch (e) {}
      }
      if (!billToSettle && selectedTable.currentOrderNumber) {
        try {
          const allBills = await billService.getBills(businessId, undefined, effectiveBranchId);
          billToSettle = allBills.find((b) => b.orderNumber === selectedTable.currentOrderNumber) || null;
        } catch (e) {}
      }

      // If still no bill, try retrieving order directly for this table
      if (!billToSettle) {
        try {
          const ord = await orderService.getOrderByTable(selectedTable.id, selectedTable.tableNumber, effectiveBranchId);
          if (ord && ord.id) {
            try {
              billToSettle = await billService.generateBill(ord.id);
            } catch (e) {}
            if (!billToSettle) {
              const subtotal = Number(ord.totalAmount || ord.subtotal || 0);
              const gstRate = Number(settings?.gstRate ?? settings?.taxRate ?? 5);
              const isTaxInclusive = Boolean((settings as any)?.taxInclusivePricing ?? settings?.taxInclusive);
              const taxableAmount = isTaxInclusive && gstRate > 0
                ? Number((subtotal / (1 + gstRate / 100)).toFixed(2))
                : subtotal;
              const gst = isTaxInclusive && gstRate > 0
                ? Number((subtotal - taxableAmount).toFixed(2))
                : Number(((subtotal * gstRate) / 100).toFixed(2));
              const grandTotal = isTaxInclusive ? subtotal : Number((subtotal + gst).toFixed(2));
              billToSettle = {
                id: `bill_${Date.now()}`,
                orderId: ord.id,
                orderNumber: ord.orderNumber || selectedTable.currentOrderNumber || `ORD-${selectedTable.tableNumber}`,
                tableId: selectedTable.id,
                tableNumber: selectedTable.tableNumber,
                customerName: ord.customerName || `Table ${selectedTable.tableNumber}`,
                items: ord.items || [],
                subtotal: subtotal,
                taxableAmount,
                gstRate,
                gstAmount: gst,
                grandTotal,
                status: 'PENDING',
                createdAt: new Date().toISOString(),
              } as any;
            }
          }
        } catch (e) {}
      }

      // If still no bill, build a synthetic pending bill for this table so Settle modal opens seamlessly
      if (!billToSettle) {
        billToSettle = {
          id: `bill_${Date.now()}`,
          orderId: selectedTable.currentOrderId ? Number(selectedTable.currentOrderId) : undefined,
          orderNumber: selectedTable.currentOrderNumber || `ORD-${selectedTable.tableNumber}`,
          tableId: selectedTable.id,
          tableNumber: selectedTable.tableNumber,
          customerName: `Table ${selectedTable.tableNumber}`,
          items: [],
          subtotal: 0,
          taxableAmount: 0,
          gstAmount: 0,
          grandTotal: 0,
          status: 'PENDING',
          createdAt: new Date().toISOString(),
        } as any;
      }

      // If bill is already PAID, immediately free the table and inform the user!
      if (billToSettle && billToSettle.status === 'PAID') {
        await handleFreeOccupiedTable(selectedTable);
        toast.saved(`Table ${selectedTable.tableNumber} is now marked Available.`);
        return;
      }

      // If no active items or order exists on this table, free it directly
      if (!selectedTable.currentOrderId && (!billToSettle?.items || billToSettle.items.length === 0)) {
        await handleFreeOccupiedTable(selectedTable);
        toast.saved(`Table ${selectedTable.tableNumber} is now marked Available.`);
        return;
      }

      if (billToSettle) {
        setPlacedBill(billToSettle);
        if (cartModalVisible) {
          setCartModalVisible(false);
          setTimeout(() => {
            setSettleModalVisible(true);
          }, Platform.OS === 'ios' ? 350 : 50);
        } else {
          setSettleModalVisible(true);
        }
      }
    } catch (err) {
      navigation.navigate('Payments');
    }
  };

  const handleSettlementSuccess = async (settledBill: CafeBill, payInfo: any) => {
    setPlacedBill(settledBill);
    setPaymentInfo(payInfo);
    setSettleModalVisible(false);
    setCartModalVisible(false);

    // Free the table immediately across memory, storage and server
    const tblId = settledBill.tableId || selectedTable?.id;
    const tblNum = settledBill.tableNumber || selectedTable?.tableNumber;

    if (tblId) {
      await tableService.freeTable(tblId).catch(() => null);
      await tableService.updateTableStatus(tblId, 'AVAILABLE').catch(() => null);
    }
    if (tblNum) {
      await tableService.freeTableByNumber(tblNum, businessId).catch(() => null);
    }

    // Immediately mark available locally in current state
    setSelectedTable((prev) =>
      prev
        ? {
            ...prev,
            status: 'AVAILABLE',
            currentOrderId: undefined,
            currentOrderNumber: undefined,
            note: undefined,
            time: undefined,
            guests: undefined,
          }
        : null
    );

    setTables((prev) =>
      prev.map((t) =>
        (tblId && t.id === Number(tblId)) || (tblNum && t.tableNumber?.toUpperCase() === tblNum.toUpperCase())
          ? {
              ...t,
              status: 'AVAILABLE',
              currentOrderId: undefined,
              currentOrderNumber: undefined,
              note: undefined,
              time: undefined,
              guests: undefined,
            }
          : t
      )
    );

    const freshTables = await tableService.getTables(businessId, undefined, effectiveBranchId).catch(() => []);
    if (freshTables && freshTables.length > 0) {
      const sanitized = freshTables.map((t) =>
        (tblId && t.id === Number(tblId)) || (tblNum && t.tableNumber?.toUpperCase() === tblNum.toUpperCase())
          ? {
              ...t,
              status: 'AVAILABLE' as const,
              currentOrderId: undefined,
              currentOrderNumber: undefined,
              note: undefined,
              time: undefined,
              guests: undefined,
            }
          : t
      );
      setTables(sanitized);
      if (tblId) {
        const updated = sanitized.find((t) => t.id === Number(tblId));
        if (updated) setSelectedTable(updated);
      }
    }

    toast.saved(`Table ${tblNum || ''} is now marked Available.`);

    // Do NOT show receipt preview modal; auto-print bill directly to connected printer
    setReceiptModalVisible(false);
    handleResetNewOrder();

    const paymentData = payInfo || {
      method: settledBill.paymentMethod || 'UPI',
      amount: settledBill.grandTotal,
    };

    thermalPrinterManager
      .printBill(settledBill, paymentData, settings)
      .then((res: any) => {
        if (res?.success) {
          toast.saved(`Bill #${settledBill.billNumber || ''} sent to ${res.printerName || 'printer'} 🖨️`);
        } else {
          toast.saved(`Payment successful ✅ Bill #${settledBill.billNumber || ''}`);
        }
      })
      .catch((err: any) => {
        console.warn('Auto print bill error on mobile POS:', err);
        toast.saved(`Payment successful ✅ Bill #${settledBill.billNumber || ''}`);
      });
  };

  const handleResetNewOrder = () => {
    setCart([]);
    setPlacedOrder(null);
    setPlacedBill(null);
    setCartModalVisible(false);
    setSettleModalVisible(false);
    setReceiptModalVisible(false);
    tableService.getTables(businessId, undefined, effectiveBranchId).then(setTables).catch(() => null);
  };

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Live POS Terminal"
        subtitle={
          orderType === 'DINE_IN' && selectedTable ? (
            <View style={styles.headerTableSubRow}>
              <Text style={styles.headerTableNumText}>
                Table {selectedTable.tableNumber}
              </Text>

              <View
                style={[
                  styles.headerTableStatusBadge,
                  {
                    backgroundColor:
                      TABLE_STATUS_COLOR[selectedTable.status]?.bg || '#EDF5EE',
                    borderColor:
                      TABLE_STATUS_COLOR[selectedTable.status]?.border || '#CCE6D1',
                  },
                ]}
              >
                <View
                  style={[
                    styles.headerTableStatusDot,
                    {
                      backgroundColor:
                        TABLE_STATUS_COLOR[selectedTable.status]?.text || '#218653',
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.headerTableStatusText,
                    {
                      color:
                        TABLE_STATUS_COLOR[selectedTable.status]?.text || '#218653',
                    },
                  ]}
                >
                  {tr(
                    selectedTable.status === 'AVAILABLE' || selectedTable.status === 'CLEANING'
                      ? 'Available'
                      : selectedTable.status === 'OCCUPIED'
                      ? 'Occupied'
                      : selectedTable.status === 'BILLING'
                      ? 'Billing'
                      : selectedTable.status === 'RESERVED'
                      ? 'Reserved'
                      : selectedTable.status
                  )}
                </Text>
              </View>

              {selectedTable.section ? (
                <View style={styles.headerTableFloorBadge}>
                  <Feather name="layers" size={10} color={COLORS.textSecondary} />
                  <Text style={styles.headerTableFloorText} numberOfLines={1}>
                    {tDb(selectedTable.section)}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : orderType === 'TAKEAWAY' ? (
            tr('Takeaway')
          ) : (
            tr('New Order')
          )
        }
        showPaymentBtn={false}
        rightAction={
          <CafeRefreshButton
            refreshing={refreshing}
            onRefresh={onRefresh}
            accessibilityLabel="Refresh POS catalog and tables"
          />
        }
      />

      <GsapScreenWrapper duration={0.4} slideDistance={12}>
      {/* Top Unified Control & Filter Panel */}
      <View style={styles.topControlPanel}>
        {/* 1. Search Bar & Category Dropdown (Top Most) */}
        <View style={styles.searchCategoryRow}>
          <View style={styles.searchBarBox}>
            <Feather name="search" size={15} color={COLORS.textPlaceholder} />
            <TextInput
              placeholder={tr('Search menu items...')}
              placeholderTextColor={COLORS.textPlaceholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={styles.searchBarInput}
            />
            {searchQuery ? (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Feather name="x" size={15} color={COLORS.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Category Dropdown Filter Button */}
          <GsapPressable
            style={[
              styles.categoryDropdownBtn,
              selectedCategory !== 'ALL' && styles.categoryDropdownBtnActive,
            ]}
            onPress={() => setCategoryDropdownVisible(true)}
          >
            <Feather
              name="grid"
              size={13}
              color={selectedCategory !== 'ALL' ? COLORS.textOnPrimary : COLORS.primary}
            />
            <Text
              style={[
                styles.categoryDropdownText,
                selectedCategory !== 'ALL' && styles.categoryDropdownTextActive,
              ]}
              numberOfLines={1}
            >
              {selectedCategory === 'ALL' ? tr('Category') : tDb(selectedCategory)}
            </Text>
            <Feather
              name="chevron-down"
              size={13}
              color={selectedCategory !== 'ALL' ? COLORS.textOnPrimary : COLORS.textSecondary}
            />
          </GsapPressable>
        </View>

        {/* 2. Dining Mode Segmented Switcher (Below Search & Category) */}
        <View style={styles.segmentedContainer}>
          {[
            { type: 'DINE_IN' as const, label: tr('Dine-In'), icon: 'coffee' as const },
            { type: 'TAKEAWAY' as const, label: tr('Takeaway'), icon: 'shopping-bag' as const },
          ].map((item) => {
            const isActive = orderType === item.type;
            return (
              <GsapPressable
                key={item.type}
                style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
                onPress={() => setOrderType(item.type)}
              >
                <Feather
                  name={item.icon}
                  size={13}
                  color={isActive ? COLORS.textOnPrimary : COLORS.textSecondary}
                />
                <Text style={[styles.segmentText, isActive && styles.segmentTextActive]}>
                  {item.label}
                </Text>
              </GsapPressable>
            );
          })}
        </View>

        {/* 3. Dine-In Table Strip (Below Delivery/Takeaway Toggle) */}
        {orderType === 'DINE_IN' && tables.length > 0 && (
          <View style={styles.tableSelectorRow}>
            <View style={styles.tableLabelPill}>
              <Feather name="grid" size={12} color={COLORS.primary} />
              <Text style={styles.tableLabelText}>{tr('Table:')}</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ flexGrow: 0 }}
              contentContainerStyle={styles.tableChipsContent}
            >
              {tables.map((tbl) => {
                const isSelected = selectedTable?.id === tbl.id;
                const isOccupied = tbl.status === 'OCCUPIED' || tbl.status === 'BILLING';
                const isReserved = tbl.status === 'RESERVED';

                return (
                  <GsapPressable
                    key={tbl.id}
                    style={[
                      styles.tableChip,
                      isOccupied && styles.tableChipUnavailable,
                      isReserved && styles.tableChipReserved,
                      isSelected && styles.tableChipSelected,
                      isSelected && isOccupied && styles.tableChipUnavailableSelected,
                      isSelected && isReserved && styles.tableChipReservedSelected,
                    ]}
                    onPress={() => setSelectedTable(tbl)}
                  >
                    {isOccupied && (
                      <View
                        style={[
                          styles.occupiedDot,
                          isSelected && styles.occupiedDotSelected,
                        ]}
                      />
                    )}
                    {isReserved && (
                      <View
                        style={[
                          styles.reservedDot,
                          isSelected && styles.reservedDotSelected,
                        ]}
                      />
                    )}
                    <Text
                      style={[
                        styles.tableChipText,
                        isOccupied && !isSelected && styles.tableChipTextUnavailable,
                        isReserved && !isSelected && styles.tableChipTextReserved,
                        isSelected && styles.tableChipTextSelected,
                      ]}
                    >
                      {tbl.tableNumber}
                      {isReserved ? ` • ${tr('Reserved')}` : ''}
                    </Text>
                  </GsapPressable>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 4. Occupied or Billing Table Notice & Quick Settle/Free Actions */}
        {orderType === 'DINE_IN' &&
          selectedTable &&
          (selectedTable.status === 'OCCUPIED' || selectedTable.status === 'BILLING') && (
          <View style={styles.occupiedTableNotice}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
              <View style={styles.occupiedDotLg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.occupiedNoticeTitle}>
                  {tr('Table')} {selectedTable.tableNumber} • {selectedTable.status === 'BILLING' ? tr('Billing') : tr('Occupied')}
                </Text>
                <Text style={styles.occupiedNoticeSub} numberOfLines={1}>
                  {selectedTable.currentOrderNumber
                    ? `${tr('Order')}: ${selectedTable.currentOrderNumber}`
                    : tr('Bill pending settlement')}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <TouchableOpacity
                style={styles.occupiedSettleBtn}
                onPress={handleQuickSettleTable}
                activeOpacity={0.8}
              >
                <Feather name="credit-card" size={12} color={COLORS.textOnPrimary} />
                <Text style={styles.occupiedSettleBtnText}>{tr('Settle Bill')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 4b. Reserved Table Notice & Release Action */}
        {orderType === 'DINE_IN' &&
          selectedTable &&
          selectedTable.status === 'RESERVED' && (
          <View style={styles.reservedTableNotice}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 }}>
              <View style={styles.reservedDotLg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.reservedNoticeTitle}>
                  {tr('Table')} {selectedTable.tableNumber} • {tr('Reserved')}
                </Text>
                <Text style={styles.occupiedNoticeSub} numberOfLines={1}>
                  {selectedTable.note ||
                    (selectedTable.time ? `@ ${selectedTable.time}` : tr('Table reserved'))}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={styles.reservedFreeBtn}
              onPress={() => handleFreeOccupiedTable(selectedTable)}
              activeOpacity={0.8}
            >
              <Feather name="x-circle" size={12} color="#2563EB" />
              <Text style={styles.reservedFreeBtnText}>{tr('Release')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Menu Grid / Empty State */}
      {loading ? (
        <POSSkeleton />
      ) : filteredItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Feather name="coffee" size={44} color={COLORS.textPlaceholder} />
          <Text style={styles.emptyTitle}>{tr('No Menu Items Found')}</Text>
          <Text style={styles.emptySubtitle}>
            {searchQuery
              ? tr('No matching food or beverage items.')
              : tr('Pull down to refresh or check backend connection.')}
          </Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => loadInitial(true)}>
            <Text style={styles.retryBtnText}>{tr('Retry Loading')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.menuList}
          renderItem={({ item, index }) => {
            const inCart = cart.filter((c) => c.item.id === item.id);
            const inCartQty = inCart.reduce((sum, c) => sum + c.quantity, 0);
            const hasCustomizations = getItemCustomizations(item).length > 0;

            return (
              <GsapAnimatedItem index={index} style={{ flex: 1 }}>
                <GsapPressable
                  style={[styles.menuCard, SHADOWS.card]}
                  onPress={() => handleItemPress(item)}
                  scaleDown={0.97}
                >
                  {/* Compact Professional Food/Beverage Image Banner */}
                  <View style={styles.cardImageContainer}>
                    <Image
                      source={{ uri: getMenuItemImage(item) }}
                      style={styles.cardImage}
                      resizeMode="cover"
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
                  </View>

                  {/* Card Content Body */}
                  <View style={styles.cardBody}>
                    <Text style={styles.menuName} numberOfLines={2}>
                      {tDb(item.itemName)}
                    </Text>

                  <View style={styles.cardActionRow}>
                    {inCartQty > 0 ? (
                      <View style={styles.qtyControl}>
                        <GsapPressable
                          onPress={() => removeFromCart(inCart[0].id)}
                          style={styles.qtyBtn}
                          scaleDown={0.88}
                        >
                          <Feather name="minus" size={13} color={COLORS.textPrimary} />
                        </GsapPressable>
                        <GsapPop triggerKey={inCartQty}>
                          <Text style={styles.qtyText}>{inCartQty}</Text>
                        </GsapPop>
                        <GsapPressable
                          onPress={() => addToCartDirect(item)}
                          style={styles.qtyBtn}
                          scaleDown={0.88}
                        >
                          <Feather name="plus" size={13} color={COLORS.textPrimary} />
                        </GsapPressable>
                      </View>
                    ) : (
                      <GsapPressable
                        style={styles.btnDefaultMenu}
                        onPress={() => addToCartDirect(item)}
                      >
                        <Feather name="plus" size={12} color={COLORS.textOnPrimary} />
                        <Text style={styles.btnDefaultMenuText}>{tr('Add')}</Text>
                      </GsapPressable>
                    )}

                    {hasCustomizations && (
                      <GsapPressable
                        style={styles.btnCustomMenu}
                        onPress={() => setCustomizingItem(item)}
                      >
                        <Feather name="sliders" size={12} color={COLORS.primary} />
                        <Text style={styles.btnCustomMenuText}>{tr('Custom')}</Text>
                      </GsapPressable>
                    )}
                  </View>
                  </View>
                </GsapPressable>
              </GsapAnimatedItem>
            );
          }}
        />
      )}
      </GsapScreenWrapper>

      {/* Floating Bottom Cart Bar with GSAP Pop */}
      {totalCartCount > 0 && (
        <View style={[styles.bottomBarWrap, { bottom: cartBarBottom }]}>
          <GsapPressable
            style={[styles.bottomBar, SHADOWS.card]}
            onPress={() => setCartModalVisible(true)}
            scaleDown={0.97}
          >
            <View>
              <GsapPop triggerKey={totalCartCount}>
                <Text style={styles.bottomBarQty}>{totalCartCount} {tr('items selected')}</Text>
              </GsapPop>
              <Text style={styles.bottomBarAmount}>₹{totalCartAmount.toFixed(2)}</Text>
            </View>
            <View style={styles.viewCartBtn}>
              <Text style={styles.viewCartText}>{tr('View Order')}</Text>
              <Feather name="arrow-right" size={18} color={COLORS.textOnPrimary} />
            </View>
          </GsapPressable>
        </View>
      )}

      {/* Cart & Checkout Modal */}
      <Modal
        visible={cartModalVisible}
        animationType="slide"
        transparent
        onRequestClose={placedOrder ? handleResetNewOrder : () => setCartModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {placedOrder ? tr('Order Confirmed') : tr('Review Order')}
                </Text>
                {placedOrder && (
                  <Text style={styles.modalSubTitle}>
                    {tr('Order')} #{placedOrder.orderNumber} • {tr(orderType)}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                onPress={placedOrder ? handleResetNewOrder : () => setCartModalVisible(false)}
              >
                <Feather name="x" size={22} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.cartItemsScroll}>
              {cart.map((c) => (
                <View key={c.id} style={styles.cartRow}>
                  <Image
                    source={{ uri: getMenuItemImage(c.item) }}
                    style={styles.cartItemThumb}
                    resizeMode="cover"
                  />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.cartItemName}>{tDb(c.item.itemName)}</Text>
                    {c.customizations && c.customizations.length > 0 && (
                      <Text style={styles.cartCustomDesc}>
                        {c.customizations.map((x) => x.optionName).join(' • ')}
                      </Text>
                    )}
                    {c.notes ? <Text style={styles.cartItemNote}>{tr('Notes')}: {c.notes}</Text> : null}
                    <Text style={styles.cartItemPrice}>
                      ₹{(c.unitPrice || c.item.price).toFixed(2)} × {c.quantity} = ₹
                      {((c.unitPrice || c.item.price) * c.quantity).toFixed(2)}
                    </Text>
                  </View>
                  {!placedOrder ? (
                    <View style={styles.qtyControl}>
                      <TouchableOpacity
                        onPress={() => removeFromCart(c.id)}
                        style={styles.qtyBtn}
                      >
                        <Feather name="minus" size={14} color={COLORS.textPrimary} />
                      </TouchableOpacity>
                      <Text style={styles.qtyText}>{c.quantity}</Text>
                      <TouchableOpacity
                        onPress={() => {
                          setCart((prev) =>
                            prev.map((it) => (it.id === c.id ? { ...it, quantity: it.quantity + 1 } : it))
                          );
                        }}
                        style={styles.qtyBtn}
                      >
                        <Feather name="plus" size={14} color={COLORS.textPrimary} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.placedQtyBadge}>
                      <Text style={styles.placedQtyText}>x{c.quantity}</Text>
                    </View>
                  )}
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{tr('Grand Total:')}</Text>
                <Text style={styles.totalValue}>
                  ₹{(placedBill?.grandTotal || totalCartAmount).toFixed(2)}
                </Text>
              </View>

              {placedOrder ? (
                <View style={styles.postOrderContainer}>
                  {/* Sent to Kitchen status banner */}
                  <View style={styles.orderSuccessBanner}>
                    <Feather name="check-circle" size={18} color={COLORS.success} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.orderSuccessTitle}>
                        {tr('Order')} #{placedOrder.orderNumber} {tr('Sent to Kitchen!')}
                      </Text>
                      <Text style={styles.orderSuccessSubtitle}>{tr('KOT dispatched to kitchen')}</Text>
                    </View>
                  </View>

                  {/* End bottom Action Buttons: Print Receipt & Settle Bill */}
                  <View style={styles.postOrderActionRow}>
                    <TouchableOpacity
                      style={styles.btnActionPrint}
                      onPress={handleOpenReceipt}
                      activeOpacity={0.8}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    >
                      <Feather name="printer" size={16} color={COLORS.primary} />
                      <Text style={styles.btnActionPrintText}>{tr('Print Receipt')}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.btnActionSettle,
                        placedBill?.status === 'PAID' && styles.btnActionSettlePaid,
                      ]}
                      onPress={handleOpenSettle}
                      activeOpacity={0.8}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                    >
                      <Feather
                        name={placedBill?.status === 'PAID' ? 'check' : 'credit-card'}
                        size={16}
                        color={COLORS.textOnPrimary}
                      />
                      <Text style={styles.btnActionSettleText}>
                        {placedBill?.status === 'PAID' ? `${tr('Paid')} ✓` : tr('Settle Bill')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.placeOrderBtn, submitting && { opacity: 0.7 }]}
                  disabled={submitting}
                  onPress={() => handlePlaceOrder(true)}
                >
                  {submitting ? (
                    <ActivityIndicator color={COLORS.textOnPrimary} />
                  ) : (
                    <View style={styles.placeOrderBtnContent}>
                      <Feather name="send" size={18} color={COLORS.textOnPrimary} />
                      <Text style={styles.placeOrderText}>{tr('Send to Kitchen (KOT)')}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>
      </Modal>

      {/* Settle Bill Modal */}
      {placedBill ? (
        <SettleBillModal
          visible={settleModalVisible}
          bill={placedBill}
          settings={settings}
          businessId={businessId}
          onClose={() => setSettleModalVisible(false)}
          onSuccess={handleSettlementSuccess}
        />
      ) : null}

      {/* Official Thermal Receipt & Tax Invoice Modal */}
      {placedBill ? (
        <ThermalReceiptModal
          visible={receiptModalVisible}
          bill={placedBill}
          settings={settings}
          paymentInfo={paymentInfo}
          onClose={() => {
            setReceiptModalVisible(false);
            handleResetNewOrder();
          }}
        />
      ) : null}

      {/* Category Dropdown Modal */}
      <Modal
        visible={categoryDropdownVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCategoryDropdownVisible(false)}
      >
        <TouchableOpacity
          style={styles.dropdownModalOverlay}
          activeOpacity={1}
          onPress={() => setCategoryDropdownVisible(false)}
        >
          <View style={styles.dropdownModalCard}>
            <View style={styles.dropdownModalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Feather name="grid" size={16} color={COLORS.primary} />
                <Text style={styles.dropdownModalTitle}>{tr('Select Category')}</Text>
              </View>
              <TouchableOpacity onPress={() => setCategoryDropdownVisible(false)} style={styles.dropdownCloseBtn}>
                <Feather name="x" size={16} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                const count = cat === 'ALL' ? menuItems.length : (categoryCounts.get(cat) || 0);

                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryOptionRow,
                      isSelected && styles.categoryOptionRowActive,
                    ]}
                    onPress={() => {
                      setSelectedCategory(cat);
                      setCategoryDropdownVisible(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <View
                        style={[
                          styles.categoryOptionDot,
                          isSelected && styles.categoryOptionDotActive,
                        ]}
                      />
                      <Text
                        style={[
                          styles.categoryOptionText,
                          isSelected && styles.categoryOptionTextActive,
                        ]}
                      >
                        {cat === 'ALL' ? tr('All Categories') : tDb(cat)}
                      </Text>
                    </View>
                    <View style={styles.categoryCountBadge}>
                      <Text
                        style={[
                          styles.categoryCountText,
                          isSelected && { color: COLORS.primary },
                        ]}
                      >
                        {count}
                      </Text>
                    </View>
                    {isSelected && (
                      <Feather name="check" size={15} color={COLORS.primary} style={{ marginLeft: 6 }} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Item Customization Modal */}
      <ItemCustomizationModal
        item={customizingItem}
        visible={!!customizingItem}
        onClose={() => setCustomizingItem(null)}
        onAddToCart={handleAddCustomizedItem}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  headerTableSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
    flexWrap: 'nowrap',
  },
  headerTableNumText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerTableStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  headerTableStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  headerTableStatusText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  headerTableFloorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxWidth: 110,
  },
  headerTableFloorText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPlaceholder,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  retryBtn: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  retryBtnText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  refreshBtn: {
    padding: SPACING.sm,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  cartBadgeBtn: {
    backgroundColor: COLORS.primary,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    position: 'relative',
  },
  badgeCount: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: COLORS.error,
    borderRadius: RADIUS.pill,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
  },
  topControlPanel: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: 8,
  },
  segmentedContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
    padding: 3,
    height: 38,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADIUS.pill,
  },
  segmentBtnActive: {
    backgroundColor: COLORS.primary,
    ...SHADOWS.card,
  },
  segmentText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  segmentTextActive: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
  },
  tableSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  tableLabelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.sm,
  },
  tableLabelText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  tableChipsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.border,
    minWidth: 38,
  },
  tableChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tableChipUnavailable: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  tableChipUnavailableSelected: {
    backgroundColor: '#DC2626',
    borderColor: '#B91C1C',
  },
  tableChipReserved: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  tableChipReservedSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#1D4ED8',
  },
  occupiedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DC2626',
  },
  occupiedDotSelected: {
    backgroundColor: '#FFFFFF',
  },
  reservedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563EB',
  },
  reservedDotSelected: {
    backgroundColor: '#FFFFFF',
  },
  tableChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tableChipTextUnavailable: {
    color: '#B91C1C',
    fontWeight: '800',
  },
  tableChipTextReserved: {
    color: '#2563EB',
    fontWeight: '800',
  },
  tableChipTextSelected: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
  },
  occupiedTableNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    marginTop: 2,
  },
  reservedTableNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    marginTop: 2,
  },
  occupiedDotLg: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
  },
  reservedDotLg: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2563EB',
  },
  occupiedNoticeTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#991B1B',
  },
  reservedNoticeTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E40AF',
  },
  occupiedNoticeSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  occupiedFreeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  occupiedFreeBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065F46',
  },
  occupiedSettleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  occupiedSettleBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  reservedFreeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  reservedFreeBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#2563EB',
  },
  searchCategoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchBarBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    height: 38,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchBarInput: {
    flex: 1,
    marginLeft: 6,
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  categoryDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    height: 38,
    borderRadius: RADIUS.pill,
    maxWidth: 135,
  },
  categoryDropdownBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryDropdownText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
    maxWidth: 72,
  },
  categoryDropdownTextActive: {
    color: COLORS.textOnPrimary,
  },
  /* Dropdown Modal Styles */
  dropdownModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  dropdownModalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.md,
    ...SHADOWS.card,
  },
  dropdownModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    marginBottom: SPACING.xs,
  },
  dropdownModalTitle: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  dropdownCloseBtn: {
    padding: 4,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  categoryOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  categoryOptionRowActive: {
    backgroundColor: COLORS.subtle,
  },
  categoryOptionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.textPlaceholder,
  },
  categoryOptionDotActive: {
    backgroundColor: COLORS.primary,
  },
  categoryOptionText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  categoryOptionTextActive: {
    fontWeight: '800',
    color: COLORS.primary,
  },
  categoryCountBadge: {
    backgroundColor: COLORS.canvas,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  categoryCountText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  categoryPillsContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  catChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
    ...SHADOWS.card,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
  },
  menuList: {
    padding: SPACING.sm,
    paddingBottom: 175,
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
  cardBody: {
    paddingHorizontal: 8,
    paddingTop: 5,
    paddingBottom: 7,
    justifyContent: 'flex-start',
  },
  cartItemThumb: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  customBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  customBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.secondary,
  },
  vegIndicator: {
    width: 14,
    height: 14,
    borderWidth: 1,
    borderColor: '#CCC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vegDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  menuName: {
    fontWeight: '700',
    fontSize: 13,
    lineHeight: 16,
    color: COLORS.textPrimary,
    marginTop: 0,
    marginBottom: 4,
  },
  menuPrice: {
    fontWeight: '800',
    fontSize: FONT_SIZES.base,
    color: COLORS.primary,
  },
  cardActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  btnDefaultMenu: {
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
  btnDefaultMenuText: {
    color: COLORS.textOnPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  btnCustomMenu: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: RADIUS.sm,
    gap: 4,
  },
  btnCustomMenuText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '800',
  },
  qtyControl: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 4,
    paddingVertical: 3,
  },
  qtyBtn: {
    padding: 3,
  },
  qtyText: {
    fontWeight: '800',
    fontSize: 12,
  },
  bottomBarWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 99,
  },
  bottomBar: {
    backgroundColor: '#332218',
    borderWidth: 1,
    borderColor: '#4A3427',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.xl,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 10,
      },
      android: {
        elevation: 12,
      },
    }),
  },
  bottomBarQty: {
    color: COLORS.textPlaceholder,
    fontSize: FONT_SIZES.xs,
  },
  bottomBarAmount: {
    color: COLORS.textOnPrimary,
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
  },
  viewCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    gap: 6,
  },
  viewCartText: {
    color: COLORS.textOnPrimary,
    fontWeight: '700',
    fontSize: FONT_SIZES.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: Platform.OS === 'ios' ? 36 : SPACING.lg,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  cartItemsScroll: {
    marginVertical: SPACING.md,
  },
  cartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  cartItemName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cartCustomDesc: {
    fontSize: 10,
    color: COLORS.secondary,
    fontWeight: '600',
    marginTop: 1,
  },
  cartItemNote: {
    fontSize: 10,
    color: COLORS.error,
    marginTop: 1,
  },
  cartItemPrice: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalSubTitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  placedQtyBadge: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  placedQtyText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  postOrderContainer: {
    gap: 10,
  },
  orderSuccessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.successBg,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.25)',
  },
  orderSuccessTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.success,
  },
  orderSuccessSubtitle: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  postOrderActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  btnActionPrint: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.subtle,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
  },
  btnActionPrintText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '800',
    color: COLORS.primary,
  },
  btnActionSettle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.lg,
    ...SHADOWS.card,
  },
  btnActionSettlePaid: {
    backgroundColor: COLORS.success,
  },
  btnActionSettleText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  btnNewOrder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
  },
  btnNewOrderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  /* Settle Modal Styles */
  settleModal: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  settleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  settleTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  settleSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  settleAmountBox: {
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.md,
  },
  settleAmountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  settleAmountVal: {
    fontSize: 26,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 2,
  },
  methodTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  methodRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: SPACING.md,
  },
  methodBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
  },
  methodBtnActive: {
    backgroundColor: COLORS.primary,
  },
  methodText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  methodTextActive: {
    color: COLORS.textOnPrimary,
  },
  cashBox: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 4,
  },
  cashInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  quickTenderRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  quickTenderBtn: {
    flex: 1,
    backgroundColor: COLORS.subtle,
    paddingVertical: 5,
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  quickTenderText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.secondary,
  },
  changeReturnRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  changeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  changeVal: {
    fontSize: 16,
    fontWeight: '900',
    color: COLORS.success,
  },
  upiBox: {
    backgroundColor: COLORS.subtle,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  upiText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  upiVpa: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.info,
    marginTop: 4,
  },
  btnConfirmSettle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: SPACING.xs,
  },
  btnConfirmSettleText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  /* Thermal Receipt Slip Modal */
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  receiptPaper: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFDF9',
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: '#E6D7C8',
    ...SHADOWS.card,
  },
  receiptCafeTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.primary,
    marginTop: 4,
  },
  receiptSub: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dashedDivider: {
    width: '100%',
    borderStyle: 'dashed',
    borderBottomWidth: 1,
    borderBottomColor: '#B09A87',
    marginVertical: 8,
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  receiptLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  receiptVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  receiptFooterNote: {
    fontSize: 10,
    textAlign: 'center',
    color: COLORS.textSecondary,
    marginVertical: 4,
  },
  receiptBtnRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  receiptCloseBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  receiptCloseText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  receiptPrintBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  receiptPrintText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  modalFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: SPACING.md,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  totalLabel: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  totalValue: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '800',
    color: COLORS.primary,
  },
  placeOrderBtn: {
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.lg,
  },
  placeOrderBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  placeOrderText: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
    fontSize: FONT_SIZES.base,
  },
});
