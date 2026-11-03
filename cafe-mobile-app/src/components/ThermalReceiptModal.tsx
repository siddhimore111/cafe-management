import React, { useState, useEffect } from 'react';
import { useAppTranslation } from '../i18n';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CafeBill, CafeSettingsConfig } from '../types';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { GsapPressable } from './GsapScreenWrapper';
import { printBillHardware } from '../services/hardwarePrintService';
import {
  bluetoothThermalService,
  BluetoothPrinterDevice,
  requestBluetoothPermissions,
} from '../services/bluetoothThermalPrinterService';
import { BluetoothPrinterModal } from './BluetoothPrinterModal';

interface ThermalReceiptModalProps {
  visible: boolean;
  bill: CafeBill | null;
  settings: CafeSettingsConfig | null;
  paymentInfo?: {
    method?: string;
    amount?: number;
    tendered?: number;
    change?: number;
    txnRef?: string;
  };
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  visible,
  bill,
  settings,
  paymentInfo,
  onClose,
}) => {
  const { t } = useAppTranslation();
  const [isPrinting, setIsPrinting] = useState(false);
  const [btModalVisible, setBtModalVisible] = useState(false);
  const [connectedPrinter, setConnectedPrinter] = useState<BluetoothPrinterDevice | null>(null);

  useEffect(() => {
    if (visible) {
      setConnectedPrinter(bluetoothThermalService.getConnectedPrinter());
    }
  }, [visible]);

  if (!bill) return null;

  const cafeName = settings?.restaurantName || 'AJALKAR CAFE & BISTRO';
  const headerTag = settings?.receiptHeader || 'A Taste of Pure Coffee & Bistro Delights';
  const address = settings?.address || 'Main High Street, Pune';
  const phone = settings?.phone || '9876543210';
  const gstin = settings?.gstin || (settings as any)?.gstNumber || '27AAAAA0000A1Z5';
  const footerNote = settings?.receiptFooter || 'Thank you for dining with us! Please visit again.';

  const formattedDate = new Date(bill.createdAt).toLocaleDateString();
  const formattedTime = new Date(bill.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const method = paymentInfo?.method || bill.paymentMethod || 'CASH';
  const grandTotal = (bill.grandTotal || 0).toFixed(2);
  const subtotal = (bill.subtotal || 0).toFixed(2);
  const discountAmount = bill.discountAmount || 0;
  const taxable = Math.max(0, (bill.subtotal || 0) - discountAmount).toFixed(2);
  const halfGstRate = (bill.gstRate ? bill.gstRate / 2 : 2.5).toFixed(1);
  const halfGstAmount = (bill.gstAmount ? bill.gstAmount / 2 : 0).toFixed(2);
  const roundOff = bill.roundOff || 0;

  // Format thermal receipt text for WhatsApp/Messaging Share
  const generateShareText = () => {
    let t = `===============================\n`;
    t += `   ${cafeName.toUpperCase()}\n`;
    if (headerTag) t += `   ${headerTag}\n`;
    t += `   ${address}\n`;
    t += `   Ph: ${phone}\n`;
    t += `   GSTIN: ${gstin}\n`;
    t += `===============================\n`;
    t += `Invoice: ${bill.billNumber}\n`;
    t += `Order: #${bill.orderNumber}  |  Type: ${bill.orderType || (bill.tableNumber ? 'DINE-IN' : 'TAKEAWAY')}\n`;
    if (bill.tableNumber) t += `Table: Table ${bill.tableNumber}\n`;
    t += `Date: ${formattedDate} ${formattedTime}\n`;
    t += `Customer: ${bill.customerName || 'Valued Guest'}\n`;
    t += `-------------------------------\n`;
    t += `ITEM              QTY   AMOUNT\n`;
    t += `-------------------------------\n`;

    if (bill.items && bill.items.length > 0) {
      bill.items.forEach((item) => {
        const name = item.itemName.padEnd(16).substring(0, 16);
        const qty = String(item.quantity).padStart(3);
        const amt = `₹${item.totalPrice.toFixed(2)}`.padStart(9);
        t += `${name} ${qty} ${amt}\n`;
      });
    } else {
      t += `Order Items            ₹${subtotal}\n`;
    }

    t += `-------------------------------\n`;
    t += `Subtotal:              ₹${subtotal}\n`;
    if (discountAmount > 0) {
      t += `Discount (${bill.discountPercentage ? `${bill.discountPercentage}%` : 'Flat'}): -₹${discountAmount.toFixed(2)}\n`;
      t += `Net Taxable:           ₹${taxable}\n`;
    }
    if (bill.gstRate > 0 || Number(bill.gstAmount) > 0) {
      t += `CGST (${halfGstRate}%):          ₹${halfGstAmount}\n`;
      t += `SGST (${halfGstRate}%):          ₹${halfGstAmount}\n`;
    }
    if (bill.serviceChargeAmount > 0) {
      t += `Service Charge:        ₹${bill.serviceChargeAmount.toFixed(2)}\n`;
    }
    if (roundOff !== 0) {
      t += `Round-Off:             ${roundOff >= 0 ? '+' : ''}₹${roundOff.toFixed(2)}\n`;
    }
    t += `===============================\n`;
    t += `GRAND TOTAL:           ₹${grandTotal}\n`;
    t += `===============================\n`;
    t += `PAID VIA: ${method} (SUCCESS)\n`;
    if (paymentInfo?.tendered) {
      t += `Cash Received:         ₹${paymentInfo.tendered.toFixed(2)}\n`;
      t += `Change Returned:       ₹${(paymentInfo.change || 0).toFixed(2)}\n`;
    }
    if (paymentInfo?.txnRef) {
      t += `Txn Ref: ${paymentInfo.txnRef}\n`;
    }
    t += `\n"${footerNote}"\n`;
    t += `Powered by Ajalkar Cafe POS\n`;
    return t;
  };

  const handleShareReceipt = async () => {
    try {
      const shareContent = generateShareText();
      await Share.share({
        message: shareContent,
        title: `Receipt - ${bill.billNumber}`,
      });
    } catch (e: any) {
      Alert.alert('Share Failed', e.message || 'Unable to share receipt');
    }
  };

  const handlePrintBluetoothReceipt = async () => {
    if (!bill) return;

    setIsPrinting(true);
    try {
      // 1. Direct native Android Bluetooth & Location permission prompt
      const hasPerm = await requestBluetoothPermissions();
      if (!hasPerm) {
        Alert.alert(
          'Bluetooth Permission Needed',
          'Please allow Bluetooth access in settings to discover and print to your Bluetooth thermal printer.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Try Again', onPress: () => handlePrintBluetoothReceipt() },
          ]
        );
        return;
      }

      // 2. Check if a Bluetooth thermal printer is selected/connected
      const currentPrinter = bluetoothThermalService.getConnectedPrinter();
      if (!currentPrinter) {
        // Open Bluetooth modal to select and pair thermal printer
        setBtModalVisible(true);
        return;
      }

      // 3. Dispatch print job to Bluetooth thermal printer
      const res = await bluetoothThermalService.printBill(
        bill,
        paymentInfo,
        settings
      );

      if (res?.success) {
        Alert.alert(
          'Receipt Printed 🖨️',
          `Invoice #${bill.billNumber} dispatched to ${res.printerName}!`,
          [{ text: 'OK', onPress: onClose }]
        );
      }
    } catch (err: any) {
      console.warn('Bluetooth print error:', err);
      Alert.alert('Print Error', err?.message || 'Failed to print thermal receipt.');
    } finally {
      setIsPrinting(false);
    }
  };

  const handlePrintHardware = async () => {
    if (!bill) return;

    setIsPrinting(true);
    try {
      const printerName = settings?.receiptPrinter;
      const paperWidth = settings?.paperWidth || (printerName?.includes('58mm') ? '58mm' : '80mm');
      const copies = settings?.receiptCopies === '2' ? 2 : 1;

      const res = await printBillHardware(
        bill.id,
        {
          printerName,
          paperWidth,
          copies,
          cutPaper: settings?.cutPaper ?? true,
          openCashDrawer: settings?.openCashDrawer ?? false,
        },
        bill.businessId || 1
      );

      if (res?.success) {
        Alert.alert(
          'Receipt Printed on PC 🖨️',
          `Tax Invoice #${bill.billNumber} printed on ${res.printerUsed || 'host printer'}!`,
          [{ text: 'OK', onPress: onClose }]
        );
      } else {
        Alert.alert(
          'PC Printer Offline / Warning',
          res?.message || 'Thermal printer did not respond. Check printer connection with host computer.'
        );
      }
    } catch (e: any) {
      console.warn('Hardware print error:', e);
      Alert.alert(
        'PC Print Error',
        e?.message || 'Failed to dispatch print job. Ensure the billing PC server is reachable.'
      );
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.sheetContainer}>
          {/* Header Bar */}
          <View style={styles.modalHeader}>
            <View style={styles.titleRow}>
              <Feather name="printer" size={18} color="#C18553" />
              <Text style={styles.modalTitle}>Official Cafe Tax Invoice</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color="#332218" />
            </TouchableOpacity>
          </View>

          {/* Thermal Receipt Paper Scroll */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Bluetooth Thermal Printer Pill */}
            <TouchableOpacity
              style={[styles.btPillWrap, connectedPrinter ? styles.btPillConnected : styles.btPillDisconnected]}
              onPress={() => setBtModalVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.btPillLeft}>
                <Feather name="bluetooth" size={15} color={connectedPrinter ? '#218653' : '#C18553'} />
                <View>
                  <Text style={[styles.btPillText, { color: connectedPrinter ? '#218653' : '#8C5A2C' }]}>
                    {connectedPrinter ? `Bluetooth: ${connectedPrinter.name}` : 'Connect Bluetooth Thermal Printer'}
                  </Text>
                  <Text style={styles.btPillSub}>
                    {connectedPrinter ? 'Ready for mobile print • Tap to change' : 'Tap to scan and connect printer'}
                  </Text>
                </View>
              </View>
              <View style={styles.btPillRight}>
                <Text style={[styles.btPillAction, { color: connectedPrinter ? '#218653' : '#C18553' }]}>
                  {connectedPrinter ? 'Change' : 'Connect'}
                </Text>
                <Feather name="chevron-right" size={14} color={connectedPrinter ? '#218653' : '#C18553'} />
              </View>
            </TouchableOpacity>

            <View style={styles.paperBody}>
              {/* Receipt Header Badge */}
              <View style={styles.paperBadge}>
                <Text style={styles.paperBadgeText}>{t('ORIGINAL CUSTOMER COPY')}</Text>
              </View>

              {/* Cafe Branding */}
              <View style={styles.cafeBranding}>
                <View style={styles.cupIconWrap}>
                  <Feather name="coffee" size={22} color="#332218" />
                </View>
                <Text style={styles.cafeName}>{cafeName}</Text>
                {headerTag ? <Text style={styles.tagline}>{headerTag}</Text> : null}
                <Text style={styles.metaLine}>{address}</Text>
                <Text style={styles.metaLine}>Ph: {phone}</Text>
                <Text style={styles.gstinLine}>GSTIN: {gstin}</Text>
              </View>

              <View style={styles.dashedDivider} />

              {/* Invoice & Order Info */}
              <View style={styles.infoGrid}>
                <View style={styles.infoCol}>
                  <Text style={styles.monoLabel}>{t('Invoice')}: <Text style={styles.monoVal}>{bill.billNumber}</Text></Text>
                  <Text style={styles.monoLabel}>{t('Order')}: <Text style={styles.monoVal}>#{bill.orderNumber}</Text></Text>
                  <Text style={styles.monoLabel}>{t('Type')}: <Text style={styles.monoVal}>{t(bill.orderType || (bill.tableNumber ? 'DINE-IN' : 'TAKEAWAY'))}</Text></Text>
                  {bill.tableNumber ? (
                    <Text style={styles.monoLabel}>{t('Table')}: <Text style={styles.monoVal}>{t('Table')} {bill.tableNumber}</Text></Text>
                  ) : null}
                </View>
                <View style={[styles.infoCol, { alignItems: 'flex-end' }]}>
                  <Text style={styles.monoLabel}>{t('Date')}: <Text style={styles.monoVal}>{formattedDate}</Text></Text>
                  <Text style={styles.monoLabel}>{t('Time')}: <Text style={styles.monoVal}>{formattedTime}</Text></Text>
                  <Text style={styles.monoLabel}>{t('Guest')}: <Text style={styles.monoVal}>{bill.customerName || t('Walk-in')}</Text></Text>
                  {bill.customerPhone ? (
                    <Text style={styles.monoLabel}>Ph: <Text style={styles.monoVal}>{bill.customerPhone}</Text></Text>
                  ) : null}
                </View>
              </View>

              <View style={styles.dashedDivider} />

              {/* Itemized Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeadCol, { flex: 2 }]}>{t('ITEM')}</Text>
                <Text style={[styles.tableHeadCol, { flex: 1.2, textAlign: 'center' }]}>{t('QTY × RATE')}</Text>
                <Text style={[styles.tableHeadCol, { flex: 1, textAlign: 'right' }]}>{t('TOTAL')}</Text>
              </View>

              {/* Items List */}
              {bill.items && bill.items.length > 0 ? (
                bill.items.map((it, idx) => (
                  <View key={idx} style={styles.tableRow}>
                    <Text style={[styles.itemText, { flex: 2 }]} numberOfLines={1}>
                      {it.itemName}
                    </Text>
                    <Text style={[styles.itemRate, { flex: 1.2, textAlign: 'center' }]}>
                      {it.quantity} × ₹{it.unitPrice}
                    </Text>
                    <Text style={[styles.itemTotal, { flex: 1, textAlign: 'right' }]}>
                      ₹{it.totalPrice.toFixed(2)}
                    </Text>
                  </View>
                ))
              ) : (
                <View style={styles.tableRow}>
                  <Text style={[styles.itemText, { flex: 2 }]}>Order Items Summary</Text>
                  <Text style={[styles.itemRate, { flex: 1.2, textAlign: 'center' }]}>1 × ₹{subtotal}</Text>
                  <Text style={[styles.itemTotal, { flex: 1, textAlign: 'right' }]}>₹{subtotal}</Text>
                </View>
              )}

              <View style={styles.dashedDivider} />

              {/* Bill Totals Breakdown */}
              <View style={styles.totalsBox}>
                <View style={styles.totRow}>
                  <Text style={styles.totLabel}>{t('Subtotal')}:</Text>
                  <Text style={styles.totVal}>₹{subtotal}</Text>
                </View>

                {discountAmount > 0 ? (
                  <View style={[styles.totRow, styles.discountRow]}>
                    <Text style={styles.discountLabel}>
                      {t('Discount')} {bill.discountPercentage ? `(${bill.discountPercentage}%)` : 'Flat'}
                      {bill.discountReason ? ` · ${bill.discountReason}` : ''}:
                    </Text>
                    <Text style={styles.discountVal}>- ₹{discountAmount.toFixed(2)}</Text>
                  </View>
                ) : null}

                {discountAmount > 0 ? (
                  <View style={styles.totRow}>
                    <Text style={styles.totSubLabel}>{t('Taxable Amount')}:</Text>
                    <Text style={styles.totSubVal}>₹{taxable}</Text>
                  </View>
                ) : null}

                {bill.gstRate > 0 || Number(bill.gstAmount) > 0 ? (
                  <>
                    <View style={styles.totRow}>
                      <Text style={styles.totSubLabel}>CGST ({halfGstRate}%):</Text>
                      <Text style={styles.totSubVal}>₹{halfGstAmount}</Text>
                    </View>
                    <View style={styles.totRow}>
                      <Text style={styles.totSubLabel}>SGST ({halfGstRate}%):</Text>
                      <Text style={styles.totSubVal}>₹{halfGstAmount}</Text>
                    </View>
                  </>
                ) : null}

                {bill.serviceChargeAmount > 0 ? (
                  <View style={styles.totRow}>
                    <Text style={styles.totSubLabel}>{t('Service Charge')} ({bill.serviceChargeRate}%):</Text>
                    <Text style={styles.totSubVal}>₹{bill.serviceChargeAmount.toFixed(2)}</Text>
                  </View>
                ) : null}

                {roundOff !== 0 ? (
                  <View style={styles.totRow}>
                    <Text style={styles.totSubLabel}>{t('Round Off')}:</Text>
                    <Text style={styles.totSubVal}>{roundOff >= 0 ? '+' : ''}₹{roundOff.toFixed(2)}</Text>
                  </View>
                ) : null}

                <View style={styles.solidDivider} />

                <View style={styles.grandTotalRow}>
                  <Text style={styles.grandTotalLabel}>{t('GRAND TOTAL PAID')}:</Text>
                  <Text style={styles.grandTotalVal}>₹{grandTotal}</Text>
                </View>
              </View>

              <View style={styles.dashedDivider} />

              {/* Payment Settlement Card */}
              <View style={styles.paymentBox}>
                <View style={styles.payRow}>
                  <Text style={styles.payLabel}>{t('Payment Method')}:</Text>
                  <View style={styles.successBadge}>
                    <Text style={styles.successBadgeText}>{t(method)} · {t('SUCCESS')}</Text>
                  </View>
                </View>
                <View style={styles.payRow}>
                  <Text style={styles.payLabel}>{t('Amount Paid')}:</Text>
                  <Text style={styles.payVal}>₹{grandTotal}</Text>
                </View>

                {(method.toUpperCase().includes('CASH') || (paymentInfo?.method && paymentInfo.method.toUpperCase().includes('CASH'))) && paymentInfo?.tendered ? (
                  <>
                    <View style={styles.payRow}>
                      <Text style={styles.paySubLabel}>{t('Cash Tendered')}:</Text>
                      <Text style={styles.paySubVal}>₹{paymentInfo.tendered.toFixed(2)}</Text>
                    </View>
                    <View style={styles.payRow}>
                      <Text style={styles.payChangeLabel}>{t('Change Returned')}:</Text>
                      <Text style={styles.payChangeVal}>₹{(paymentInfo.change || 0).toFixed(2)}</Text>
                    </View>
                  </>
                ) : null}

                {paymentInfo?.txnRef ? (
                  <View style={styles.payRow}>
                    <Text style={styles.paySubLabel}>{t('Txn Ref')}:</Text>
                    <Text style={styles.paySubVal}>{paymentInfo.txnRef}</Text>
                  </View>
                ) : null}
              </View>

              {/* Receipt Footer Notes */}
              <View style={styles.receiptFooter}>
                <Text style={styles.footerQuote}>"{footerNote}"</Text>
                <Text style={styles.poweredBy}>Powered by Ajalkar Cafe POS</Text>
              </View>
            </View>
          </ScrollView>

          {/* Action Bar */}
          <View style={styles.bottomBarContainer}>
            <View style={styles.bottomBar}>
              <GsapPressable
                style={styles.shareBtn}
                onPress={handleShareReceipt}
              >
                <Feather name="share-2" size={16} color="#332218" />
                <Text style={styles.shareBtnText}>{t('Share')}</Text>
              </GsapPressable>

              <GsapPressable
                style={styles.printBtn}
                onPress={handlePrintBluetoothReceipt}
                disabled={isPrinting}
              >
                {isPrinting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="printer" size={16} color="#FFFFFF" />
                    <Text style={styles.printBtnText}>{t('Print Receipt (BT)')}</Text>
                  </>
                )}
              </GsapPressable>
            </View>

            {/* Optional Fallback to Laptop Spooler */}
            <TouchableOpacity
              onPress={handlePrintHardware}
              style={styles.pcFallbackBtn}
              disabled={isPrinting}
            >
              <Feather name="monitor" size={12} color="#7C6757" />
              <Text style={styles.pcFallbackText}>
                {t('Or print via Laptop Spooler')} ({settings?.receiptPrinter || 'PC Default'})
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Bluetooth Printer Connection & Pairing Modal */}
      <BluetoothPrinterModal
        visible={btModalVisible}
        onClose={() => {
          setBtModalVisible(false);
          setConnectedPrinter(bluetoothThermalService.getConnectedPrinter());
        }}
        onPrinterConnected={(dev) => setConnectedPrinter(dev)}
        printTarget={{
          type: 'BILL',
          bill,
          paymentInfo,
          settings,
        }}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 17, 12, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#F8F6F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EBE3DA',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#332218',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F2ECE4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: 16,
    gap: 10,
  },
  btPillWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  btPillConnected: {
    backgroundColor: '#EDF5EE',
    borderColor: '#CCE6D1',
  },
  btPillDisconnected: {
    backgroundColor: '#FAF0E4',
    borderColor: '#E8CFB8',
  },
  btPillLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  btPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  btPillSub: {
    fontSize: 10,
    color: '#8A7B70',
    marginTop: 1,
  },
  btPillRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 8,
  },
  btPillAction: {
    fontSize: 11,
    fontWeight: '800',
  },
  bottomBarContainer: {
    borderTopWidth: 1,
    borderTopColor: '#EBE3DA',
    backgroundColor: '#FFFFFF',
    paddingBottom: 6,
  },
  pcFallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: 2,
  },
  pcFallbackText: {
    fontSize: 11,
    color: '#8A7B70',
    textDecorationLine: 'underline',
  },
  paperBody: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2DCD4',
    ...SHADOWS.card,
  },
  paperBadge: {
    alignSelf: 'center',
    backgroundColor: '#F3EFEA',
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: 4,
    marginBottom: 12,
  },
  paperBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8C5A2C',
    letterSpacing: 0.5,
  },
  cafeBranding: {
    alignItems: 'center',
    marginBottom: 12,
  },
  cupIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5ECE3',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  cafeName: {
    fontSize: 17,
    fontWeight: '900',
    color: '#332218',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  tagline: {
    fontSize: 11,
    color: '#7C6757',
    marginTop: 2,
    textAlign: 'center',
  },
  metaLine: {
    fontSize: 11,
    color: '#8A7B70',
    marginTop: 1,
    textAlign: 'center',
  },
  gstinLine: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5C4A3C',
    marginTop: 3,
  },
  dashedDivider: {
    height: 1,
    borderWidth: 1,
    borderColor: '#D4C7BA',
    borderStyle: 'dashed',
    marginVertical: 12,
  },
  solidDivider: {
    height: 1,
    backgroundColor: '#332218',
    marginVertical: 8,
  },
  infoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  infoCol: {
    gap: 3,
  },
  monoLabel: {
    fontSize: 11,
    color: '#7A6B60',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  monoVal: {
    fontWeight: '700',
    color: '#332218',
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#EDE5DC',
  },
  tableHeadCol: {
    fontSize: 11,
    fontWeight: '800',
    color: '#5C4A3C',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  itemText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#332218',
  },
  itemRate: {
    fontSize: 11,
    color: '#7A6B60',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  itemTotal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#332218',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  totalsBox: {
    gap: 4,
  },
  totRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totLabel: {
    fontSize: 12,
    color: '#5C4A3C',
    fontWeight: '600',
  },
  totVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#332218',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  discountRow: {
    backgroundColor: '#FEF2F2',
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  discountLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
  },
  discountVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  totSubLabel: {
    fontSize: 11,
    color: '#8A7B70',
  },
  totSubVal: {
    fontSize: 11,
    color: '#5C4A3C',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  grandTotalLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#332218',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  grandTotalVal: {
    fontSize: 17,
    fontWeight: '900',
    color: '#332218',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  paymentBox: {
    backgroundColor: '#F9F7F4',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EAE2D8',
    gap: 4,
  },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  payLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#5C4A3C',
  },
  payVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  successBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  successBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  paySubLabel: {
    fontSize: 11,
    color: '#8A7B70',
  },
  paySubVal: {
    fontSize: 11,
    color: '#5C4A3C',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  payChangeLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
  },
  payChangeVal: {
    fontSize: 12,
    fontWeight: '900',
    color: '#059669',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  receiptFooter: {
    alignItems: 'center',
    marginTop: 14,
    gap: 3,
  },
  footerQuote: {
    fontSize: 11,
    fontStyle: 'italic',
    color: '#7A6B60',
    textAlign: 'center',
  },
  poweredBy: {
    fontSize: 10,
    color: '#A8998C',
    fontWeight: '600',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EBE3DA',
    backgroundColor: '#FFFFFF',
  },
  shareBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#C18553',
    backgroundColor: '#FFFFFF',
  },
  shareBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#332218',
  },
  printBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#332218',
  },
  printBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
