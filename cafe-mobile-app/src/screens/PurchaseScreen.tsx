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
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { purchaseService } from '../services/cafeApi';
import {
  CafePurchaseOrder,
  CafeSupplierInvoice,
  CafeSupplier,
  CafePurchaseReturn,
  CafePurchaseOrderItem,
} from '../types';
import { CafeHeader } from '../components/CafeHeader';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { GsapScreenWrapper, GsapPressable } from '../components/GsapScreenWrapper';

type PurchaseTab = 'OVERVIEW' | 'ORDERS' | 'HISTORY' | 'INVOICES' | 'RETURNS' | 'SUPPLIERS';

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

const RETURN_REASONS = [
  'Damaged in Transit',
  'Expired / Near Expiry',
  'Quality Not as Expected',
  'Wrong Item Delivered',
  'Excess / Over-supplied',
];

const getTodayString = () => {
  const d = new Date();
  return d.toISOString().split('T')[0];
};

export const PurchaseScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { businessId, token } = useAuth();

  // Core Data States
  const [suppliers, setSuppliers] = useState<CafeSupplier[]>([]);
  const [orders, setOrders] = useState<CafePurchaseOrder[]>([]);
  const [invoices, setInvoices] = useState<CafeSupplierInvoice[]>([]);
  const [returns, setReturns] = useState<CafePurchaseReturn[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Tab & Filters
  const [activeTab, setActiveTab] = useState<PurchaseTab>('OVERVIEW');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // History Tab Filters
  const [historyFromDate, setHistoryFromDate] = useState('');
  const [historyToDate, setHistoryToDate] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  // Modal States
  const [newPoModalOpen, setNewPoModalOpen] = useState(false);
  const [newSupplierModalOpen, setNewSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<CafeSupplier | null>(null);
  const [newInvoiceModalOpen, setNewInvoiceModalOpen] = useState(false);
  const [newReturnModalOpen, setNewReturnModalOpen] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<CafePurchaseOrder | null>(null);

  // Draft: Purchase Order
  const [poSupplier, setPoSupplier] = useState('');
  const [poOrderDate, setPoOrderDate] = useState(getTodayString());
  const [poExpectedDelivery, setPoExpectedDelivery] = useState('');
  const [poNotes, setPoNotes] = useState('');
  const [poItems, setPoItems] = useState<CafePurchaseOrderItem[]>([
    { name: '', unit: 'kg', qty: 1, rate: 0, tax: 5, discount: 0, amount: 0 },
  ]);

  // Draft: Supplier
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supCategory, setSupCategory] = useState('Coffee Beans');
  const [supGstin, setSupGstin] = useState('');
  const [supAddress, setSupAddress] = useState('');
  const [supStatus, setSupStatus] = useState<'Active' | 'Inactive'>('Active');

  // Draft: Supplier Invoice
  const [invNumber, setInvNumber] = useState('');
  const [invSupplier, setInvSupplier] = useState('');
  const [invDate, setInvDate] = useState(getTodayString());
  const [invDueDate, setInvDueDate] = useState('');
  const [invTotalAmount, setInvTotalAmount] = useState('');
  const [invPaidAmount, setInvPaidAmount] = useState('');

  // Draft: Purchase Return
  const [retSupplier, setRetSupplier] = useState('');
  const [retDate, setRetDate] = useState(getTodayString());
  const [retReason, setRetReason] = useState(RETURN_REASONS[0]);
  const [retItemName, setRetItemName] = useState('');
  const [retQty, setRetQty] = useState('1');
  const [retUnit, setRetUnit] = useState('kg');
  const [retRate, setRetRate] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [sList, oList, iList, retList] = await Promise.all([
        purchaseService.getSuppliers(businessId).catch(() => []),
        purchaseService.getPurchaseOrders(businessId).catch(() => []),
        purchaseService.getSupplierInvoices(businessId).catch(() => []),
        purchaseService.getPurchaseReturns(businessId).catch(() => []),
      ]);
      setSuppliers(sList || []);
      setOrders(oList || []);
      setInvoices(iList || []);
      setReturns(retList || []);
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
    const totalSpend = orders.reduce((sum, o) => {
      const isCancelled = o.status?.toLowerCase() === 'cancelled';
      return sum + (isCancelled ? 0 : Number(o.totalAmount || 0));
    }, 0);

    const pendingOrdersCount = orders.filter((o) => o.status?.toLowerCase() === 'pending').length;
    const receivedOrdersCount = orders.filter((o) =>
      ['received', 'completed', 'approved'].includes(o.status?.toLowerCase())
    ).length;
    const activeSuppliersCount = suppliers.filter((s) => s.status?.toLowerCase() !== 'inactive').length;
    const outstandingInvoicesAmount = invoices.reduce((sum, inv) => {
      const bal = (inv.totalAmount || 0) - (inv.paidAmount || 0);
      return sum + Math.max(0, bal);
    }, 0);
    const totalReturnsAmount = returns.reduce((sum, r) => sum + (r.totalAmount || 0), 0);

    return {
      totalSpend,
      pendingOrdersCount,
      receivedOrdersCount,
      activeSuppliersCount,
      suppliersCount: suppliers.length,
      outstandingInvoicesAmount,
      totalReturnsAmount,
    };
  }, [orders, suppliers, invoices, returns]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchStatus =
        orderStatusFilter === 'ALL' || o.status?.toUpperCase() === orderStatusFilter.toUpperCase();
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        o.poNumber.toLowerCase().includes(q) ||
        o.supplier.toLowerCase().includes(q) ||
        (o.status && o.status.toLowerCase().includes(q));
      return matchStatus && matchSearch;
    });
  }, [orders, orderStatusFilter, searchQuery]);

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.category && s.category.toLowerCase().includes(q)) ||
        (s.contact && s.contact.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q)) ||
        (s.gstin && s.gstin.toLowerCase().includes(q))
      );
    });
  }, [suppliers, searchQuery]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter((i) => {
      if (!q) return true;
      return (
        i.invoiceNumber.toLowerCase().includes(q) ||
        i.supplier.toLowerCase().includes(q) ||
        (i.status && i.status.toLowerCase().includes(q))
      );
    });
  }, [invoices, searchQuery]);

  // Filtered Returns
  const filteredReturns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return returns.filter((r) => {
      if (!q) return true;
      return (
        r.supplier.toLowerCase().includes(q) ||
        (r.returnNumber && r.returnNumber.toLowerCase().includes(q)) ||
        r.reason.toLowerCase().includes(q)
      );
    });
  }, [returns, searchQuery]);

  // Item-wise Purchase History Rows
  const historyRows = useMemo(() => {
    const dateFilteredOrders = orders.filter((o) => {
      const d = String(o.orderDate || '').slice(0, 10);
      if (historyFromDate && d < historyFromDate) return false;
      if (historyToDate && d > historyToDate) return false;
      return true;
    });

    const rows = dateFilteredOrders.flatMap((order) => {
      const items = Array.isArray(order.items) ? order.items : [];
      return items.map((item, idx) => ({
        id: `${order.id}_${idx}`,
        orderId: order.id,
        poNumber: order.poNumber,
        supplier: order.supplier,
        orderDate: order.orderDate,
        status: order.status,
        item,
      }));
    });

    const q = historySearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.item.name.toLowerCase().includes(q) ||
        r.supplier.toLowerCase().includes(q) ||
        r.poNumber.toLowerCase().includes(q)
    );
  }, [orders, historyFromDate, historyToDate, historySearch]);

  // History Totals
  const historySummary = useMemo(() => {
    const totalItems = historyRows.length;
    const totalSpend = historyRows.reduce((sum, r) => sum + (r.item.amount || 0), 0);
    return { totalItems, totalSpend };
  }, [historyRows]);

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
      return acc + subtotal * ((Number(it.tax) || 0) / 100);
    }, 0);
    return { totalAmount: Math.round(totalAmount), taxAmount: Math.round(taxAmount) };
  }, [poItems]);

  // Create Purchase Order Submit
  const handleCreatePo = async () => {
    if (!poSupplier.trim()) {
      Alert.alert('Required Field', 'Please select or enter a supplier.');
      return;
    }
    const validItems = poItems.filter((it) => it.name.trim().length > 0);
    if (validItems.length === 0) {
      Alert.alert('Empty Order', 'Please add at least one line item with a name.');
      return;
    }

    const nextPoNum = `PO-${new Date().getFullYear()}-${String(orders.length + 1).padStart(3, '0')}`;
    const newPo: Partial<CafePurchaseOrder> = {
      businessId,
      poNumber: nextPoNum,
      supplier: poSupplier.trim(),
      orderDate: poOrderDate || getTodayString(),
      expectedDelivery: poExpectedDelivery.trim() || undefined,
      status: 'Pending',
      totalAmount: poTotals.totalAmount,
      taxAmount: poTotals.taxAmount,
      discountAmount: 0,
      notes: poNotes.trim() || undefined,
      items: validItems,
    };

    try {
      setLoading(true);
      await purchaseService.savePurchaseOrder(newPo);
      setNewPoModalOpen(false);
      setPoSupplier('');
      setPoOrderDate(getTodayString());
      setPoNotes('');
      setPoExpectedDelivery('');
      setPoItems([{ name: '', unit: 'kg', qty: 1, rate: 0, tax: 5, discount: 0, amount: 0 }]);
      Alert.alert('Success', `Purchase Order ${nextPoNum} generated successfully.`);
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create purchase order.');
    } finally {
      setLoading(false);
    }
  };

  // Create / Edit Supplier Submit
  const handleSaveSupplier = async () => {
    if (!supName.trim()) {
      Alert.alert('Required Field', 'Supplier Name is required.');
      return;
    }

    try {
      setLoading(true);
      const payload: Partial<CafeSupplier> = {
        businessId,
        id: editingSupplier ? editingSupplier.id : undefined,
        name: supName.trim(),
        contact: supContact.trim() || undefined,
        phone: supPhone.trim() || undefined,
        email: supEmail.trim() || undefined,
        category: supCategory,
        gstin: supGstin.trim() || undefined,
        address: supAddress.trim() || undefined,
        status: supStatus,
      };

      await purchaseService.saveSupplier(payload);
      setNewSupplierModalOpen(false);
      setEditingSupplier(null);
      setSupName('');
      setSupContact('');
      setSupPhone('');
      setSupEmail('');
      setSupGstin('');
      setSupAddress('');
      setSupStatus('Active');
      Alert.alert('Success', `Supplier ${payload.name} saved successfully.`);
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to save supplier.');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEditSupplier = (sup: CafeSupplier) => {
    setEditingSupplier(sup);
    setSupName(sup.name);
    setSupContact(sup.contact || '');
    setSupPhone(sup.phone || '');
    setSupEmail(sup.email || '');
    setSupCategory(sup.category || 'Coffee Beans');
    setSupGstin(sup.gstin || '');
    setSupAddress(sup.address || '');
    setSupStatus((sup.status as 'Active' | 'Inactive') || 'Active');
    setNewSupplierModalOpen(true);
  };

  const handleDeleteSupplier = (sup: CafeSupplier) => {
    Alert.alert(
      'Delete Supplier',
      `Are you sure you want to remove ${sup.name}? This will not delete past orders.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await purchaseService.deleteSupplier(sup.id);
              Alert.alert('Deleted', `${sup.name} removed.`);
              loadData();
            } catch (e: any) {
              Alert.alert('Delete Failed', e.message || 'Could not delete supplier.');
            }
          },
        },
      ]
    );
  };

  // Status Change (Approve PO, Mark Received, Cancel PO)
  const handleUpdateStatus = async (orderId: number, status: string) => {
    try {
      await purchaseService.updateOrderStatus(orderId, status);
      loadData();
      if (viewingOrder && viewingOrder.id === orderId) {
        setViewingOrder((prev) => (prev ? { ...prev, status } : null));
      }
      Alert.alert('Order Updated', `Order marked as ${status}.`);
    } catch {
      Alert.alert('Error', 'Failed to update order status.');
    }
  };

  // Delete Purchase Order
  const handleDeleteOrder = (order: CafePurchaseOrder) => {
    Alert.alert(
      'Delete Order',
      `Are you sure you want to delete ${order.poNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await purchaseService.deletePurchaseOrder(order.id);
              Alert.alert('Deleted', `Order ${order.poNumber} removed.`);
              loadData();
            } catch (e: any) {
              Alert.alert('Delete Failed', e.message || 'Could not delete purchase order.');
            }
          },
        },
      ]
    );
  };

  // Share PO via WhatsApp / Native Share
  const handleSharePo = async (order: CafePurchaseOrder) => {
    const matchingSupplier = suppliers.find(
      (s) => s.name.toLowerCase() === order.supplier.toLowerCase()
    );

    const itemsText = (order.items || [])
      .map(
        (it, idx) =>
          `${idx + 1}. *${it.name}* - ${it.qty} ${it.unit} @ ₹${it.rate}/unit (Tax: ${it.tax}%)`
      )
      .join('\n');

    const message = `📋 *PURCHASE ORDER: #${order.poNumber}*
*From:* Ajalkar Boutique Café
*Supplier:* ${order.supplier}
*Order Date:* ${order.orderDate}
*Expected Delivery:* ${order.expectedDelivery || 'Immediate'}

*ORDER ITEMS:*
${itemsText}

*Estimated Total:* ₹${Math.round(order.totalAmount).toLocaleString()}
${order.notes ? `*Notes:* ${order.notes}\n` : ''}
_Please review and confirm dispatch schedule._`;

    if (matchingSupplier?.phone) {
      const cleanPhone = matchingSupplier.phone.replace(/[^0-9]/g, '');
      const waUrl = `whatsapp://send?phone=${cleanPhone.length === 10 ? '91' + cleanPhone : cleanPhone}&text=${encodeURIComponent(message)}`;
      const canOpen = await Linking.canOpenURL(waUrl).catch(() => false);
      if (canOpen) {
        Linking.openURL(waUrl);
        return;
      }
    }

    try {
      await Share.share({ message, title: `Purchase Order ${order.poNumber}` });
    } catch {
      // Ignored
    }
  };

  // Record Supplier Invoice Submit
  const handleSaveInvoice = async () => {
    if (!invNumber.trim() || !invSupplier.trim()) {
      Alert.alert('Required Fields', 'Invoice Number and Supplier are required.');
      return;
    }
    const tot = parseFloat(invTotalAmount);
    if (isNaN(tot) || tot <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid invoice total amount.');
      return;
    }
    const paid = parseFloat(invPaidAmount) || 0;
    const status = paid >= tot ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';

    try {
      setLoading(true);
      await purchaseService.saveSupplierInvoice({
        businessId,
        invoiceNumber: invNumber.trim(),
        supplier: invSupplier.trim(),
        invoiceDate: invDate || getTodayString(),
        dueDate: invDueDate.trim() || undefined,
        totalAmount: tot,
        paidAmount: paid,
        status,
      });
      setNewInvoiceModalOpen(false);
      setInvNumber('');
      setInvSupplier('');
      setInvTotalAmount('');
      setInvPaidAmount('');
      setInvDueDate('');
      Alert.alert('Invoice Saved', `Invoice ${invNumber} recorded.`);
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to record invoice.');
    } finally {
      setLoading(false);
    }
  };

  // Record Purchase Return Submit
  const handleSaveReturn = async () => {
    if (!retSupplier.trim() || !retItemName.trim()) {
      Alert.alert('Required Fields', 'Supplier and Item Name are required.');
      return;
    }
    const qty = parseFloat(retQty) || 1;
    const rate = parseFloat(retRate) || 0;
    const lineTotal = qty * rate;

    const nextRetNum = `PR-${new Date().getFullYear()}-${String(returns.length + 1).padStart(3, '0')}`;

    try {
      setLoading(true);
      await purchaseService.savePurchaseReturn({
        businessId,
        returnNumber: nextRetNum,
        supplier: retSupplier.trim(),
        returnDate: retDate || getTodayString(),
        reason: retReason,
        totalAmount: lineTotal,
        status: 'Processed',
        items: [
          {
            name: retItemName.trim(),
            qty,
            unit: retUnit,
            rate,
            amount: lineTotal,
            reason: retReason,
          },
        ],
      });
      setNewReturnModalOpen(false);
      setRetSupplier('');
      setRetItemName('');
      setRetQty('1');
      setRetRate('');
      Alert.alert('Return Recorded', `Debit Note / Return ${nextRetNum} recorded.`);
      loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to record return.');
    } finally {
      setLoading(false);
    }
  };

  const TABS_CONFIG: { key: PurchaseTab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
    { key: 'OVERVIEW', label: 'Overview', icon: 'pie-chart' },
    { key: 'ORDERS', label: 'Orders', icon: 'clipboard' },
    { key: 'HISTORY', label: 'History', icon: 'clock' },
    { key: 'INVOICES', label: 'Invoices', icon: 'file-text' },
    { key: 'RETURNS', label: 'Returns', icon: 'rotate-ccw' },
    { key: 'SUPPLIERS', label: 'Suppliers', icon: 'users' },
  ];

  return (
    <View style={styles.container}>
      <CafeHeader
        title="Procurement & Purchases"
        subtitle={`Total Spend: ₹${Math.round(summary.totalSpend).toLocaleString()} • ${summary.activeSuppliersCount} Suppliers`}
        rightAction={
          <View style={styles.headerBtnRow}>
            {activeTab === 'SUPPLIERS' ? (
              <TouchableOpacity
                onPress={() => {
                  setEditingSupplier(null);
                  setSupName('');
                  setSupContact('');
                  setSupPhone('');
                  setSupEmail('');
                  setSupGstin('');
                  setSupAddress('');
                  setSupStatus('Active');
                  setNewSupplierModalOpen(true);
                }}
                style={styles.headerActionBtn}
              >
                <Feather name="user-plus" size={14} color={COLORS.primary} />
                <Text style={styles.headerActionText}>Supplier</Text>
              </TouchableOpacity>
            ) : activeTab === 'INVOICES' ? (
              <TouchableOpacity
                onPress={() => setNewInvoiceModalOpen(true)}
                style={styles.headerActionBtn}
              >
                <Feather name="plus-circle" size={14} color={COLORS.primary} />
                <Text style={styles.headerActionText}>Invoice</Text>
              </TouchableOpacity>
            ) : activeTab === 'RETURNS' ? (
              <TouchableOpacity
                onPress={() => setNewReturnModalOpen(true)}
                style={styles.headerActionBtn}
              >
                <Feather name="plus-circle" size={14} color={COLORS.primary} />
                <Text style={styles.headerActionText}>Return</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => setNewPoModalOpen(true)}
                style={styles.headerActionBtn}
              >
                <Feather name="plus-circle" size={14} color={COLORS.primary} />
                <Text style={styles.headerActionText}>New PO</Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      <GsapScreenWrapper duration={0.35} slideDistance={10} style={{ flex: 1 }}>
        {/* 1. Horizontal Scrollable Tab Bar */}
        <View style={styles.tabBarWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabScrollContent}
          >
            {TABS_CONFIG.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <GsapPressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.tabBtn, active && styles.tabBtnActive]}
                >
                  <Feather
                    name={tab.icon}
                    size={13}
                    color={active ? '#FFFFFF' : COLORS.textSecondary}
                    style={{ marginRight: 5 }}
                  />
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>
                    {tab.label}
                  </Text>
                </GsapPressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 2. Top Filter / Search Bar (for tabs other than OVERVIEW & HISTORY) */}
        {activeTab !== 'OVERVIEW' && activeTab !== 'HISTORY' && (
          <View style={styles.filterControlPanel}>
            <View style={[styles.searchBar, SHADOWS.card]}>
              <Feather
                name="search"
                size={15}
                color={COLORS.textPlaceholder}
                style={{ marginRight: 8 }}
              />
              <TextInput
                style={styles.searchInput}
                placeholder={
                  activeTab === 'ORDERS'
                    ? 'Search PO #, supplier...'
                    : activeTab === 'SUPPLIERS'
                    ? 'Search supplier name, phone, GSTIN...'
                    : activeTab === 'INVOICES'
                    ? 'Search invoice #, vendor...'
                    : 'Search returns...'
                }
                placeholderTextColor={COLORS.textPlaceholder}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Feather name="x" size={15} color={COLORS.textPlaceholder} />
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
                {['ALL', 'PENDING', 'APPROVED', 'RECEIVED', 'CANCELLED'].map((st) => {
                  const active = orderStatusFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      onPress={() => setOrderStatusFilter(st)}
                      style={[styles.statusPill, active && styles.statusPillActive]}
                    >
                      <Text style={[styles.statusPillText, active && styles.statusPillTextActive]}>
                        {st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        )}

        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading procurement data...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scrollList}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={COLORS.primary}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {/* =========================================================================
                TAB 1: OVERVIEW DASHBOARD
            ========================================================================= */}
            {activeTab === 'OVERVIEW' && (
              <View style={styles.overviewContainer}>
                {/* 4 KPI Stat Cards Grid (Clean 2x2) */}
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <View style={styles.kpiHeader}>
                      <Text style={styles.kpiLabel}>Total Spend</Text>
                      <Feather name="shopping-bag" size={13} color={COLORS.primary} />
                    </View>
                    <Text style={styles.kpiValue}>
                      ₹{Math.round(summary.totalSpend).toLocaleString()}
                    </Text>
                    <Text style={styles.kpiSub}>{orders.length} orders recorded</Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <View style={styles.kpiHeader}>
                      <Text style={styles.kpiLabel}>Pending Orders</Text>
                      <Feather name="clock" size={13} color="#D97706" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#D97706' }]}>
                      {summary.pendingOrdersCount}
                    </Text>
                    <Text style={styles.kpiSub}>Awaiting delivery</Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <View style={styles.kpiHeader}>
                      <Text style={styles.kpiLabel}>Active Suppliers</Text>
                      <Feather name="users" size={13} color="#2563EB" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#2563EB' }]}>
                      {summary.activeSuppliersCount}
                    </Text>
                    <Text style={styles.kpiSub}>{suppliers.length} total registered</Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.card]}>
                    <View style={styles.kpiHeader}>
                      <Text style={styles.kpiLabel}>Payables (Due)</Text>
                      <Feather name="file-text" size={13} color="#DC2626" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#DC2626' }]}>
                      ₹{Math.round(summary.outstandingInvoicesAmount).toLocaleString()}
                    </Text>
                    <Text style={styles.kpiSub}>
                      {invoices.filter((i) => i.status !== 'Paid').length} unpaid bills
                    </Text>
                  </View>
                </View>

                {/* Quick Action Buttons Grid */}
                <Text style={styles.sectionTitle}>Procurement Quick Actions</Text>
                <View style={styles.quickActionGrid}>
                  <TouchableOpacity
                    style={[styles.quickActionCard, SHADOWS.card]}
                    onPress={() => setNewPoModalOpen(true)}
                  >
                    <View style={[styles.actionIconWrap, { backgroundColor: '#FEF3C7' }]}>
                      <Feather name="plus-circle" size={18} color="#D97706" />
                    </View>
                    <Text style={styles.actionCardTitle}>Create PO</Text>
                    <Text style={styles.actionCardSub}>New purchase order</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.quickActionCard, SHADOWS.card]}
                    onPress={() => {
                      setEditingSupplier(null);
                      setNewSupplierModalOpen(true);
                    }}
                  >
                    <View style={[styles.actionIconWrap, { backgroundColor: '#DBEAFE' }]}>
                      <Feather name="user-plus" size={18} color="#2563EB" />
                    </View>
                    <Text style={styles.actionCardTitle}>Add Supplier</Text>
                    <Text style={styles.actionCardSub}>Register vendor</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.quickActionCard, SHADOWS.card]}
                    onPress={() => setNewInvoiceModalOpen(true)}
                  >
                    <View style={[styles.actionIconWrap, { backgroundColor: '#DCFCE7' }]}>
                      <Feather name="file-text" size={18} color="#16A34A" />
                    </View>
                    <Text style={styles.actionCardTitle}>Record Bill</Text>
                    <Text style={styles.actionCardSub}>Supplier invoice</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.quickActionCard, SHADOWS.card]}
                    onPress={() => setNewReturnModalOpen(true)}
                  >
                    <View style={[styles.actionIconWrap, { backgroundColor: '#FEE2E2' }]}>
                      <Feather name="rotate-ccw" size={18} color="#DC2626" />
                    </View>
                    <Text style={styles.actionCardTitle}>Debit Note</Text>
                    <Text style={styles.actionCardSub}>Purchase return</Text>
                  </TouchableOpacity>
                </View>

                {/* Quick Suppliers Directory (Direct Call / WhatsApp / Create PO) */}
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Active Suppliers Quick Contact</Text>
                  <TouchableOpacity onPress={() => setActiveTab('SUPPLIERS')}>
                    <Text style={styles.sectionLink}>View All ({suppliers.length})</Text>
                  </TouchableOpacity>
                </View>

                {suppliers.slice(0, 4).map((sup) => (
                  <View key={sup.id} style={[styles.quickSupplierCard, SHADOWS.card]}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.quickSupplierName}>{sup.name}</Text>
                      <Text style={styles.quickSupplierCategory}>
                        {sup.category || 'General Provisions'} • {sup.contact || 'Main Contact'}
                      </Text>
                    </View>
                    <View style={styles.quickSupplierActions}>
                      {sup.phone ? (
                        <>
                          <TouchableOpacity
                            style={styles.supCallBtn}
                            onPress={() => Linking.openURL(`tel:${sup.phone}`)}
                          >
                            <Feather name="phone" size={14} color={COLORS.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.supWaBtn}
                            onPress={() => Linking.openURL(`whatsapp://send?phone=${sup.phone}`)}
                          >
                            <Feather name="message-circle" size={14} color="#16A34A" />
                          </TouchableOpacity>
                        </>
                      ) : null}
                      <TouchableOpacity
                        style={styles.btnSmallCreatePo}
                        onPress={() => {
                          setPoSupplier(sup.name);
                          setNewPoModalOpen(true);
                        }}
                      >
                        <Text style={styles.btnSmallCreatePoText}>+ PO</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                {/* Recent Purchase Orders with Quick Action */}
                <View style={[styles.sectionHeaderRow, { marginTop: 16 }]}>
                  <Text style={styles.sectionTitle}>Recent Purchase Orders</Text>
                  <TouchableOpacity onPress={() => setActiveTab('ORDERS')}>
                    <Text style={styles.sectionLink}>View All ({orders.length})</Text>
                  </TouchableOpacity>
                </View>

                {orders.slice(0, 4).map((order) => {
                  const isPending = order.status?.toLowerCase() === 'pending';
                  const isReceived = order.status?.toLowerCase() === 'received';
                  return (
                    <View key={order.id} style={[styles.recentOrderRow, SHADOWS.card]}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.recentPoNum}>{order.poNumber}</Text>
                        <Text style={styles.recentSupplier}>
                          {order.supplier} • {order.orderDate}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', marginRight: 10 }}>
                        <Text style={styles.recentAmount}>
                          ₹{Math.round(order.totalAmount).toLocaleString()}
                        </Text>
                        <Text
                          style={[
                            styles.recentStatus,
                            isPending && { color: '#D97706' },
                            isReceived && { color: '#16A34A' },
                          ]}
                        >
                          {order.status}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.iconBtn}
                        onPress={() => setViewingOrder(order)}
                      >
                        <Feather name="eye" size={14} color={COLORS.primary} />
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            )}

            {/* =========================================================================
                TAB 2: ORDERS (PURCHASE ORDERS LIST)
            ========================================================================= */}
            {activeTab === 'ORDERS' && (
              <View style={styles.listContainer}>
                {filteredOrders.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="clipboard" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Purchase Orders Found</Text>
                    <Text style={styles.emptySubtitle}>
                      Create a PO to procure beans, milk, dairy, or bakery ingredients.
                    </Text>
                    <TouchableOpacity
                      onPress={() => setNewPoModalOpen(true)}
                      style={styles.emptyBtn}
                    >
                      <Text style={styles.emptyBtnText}>+ Create Purchase Order</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  filteredOrders.map((order) => {
                    const statusLower = order.status?.toLowerCase() || '';
                    const isPending = statusLower === 'pending';
                    const isApproved = statusLower === 'approved';
                    const isReceived = statusLower === 'received';
                    const hasItems = order.items && order.items.length > 0;

                    return (
                      <View key={order.id} style={[styles.cardItem, SHADOWS.card]}>
                        {/* Header: PO Number & Supplier */}
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={styles.poNumber}>{order.poNumber}</Text>
                            <Text style={styles.supplierName} numberOfLines={1}>
                              {order.supplier}
                            </Text>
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
                            <Feather
                              name="calendar"
                              size={12}
                              color={COLORS.textSecondary}
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.metaText}>Ordered: {order.orderDate}</Text>
                          </View>
                          {order.expectedDelivery ? (
                            <View style={styles.dateMetaItem}>
                              <Feather
                                name="truck"
                                size={12}
                                color={COLORS.textSecondary}
                                style={{ marginRight: 4 }}
                              />
                              <Text style={styles.metaText}>Exp: {order.expectedDelivery}</Text>
                            </View>
                          ) : null}
                        </View>

                        {/* Line Items Preview */}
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
                            <Text style={styles.totalVal}>
                              ₹{Math.round(order.totalAmount).toLocaleString()}
                            </Text>
                          </View>

                          <View style={styles.actionBtnRow}>
                            <TouchableOpacity
                              onPress={() => setViewingOrder(order)}
                              style={styles.iconBtn}
                              activeOpacity={0.7}
                            >
                              <Feather name="eye" size={14} color={COLORS.primary} />
                            </TouchableOpacity>

                            <TouchableOpacity
                              onPress={() => handleSharePo(order)}
                              style={styles.iconBtn}
                              activeOpacity={0.7}
                            >
                              <Feather name="share-2" size={14} color={COLORS.primary} />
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

                            {(isPending || isApproved) && (
                              <TouchableOpacity
                                onPress={() => handleUpdateStatus(order.id, 'Received')}
                                style={styles.receiveBtn}
                                activeOpacity={0.8}
                              >
                                <Feather
                                  name="check"
                                  size={13}
                                  color="#FFFFFF"
                                  style={{ marginRight: 4 }}
                                />
                                <Text style={styles.receiveBtnText}>Received</Text>
                              </TouchableOpacity>
                            )}

                            {isReceived && (
                              <View style={styles.receivedBadgeDone}>
                                <Feather
                                  name="check"
                                  size={12}
                                  color="#16A34A"
                                  style={{ marginRight: 3 }}
                                />
                                <Text style={styles.receivedBadgeDoneText}>Stocked</Text>
                              </View>
                            )}

                            <TouchableOpacity
                              onPress={() => handleDeleteOrder(order)}
                              style={styles.iconDeleteBtn}
                              activeOpacity={0.7}
                            >
                              <Feather name="trash-2" size={13} color="#DC2626" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* =========================================================================
                TAB 3: HISTORY (ITEM-WISE PURCHASE LEDGER)
            ========================================================================= */}
            {activeTab === 'HISTORY' && (
              <View style={styles.historyContainer}>
                {/* Date & Item Search Filters */}
                <View style={[styles.historyFilterBox, SHADOWS.card]}>
                  <Text style={styles.historyFilterTitle}>Filter Purchase History</Text>
                  <View style={styles.dateFilterRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.dateFilterLabel}>From Date</Text>
                      <TextInput
                        style={styles.dateFilterInput}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={COLORS.textPlaceholder}
                        value={historyFromDate}
                        onChangeText={setHistoryFromDate}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.dateFilterLabel}>To Date</Text>
                      <TextInput
                        style={styles.dateFilterInput}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={COLORS.textPlaceholder}
                        value={historyToDate}
                        onChangeText={setHistoryToDate}
                      />
                    </View>
                  </View>

                  <View style={[styles.searchBar, { marginTop: 8 }]}>
                    <Feather
                      name="search"
                      size={14}
                      color={COLORS.textPlaceholder}
                      style={{ marginRight: 6 }}
                    />
                    <TextInput
                      style={styles.searchInput}
                      placeholder="Search item name, supplier, PO..."
                      placeholderTextColor={COLORS.textPlaceholder}
                      value={historySearch}
                      onChangeText={setHistorySearch}
                    />
                    {historySearch ? (
                      <TouchableOpacity onPress={() => setHistorySearch('')}>
                        <Feather name="x" size={14} color={COLORS.textPlaceholder} />
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  {/* Quick Summary Strip */}
                  <View style={styles.historySummaryStrip}>
                    <Text style={styles.historySummaryText}>
                      Purchased Items: <Text style={{ fontWeight: '800' }}>{historySummary.totalItems}</Text>
                    </Text>
                    <Text style={styles.historySummaryText}>
                      Filtered Spend: <Text style={{ fontWeight: '800', color: COLORS.primary }}>₹{Math.round(historySummary.totalSpend).toLocaleString()}</Text>
                    </Text>
                  </View>
                </View>

                {historyRows.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="calendar" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Purchase History Found</Text>
                    <Text style={styles.emptySubtitle}>
                      Try adjusting the date range or search keyword.
                    </Text>
                  </View>
                ) : (
                  historyRows.map((row) => (
                    <View key={row.id} style={[styles.historyRowCard, SHADOWS.card]}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.historyItemName}>{row.item.name}</Text>
                        <Text style={styles.historyItemMeta}>
                          {row.supplier} • PO #{row.poNumber} • {row.orderDate}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={styles.historyItemAmt}>
                          ₹{Math.round(row.item.amount)}
                        </Text>
                        <Text style={styles.historyItemQtyRate}>
                          {row.item.qty} {row.item.unit} @ ₹{row.item.rate}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* =========================================================================
                TAB 4: INVOICES (SUPPLIER BILLS & PAYABLES)
            ========================================================================= */}
            {activeTab === 'INVOICES' && (
              <View style={styles.listContainer}>
                {filteredInvoices.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="file-text" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Supplier Invoices Recorded</Text>
                    <Text style={styles.emptySubtitle}>
                      Record vendor bills and manage accounts payable here.
                    </Text>
                    <TouchableOpacity
                      onPress={() => setNewInvoiceModalOpen(true)}
                      style={styles.emptyBtn}
                    >
                      <Text style={styles.emptyBtnText}>+ Record Invoice</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  filteredInvoices.map((inv) => {
                    const balanceDue = Math.max(0, (inv.totalAmount || 0) - (inv.paidAmount || 0));
                    const isPaid = inv.status === 'Paid' || balanceDue === 0;

                    return (
                      <View key={inv.id} style={[styles.cardItem, SHADOWS.card]}>
                        <View style={styles.cardHeader}>
                          <View style={{ flex: 1, paddingRight: 8 }}>
                            <Text style={styles.poNumber}>{inv.invoiceNumber}</Text>
                            <Text style={styles.supplierName} numberOfLines={1}>
                              {inv.supplier}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.statusBadge,
                              isPaid ? styles.badgeReceived : styles.badgePending,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusBadgeText,
                                isPaid ? styles.textReceived : styles.textPending,
                              ]}
                            >
                              {isPaid ? 'PAID' : inv.status || 'UNPAID'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.dateMetaRow}>
                          <View style={styles.dateMetaItem}>
                            <Feather
                              name="calendar"
                              size={12}
                              color={COLORS.textSecondary}
                              style={{ marginRight: 4 }}
                            />
                            <Text style={styles.metaText}>Date: {inv.invoiceDate}</Text>
                          </View>
                          {inv.dueDate ? (
                            <View style={styles.dateMetaItem}>
                              <Feather
                                name="clock"
                                size={12}
                                color="#D97706"
                                style={{ marginRight: 4 }}
                              />
                              <Text style={[styles.metaText, { color: '#D97706' }]}>
                                Due: {inv.dueDate}
                              </Text>
                            </View>
                          ) : null}
                        </View>

                        <View style={styles.cardFooter}>
                          <View>
                            <Text style={styles.totalLabel}>
                              Invoice: ₹{Math.round(inv.totalAmount).toLocaleString()}
                            </Text>
                            <Text
                              style={[
                                styles.totalVal,
                                { color: isPaid ? '#16A34A' : '#DC2626' },
                              ]}
                            >
                              Due: ₹{Math.round(balanceDue).toLocaleString()}
                            </Text>
                          </View>

                          {!isPaid && (
                            <TouchableOpacity
                              onPress={async () => {
                                try {
                                  await purchaseService.saveSupplierInvoice({
                                    ...inv,
                                    paidAmount: inv.totalAmount,
                                    status: 'Paid',
                                  });
                                  Alert.alert('Payment Recorded', `Invoice ${inv.invoiceNumber} marked as Paid.`);
                                  loadData();
                                } catch (e: any) {
                                  Alert.alert('Error', e.message || 'Could not update payment.');
                                }
                              }}
                              style={styles.approveBtn}
                              activeOpacity={0.8}
                            >
                              <Text style={styles.approveBtnText}>Mark Paid</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* =========================================================================
                TAB 5: RETURNS (PURCHASE RETURNS / DEBIT NOTES)
            ========================================================================= */}
            {activeTab === 'RETURNS' && (
              <View style={styles.listContainer}>
                {filteredReturns.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="rotate-ccw" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Purchase Returns Recorded</Text>
                    <Text style={styles.emptySubtitle}>
                      Record returns for damaged goods, expired items, or supplier debit notes.
                    </Text>
                    <TouchableOpacity
                      onPress={() => setNewReturnModalOpen(true)}
                      style={styles.emptyBtn}
                    >
                      <Text style={styles.emptyBtnText}>+ Create Return</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  filteredReturns.map((ret) => (
                    <View key={ret.id} style={[styles.cardItem, SHADOWS.card]}>
                      <View style={styles.cardHeader}>
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <Text style={[styles.poNumber, { color: '#DC2626' }]}>
                            {ret.returnNumber || `PR-${ret.id}`}
                          </Text>
                          <Text style={styles.supplierName} numberOfLines={1}>
                            {ret.supplier}
                          </Text>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: '#FEE2E2' }]}>
                          <Text style={[styles.statusBadgeText, { color: '#DC2626' }]}>
                            Return
                          </Text>
                        </View>
                      </View>

                      <View style={styles.dateMetaRow}>
                        <View style={styles.dateMetaItem}>
                          <Feather
                            name="calendar"
                            size={12}
                            color={COLORS.textSecondary}
                            style={{ marginRight: 4 }}
                          />
                          <Text style={styles.metaText}>Date: {ret.returnDate}</Text>
                        </View>
                      </View>

                      <View style={styles.itemsPreview}>
                        <Text style={[styles.itemPreviewLine, { color: '#DC2626', fontWeight: '700' }]}>
                          Reason: {ret.reason}
                        </Text>
                        {(ret.items || []).map((it, idx) => (
                          <Text key={idx} style={styles.itemPreviewLine}>
                            • {it.name} ({it.qty} {it.unit} @ ₹{it.rate})
                          </Text>
                        ))}
                      </View>

                      <View style={styles.cardFooter}>
                        <View>
                          <Text style={styles.totalLabel}>Debit Note Value</Text>
                          <Text style={[styles.totalVal, { color: '#DC2626' }]}>
                            ₹{Math.round(ret.totalAmount).toLocaleString()}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* =========================================================================
                TAB 6: SUPPLIERS (VENDOR DIRECTORY)
            ========================================================================= */}
            {activeTab === 'SUPPLIERS' && (
              <View style={styles.listContainer}>
                {filteredSuppliers.length === 0 ? (
                  <View style={styles.emptyCard}>
                    <Feather name="users" size={36} color={COLORS.textPlaceholder} />
                    <Text style={styles.emptyTitle}>No Suppliers Registered</Text>
                    <Text style={styles.emptySubtitle}>
                      Add your coffee bean roasters, dairy vendors, and bakery suppliers.
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        setEditingSupplier(null);
                        setNewSupplierModalOpen(true);
                      }}
                      style={styles.emptyBtn}
                    >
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
                            <Text style={styles.supCategoryText}>
                              {sup.category || 'General Provisions'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.supActionRow}>
                          {sup.phone ? (
                            <>
                              <TouchableOpacity
                                onPress={() => Linking.openURL(`tel:${sup.phone}`)}
                                style={styles.supCallBtn}
                                activeOpacity={0.7}
                              >
                                <Feather name="phone" size={14} color={COLORS.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => Linking.openURL(`whatsapp://send?phone=${sup.phone}`)}
                                style={styles.supWaBtn}
                                activeOpacity={0.7}
                              >
                                <Feather name="message-circle" size={14} color="#16A34A" />
                              </TouchableOpacity>
                            </>
                          ) : null}
                          <TouchableOpacity
                            onPress={() => handleOpenEditSupplier(sup)}
                            style={styles.supEditBtn}
                            activeOpacity={0.7}
                          >
                            <Feather name="edit-2" size={14} color={COLORS.primary} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleDeleteSupplier(sup)}
                            style={styles.supDeleteBtn}
                            activeOpacity={0.7}
                          >
                            <Feather name="trash-2" size={14} color="#DC2626" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      {sup.contact && (
                        <Text style={styles.supContactText}>Contact: {sup.contact}</Text>
                      )}
                      {sup.phone && (
                        <Text style={styles.supMetaText}>Phone: {sup.phone}</Text>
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

      {/* =========================================================================
          MODAL 1: CREATE PURCHASE ORDER
      ========================================================================= */}
      <Modal visible={newPoModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Generate Purchase Order</Text>
              <TouchableOpacity
                onPress={() => setNewPoModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* Supplier Selection */}
              <Text style={styles.inputLabel}>Select or Enter Supplier *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickSupplierScroll}
              >
                {suppliers.map((s) => {
                  const sel = poSupplier === s.name;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      onPress={() => setPoSupplier(s.name)}
                      style={[styles.quickSupPill, sel && styles.quickSupPillActive]}
                    >
                      <Text style={[styles.quickSupText, sel && styles.quickSupTextActive]}>
                        {s.name}
                      </Text>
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

              {/* Order Date & Expected Delivery */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Order Date</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={poOrderDate}
                    onChangeText={setPoOrderDate}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Expected Delivery</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={COLORS.textPlaceholder}
                    value={poExpectedDelivery}
                    onChangeText={setPoExpectedDelivery}
                  />
                </View>
              </View>

              {/* Line Items Section */}
              <View style={styles.lineItemsHeaderRow}>
                <Text style={styles.inputLabel}>Order Line Items</Text>
                <TouchableOpacity onPress={addPoItem} style={styles.addItemBtn}>
                  <Feather name="plus" size={13} color={COLORS.primary} />
                  <Text style={styles.addItemText}>Add Item</Text>
                </TouchableOpacity>
              </View>

              {poItems.map((it, idx) => (
                <View key={idx} style={styles.poItemCard}>
                  <View style={styles.poItemTop}>
                    <TextInput
                      style={[styles.inputField, { flex: 1, marginBottom: 0 }]}
                      placeholder="Item Name (e.g. Arabica Roast)"
                      placeholderTextColor={COLORS.textPlaceholder}
                      value={it.name}
                      onChangeText={(val) => updatePoItem(idx, 'name', val)}
                    />
                    {poItems.length > 1 && (
                      <TouchableOpacity
                        onPress={() => removePoItem(idx)}
                        style={styles.deleteItemBtn}
                      >
                        <Feather name="trash-2" size={15} color="#DC2626" />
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
              <Text style={styles.inputLabel}>Procurement Instructions (Optional)</Text>
              <TextInput
                style={[styles.inputField, { height: 60, textAlignVertical: 'top' }]}
                multiline
                placeholder="Special delivery notes, brand specifications..."
                placeholderTextColor={COLORS.textPlaceholder}
                value={poNotes}
                onChangeText={setPoNotes}
              />

              {/* Live Totals Box */}
              <View style={styles.poTotalsBox}>
                <View style={styles.poTotalRow}>
                  <Text style={styles.poTotalLabel}>Estimated Tax (GST):</Text>
                  <Text style={styles.poTotalVal}>₹{poTotals.taxAmount}</Text>
                </View>
                <View
                  style={[
                    styles.poTotalRow,
                    { borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 6 },
                  ]}
                >
                  <Text style={[styles.poTotalLabel, { fontWeight: '800' }]}>Total PO Value:</Text>
                  <Text style={[styles.poTotalVal, { color: COLORS.primary, fontSize: 17 }]}>
                    ₹{poTotals.totalAmount.toLocaleString()}
                  </Text>
                </View>
              </View>

              <TouchableOpacity onPress={handleCreatePo} style={styles.submitBtn}>
                <Feather name="check" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.submitBtnText}>Create Purchase Order</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 2: ADD / EDIT SUPPLIER
      ========================================================================= */}
      <Modal visible={newSupplierModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingSupplier ? 'Edit Supplier' : 'Register New Supplier'}
              </Text>
              <TouchableOpacity
                onPress={() => setNewSupplierModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Business / Supplier Name *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="e.g. Classic Bean Roasters"
                placeholderTextColor={COLORS.textPlaceholder}
                value={supName}
                onChangeText={setSupName}
              />

              <Text style={styles.inputLabel}>Category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickSupplierScroll}
              >
                {SUPPLIER_CATEGORIES.map((cat) => {
                  const sel = supCategory === cat;
                  return (
                    <TouchableOpacity
                      key={cat}
                      onPress={() => setSupCategory(cat)}
                      style={[styles.quickSupPill, sel && styles.quickSupPillActive]}
                    >
                      <Text style={[styles.quickSupText, sel && styles.quickSupTextActive]}>
                        {cat}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.inputLabel}>Contact Person</Text>
              <TextInput
                style={styles.inputField}
                placeholder="Sales Rep / Manager Name"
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

              <Text style={styles.inputLabel}>GSTIN (GST Number)</Text>
              <TextInput
                style={styles.inputField}
                placeholder="27AADCB2230M1ZP"
                placeholderTextColor={COLORS.textPlaceholder}
                value={supGstin}
                onChangeText={setSupGstin}
              />

              <Text style={styles.inputLabel}>Address / Location</Text>
              <TextInput
                style={styles.inputField}
                placeholder="Warehouse or office address..."
                placeholderTextColor={COLORS.textPlaceholder}
                value={supAddress}
                onChangeText={setSupAddress}
              />

              <TouchableOpacity onPress={handleSaveSupplier} style={styles.submitBtn}>
                <Feather name="check" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.submitBtnText}>Save Supplier</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 3: RECORD SUPPLIER INVOICE
      ========================================================================= */}
      <Modal visible={newInvoiceModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Record Supplier Invoice</Text>
              <TouchableOpacity
                onPress={() => setNewInvoiceModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Invoice / Bill Number *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="e.g. INV-2026-904"
                placeholderTextColor={COLORS.textPlaceholder}
                value={invNumber}
                onChangeText={setInvNumber}
              />

              <Text style={styles.inputLabel}>Supplier *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickSupplierScroll}
              >
                {suppliers.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setInvSupplier(s.name)}
                    style={[styles.quickSupPill, invSupplier === s.name && styles.quickSupPillActive]}
                  >
                    <Text
                      style={[
                        styles.quickSupText,
                        invSupplier === s.name && styles.quickSupTextActive,
                      ]}
                    >
                      {s.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TextInput
                style={styles.inputField}
                placeholder="Supplier Name..."
                placeholderTextColor={COLORS.textPlaceholder}
                value={invSupplier}
                onChangeText={setInvSupplier}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Invoice Date</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="YYYY-MM-DD"
                    value={invDate}
                    onChangeText={setInvDate}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Due Date</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="YYYY-MM-DD"
                    value={invDueDate}
                    onChangeText={setInvDueDate}
                  />
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Total Amount (₹) *</Text>
                  <TextInput
                    style={styles.inputField}
                    keyboardType="numeric"
                    placeholder="e.g. 5400"
                    value={invTotalAmount}
                    onChangeText={setInvTotalAmount}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Paid Amount (₹)</Text>
                  <TextInput
                    style={styles.inputField}
                    keyboardType="numeric"
                    placeholder="0 if unpaid"
                    value={invPaidAmount}
                    onChangeText={setInvPaidAmount}
                  />
                </View>
              </View>

              <TouchableOpacity onPress={handleSaveInvoice} style={styles.submitBtn}>
                <Feather name="check" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.submitBtnText}>Save Invoice</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 4: RECORD PURCHASE RETURN (DEBIT NOTE)
      ========================================================================= */}
      <Modal visible={newReturnModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Record Purchase Return</Text>
              <TouchableOpacity
                onPress={() => setNewReturnModalOpen(false)}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Supplier *</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickSupplierScroll}
              >
                {suppliers.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    onPress={() => setRetSupplier(s.name)}
                    style={[styles.quickSupPill, retSupplier === s.name && styles.quickSupPillActive]}
                  >
                    <Text
                      style={[
                        styles.quickSupText,
                        retSupplier === s.name && styles.quickSupTextActive,
                      ]}
                    >
                      {s.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <TextInput
                style={styles.inputField}
                placeholder="Supplier name..."
                value={retSupplier}
                onChangeText={setRetSupplier}
              />

              <Text style={styles.inputLabel}>Reason for Return</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.quickSupplierScroll}
              >
                {RETURN_REASONS.map((rsn) => (
                  <TouchableOpacity
                    key={rsn}
                    onPress={() => setRetReason(rsn)}
                    style={[styles.quickSupPill, retReason === rsn && styles.quickSupPillActive]}
                  >
                    <Text
                      style={[
                        styles.quickSupText,
                        retReason === rsn && styles.quickSupTextActive,
                      ]}
                    >
                      {rsn}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Item Name *</Text>
              <TextInput
                style={styles.inputField}
                placeholder="e.g. Milk Packets 500ml"
                value={retItemName}
                onChangeText={setRetItemName}
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Return Qty</Text>
                  <TextInput
                    style={styles.inputField}
                    keyboardType="numeric"
                    placeholder="1"
                    value={retQty}
                    onChangeText={setRetQty}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Unit</Text>
                  <TextInput
                    style={styles.inputField}
                    placeholder="kg/pack/pcs"
                    value={retUnit}
                    onChangeText={setRetUnit}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Rate (₹)</Text>
                  <TextInput
                    style={styles.inputField}
                    keyboardType="numeric"
                    placeholder="Rate"
                    value={retRate}
                    onChangeText={setRetRate}
                  />
                </View>
              </View>

              <TouchableOpacity onPress={handleSaveReturn} style={styles.submitBtn}>
                <Feather name="check" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.submitBtnText}>Record Debit Note</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* =========================================================================
          MODAL 5: VIEW PO DETAILS
      ========================================================================= */}
      <Modal visible={!!viewingOrder} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{viewingOrder?.poNumber}</Text>
                <Text style={styles.modalSubtitle}>{viewingOrder?.supplier}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setViewingOrder(null)}
                style={styles.modalCloseBtn}
              >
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
                  <Text style={styles.metaStrong}>
                    {viewingOrder?.expectedDelivery || 'Immediate'}
                  </Text>
                </View>
                <View>
                  <Text style={styles.metaSub}>Status</Text>
                  <Text style={[styles.metaStrong, { color: COLORS.primary }]}>
                    {viewingOrder?.status}
                  </Text>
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

                {viewingOrder?.status?.toLowerCase() !== 'received' && (
                  <TouchableOpacity
                    onPress={() => {
                      const ord = viewingOrder;
                      if (ord) handleUpdateStatus(ord.id, 'Received');
                    }}
                    style={styles.modalReceiveGrnBtn}
                  >
                    <Feather name="check" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.modalSharePoText}>Mark Received</Text>
                  </TouchableOpacity>
                )}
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
    gap: 4,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  headerActionText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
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

  /* Tab Bar */
  tabBarWrapper: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  tabScrollContent: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: 6,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  /* Search & Filter Bar */
  filterControlPanel: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    gap: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 38,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textPrimary,
  },
  statusFilterScroll: {
    flexGrow: 0,
  },
  statusFilterContent: {
    gap: 6,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  statusPillActive: {
    backgroundColor: COLORS.primary,
  },
  statusPillText: {
    fontSize: 10,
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
    padding: SPACING.md,
    paddingBottom: 110,
  },

  /* Overview Tab */
  overviewContainer: {
    gap: 12,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  kpiCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  kpiHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  kpiSub: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },

  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
    marginBottom: 4,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionLink: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },

  quickActionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickActionCard: {
    width: '48.5%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  actionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  actionCardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  actionCardSub: {
    fontSize: 9,
    color: COLORS.textSecondary,
    marginTop: 1,
  },

  quickSupplierCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 6,
  },
  quickSupplierName: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  quickSupplierCategory: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  quickSupplierActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnSmallCreatePo: {
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  btnSmallCreatePoText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },

  recentOrderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 6,
  },
  recentPoNum: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  recentSupplier: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  recentAmount: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  recentStatus: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 1,
  },

  /* List Container & Cards */
  listContainer: {
    gap: 8,
  },
  cardItem: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  poNumber: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  supplierName: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  badgePending: { backgroundColor: '#FEF3C7' },
  badgeApproved: { backgroundColor: '#DBEAFE' },
  badgeReceived: { backgroundColor: '#DCFCE7' },
  statusBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.textSecondary,
  },
  textPending: { color: '#D97706' },
  textApproved: { color: '#2563EB' },
  textReceived: { color: '#16A34A' },

  dateMetaRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  dateMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  itemsPreview: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm,
    marginTop: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  itemPreviewLine: {
    fontSize: 10,
    color: COLORS.textPrimary,
    lineHeight: 15,
  },
  moreItemsText: {
    fontSize: 9,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: 2,
  },

  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  totalLabel: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
  },
  totalVal: {
    fontSize: 14,
    fontWeight: '900',
    color: COLORS.primary,
  },
  actionBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    padding: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.subtle,
  },
  iconDeleteBtn: {
    padding: 6,
    borderRadius: RADIUS.sm,
    backgroundColor: '#FEE2E2',
  },
  approveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: '#2563EB',
  },
  approveBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  receiveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    backgroundColor: '#16A34A',
  },
  receiveBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  receivedBadgeDone: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
    backgroundColor: '#DCFCE7',
  },
  receivedBadgeDoneText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#16A34A',
  },

  /* History Tab */
  historyContainer: {
    gap: 8,
  },
  historyFilterBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 6,
  },
  historyFilterTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  dateFilterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  dateFilterLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  dateFilterInput: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 11,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
  },
  historySummaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  historySummaryText: {
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  historyRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 4,
  },
  historyItemName: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  historyItemMeta: {
    fontSize: 9,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  historyItemAmt: {
    fontSize: 12,
    fontWeight: '900',
    color: COLORS.primary,
  },
  historyItemQtyRate: {
    fontSize: 9,
    color: COLORS.textPlaceholder,
    marginTop: 1,
  },

  /* Suppliers Tab */
  supplierCardTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  supCategoryPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
    marginTop: 3,
  },
  supCategoryText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.primary,
  },
  supActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  supCallBtn: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  supWaBtn: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: '#DCFCE7',
  },
  supEditBtn: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
  },
  supDeleteBtn: {
    padding: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FEE2E2',
  },
  supContactText: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  supMetaText: {
    fontSize: 10,
    color: COLORS.textPlaceholder,
    marginTop: 2,
  },
  supCardFooter: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  supCreatePoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  supCreatePoText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
  },

  /* Empty Cards */
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 12,
  },
  emptyBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  emptyBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Modals */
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
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
    paddingBottom: 8,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  modalCloseBtn: {
    padding: 4,
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.pill,
  },
  modalScroll: {
    maxHeight: 460,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    marginBottom: 4,
    marginTop: 8,
  },
  inputField: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.canvas,
    marginBottom: 6,
  },
  quickSupplierScroll: {
    flexGrow: 0,
    marginBottom: 6,
  },
  quickSupPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.subtle,
    marginRight: 6,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  quickSupPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  quickSupText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  quickSupTextActive: {
    color: '#FFFFFF',
  },

  lineItemsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  addItemBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.subtle,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  addItemText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primary,
  },
  poItemCard: {
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: 6,
  },
  poItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  deleteItemBtn: {
    padding: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: RADIUS.sm,
  },
  poItemMetaGrid: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  metaCol: {
    flex: 1,
  },
  subInputLabel: {
    fontSize: 8,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  subInputField: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 6,
    paddingVertical: 3,
    fontSize: 11,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surface,
  },
  poLineTotal: {
    fontSize: 11,
    fontWeight: '900',
    color: COLORS.primary,
    paddingVertical: 4,
  },
  poTotalsBox: {
    backgroundColor: COLORS.subtle,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
    marginVertical: 10,
  },
  poTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  poTotalLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  poTotalVal: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: 6,
    marginBottom: 16,
  },
  submitBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  /* Detail View Modals */
  detailMetaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 10,
  },
  metaSub: {
    fontSize: 9,
    color: COLORS.textSecondary,
  },
  metaStrong: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  detailSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 6,
    marginTop: 4,
  },
  detailItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.canvas,
    borderRadius: RADIUS.sm,
    padding: 8,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  detailItemName: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  detailItemSub: {
    fontSize: 9,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  detailItemAmt: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
  },
  modalDetailActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  modalSharePoBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  modalReceiveGrnBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#16A34A',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  modalSharePoText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
