import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Platform,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { CafeSettingsConfig } from '../types';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';

interface ReceiptPreviewProps {
  form: CafeSettingsConfig;
  paperSize: '80mm' | '58mm';
  orderMode?: 'DINE_IN' | 'TAKEAWAY';
  onPaperSizeChange?: (size: '80mm' | '58mm') => void;
  onOrderModeChange?: (mode: 'DINE_IN' | 'TAKEAWAY') => void;
  activeDocType?: 'RECEIPT' | 'KOT';
  onDocTypeChange?: (docType: 'RECEIPT' | 'KOT') => void;
}

export const ReceiptPreview: React.FC<ReceiptPreviewProps> = ({
  form,
  paperSize = '80mm',
  orderMode: externalOrderMode,
  onPaperSizeChange,
  onOrderModeChange,
  activeDocType,
  onDocTypeChange,
}) => {
  const [internalDocType, setInternalDocType] = useState<'RECEIPT' | 'KOT'>('RECEIPT');
  const [internalOrderMode, setInternalOrderMode] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [logoLoadError, setLogoLoadError] = useState(false);

  const currentDocType = activeDocType !== undefined ? activeDocType : internalDocType;
  const setDocType = onDocTypeChange || setInternalDocType;

  const currentOrderMode = externalOrderMode !== undefined ? externalOrderMode : internalOrderMode;
  const setOrderMode = onOrderModeChange || setInternalOrderMode;

  const is80mm = paperSize === '80mm';
  const logoUri = form.logo || (form as any).logoUrl || (form as any).logoImage || '';

  // Sample items for receipt preview (Matching Web Simulator)
  const sampleItems = [
    { name: 'Artisan Cappuccino', qty: 2, price: 160, total: 320 },
    { name: 'Hazelnut Cold Brew', qty: 1, price: 180, total: 180 },
    { name: 'Almond Croissant', qty: 1, price: 120, total: 120 },
  ];

  // Sample items for KOT preview (Matching Web Simulator)
  const sampleKotItems = [
    { name: 'Artisan Cappuccino', qty: 2, variant: 'Almond Milk, Extra Shot', note: 'Serve extra hot' },
    { name: 'Veg Grilled Sandwich', qty: 1, variant: 'Extra Mozzarella', note: 'Crispy toasted, less spicy' },
    { name: 'Peri Peri French Fries', qty: 1, variant: 'Spicy Dip', note: 'Freshly fried' },
  ];

  // Calculations
  const subtotal = 620;
  const isTaxBreakdownVisible = form.showTaxBreakdown ?? true;
  const effectiveGstRate = form.gstRate ? Number(form.gstRate) : 5;
  const totalTax = isTaxBreakdownVisible ? Number(((subtotal * effectiveGstRate) / 100).toFixed(2)) : 0;
  const halfRate = (form.splitGst !== false) ? (effectiveGstRate / 2) : effectiveGstRate;
  const cgstAmount = Number(((subtotal * (effectiveGstRate / 2)) / 100).toFixed(2));
  const sgstAmount = Number(((subtotal * (effectiveGstRate / 2)) / 100).toFixed(2));

  const serviceChargeRate = form.serviceChargeEnabled ? (form.serviceChargeRate || form.serviceCharge || 0) : 0;
  const serviceChargeAmount = currentOrderMode === 'DINE_IN' ? Number(((subtotal * serviceChargeRate) / 100).toFixed(2)) : 0;

  const rawGrandTotal = subtotal + totalTax + serviceChargeAmount;
  const grandTotal = form.roundOff ? Math.round(rawGrandTotal) : rawGrandTotal;
  const roundOffAmount = Number((grandTotal - rawGrandTotal).toFixed(2));

  const barcodeBars = [3, 1, 2, 4, 1, 3, 2, 1, 4, 2, 3, 1, 2, 1, 3, 4, 2, 1, 3, 2];

  return (
    <View style={styles.container}>
      {/* Header Banner */}
      <View style={styles.headerBar}>
        <View style={styles.headerTitleWrap}>
          <Feather name="eye" size={16} color={COLORS.primary} />
          <Text style={styles.headerTitle}>Live Thermal Slip Simulator</Text>
        </View>
        <View style={styles.liveBadge}>
          <View style={styles.liveDot} />
          <Text style={styles.liveBadgeText}>LIVE PREVIEW</Text>
        </View>
      </View>

      {/* Simulator Toolbar Controls */}
      <View style={styles.toolbarCard}>
        {/* Row 1: Document Type Selector (Receipt vs KOT) */}
        <View style={styles.docTypeRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setDocType('RECEIPT')}
            style={[
              styles.docTypeBtn,
              currentDocType === 'RECEIPT' && styles.docTypeBtnActiveReceipt,
            ]}
          >
            <Feather
              name="file-text"
              size={13}
              color={currentDocType === 'RECEIPT' ? '#FFFFFF' : '#475569'}
            />
            <Text
              style={[
                styles.docTypeBtnText,
                currentDocType === 'RECEIPT' && styles.docTypeBtnTextActive,
              ]}
            >
              Bill Receipt
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setDocType('KOT')}
            style={[
              styles.docTypeBtn,
              currentDocType === 'KOT' && styles.docTypeBtnActiveKot,
            ]}
          >
            <Feather
              name="zap"
              size={13}
              color={currentDocType === 'KOT' ? '#FFFFFF' : '#475569'}
            />
            <Text
              style={[
                styles.docTypeBtnText,
                currentDocType === 'KOT' && styles.docTypeBtnTextActive,
              ]}
            >
              Kitchen KOT
            </Text>
          </TouchableOpacity>
        </View>

        {/* Row 2: Roll Width & Mode Controls */}
        <View style={styles.controlsRow}>
          {/* Paper Roll Width */}
          <View style={styles.controlGroup}>
            <Text style={styles.controlLabel}>Roll:</Text>
            <View style={styles.pillGroup}>
              <TouchableOpacity
                onPress={() => onPaperSizeChange?.('80mm')}
                style={[styles.pillBtn, is80mm && styles.pillBtnActive]}
              >
                <Text style={[styles.pillBtnText, is80mm && styles.pillBtnTextActive]}>
                  80mm
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onPaperSizeChange?.('58mm')}
                style={[styles.pillBtn, !is80mm && styles.pillBtnActive]}
              >
                <Text style={[styles.pillBtnText, !is80mm && styles.pillBtnTextActive]}>
                  58mm
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Mode Switcher (For Receipt) */}
          {currentDocType === 'RECEIPT' && (
            <View style={styles.controlGroup}>
              <Text style={styles.controlLabel}>Mode:</Text>
              <View style={styles.pillGroup}>
                <TouchableOpacity
                  onPress={() => setOrderMode('DINE_IN')}
                  style={[styles.pillBtn, currentOrderMode === 'DINE_IN' && styles.pillBtnActive]}
                >
                  <Text style={[styles.pillBtnText, currentOrderMode === 'DINE_IN' && styles.pillBtnTextActive]}>
                    Dine-In
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setOrderMode('TAKEAWAY')}
                  style={[styles.pillBtn, currentOrderMode === 'TAKEAWAY' && styles.pillBtnActive]}
                >
                  <Text style={[styles.pillBtnText, currentOrderMode === 'TAKEAWAY' && styles.pillBtnTextActive]}>
                    Takeaway
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Slip Paper Container */}
      <View style={styles.slipWrapper}>
        {currentDocType === 'KOT' ? (
          /* ================== KITCHEN KOT SLIP SIMULATION ================== */
          <View style={[styles.kotPaper, !is80mm && styles.paper58mm]}>
            {/* Cafe Title & KOT Badge */}
            <View style={styles.alignCenter}>
              <Text style={[styles.kotCafeTitle, !is80mm && styles.fontSmall]}>
                {form.restaurantName || 'CAFE & BISTRO'}
              </Text>
              <View style={styles.kotBadge}>
                <Text style={[styles.kotBadgeText, !is80mm && { fontSize: 10 }]}>
                  KITCHEN ORDER TICKET
                </Text>
              </View>
            </View>

            <View style={styles.dashedLineWarm} />

            {/* Table & KOT Meta */}
            <View style={styles.rowBetween}>
              <Text style={[styles.kotBoldText, !is80mm && { fontSize: 11 }]}>
                TABLE: {currentOrderMode === 'DINE_IN' ? 'T-04' : 'TAKEAWAY'}
              </Text>
              <Text style={[styles.kotAccentText, !is80mm && { fontSize: 11 }]}>
                KOT #K-102
              </Text>
            </View>

            <View style={[styles.rowBetween, { marginTop: 2 }]}>
              <Text style={styles.receiptSmallMuted}>Order #ORD-104</Text>
              <Text style={styles.receiptSmallMuted}>
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>

            <View style={styles.dashedLineWarm} />

            {/* KOT Items Header */}
            <View style={styles.rowBetween}>
              <Text style={[styles.monoHeader, !is80mm && { fontSize: 9 }]}>ITEM NAME</Text>
              <Text style={[styles.monoHeader, !is80mm && { fontSize: 9 }]}>QTY</Text>
            </View>

            <View style={styles.dottedDivider} />

            {/* KOT Items */}
            {sampleKotItems.map((it, idx) => (
              <View
                key={idx}
                style={[
                  styles.kotItemBlock,
                  idx < sampleKotItems.length - 1 && styles.kotItemBorder,
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.kotItemName, !is80mm && { fontSize: 11 }]}>
                    {it.name}
                  </Text>
                  <Text style={[styles.kotItemQty, !is80mm && { fontSize: 12 }]}>
                    x{it.qty}
                  </Text>
                </View>

                {it.variant ? (
                  <Text style={[styles.kotItemVariant, !is80mm && { fontSize: 9 }]}>
                    • {it.variant}
                  </Text>
                ) : null}

                {it.note ? (
                  <Text style={[styles.kotItemNote, !is80mm && { fontSize: 9 }]}>
                    Note: {it.note}
                  </Text>
                ) : null}
              </View>
            ))}

            <View style={styles.dashedLineWarm} />

            {/* KOT Footer Instructions */}
            <Text style={[styles.kotFooterDisclaimer, !is80mm && { fontSize: 9 }]}>
              *** DISPATCHED TO KITCHEN THERMAL PRINTER ***
            </Text>
            <Text style={[styles.kotFooterSub, !is80mm && { fontSize: 8 }]}>
              Auto-printed via POS Send KOT Action
            </Text>
          </View>
        ) : (
          /* ================== TAX INVOICE RECEIPT SIMULATION ================== */
          <View style={[styles.receiptPaper, !is80mm && styles.paper58mm]}>
            {/* Header: Logo / Icon & Cafe Brand */}
            <View style={styles.alignCenter}>
              {logoUri && !logoLoadError ? (
                <View style={[styles.cafeLogoContainer, !is80mm && styles.cafeLogoContainer58]}>
                  <Image
                    source={{ uri: logoUri }}
                    style={styles.cafeLogoImg}
                    resizeMode="cover"
                    onError={() => setLogoLoadError(true)}
                  />
                </View>
              ) : (
                <View style={styles.cafeLogoPlaceholder}>
                  <Feather name="coffee" size={15} color="#475569" />
                </View>
              )}

              <Text style={[styles.receiptCafeTitle, !is80mm && styles.fontSmall]}>
                {form.restaurantName || 'CAFE & BISTRO'}
              </Text>

              {form.receiptHeader ? (
                <Text style={[styles.receiptHeaderMsg, !is80mm && { fontSize: 9 }]}>
                  {form.receiptHeader}
                </Text>
              ) : null}

              {(form.showAddressContact ?? true) && (
                <View style={styles.alignCenter}>
                  <Text style={[styles.receiptMetaSmall, !is80mm && { fontSize: 9 }]}>
                    {form.address || 'High Street, City Center'} {form.pin || form.pincode ? `- ${form.pin || form.pincode}` : ''}
                  </Text>
                  <Text style={[styles.receiptMetaSmall, !is80mm && { fontSize: 9 }]}>
                    Ph: {form.phone || '9876543210'}
                  </Text>
                </View>
              )}

              {(form.showGstin ?? true) && (form.gstin || form.gstNumber || form.gst) ? (
                <Text style={[styles.receiptMetaGstin, !is80mm && { fontSize: 9 }]}>
                  GSTIN: {form.gstin || form.gstNumber || form.gst}
                </Text>
              ) : null}

              {form.fssaiNumber ? (
                <Text style={[styles.receiptMetaSmall, !is80mm && { fontSize: 9 }]}>
                  FSSAI: {form.fssaiNumber}
                </Text>
              ) : null}
            </View>

            <View style={styles.dashedLine} />

            {/* Bill Meta */}
            <View style={styles.rowBetween}>
              <Text style={[styles.receiptMetaCode, !is80mm && { fontSize: 9 }]}>
                Bill: {form.invoicePrefix || 'INV'}-{form.nextInvoice || 1004}
              </Text>
              <Text style={[styles.receiptMetaCode, !is80mm && { fontSize: 9 }]}>
                {currentOrderMode === 'DINE_IN' ? 'Table T-04 (Dine-In)' : 'Takeaway (Parcel)'}
              </Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.receiptMetaCode, !is80mm && { fontSize: 9 }]}>
                {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </Text>
              <Text style={[styles.receiptMetaCode, !is80mm && { fontSize: 9 }]}>
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>

            <View style={styles.dashedLine} />

            {/* Item Table Header */}
            <View style={styles.tableHeaderRow}>
              <Text style={[styles.colItem, styles.monoHeader, !is80mm && { fontSize: 9 }]}>
                Item
              </Text>
              <Text style={[styles.colQty, styles.monoHeader, !is80mm && { fontSize: 9 }]}>
                Qty x Price
              </Text>
              <Text style={[styles.colAmount, styles.monoHeader, !is80mm && { fontSize: 9 }]}>
                Amount
              </Text>
            </View>

            {/* Items */}
            {sampleItems.map((it, i) => (
              <View key={i} style={styles.tableItemRow}>
                <Text
                  style={[styles.colItem, styles.itemText, !is80mm && { fontSize: 9.5 }]}
                  numberOfLines={1}
                >
                  {it.name}
                </Text>
                <Text style={[styles.colQty, styles.qtyText, !is80mm && { fontSize: 9.5 }]}>
                  {it.qty} x {it.price.toFixed(2)}
                </Text>
                <Text style={[styles.colAmount, styles.amountText, !is80mm && { fontSize: 9.5 }]}>
                  {it.total.toFixed(2)}
                </Text>
              </View>
            ))}

            <View style={styles.dashedLine} />

            {/* Totals Breakdown */}
            <View style={styles.rowBetween}>
              <Text style={[styles.totalLabel, !is80mm && { fontSize: 10 }]}>Subtotal:</Text>
              <Text style={[styles.totalValBold, !is80mm && { fontSize: 10 }]}>
                ₹ {subtotal.toFixed(2)}
              </Text>
            </View>

            {isTaxBreakdownVisible ? (
              form.splitGst !== false ? (
                <>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                      CGST ({halfRate}%):
                    </Text>
                    <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                      ₹ {cgstAmount.toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                      SGST ({halfRate}%):
                    </Text>
                    <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                      ₹ {sgstAmount.toFixed(2)}
                    </Text>
                  </View>
                </>
              ) : (
                <View style={styles.rowBetween}>
                  <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                    GST ({effectiveGstRate}%):
                  </Text>
                  <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                    ₹ {totalTax.toFixed(2)}
                  </Text>
                </View>
              )
            ) : null}

            {serviceChargeAmount > 0 && (
              <View style={styles.rowBetween}>
                <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                  Service Charge ({serviceChargeRate}%):
                </Text>
                <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                  ₹ {serviceChargeAmount.toFixed(2)}
                </Text>
              </View>
            )}

            {form.roundOff && roundOffAmount !== 0 ? (
              <View style={styles.rowBetween}>
                <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>Round Off:</Text>
                <Text style={[styles.totalTaxLabel, !is80mm && { fontSize: 9 }]}>
                  {roundOffAmount >= 0 ? '+' : ''}
                  {roundOffAmount.toFixed(2)}
                </Text>
              </View>
            ) : null}

            {/* NET PAYABLE HIGHLIGHT BAR */}
            <View style={styles.netPayableBar}>
              <Text style={[styles.netPayableText, !is80mm && { fontSize: 11 }]}>
                NET PAYABLE:
              </Text>
              <Text style={[styles.netPayableText, !is80mm && { fontSize: 11 }]}>
                ₹ {grandTotal.toFixed(2)}
              </Text>
            </View>

            <View style={styles.rowBetween}>
              <Text style={[styles.receiptSmallMuted, !is80mm && { fontSize: 8.5 }]}>Payment Mode:</Text>
              <Text style={[styles.paymentModeVal, !is80mm && { fontSize: 8.5 }]}>UPI / Dynamic QR</Text>
            </View>

            <View style={styles.dashedLine} />

            {/* Footer Disclaimers & Greetings */}
            <Text style={[styles.receiptFooterMsg, !is80mm && { fontSize: 9 }]}>
              "{form.receiptFooter || 'Thank you for dining with us! Please visit again.'}"
            </Text>

            {form.gstDeclaration ? (
              <Text style={[styles.receiptGstDeclaration, !is80mm && { fontSize: 8 }]}>
                {form.gstDeclaration}
              </Text>
            ) : null}

            {form.website ? (
              <Text style={[styles.receiptWebsite, !is80mm && { fontSize: 8.5 }]}>
                {form.website}
              </Text>
            ) : null}

            {/* Simulated Thermal Barcode */}
            <View style={styles.barcodeWrap}>
              <View style={styles.barcodeLinesRow}>
                {barcodeBars.map((w, i) => (
                  <View
                    key={i}
                    style={{
                      width: w,
                      height: 14,
                      backgroundColor: '#1E293B',
                      marginHorizontal: 0.5,
                    }}
                  />
                ))}
              </View>
              <Text style={styles.barcodeText}>
                * {form.invoicePrefix || 'INV'}-1004 *
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
};

const monoFont = Platform.select({
  ios: 'Courier New',
  android: 'monospace',
  default: 'monospace',
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginVertical: SPACING.xs,
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#166534',
    letterSpacing: 0.5,
  },
  toolbarCard: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 8,
    marginBottom: 12,
    gap: 8,
  },
  docTypeRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    padding: 3,
    gap: 4,
  },
  docTypeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    borderRadius: 6,
  },
  docTypeBtnActiveReceipt: {
    backgroundColor: '#1E293B',
  },
  docTypeBtnActiveKot: {
    backgroundColor: '#C18553',
  },
  docTypeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  docTypeBtnTextActive: {
    color: '#FFFFFF',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  controlGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  controlLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  pillGroup: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 6,
    padding: 2,
  },
  pillBtn: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 4,
  },
  pillBtnActive: {
    backgroundColor: '#1E293B',
  },
  pillBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
  },
  pillBtnTextActive: {
    color: '#FFFFFF',
  },
  slipWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptPaper: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  paper58mm: {
    maxWidth: 270,
    padding: 12,
  },
  alignCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cafeLogoContainer: {
    width: 52,
    height: 52,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    marginBottom: 6,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  cafeLogoContainer58: {
    width: 44,
    height: 44,
    borderRadius: 6,
    marginBottom: 4,
  },
  cafeLogoImg: {
    width: '100%',
    height: '100%',
  },
  cafeLogoPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  receiptCafeTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
    fontFamily: monoFont,
  },
  fontSmall: {
    fontSize: 12.5,
  },
  receiptHeaderMsg: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
    fontFamily: monoFont,
  },
  receiptMetaSmall: {
    fontSize: 10,
    color: '#475569',
    marginTop: 1,
    textAlign: 'center',
    fontFamily: monoFont,
  },
  receiptMetaGstin: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
    textAlign: 'center',
    fontFamily: monoFont,
  },
  dashedLine: {
    borderBottomWidth: 1,
    borderBottomColor: '#94A3B8',
    borderStyle: 'dashed',
    marginVertical: 8,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  receiptMetaCode: {
    fontSize: 10,
    color: '#334155',
    fontFamily: monoFont,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  colItem: {
    flex: 1.5,
    textAlign: 'left',
  },
  colQty: {
    flex: 1.2,
    textAlign: 'center',
  },
  colAmount: {
    flex: 1,
    textAlign: 'right',
  },
  monoHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    fontFamily: monoFont,
  },
  tableItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
  },
  itemText: {
    fontSize: 10.5,
    color: '#0F172A',
    fontFamily: monoFont,
  },
  qtyText: {
    fontSize: 10.5,
    color: '#334155',
    fontFamily: monoFont,
  },
  amountText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F172A',
    fontFamily: monoFont,
  },
  totalLabel: {
    fontSize: 11,
    color: '#1E293B',
    fontFamily: monoFont,
  },
  totalValBold: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
    fontFamily: monoFont,
  },
  totalTaxLabel: {
    fontSize: 10,
    color: '#475569',
    fontFamily: monoFont,
  },
  netPayableBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: '#1E293B',
    paddingVertical: 5,
    marginVertical: 6,
  },
  netPayableText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
    fontFamily: monoFont,
  },
  paymentModeVal: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#334155',
    fontFamily: monoFont,
  },
  receiptSmallMuted: {
    fontSize: 9.5,
    color: '#64748B',
    fontFamily: monoFont,
  },
  receiptFooterMsg: {
    fontSize: 10,
    color: '#475569',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 2,
    fontFamily: monoFont,
  },
  receiptGstDeclaration: {
    fontSize: 8.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    fontFamily: monoFont,
  },
  receiptWebsite: {
    fontSize: 9,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 2,
    fontFamily: monoFont,
  },
  barcodeWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  barcodeLinesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.8,
  },
  barcodeText: {
    fontSize: 8,
    color: '#94A3B8',
    letterSpacing: 1,
    marginTop: 2,
    fontFamily: monoFont,
  },

  /* ==================== KOT STYLES ==================== */
  kotPaper: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFDF9',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#C18553',
    borderStyle: 'dashed',
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#C18553',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  kotCafeTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1E293B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    textAlign: 'center',
    fontFamily: monoFont,
  },
  kotBadge: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginTop: 4,
  },
  kotBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.8,
    fontFamily: monoFont,
  },
  dashedLineWarm: {
    borderBottomWidth: 1,
    borderBottomColor: '#C18553',
    borderStyle: 'dashed',
    marginVertical: 8,
    opacity: 0.7,
  },
  kotBoldText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0F172A',
    fontFamily: monoFont,
  },
  kotAccentText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#C18553',
    fontFamily: monoFont,
  },
  dottedDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginVertical: 4,
  },
  kotItemBlock: {
    paddingVertical: 4,
  },
  kotItemBorder: {
    borderBottomWidth: 0.5,
    borderBottomColor: '#E2E8F0',
  },
  kotItemName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
    fontFamily: monoFont,
  },
  kotItemQty: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
    marginLeft: 8,
    fontFamily: monoFont,
  },
  kotItemVariant: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
    fontFamily: monoFont,
  },
  kotItemNote: {
    fontSize: 10,
    color: '#C2410C',
    fontWeight: '700',
    fontStyle: 'italic',
    marginTop: 1,
    fontFamily: monoFont,
  },
  kotFooterDisclaimer: {
    fontSize: 9.5,
    color: '#64748B',
    fontStyle: 'italic',
    textAlign: 'center',
    fontFamily: monoFont,
  },
  kotFooterSub: {
    fontSize: 8.5,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 2,
    fontFamily: monoFont,
  },
});
