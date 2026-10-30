import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  Share,
  Linking,
  Platform,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { purchaseService } from '../services/cafeApi';
import {
  CafePurchaseOrder,
  CafeGoodsReceipt,
  CafeSupplierInvoice,
  CafeSupplier,
  CafePurchaseOrderItem,
} from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { GsapScreenWrapper, GsapPressable, GsapAnimatedItem } from '../components/GsapScreenWrapper';

type PurchaseTab = 'ORDERS' | 'GRN' | 'INVOICES' | 'SUPPLIERS';

export const PurchaseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token } = useAuth();

  // Data states
  const [suppliers, setSuppliers] = useState<CafeSupplier[]>([]);
  const [orders, setOrders] = useState<CafePurchaseOrder[]>([]);
  const [receipts, setReceipts] = useState<CafeGoodsReceipt[]>([]);
  const [invoices, setInvoices] = useState<CafeSupplierInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Tab & Filters
  const [activeTab, setActiveTab] = useState<PurchaseTab>('ORDERS');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [newPoModalOpen, setNewPoModalOpen] = useState(false);
  const [newSupplierModalOpen, setNewSupplierModalOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<CafePurchaseOrder | null>(null);
  const [viewingGrn, setViewingGrn] = useState<CafeGoodsReceipt | null>(null);

  // Create PO Draft state
  const [poSupplier, setPoSupplier] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poExpectedDelivery, setPoExpectedDelivery] = useState('');
  const [poItems, setPoItems] = useState<CafePurchaseOrderItem[]>([
    { name: '', unit: 'kg', qty: 1, rate: 0, tax: 5, discount: 0, amount: 0 },
  ]);

  // Create Supplier Draft state
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supCategory, setSupCategory] = useState('Coffee Beans');
  const [supGstin, setSupGstin] = useState('');
  const [supAddress, setSupAddress] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [sList, oList, rList, iList] = await Promise.all([
        purchaseService.getSuppliers(businessId).catch(() => []),
        purchaseService.getPurchaseOrders(businessId).catch(() => []),
        purchaseService.getGoodsReceipts(businessId).catch(() => []),
        purchaseService.getSupplierInvoices(businessId).catch(() => []),
      ]);
      setSuppliers(sList);
      setOrders(oList);
      setReceipts(rList);
      setInvoices(iList);
    } catch (e) {
      console.warn('Purchase data load error', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [businessId]);

  useEffect(() => {
    loadData();
  }, [loadData, token]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Summary Metrics
  const summary = useMemo(() => {
    const totalPurchases = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
    const receivedOrdersCount = orders.filter((o) => o.status === 'Received').length;
    const unpaidInvoicesAmt = invoices
      .filter((inv) => inv.status !== 'Paid')
      .reduce((sum, inv) => sum + (inv.totalAmount - (inv.paidAmount || 0)), 0);

    return {
      totalPurchases,
      pendingOrdersCount,
      receivedOrdersCount,
      suppliersCount: suppliers.length,
      grnCount: receipts.length,
      unpaidInvoicesAmt,
    };
  }, [orders, suppliers, receipts, invoices]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === 'ALL' || o.status.toUpperCase() === orderStatusFilter.toUpperCase();
      const matchSearch =
        !searchQuery.trim() ||
        o.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.supplier.toLowerCase().includes(searchQuery.toLowerCase());
      return matchStatus && matchSearch;
    });
  }, [orders, orderStatusFilter, searchQuery]);

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((s) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        (s.category && s.category.toLowerCase().includes(q)) ||
        (s.contact && s.contact.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q))
      );
    });
  }, [suppliers, searchQuery]);

  // Filtered Receipts
  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return r.grnNumber.toLowerCase().includes(q) || r.supplier.toLowerCase().includes(q) || r.poNumber.toLowerCase().includes(q);
    });
  }, [receipts, searchQuery]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((i) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return i.invoiceNumber.toLowerCase().includes(q) || i.supplier.toLowerCase().includes(q);
    });
  }, [invoices, searchQuery]);

  // Handle PO Line Item Changes
  const updatePoItem = (index: number, field: keyof CafePurchaseOrderItem, val: any) => {
    setPoItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[index], [field]: val };
      const subtotal = (Number(it.qty) || 0) * (Number(it.rate) || 0);
      const discount = subtotal * ((Number(it.discount) || 0) / 100);
      const taxable = subtotal - discount;
      const tax = taxable * ((Number(it.tax) || 0) / 100);
      it.amount = Number((taxable + tax).toFixed(2));
      copy[index] = it;
      return copy;
    });
  };

  const addPoItem = () => {
    setPoItems((prev) => [
      ...prev,
      { name: '', unit: 'kg', qty: 1, rate: 0, tax: 5, discount: 0, amount: 0 },
    ]);
  };

  const removePoItem = (index: number) => {
    if (poItems.length === 1) return;
    setPoItems((prev) => prev.filter((_, i) => i !== index));
  };

  const poTotals = useMemo(() => {
    const totalAmount = poItems.reduce((acc, it) => acc + (it.amount || 0), 0);
    const taxAmount = poItems.reduce((acc, it) => {
      const subtotal = (Number(it.qty) || 0) * (Number(it.rate) || 0);
      return acc + (subtotal * ((Number(it.tax) || 0) / 100));
    }, 0);
    return { totalAmount: Math.round(totalAmount), taxAmount: Math.round(taxAmount) };
  }, [poItems]);

  // Create Purchase Order Submit
  const handleCreatePo = async () => {
    if (!poSupplier) {
      Alert.alert('Required Field', 'Please select or enter a supplier.');
      return;
    }
    const validItems = poItems.filter((it) => it.name.trim().length > 0);
    if (validItems.length === 0) {
      Alert.alert('Empty Order', 'Please add at least one line item with a name.');
      return;
    }

    const nextPoNum = `PO-2026-${String(orders.length + 1).padStart(3, '0')}`;
    const newPo: Partial<CafePurchaseOrder> = {
      businessId,
      poNumber: nextPoNum,
      supplier: poSupplier,
      orderDate: new Date().toISOString().split('T')[0],
      expectedDelivery: poExpectedDelivery || undefined,
      status: 'Pending',
      totalAmount: poTotals.totalAmount,
      taxAmount: poTotals.taxAmount,
      discountAmount: 0,
      notes: poNotes,
      items: validItems,
    };

    try {
      setLoading(true);
      await purchaseService.savePurchaseOrder(newPo);
      setNewPoModalOpen(false);
      setPoSupplier('');
      setPoNotes('');
      setPoExpectedDelivery('');
      setPoItems([{ name: '', unit: 'kg', qty: 1, rate: 0, tax: 5, discount: 0, amount: 0 }]);
      Alert.alert('Success', `Purchase Order ${nextPoNum} generated successfully.`);
      loadData();
    } catch (e) {
      Alert.alert('Error', 'Failed to create purchase order.');
    } finally {
      setLoading(false);
    }
  };

  // Create Supplier Submit
  const handleCreateSupplier = async () => {
    if (!supName.trim()) {
      Alert.alert('Required', 'Supplier name is required.');
      return;
    }

    try {
      setLoading(true);
      await purchaseService.saveSupplier({
        businessId,
        name: supName.trim(),
        contact: supContact.trim() || undefined,
        phone: supPhone.trim() || undefined,
        email: supEmail.trim() || undefined,
        category: supCategory,
        gstin: supGstin.trim() || undefined,
        address: supAddress.trim() || undefined,
        status: 'Active',
      });
      setNewSupplierModalOpen(false);
      setSupName('');
      setSupContact('');
      setSupPhone('');
      setSupEmail('');
      setSupGstin('');
      setSupAddress('');
      Alert.alert('Success', 'Supplier registered successfully.');
      loadData();
    } catch (e) {
      Alert.alert('Error', 'Failed to save supplier.');
    } finally {
      setLoading(false);
    }
  };

  // Status Change (Approve PO)
  const handleUpdateStatus = async (orderId: number, status: string) => {
    try {
      await purchaseService.updateOrderStatus(orderId, status);
      loadData();
      if (viewingOrder && viewingOrder.id === orderId) {
        setViewingOrder((prev) => (prev ? { ...prev, status } : null));
      }
    } catch {
      Alert.alert('Error', 'Failed to update order status.');
    }
  };

  // Convert PO to Goods Receipt (GRN)
  const handleReceiveGoods = (order: CafePurchaseOrder) => {
    Alert.alert(
      'Receive Goods (GRN)',
      `Confirm receipt of goods for ${order.poNumber} from ${order.supplier}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Generate GRN',
          onPress: async () => {
            try {
              const grnNum = `GRN-2026-${String(receipts.length + 1).padStart(3, '0')}`;
              const grnItems = (order.items || []).map((it) => ({
                name: it.name,
                orderedQty: it.qty,
                receivedQty: it.qty,
                acceptedQty: it.qty,
                rejectedQty: 0,
                unit: it.unit,
                condition: 'Good',
              }));

              await purchaseService.saveGoodsReceipt({
                businessId,
                grnNumber: grnNum,
                poNumber: order.poNumber,
                supplier: order.supplier,
                receivedDate: new Date().toISOString().split('T')[0],
                receivedBy: 'Store Manager',
                qualityStatus: 'Approved',
                totalReceivedAmount: order.totalAmount,
                notes: 'Inspected and verified at cafe receipt dock.',
                items: grnItems,
              });

              await purchaseService.updateOrderStatus(order.id, 'Received');
              Alert.alert('GRN Created', `${grnNum} recorded. Inventory updated.`);
              loadData();
            } catch {
              Alert.alert('Error', 'Failed to create Goods Receipt.');
            }
          },
        },
      ]
    );
  };

  // Share PO via WhatsApp / System Share
  const handleSharePo = async (order: CafePurchaseOrder) => {
    const itemsText = (order.items || [])
      .map((it, idx) => `${idx + 1}. ${it.name} - ${it.qty} ${it.unit} @ ₹${it.rate}/unit (Tax: ${it.tax}%)`)
      .join('\n');

    const message = `📋 PURCHASE ORDER: ${order.poNumber}
From: Ajalkar Boutique Café
To: ${order.supplier}
Order Date: ${order.orderDate}
Expected Delivery: ${order.expectedDelivery || 'Immediate'}

ITEMS:
${itemsText}

Estimated Amount: ₹${Math.round(order.totalAmount).toLocaleString()}
${order.notes ? `Notes: ${order.notes}` : ''}

Please confirm order receipt & delivery schedule.`;

    try {
      await Share.share({ message, title: `Purchase Order ${order.poNumber}` });
    } catch {
      // Ignored
    }
  };

  const SUPPLIER_CATEGORIES = [
    'Coffee Beans',
    'Dairy & Milk',
    'Bakery & Pastry',
    'Fresh Produce',
    'Syrups & Flavors',
    'Packaging & Cups',
    'Tea & Infusions',
    'Cleaning & Hygiene',
    'General Provisions',
  ];

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Purchases & Orders"
        subtitle={`Total Purchases: ₹${Math.round(summary.totalPurchases).toLocaleString()} • ${summary.suppliersCount} Suppliers`}
        onBack={() => navigation.goBack()}
        rightAction={
          <View style={styles.headerBtnRow}>
            {activeTab === 'SUPPLIERS' ? (
              <TouchableOpacity onPress={() => setNewSupplierModalOpen(true)} style={styles.headerActionBtn}>
                <Feather name="user-plus" size={15} color={COLORS.primary} />
                <Text style={styles.headerActionText}>Supplier</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => setNewPoModalOpen(true)} style={styles.headerActionBtn}>
                <Feather name="plus-circle" size={15} color={COLORS.primary} />
                <Text style={styles.headerActionText}>New PO</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      <GsapScreenWrapper duration={0.35} slideDistance={10} style={{ flex: 1 }}>
        {/* 1. Horizontal Scrollable Tab Bar */}
        <View style={styles.tabBarWrapper}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScrollContent}>
            {[
              { key: 'ORDERS', label: 'Purchase Orders', icon: 'clipboard' },
              { key: 'GRN', label: 'Goods Receipts (GRN)', icon: 'truck' },
              { key: 'INVOICES', label: 'Supplier Invoices', icon: 'file-text' },
              { key: 'SUPPLIERS', label: 'Suppliers Directory', icon: 'users' },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <GsapPressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key as PurchaseTab)}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Feather
                    name={tab.icon as any}
                    size={14}
                    color={active ? '#FFFFFF' : COLORS.textSecondary}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
                </GsapPressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 2. Search & Filter Control Bar */}
        <View style={styles.filterControlPanel}>
          <View style={[styles.searchBar, SHADOWS.card]}>
            <Feather name="search" size={16} color={COLORS.textPlaceholder} style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder={
                activeTab === 'ORDERS'
                  ? 'Search PO number, supplier...'
                  : activeTab === 'SUPPLIERS'
                  ? 'Search supplier name, category, phone...'
                  : activeTab === 'GRN'
                  ? 'Search GRN number, supplier...'
                  : 'Search vendor invoices...'
              }
              placeholderTextColor={COLORS.textPlaceholder}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x" size={16} color={COLORS.textPlaceholder} />
              </TouchableOpacity>
            )}
          </View>

          {/* Status Filters for Orders Tab */}
          {activeTab === 'ORDERS' && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.statusFilterScroll}
              contentContainerStyle={styles.statusFilterContent}
            >
              {['ALL', 'PENDING', 'APPROVED', 'RECEIVED'].map((st) => {
                const active = orderStatusFilter === st;
                return (
                  <TouchableOpacity
                    key={st}
                    onPress={() => setOrderStatusFilter(st)}
                    style={[styles.statusPill, active && styles.statusPillActive]}
                  >
                    <Text style={[styles.statusPillText, active && styles.statusPillTextActive]}>{st}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading procurement data...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollList}
            contentContainerStyle={styles.scrollContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
            showsVerticalScrollIndicator={false}
          >
            {/* Compact 2x2 KPI Grid inside ScrollView */}
            <View style={styles.kpiGrid}>
              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeader}>
                  <Text style={styles.kpiLabel}>Total Spend</Text>
                  <Feather name="shopping-bag" size={13} color={COLORS.primary} />
                </View>
                <Text style={styles.kpiValue}>₹{Math.round(summary.totalPurchases).toLocaleString()}</Text>
                <Text style={styles.kpiSub}>{orders.length} orders recorded</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeader}>
                  <Text style={styles.kpiLabel}>Pending POs</Text>
                  <Feather name="clock" size={13} color="#D97706" />
                </View>
                <Text style={[styles.kpiValue, { color: '#D97706' }]}>{summary.pendingOrdersCount}</Text>
                <Text style={styles.kpiSub}>Awaiting delivery</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeader}>
                  <Text style={styles.kpiLabel}>GRN Receipts</Text>
                  <Feather name="truck" size={13} color="#16A34A" />
                </View>
                <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{summary.grnCount}</Text>
                <Text style={styles.kpiSub}>Goods inspected</Text>
              </View>

              <View style={[styles.kpiCard, SHADOWS.card]}>
                <View style={styles.kpiHeader}>
                  <Text style={styles.kpiLabel}>Suppliers</Text>
                  <Feather name="users" size={13} color="#2563EB" />
                </View>
                <Text style={[styles.kpiValue, { color: '#2563EB' }]}>{summary.suppliersCount}</Text>
                <Text style={styles.kpiSub}>Active vendors</Text>
              </View>
            </View>

            {/* TAB 1: ORDERS (PURCHASE ORDERS) */}
            {activeTab === 'ORDERS' && (
              <View style={styles.listContainer}>
                {filteredOrders.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="clipboard" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Purchase Orders Found</Text>
                    <Text style={styles.emptySubtitle}>Create a PO to procure coffee, dairy or packaging materials.</Text>
                    <TouchableOpacity onPress={() => setNewPoModalOpen(true)} style={styles.emptyBtn}>
                      <Text style={styles.emptyBtnText}>+ Create Purchase Order</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  filteredOrders.map((order) => {
                    const isPending = order.status === 'Pending';
                    const isApproved = order.status === 'Approved';
                    const isReceived = order.status === 'Received';
                    const hasItems = order.items && order.items.length > 0;

                    return (
                      <View key={order.id} style={[styles.cardItem, SHADOWS.card]}>
                        {/* Header: PO Number & Supplier */}
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={styles.poNumber}>{order.poNumber}</Text>
                            <Text style={styles.supplierName} numberOfLines={1}>{order.supplier}</Text>
                          </View>
                          <View
                            style={[
                              styles.statusBadge,
                              isPending && styles.badgePending,
                              isApproved && styles.badgeApproved,
                              isReceived && styles.badgeReceived,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeText,
                                isPending && styles.textPending,
                                isApproved && styles.textApproved,
                                isReceived && styles.textReceived,
                              ]}
                            >
                              {order.status}
                            </Text>
                          </View>
                        </View>

                        {/* Order Dates Row */}
                        <View style={styles.dateMetaRow}>
                          <View style={styles.dateMetaItem}>
                            <Feather name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                            <Text style={styles.metaText}>Ordered: {order.orderDate}</Text>
                          </View>
                          {order.expectedDelivery ? (
                            <View style={styles.dateMetaItem}>
                              <Feather name="truck" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                              <Text style={styles.metaText}>Exp: {order.expectedDelivery}</Text>
                            </View>
                          ) : null}
                        </View>

                        {/* Line Items Preview (Only render if items exist) */}
                        {hasItems && (
                          <View style={styles.itemsPreview}>
                            {order.items.slice(0, 2).map((it, idx) => (
                              <Text key={idx} style={styles.itemPreviewLine} numberOfLines={1}>
                                • {it.name} ({it.qty} {it.unit} @ ₹{it.rate})
                              </Text>
                            ))}
                            {order.items.length > 2 && (
                              <Text style={styles.moreItemsText}>
                                +{order.items.length - 2} more items in order
                              </Text>
                            )}
                          </View>
                        )}

                        {/* Footer: Amount & Actions */}
                        <View style={styles.cardFooter}>
                          <View>
                            <Text style={styles.totalLabel}>Total Amount</Text>
                            <Text style={styles.totalVal}>₹{Math.round(order.totalAmount).toLocaleString()}</Text>
                          </View>

                          <View style={styles.actionBtnRow}>
                            <TouchableOpacity onPress={() => setViewingOrder(order)} style={styles.iconBtn} activeOpacity={0.7}>
                              <Feather name="eye" size={15} color={COLORS.primary} />
                            </TouchableOpacity>

                            <TouchableOpacity onPress={() => handleSharePo(order)} style={styles.iconBtn} activeOpacity={0.7}>
                              <Feather name="share-2" size={15} color={COLORS.primary} />
                            </TouchableOpacity>

                            {isPending && (
                              <TouchableOpacity
                                onPress={() => handleUpdateStatus(order.id, 'Approved')}
                                style={styles.approveBtn}
                                activeOpacity={0.8}
                              >
                                <Text style={styles.approveBtnText}>Approve</Text>
                              </TouchableOpacity>
                            )}

                            {isApproved && (
                              <TouchableOpacity
                                onPress={() => handleReceiveGoods(order)}
                                style={styles.receiveBtn}
                                activeOpacity={0.8}
                              >
                                <Feather name="truck" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
                                <Text style={styles.receiveBtnText}>Receive GRN</Text>
                              </TouchableOpacity>
                            )}

                            {isReceived && (
                              <View style={styles.receivedBadgeDone}>
                                <Feather name="check" size={13} color="#16A34A" style={{ marginRight: 3 }} />
                                <Text style={styles.receivedBadgeDoneText}>Stock In</Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* TAB 2: GRN (GOODS RECEIPTS) */}
            {activeTab === 'GRN' && (
              <View style={styles.listContainer}>
                {filteredReceipts.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="truck" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Goods Receipts Recorded</Text>
                    <Text style={styles.emptySubtitle}>Approved POs can be received directly into stock here.</Text>
                  </View>
                ) : (
                  filteredReceipts.map((grn) => {
                    const itemsCount = grn.items?.length || 0;
                    return (
                      <View key={grn.id} style={[styles.cardItem, SHADOWS.card]}>
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={[styles.poNumber, { color: '#16A34A' }]}>{grn.grnNumber}</Text>
                            <Text style={styles.supplierName} numberOfLines={1}>{grn.supplier}</Text>
                          </View>
                          <View style={[styles.statusBadge, styles.badgeReceived]}>
                            <Text style={[styles.statusBadgeText, styles.textReceived]}>
                              {grn.qualityStatus || 'Approved'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.dateMetaRow}>
                          <View style={styles.dateMetaItem}>
                            <Feather name="link" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                            <Text style={styles.metaText}>Ref PO: {grn.poNumber}</Text>
                          </View>
                          <View style={styles.dateMetaItem}>
                            <Feather name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                            <Text style={styles.metaText}>Received: {grn.receivedDate}</Text>
                          </View>
                        </View>

                        <View style={styles.itemsPreview}>
                          <Text style={styles.itemPreviewLine}>
                            📦 {itemsCount > 0 ? `${itemsCount} line items verified & received into stock` : 'Consignment verified at receiving dock'}
                          </Text>
                          {grn.receivedBy ? (
                            <Text style={[styles.itemPreviewLine, { color: COLORS.textSecondary, marginTop: 2 }]}>
                              Inspector: {grn.receivedBy}
                            </Text>
                          ) : null}
                        </View>

                        <View style={styles.cardFooter}>
                          <View>
                            <Text style={styles.totalLabel}>Received Value</Text>
                            <Text style={styles.totalVal}>₹{Math.round(grn.totalReceivedAmount).toLocaleString()}</Text>
                          </View>

                          <TouchableOpacity
                            onPress={() => setViewingGrn(grn)}
                            style={styles.detailsOutlineBtn}
                            activeOpacity={0.7}
                          >
                            <Feather name="eye" size={14} color={COLORS.primary} style={{ marginRight: 4 }} />
                            <Text style={styles.detailsOutlineBtnText}>View Items</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* TAB 3: INVOICES */}
            {activeTab === 'INVOICES' && (
              <View style={styles.listContainer}>
                {filteredInvoices.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="file-text" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Supplier Invoices Recorded</Text>
                    <Text style={styles.emptySubtitle}>Vendor bills and payables appear here.</Text>
                  </View>
                ) : (
                  filteredInvoices.map((inv) => (
                    <View key={inv.id} style={[styles.cardItem, SHADOWS.card]}>
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={styles.poNumber}>{inv.invoiceNumber}</Text>
                          <Text style={styles.supplierName} numberOfLines={1}>{inv.supplier}</Text>
                        </View>
                        <View
                          style={[
                            styles.statusBadge,
                            inv.status === 'Paid' ? styles.badgeReceived : styles.badgePending,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusBadgeText,
                              inv.status === 'Paid' ? styles.textReceived : styles.textPending,
                            ]}
                          >
                            {inv.status || 'Unpaid'}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.dateMetaRow}>
                        <View style={styles.dateMetaItem}>
                          <Feather name="calendar" size={12} color={COLORS.textSecondary} style={{ marginRight: 4 }} />
                          <Text style={styles.metaText}>Date: {inv.invoiceDate}</Text>
                        </View>
                        {inv.dueDate && (
                          <View style={styles.dateMetaItem}>
                            <Feather name="clock" size={12} color="#D97706" style={{ marginRight: 4 }} />
                            <Text style={[styles.metaText, { color: '#D97706' }]}>Due: {inv.dueDate}</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.cardFooter}>
                        <View>
                          <Text style={styles.totalLabel}>Invoice Amount</Text>
                          <Text style={styles.totalVal}>₹{Math.round(inv.totalAmount).toLocaleString()}</Text>
                        </View>
                        {inv.status !== 'Paid' && (
                          <TouchableOpacity
                            onPress={() => Alert.alert('Payment Recorded', `Payment recorded for ${inv.invoiceNumber}`)}
                            style={styles.approveBtn}
                            activeOpacity={0.8}
                          >
                            <Text style={styles.approveBtnText}>Mark Paid</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* TAB 4: SUPPLIERS */}
            {activeTab === 'SUPPLIERS' && (
              <View style={styles.listContainer}>
                {filteredSuppliers.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="users" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Suppliers Registered</Text>
                    <Text style={styles.emptySubtitle}>Add your dairy, coffee, and produce vendors.</Text>
                    <TouchableOpacity onPress={() => setNewSupplierModalOpen(true)} style={styles.emptyBtn}>
                      <Text style={styles.emptyBtnText}>+ Add Supplier</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  filteredSuppliers.map((sup) => (
                    <View key={sup.id} style={[styles.cardItem, SHADOWS.card]}>
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={styles.supplierCardTitle}>{sup.name}</Text>
                          <View style={styles.supCategoryPill}>
                            <Text style={styles.supCategoryText}>{sup.category || 'General Provisions'}</Text>
                          </View>
                        </View>

                        {sup.phone && (
                          <View style={styles.supActionRow}>
                            <TouchableOpacity
                              onPress={() => Linking.openURL(`tel:${sup.phone}`)}
                              style={styles.supCallBtn}
                              activeOpacity={0.7}
                            >
                              <Feather name="phone" size={15} color={COLORS.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => Linking.openURL(`whatsapp://send?phone=${sup.phone}`)}
                              style={styles.supWaBtn}
                              activeOpacity={0.7}
                            >
                              <Feather name="message-circle" size={15} color="#16A34A" />
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>

                      {sup.contact && (
                        <Text style={styles.supContactText}>Contact: {sup.contact}</Text>
                      )}
                      {sup.gstin && (
                        <Text style={styles.supMetaText}>GSTIN: {sup.gstin}</Text>
                      )}
                      {sup.address && (
                        <Text style={styles.supMetaText} numberOfLines={1}>
                          📍 {sup.address}
                        </Text>
                      )}

                      <View style={styles.supCardFooter}>
                        <TouchableOpacity
                          onPress={() => {
                            setPoSupplier(sup.name);
                            setNewPoModalOpen(true);
                          }}
                          style={styles.supCreatePoBtn}
                          activeOpacity={0.8}
                        >
                          <Feather name="plus" size={14} color={COLORS.primary} />
                          <Text style={styles.supCreatePoText}>Create PO for {sup.name}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
          </ScrollView>
        )}
      </GsapScreenWrapper>

      {/* CREATE PURCHASE ORDER MODAL */}
      <Modal visible={newPoModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Generate Purchase Order</Text>
              <TouchableOpacity onPress={() => setNewPoModalOpen(false)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* Supplier Selection */}
              <Text style={styles.inputLabel}>Select or Enter Supplier *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickSupplierScroll}>
                {suppliers.map((s) => {
                  const sel = poSupplier === s.name;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setPoSupplier(s.name)}
                      style={[styles.quickSupPill, sel && styles.quickSupPillActive]}
                    >
                      <Text style={[styles.quickSupText, sel && styles.quickSupTextActive]}>{s.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <TextInput
                style={styles.inputField}
                placeholder="Supplier Name..."
                placeholderTextColor={COLORS.textPlaceholder}
                value={poSupplier}
                onChangeText={setPoSupplier}
              />

              {/* Expected Delivery */}
              <Text style={styles.inputLabel}>Expected Delivery Date</Text>
              <TextInput
                style={styles.inputField}
                placeholder="YYYY-MM-DD (e.g. 2026-11-02)"
                placeholderTextColor={COLORS.textPlaceholder}
                value={poExpectedDelivery}
                onChangeText={setPoExpectedDelivery}
              />

              {/* Line Items Section */}
              <View style={styles.lineItemsHeaderRow}>
                <Text style={styles.inputLabel}>Order Line Items</Text>
                <TouchableOpacity onPress={addPoItem} style={styles.addItemBtn}>
                  <Feather name="plus" size={14} color={COLORS.primary} />
                  <Text style={styles.addItemText}>Add Item</Text>
                </TouchableOpacity>
              </View>

              {poItems.map((it, idx) => (
                <View key={idx} style={styles.poItemCard}>
                  <View style={styles.poItemTop}>
                    <TextInput
                      style={[styles.inputField, { flex: 1, marginBottom: 0 }]}
                      placeholder="Item Name (e.g. Arabica Beans)"
                      placeholderTextColor={COLORS.textPlaceholder}
                      value={it.name}
                      onChangeText={(val) => updatePoItem(idx, 'name', val)}
                    />
                    {poItems.length > 1 && (
                      <TouchableOpacity onPress={() => removePoItem(idx)} style={styles.deleteItemBtn}>
                        <Feather name="trash-2" size={16} color="#C74646" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={styles.poItemMetaGrid}>
                    <View style={styles.metaCol}>
                      <Text style={styles.subInputLabel}>Qty</Text>
                      <TextInput
                        style={styles.subInputField}
                        keyboardType="numeric"
                        placeholder="Qty"
                        value={String(it.qty || '')}
                        onChangeText={(val) => updatePoItem(idx, 'qty', parseFloat(val) || 0)}
                      />
                    </View>

                    <View style={styles.metaCol}>
                      <Text style={styles.subInputLabel}>Unit</Text>
                      <TextInput
                        style={styles.subInputField}
                        placeholder="kg/ltr"
                        value={it.unit}
                        onChangeText={(val) => updatePoItem(idx, 'unit', val)}
                      />
                    </View>

                    <View style={styles.metaCol}>
                      <Text style={styles.subInputLabel}>Rate (₹)</Text>
                      <TextInput
                        style={styles.subInputField}
                        keyboardType="numeric"
                        placeholder="Rate"
                        value={String(it.rate || '')}
                        onChangeText={(val) => updatePoItem(idx, 'rate', parseFloat(val) || 0)}
                      />
                    </View>

                    <View style={styles.metaCol}>
                      <Text style={styles.subInputLabel}>Total</Text>
                      <Text style={styles.poLineTotal}>₹{Math.round(it.amount)}</Text>
                    </View>
                  </View>
                </View>
              ))}

              {/* Order Notes */}
              <Text style={styles.inputLabel}>Procurement Notes / Instructions</Text>
              <TextInput
                style={[styles.inputField, { height: 60 }]}
                multiline
                placeholder="Special delivery instructions, quality expectations..."
                placeholderTextColor={COLORS.textPlaceholder}
                value={poNotes}
                onChangeText={setPoNotes}
              />

              {/* Live Totals Box */}
              <View style={styles.poTotalsBox}>
                <View style={styles.poTotalRow}>
                  <Text style={styles.poTotalLabel}>Estimated Tax (5% GST):</Text>
                  <Text style={styles.poTotalVal}>₹{poTotals.taxAmount}</Text>
                </View>
                <View style={[styles.poTotalRow, { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 6 }]}>
                  <Text style={[styles.poTotalLabel, { fontWeight: '800' }]}>Total Order Value:</Text>
                  <Text style={[styles.poTotalVal, { color: COLORS.primary, fontSize: 18 }]}>
                    ₹{poTotals.totalAmount.toLocaleString()}
                  </Text>
                </View>
              </View>

              <TouchableOpacity onPress={handleCreatePo} style={styles.submitBtn}>
                <Feather name="check" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.submitBtnText}>Create Purchase Order</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ADD SUPPLIER MODAL */}
      <Modal visible={newSupplierModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Register New Supplier</Text>
              <TouchableOpacity onPress={() => setNewSupplierModalOpen(false)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Business / Supplier Name *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="e.g. Blue Mountain Coffee Traders"
                placeholderTextColor={COLORS.textPlaceholder}
                value={supName}
                onChangeText={setSupName}
              />

              <Text style={styles.inputLabel}>Supplier Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickSupplierScroll}>
                {SUPPLIER_CATEGORIES.map((cat) => {
                  const sel = supCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setSupCategory(cat)}
                      style={[styles.quickSupPill, sel && styles.quickSupPillActive]}
                    >
                      <Text style={[styles.quickSupText, sel && styles.quickSupTextActive]}>{cat}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.inputLabel}>Contact Person</Text>
              <TextInput
                style={styles.inputField}
                placeholder="Manager / Sales Rep Name"
                placeholderTextColor={COLORS.textPlaceholder}
                value={supContact}
                onChangeText={setSupContact}
              />

              <Text style={styles.inputLabel}>Phone / WhatsApp Number</Text>
              <TextInput
                style={styles.inputField}
                keyboardType="phone-pad"
                placeholder="+91 98765 43210"
                placeholderTextColor={COLORS.textPlaceholder}
                value={supPhone}
                onChangeText={setSupPhone}
              />

              <Text style={styles.inputLabel}>GSTIN (GST Identification)</Text>
              <TextInput
                style={styles.inputField}
                placeholder="27AADCB2230M1ZP"
                placeholderTextColor={COLORS.textPlaceholder}
                value={supGstin}
                onChangeText={setSupGstin}
              />

              <Text style={styles.inputLabel}>Premises Address / City</Text>
              <TextInput
                style={styles.inputField}
                placeholder="Warehouse or Office address..."
                placeholderTextColor={COLORS.textPlaceholder}
                value={supAddress}
                onChangeText={setSupAddress}
              />

              <TouchableOpacity onPress={handleCreateSupplier} style={styles.submitBtn}>
                <Feather name="check" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.submitBtnText}>Save Supplier</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* VIEW ORDER DETAILS MODAL */}
      <Modal visible={!!viewingOrder} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{viewingOrder?.poNumber}</Text>
                <Text style={styles.modalSubtitle}>{viewingOrder?.supplier}</Text>
              </View>
              <TouchableOpacity onPress={() => setViewingOrder(null)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.detailMetaGrid}>
                <View>
                  <Text style={styles.metaSub}>Order Date</Text>
                  <Text style={styles.metaStrong}>{viewingOrder?.orderDate}</Text>
                </View>
                <View>
                  <Text style={styles.metaSub}>Expected Delivery</Text>
                  <Text style={styles.metaStrong}>{viewingOrder?.expectedDelivery || 'Immediate'}</Text>
                </View>
                <View>
                  <Text style={styles.metaSub}>Status</Text>
                  <Text style={[styles.metaStrong, { color: COLORS.primary }]}>{viewingOrder?.status}</Text>
                </View>
              </View>

              <Text style={styles.detailSectionTitle}>Procurement Line Items</Text>
              {(viewingOrder?.items || []).map((it, idx) => (
                <View key={idx} style={styles.detailItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailItemName}>{it.name}</Text>
                    <Text style={styles.detailItemSub}>
                      {it.qty} {it.unit} @ ₹{it.rate} (Tax: {it.tax}%)
                    </Text>
                  </View>
                  <Text style={styles.detailItemAmt}>₹{Math.round(it.amount)}</Text>
                </View>
              ))}

              <View style={styles.poTotalsBox}>
                <View style={styles.poTotalRow}>
                  <Text style={styles.poTotalLabel}>Total PO Value:</Text>
                  <Text style={[styles.poTotalVal, { color: COLORS.primary, fontSize: 18 }]}>
                    ₹{Math.round(viewingOrder?.totalAmount || 0).toLocaleString()}
                  </Text>
                </View>
              </View>

              <View style={styles.modalDetailActions}>
                <TouchableOpacity
                  onPress={() => viewingOrder && handleSharePo(viewingOrder)}
                  style={styles.modalSharePoBtn}
                >
                  <Feather name="share-2" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.modalSharePoText}>Share Order</Text>
                </TouchableOpacity>

                {viewingOrder?.status === 'Approved' && (
                  <TouchableOpacity
                    onPress={() => {
                      const ord = viewingOrder;
                      setViewingOrder(null);
                      handleReceiveGoods(ord);
                    }}
                    style={styles.modalReceiveGrnBtn}
                  >
                    <Feather name="truck" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.modalSharePoText}>Receive GRN</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* VIEW GRN DETAILS MODAL */}
      <Modal visible={!!viewingGrn} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: '#16A34A' }]}>{viewingGrn?.grnNumber}</Text>
                <Text style={styles.modalSubtitle}>{viewingGrn?.supplier} • Ref: {viewingGrn?.poNumber}</Text>
              </View>
              <TouchableOpacity onPress={() => setViewingGrn(null)} style={styles.modalCloseBtn}>
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.detailMetaGrid}>
                <View>
                  <Text style={styles.metaSub}>Received Date</Text>
                  <Text style={styles.metaStrong}>{viewingGrn?.receivedDate}</Text>
                </View>
                <View>
                  <Text style={styles.metaSub}>Inspector</Text>
                  <Text style={styles.metaStrong}>{viewingGrn?.receivedBy || 'Store Mgr'}</Text>
                </View>
                <View>
                  <Text style={styles.metaSub}>Quality Status</Text>
                  <Text style={[styles.metaStrong, { color: '#16A34A' }]}>{viewingGrn?.qualityStatus}</Text>
                </View>
              </View>

              <Text style={styles.detailSectionTitle}>Inspected Goods Line Items</Text>
              {(viewingGrn?.items || []).map((it, idx) => (
                <View key={idx} style={styles.detailItemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.detailItemName}>{it.name}</Text>
                    <Text style={styles.detailItemSub}>
                      Accepted: {it.acceptedQty} {it.unit} (Rejected: {it.rejectedQty || 0})
                    </Text>
                  </View>
                  <View style={styles.grnConditionPill}>
                    <Text style={styles.grnConditionText}>{it.condition || 'Good'}</Text>
                  </View>
                </View>
              ))}

              <View style={styles.poTotalsBox}>
                <View style={styles.poTotalRow}>
                  <Text style={styles.poTotalLabel}>Total Received Stock Value:</Text>
                  <Text style={[styles.poTotalVal, { color: '#16A34A', fontSize: 18 }]}>
                    ₹{Math.round(viewingGrn?.totalReceivedAmount || 0).toLocaleString()}
                  </Text>
                </View>
              </View>
            </ScrollView>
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
  headerBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 5,
  },
  headerActionText: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.primary,
  },
  tabBarWrapper: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tabScrollContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    gap: 8,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.canvas,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  filterControlPanel: {
    backgroundColor: COLORS.canvas,
    paddingHorizontal: SPACING.md,
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 42,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  statusFilterScroll: {
    marginTop: 8,
  },
  statusFilterContent: {
    gap: 6,
    paddingBottom: 4,
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  statusPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statusPillTextActive: {
    color: '#FFFFFF',
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: 12,
    paddingBottom: 110,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  kpiLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  kpiValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  kpiSub: {
    fontSize: 9.5,
    color: COLORS.textPlaceholder,
    marginTop: 1,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    minHeight: 250,
  },
  loadingText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  listContainer: {
    gap: 10,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginTop: SPACING.sm,
  },
  emptyTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  emptySubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  emptyBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  emptyBtnText: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: COLORS.textOnPrimary,
  },
  cardItem: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  poNumber: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.2,
  },
  supplierName: {
    fontSize: FONT_SIZES.md - 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
  },
  textPending: {
    color: '#D97706',
  },
  badgeApproved: {
    backgroundColor: '#DBEAFE',
  },
  textApproved: {
    color: '#2563EB',
  },
  badgeReceived: {
    backgroundColor: '#DCFCE7',
  },
  textReceived: {
    color: '#16A34A',
  },
  dateMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 6,
  },
  dateMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  itemsPreview: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.sm,
    padding: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  itemPreviewLine: {
    fontSize: 11,
    color: COLORS.textPrimary,
    lineHeight: 16,
  },
  moreItemsText: {
    fontSize: 10,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: 8,
  },
  totalLabel: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  totalVal: {
    fontSize: FONT_SIZES.md,
    fontWeight: '900',
    color: COLORS.textPrimary,
  },
  actionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    padding: 7,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  approveBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  approveBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  receiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16A34A',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: RADIUS.sm,
  },
  receiveBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  receivedBadgeDone: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
  },
  receivedBadgeDoneText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  detailsOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  detailsOutlineBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  supplierCardTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  supCategoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 2,
  },
  supCategoryText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  supActionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  supCallBtn: {
    padding: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  supWaBtn: {
    padding: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: '#DCFCE7',
  },
  supContactText: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textPrimary,
    fontWeight: '600',
    marginTop: 4,
  },
  supMetaText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  supCardFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: 8,
    marginTop: 8,
  },
  supCreatePoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.subtle,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  supCreatePoText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '90%',
    padding: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  modalTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  modalScroll: {
    paddingVertical: SPACING.sm,
  },
  inputLabel: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 8,
    marginBottom: 4,
  },
  inputField: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  quickSupplierScroll: {
    marginBottom: 6,
  },
  quickSupPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickSupPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickSupText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  quickSupTextActive: {
    color: '#FFFFFF',
  },
  lineItemsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addItemText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  poItemCard: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  poItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  deleteItemBtn: {
    padding: 8,
  },
  poItemMetaGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaCol: {
    flex: 1,
  },
  subInputLabel: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
    marginBottom: 2,
  },
  subInputField: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    fontSize: 11,
    color: COLORS.textPrimary,
  },
  poLineTotal: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    paddingVertical: 4,
  },
  poTotalsBox: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 4,
  },
  poTotalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  poTotalLabel: {
    fontSize: FONT_SIZES.xs,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  poTotalVal: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: 4,
    marginBottom: 20,
  },
  submitBtnText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  detailMetaGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  metaSub: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
  },
  metaStrong: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  detailSectionTitle: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginVertical: 8,
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  detailItemName: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  detailItemSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  detailItemAmt: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  grnConditionPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  grnConditionText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#16A34A',
  },
  modalDetailActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    marginBottom: 20,
  },
  modalSharePoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
  modalReceiveGrnBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#16A34A',
    paddingVertical: 11,
    borderRadius: RADIUS.md,
  },
  modalSharePoText: {
    fontSize: FONT_SIZES.xs + 1,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
