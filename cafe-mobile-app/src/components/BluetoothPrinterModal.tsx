import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  bluetoothThermalService,
  BluetoothPrinterDevice,
  BluetoothPrinterConfig,
  requestBluetoothPermissions,
} from '../services/bluetoothThermalPrinterService';
import { CafeBill, CafeKOT, CafeSettingsConfig } from '../types';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { GsapPressable } from './GsapScreenWrapper';

export interface PrintTarget {
  type: 'BILL' | 'KOT';
  bill?: CafeBill | null;
  kot?: CafeKOT | null;
  paymentInfo?: any;
  settings?: CafeSettingsConfig | null;
}

interface BluetoothPrinterModalProps {
  visible: boolean;
  onClose: () => void;
  onPrinterConnected?: (device: BluetoothPrinterDevice) => void;
  printTarget?: PrintTarget | null;
}

export const BluetoothPrinterModal: React.FC<BluetoothPrinterModalProps> = ({
  visible,
  onClose,
  onPrinterConnected,
  printTarget,
}) => {
  const [printingDirect, setPrintingDirect] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<BluetoothPrinterDevice | null>(null);
  const [config, setConfig] = useState<BluetoothPrinterConfig>({
    paperWidth: '80mm',
    copies: 1,
    autoPrintKot: false,
    autoPrintBill: true,
  });
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (visible) {
      setConnectedDevice(bluetoothThermalService.getConnectedPrinter());
      setConfig(bluetoothThermalService.getConfig());
    }
  }, [visible]);

  const handleDirectPrintExisting = async () => {
    setPrintingDirect(true);
    try {
      // 1. Prompt and ensure Bluetooth & Location permissions on Android
      await requestBluetoothPermissions();

      if (printTarget) {
        if (printTarget.type === 'BILL' && printTarget.bill) {
          const res = await bluetoothThermalService.printBill(
            printTarget.bill,
            printTarget.paymentInfo,
            printTarget.settings
          );
          Alert.alert(
            'Receipt Printed 🖨️',
            `Invoice #${printTarget.bill.billNumber} dispatched to ${res.printerName}!`,
            [{ text: 'OK', onPress: onClose }]
          );
          return;
        } else if (printTarget.type === 'KOT' && printTarget.kot) {
          const res = await bluetoothThermalService.printKot(
            printTarget.kot,
            printTarget.settings
          );
          const tNum = printTarget.kot.kotNumber || printTarget.kot.orderNumber || `KOT #${printTarget.kot.id}`;
          Alert.alert(
            'KOT Ticket Printed 🖨️',
            `Ticket ${tNum} dispatched to ${res.printerName}!`,
            [{ text: 'OK', onPress: onClose }]
          );
          return;
        }
      } else {
        await bluetoothThermalService.printTestSlip();
        Alert.alert('Test Slip Sent 🖨️', 'Test slip dispatched to Bluetooth printer!');
      }
    } catch (e: any) {
      Alert.alert('Print Notice', e?.message || 'Failed to dispatch print job.');
    } finally {
      setPrintingDirect(false);
    }
  };

  const handleOpenPhoneBluetooth = async () => {
    try {
      if (Platform.OS === 'android') {
        await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
      } else {
        await Linking.openURL('App-Prefs:Bluetooth');
      }
    } catch (e) {
      Alert.alert(
        'Phone Bluetooth Settings',
        'Please open phone Settings > Bluetooth to pair your thermal printer.'
      );
    }
  };

  const handleDisconnect = async () => {
    try {
      await bluetoothThermalService.disconnect();
      setConnectedDevice(null);
      Alert.alert('Disconnected', 'Printer disconnected.');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to disconnect');
    }
  };

  const handlePaperWidthChange = async (width: '58mm' | '80mm') => {
    const updated = { ...config, paperWidth: width };
    setConfig(updated);
    await bluetoothThermalService.updateConfig({ paperWidth: width });
  };

  const handleCopiesChange = async (copies: number) => {
    const updated = { ...config, copies };
    setConfig(updated);
    await bluetoothThermalService.updateConfig({ copies });
  };

  const handleTestPrint = async () => {
    setTesting(true);
    try {
      await bluetoothThermalService.printTestSlip(printTarget?.settings);
      Alert.alert('Test Print Sent ✅', 'Test slip sent to Bluetooth print spooler.');
    } catch (e: any) {
      Alert.alert('Print Error', e?.message || 'Failed to print test slip');
    } finally {
      setTesting(false);
    }
  };

  const targetDescription = printTarget
    ? printTarget.type === 'KOT'
      ? `KOT Ticket ${printTarget.kot?.kotNumber || printTarget.kot?.orderNumber || ''}`
      : `Bill #${printTarget.bill?.billNumber || ''}`
    : null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <View style={styles.headerIconCircle}>
                <Feather name="bluetooth" size={18} color="#C18553" />
              </View>
              <View>
                <Text style={styles.headerTitle}>
                  {printTarget ? 'Connect Thermal Printer' : 'Bluetooth Thermal Printer'}
                </Text>
                <Text style={styles.headerSub}>
                  {printTarget
                    ? `Tap your printer to print ${targetDescription}`
                    : 'Wireless KOT & Bill Receipt Setup'}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color="#332218" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Status Card */}
            <View style={[styles.statusCard, styles.statusCardConnected]}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: '#218653' }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>Real Bluetooth Thermal Ready</Text>
                  <Text style={styles.statusDeviceName}>
                    Auto-discovers paired thermal printers on your Android device
                  </Text>
                </View>
                <TouchableOpacity style={styles.bluetoothSettingsBtn} onPress={handleOpenPhoneBluetooth}>
                  <Feather name="bluetooth" size={13} color="#C18553" />
                  <Text style={styles.bluetoothSettingsBtnText}>Pair Devices</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Paper Width & Copies Selection */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Paper Width (Thermal Roll)</Text>
              <View style={styles.pillRow}>
                <TouchableOpacity
                  style={[styles.pillBtn, config.paperWidth === '58mm' && styles.pillBtnActive]}
                  onPress={() => handlePaperWidthChange('58mm')}
                >
                  <Text style={[styles.pillBtnText, config.paperWidth === '58mm' && styles.pillBtnTextActive]}>
                    58mm (2-Inch Mini)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.pillBtn, config.paperWidth === '80mm' && styles.pillBtnActive]}
                  onPress={() => handlePaperWidthChange('80mm')}
                >
                  <Text style={[styles.pillBtnText, config.paperWidth === '80mm' && styles.pillBtnTextActive]}>
                    80mm (3-Inch Standard)
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.sectionTitle, { marginTop: 10 }]}>Receipt Copies</Text>
              <View style={styles.copiesRow}>
                {[1, 2].map((num) => (
                  <TouchableOpacity
                    key={num}
                    style={[styles.copyBtn, config.copies === num && styles.copyBtnActive]}
                    onPress={() => handleCopiesChange(num)}
                  >
                    <Text style={[styles.copyBtnText, config.copies === num && styles.copyBtnTextActive]}>
                      {num} {num === 1 ? 'Copy (Customer)' : 'Copies (Customer + Store)'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Real Hardware Print Actions */}
            <View style={styles.sectionBox}>
              <View style={styles.scanHeader}>
                <View>
                  <Text style={styles.sectionTitle}>Real Bluetooth Thermal Hardware</Text>
                  <Text style={styles.sectionSub}>
                    Direct wireless printing via Android Bluetooth Service
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.refreshScanBtn}
                  onPress={handleDirectPrintExisting}
                  disabled={printingDirect}
                >
                  <Feather name="bluetooth" size={13} color="#C18553" />
                  <Text style={styles.refreshScanText}>Direct Scan</Text>
                </TouchableOpacity>
              </View>

              {/* 1. Primary Direct Bluetooth Print Spooler */}
              <TouchableOpacity
                style={[styles.systemPrintCard, { backgroundColor: '#F3F9F4', borderColor: '#218653' }]}
                onPress={handleDirectPrintExisting}
                disabled={printingDirect}
                activeOpacity={0.7}
              >
                <View style={[styles.systemPrintIconWrap, { backgroundColor: '#218653' }]}>
                  {printingDirect ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Feather name="printer" size={20} color="#FFFFFF" />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.systemPrintTitle}>Scan & Print to Bluetooth Printer</Text>
                    <View style={styles.readyBadge}>
                      <Text style={styles.readyBadgeText}>AUTO-DISCOVERY</Text>
                    </View>
                  </View>
                  <Text style={styles.systemPrintSub}>
                    Directly queries phone Bluetooth and displays all available real thermal printers to print immediately.
                  </Text>
                </View>
                <View style={[styles.systemPrintBtn, { backgroundColor: '#218653' }]}>
                  <Text style={styles.systemPrintBtnText}>{printTarget ? 'Print Bill' : 'Print Slip'}</Text>
                </View>
              </TouchableOpacity>

              {/* 2. RawBT ESC/POS Driver Intent */}
              <TouchableOpacity
                style={[styles.systemPrintCard, { borderColor: '#E8CFB8', marginTop: 8 }]}
                onPress={handleDirectPrintExisting}
                disabled={printingDirect}
                activeOpacity={0.7}
              >
                <View style={styles.systemPrintIconWrap}>
                  <Feather name="zap" size={20} color="#C18553" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.systemPrintTitle}>RawBT ESC/POS Direct Driver</Text>
                  <Text style={styles.systemPrintSub}>
                    Sends raw ESC/POS bytes straight to your paired Bluetooth printer via RawBT driver with zero prompts.
                  </Text>
                </View>
                <View style={[styles.systemPrintBtn, { backgroundColor: '#332218' }]}>
                  <Text style={styles.systemPrintBtnText}>RawBT</Text>
                </View>
              </TouchableOpacity>

              {/* 3. Android Phone Bluetooth Settings */}
              <TouchableOpacity
                style={[styles.systemPrintCard, { borderColor: '#E8CFB8', marginTop: 8 }]}
                onPress={handleOpenPhoneBluetooth}
                activeOpacity={0.7}
              >
                <View style={styles.systemPrintIconWrap}>
                  <Feather name="settings" size={20} color="#7B6252" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.systemPrintTitle}>Open Phone Bluetooth Settings</Text>
                  <Text style={styles.systemPrintSub}>
                    Naye thermal printer ko phone ke Bluetooth me pair karne ke liye direct Android settings kholein.
                  </Text>
                </View>
                <Feather name="external-link" size={16} color="#7B6252" />
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.testBtn}
              onPress={handleTestPrint}
              disabled={testing}
            >
              {testing ? (
                <ActivityIndicator size="small" color="#332218" />
              ) : (
                <>
                  <Feather name="printer" size={15} color="#332218" />
                  <Text style={styles.testBtnText}>Test Slip</Text>
                </>
              )}
            </TouchableOpacity>

            <GsapPressable style={styles.doneBtn} onPress={onClose}>
              <Text style={styles.doneBtnText}>Close</Text>
            </GsapPressable>
          </View>
        </View>
      </View>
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
  header: {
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
    gap: 10,
  },
  headerIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FAF0E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#332218',
  },
  headerSub: {
    fontSize: 11,
    color: '#7B6252',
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
    gap: 12,
  },
  statusCard: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
  },
  statusCardConnected: {
    backgroundColor: '#EDF5EE',
    borderColor: '#CCE6D1',
  },
  statusCardDisconnected: {
    backgroundColor: '#FAF0E4',
    borderColor: '#E8CFB8',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#332218',
  },
  statusDeviceName: {
    fontSize: 11,
    color: '#7B6252',
    marginTop: 1,
  },
  bluetoothSettingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
  },
  bluetoothSettingsBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C18553',
  },
  instantPrintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#218653',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginTop: 12,
  },
  instantPrintBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  disconnectBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C74646',
  },
  disconnectText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C74646',
  },
  sectionBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EEDFCF',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
  },
  sectionSub: {
    fontSize: 10,
    color: '#9E8575',
    marginTop: 1,
  },
  systemPrintCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 12,
    backgroundColor: '#FAF0E4',
    borderWidth: 1.5,
    borderColor: '#C18553',
    marginBottom: 4,
  },
  systemPrintIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  systemPrintTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
  },
  systemPrintSub: {
    fontSize: 10,
    color: '#7B6252',
    marginTop: 2,
    lineHeight: 13,
  },
  readyBadge: {
    backgroundColor: '#218653',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  readyBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  systemPrintBtn: {
    backgroundColor: '#C18553',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  systemPrintBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  customBadge: {
    backgroundColor: '#C18553',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  customBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  widthBadge: {
    backgroundColor: '#EBE3DA',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  widthBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#7B6252',
  },
  deleteCustomBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#FAF0E4',
  },
  presetHelpText: {
    fontSize: 10,
    color: '#7B6252',
    marginBottom: 2,
  },
  presetChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  presetChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2DCD4',
  },
  presetChipActive: {
    backgroundColor: '#C18553',
    borderColor: '#C18553',
  },
  presetChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7B6252',
  },
  presetChipTextActive: {
    color: '#FFFFFF',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EEDFCF',
    backgroundColor: '#FAF0E4',
  },
  pillBtnActive: {
    backgroundColor: '#332218',
    borderColor: '#332218',
  },
  pillBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7B6252',
  },
  pillBtnTextActive: {
    color: '#FFFFFF',
  },
  copiesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  copyBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#EEDFCF',
    backgroundColor: '#FAF0E4',
  },
  copyBtnActive: {
    backgroundColor: '#C18553',
    borderColor: '#C18553',
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7B6252',
  },
  copyBtnTextActive: {
    color: '#FFFFFF',
  },
  scanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refreshScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#FAF0E4',
  },
  refreshScanText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C18553',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 6,
    paddingHorizontal: 16,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#332218',
    marginTop: 4,
  },
  emptyText: {
    fontSize: 11,
    color: '#9E8575',
    textAlign: 'center',
    lineHeight: 15,
  },
  scanPromptBtn: {
    marginTop: 8,
    backgroundColor: '#C18553',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  scanPromptBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  printerList: {
    gap: 8,
  },
  printerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#EEDFCF',
  },
  printerItemActive: {
    borderColor: '#218653',
    backgroundColor: '#F3F9F4',
  },
  printerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  printerName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
  },
  printerAddr: {
    fontSize: 10,
    color: '#9E8575',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  connectBtn: {
    backgroundColor: '#332218',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  connectBtnActive: {
    backgroundColor: '#218653',
  },
  connectBtnPrintMode: {
    backgroundColor: '#C18553',
  },
  connectBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  showAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#C18553',
    backgroundColor: '#FAF0E4',
    marginTop: 6,
  },
  showAddBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C18553',
  },
  addCustomCard: {
    backgroundColor: '#FAF0E4',
    padding: 12,
    borderRadius: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: '#EEDFCF',
    marginTop: 6,
  },
  addCustomTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
  },
  customInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2DCD4',
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
    color: '#332218',
  },
  cancelCustomBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#EBE3DA',
  },
  cancelCustomText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7B6252',
  },
  saveCustomBtn: {
    flex: 1.5,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#332218',
  },
  saveCustomText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EBE3DA',
    backgroundColor: '#FFFFFF',
  },
  testBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#C18553',
    backgroundColor: '#FAF0E4',
  },
  testBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#332218',
  },
  doneBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#332218',
  },
  doneBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
