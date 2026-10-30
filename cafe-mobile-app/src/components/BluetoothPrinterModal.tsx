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
  Platform,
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
  const [printers, setPrinters] = useState<BluetoothPrinterDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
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
      handleScanWithPermissions();
    }
  }, [visible]);

  const handleScanWithPermissions = async () => {
    const hasPerm = await requestBluetoothPermissions();
    if (!hasPerm) {
      Alert.alert(
        'Bluetooth Permission Needed',
        'Please allow Bluetooth scanning to connect to your thermal printer.'
      );
      return;
    }
    handleScan();
  };

  const handleScan = async () => {
    setScanning(true);
    try {
      const list = await bluetoothThermalService.scanForPrinters();
      setPrinters(list);
    } catch (e: any) {
      Alert.alert('Scan Failed', e?.message || 'Unable to scan for Bluetooth devices');
    } finally {
      setScanning(false);
    }
  };

  const handleSelectAndPrint = async (printer: BluetoothPrinterDevice) => {
    setConnectingId(printer.id);
    try {
      await bluetoothThermalService.connect(printer);
      const updated = bluetoothThermalService.getConnectedPrinter();
      setConnectedDevice(updated);
      if (updated && onPrinterConnected) {
        onPrinterConnected(updated);
      }

      // If user came here to print a specific receipt, immediately send to printer
      if (printTarget) {
        if (printTarget.type === 'BILL' && printTarget.bill) {
          const res = await bluetoothThermalService.printBill(
            printTarget.bill,
            printTarget.paymentInfo,
            printTarget.settings
          );
          Alert.alert(
            'Printout Dispatched 🖨️',
            `Bill #${printTarget.bill.billNumber} successfully sent to ${res.printerName}!`,
            [{ text: 'OK', onPress: onClose }]
          );
          return;
        } else if (printTarget.type === 'KOT' && printTarget.kot) {
          const res = await bluetoothThermalService.printKot(
            printTarget.kot,
            printTarget.settings
          );
          const tNum = printTarget.kot.orderNumber || `KOT #${printTarget.kot.id}`;
          Alert.alert(
            'KOT Printed 🖨️',
            `Kitchen Ticket ${tNum} successfully sent to ${res.printerName}!`,
            [{ text: 'OK', onPress: onClose }]
          );
          return;
        }
      }

      Alert.alert('Connected! 🖨️', `Connected to ${printer.name}`);
    } catch (e: any) {
      Alert.alert('Printer Error', e?.message || 'Failed to connect or print');
    } finally {
      setConnectingId(null);
    }
  };

  const handleDirectPrintExisting = async () => {
    if (!connectedDevice || !printTarget) return;
    setPrintingDirect(true);
    try {
      if (printTarget.type === 'BILL' && printTarget.bill) {
        const res = await bluetoothThermalService.printBill(
          printTarget.bill,
          printTarget.paymentInfo,
          printTarget.settings
        );
        Alert.alert(
          'Printout Dispatched 🖨️',
          `Bill #${printTarget.bill.billNumber} sent to ${res.printerName}!`,
          [{ text: 'OK', onPress: onClose }]
        );
      } else if (printTarget.type === 'KOT' && printTarget.kot) {
        const res = await bluetoothThermalService.printKot(
          printTarget.kot,
          printTarget.settings
        );
        const tNum = printTarget.kot.orderNumber || `KOT #${printTarget.kot.id}`;
        Alert.alert(
          'KOT Printed 🖨️',
          `Kitchen Ticket ${tNum} sent to ${res.printerName}!`,
          [{ text: 'OK', onPress: onClose }]
        );
      }
    } catch (e: any) {
      Alert.alert('Print Error', e?.message || 'Failed to print on connected device.');
    } finally {
      setPrintingDirect(false);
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

  const handleToggleAutoPrint = async (field: 'autoPrintKot' | 'autoPrintBill') => {
    const updated = { ...config, [field]: !config[field] };
    setConfig(updated);
    await bluetoothThermalService.updateConfig({ [field]: updated[field] });
  };

  const handleTestPrint = async () => {
    setTesting(true);
    try {
      await bluetoothThermalService.printTestSlip();
      Alert.alert('Test Print Sent ✅', `Test slip printed on ${connectedDevice?.name || 'Bluetooth Printer'}`);
    } catch (e: any) {
      Alert.alert('Print Error', e?.message || 'Failed to print test slip');
    } finally {
      setTesting(false);
    }
  };

  const targetDescription = printTarget
    ? printTarget.type === 'KOT'
      ? `KOT Ticket ${printTarget.kot?.orderNumber || ''}`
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
                <Feather name="printer" size={18} color="#C18553" />
              </View>
              <View>
                <Text style={styles.headerTitle}>
                  {printTarget ? 'Select Thermal Printer to Print' : 'Bluetooth Thermal Printer'}
                </Text>
                <Text style={styles.headerSub}>
                  {printTarget
                    ? `Printing ${targetDescription} • Tap device below`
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
            <View style={[styles.statusCard, connectedDevice ? styles.statusCardConnected : styles.statusCardDisconnected]}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: connectedDevice ? '#218653' : '#C74646' }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>
                    {connectedDevice ? 'Printer Connected' : 'No Printer Paired'}
                  </Text>
                  <Text style={styles.statusDeviceName}>
                    {connectedDevice?.name || 'Pair a Bluetooth thermal printer below'}
                  </Text>
                </View>
                {connectedDevice ? (
                  <TouchableOpacity style={styles.disconnectBtn} onPress={handleDisconnect}>
                    <Text style={styles.disconnectText}>Disconnect</Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Instant Print Button if already connected and target is present */}
              {connectedDevice && printTarget && (
                <TouchableOpacity
                  style={styles.instantPrintBtn}
                  onPress={handleDirectPrintExisting}
                  disabled={printingDirect}
                >
                  {printingDirect ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Feather name="printer" size={16} color="#FFFFFF" />
                      <Text style={styles.instantPrintBtnText}>
                        Print {targetDescription} to {connectedDevice.name} 🖨️
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>

            {/* Paper Width & Settings */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Paper Width (Thermal Roll)</Text>
              <View style={styles.pillRow}>
                <TouchableOpacity
                  style={[styles.pillBtn, config.paperWidth === '58mm' && styles.pillBtnActive]}
                  onPress={() => handlePaperWidthChange('58mm')}
                >
                  <Text style={[styles.pillBtnText, config.paperWidth === '58mm' && styles.pillBtnTextActive]}>
                    58mm (2 Inch Compact)
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.pillBtn, config.paperWidth === '80mm' && styles.pillBtnActive]}
                  onPress={() => handlePaperWidthChange('80mm')}
                >
                  <Text style={[styles.pillBtnText, config.paperWidth === '80mm' && styles.pillBtnTextActive]}>
                    80mm (3 Inch Standard)
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Receipt Copies</Text>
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

              <Text style={[styles.sectionTitle, { marginTop: 12 }]}>Auto-Print Preferences</Text>
              <View style={styles.toggleRow}>
                <TouchableOpacity
                  style={[styles.toggleBtn, config.autoPrintKot && styles.toggleBtnActive]}
                  onPress={() => handleToggleAutoPrint('autoPrintKot')}
                >
                  <Feather
                    name={config.autoPrintKot ? 'check-square' : 'square'}
                    size={16}
                    color={config.autoPrintKot ? '#218653' : '#7B6252'}
                  />
                  <Text style={styles.toggleLabel}>Auto-print KOT when order is placed</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.toggleBtn, config.autoPrintBill && styles.toggleBtnActive]}
                  onPress={() => handleToggleAutoPrint('autoPrintBill')}
                >
                  <Feather
                    name={config.autoPrintBill ? 'check-square' : 'square'}
                    size={16}
                    color={config.autoPrintBill ? '#218653' : '#7B6252'}
                  />
                  <Text style={styles.toggleLabel}>Auto-print Bill when payment is settled</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Discovered / Available Devices */}
            <View style={styles.sectionBox}>
              <View style={styles.scanHeader}>
                <Text style={styles.sectionTitle}>
                  {printTarget ? 'Tap Printer to Print Instantly' : 'Available Bluetooth Printers'}
                </Text>
                <TouchableOpacity
                  style={styles.refreshScanBtn}
                  onPress={handleScanWithPermissions}
                  disabled={scanning}
                >
                  {scanning ? (
                    <ActivityIndicator size="small" color="#C18553" />
                  ) : (
                    <>
                      <Feather name="refresh-cw" size={13} color="#C18553" />
                      <Text style={styles.refreshScanText}>Scan Devices</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {printers.length === 0 ? (
                <View style={styles.emptyWrap}>
                  <Feather name="radio" size={24} color="#A8998C" />
                  <Text style={styles.emptyText}>No Bluetooth thermal printer detected nearby.</Text>
                  <TouchableOpacity style={styles.scanPromptBtn} onPress={handleScanWithPermissions}>
                    <Text style={styles.scanPromptBtnText}>Grant Permission & Scan</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.printerList}>
                  {printers.map((p) => {
                    const isConnected = connectedDevice?.id === p.id;
                    const isConnecting = connectingId === p.id;

                    return (
                      <TouchableOpacity
                        key={p.id}
                        style={[styles.printerItem, isConnected && styles.printerItemActive]}
                        onPress={() => handleSelectAndPrint(p)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.printerIconWrap}>
                          <Feather name="printer" size={18} color="#332218" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.printerName}>{p.name}</Text>
                          {p.address ? <Text style={styles.printerAddr}>{p.address}</Text> : null}
                        </View>

                        <View
                          style={[
                            styles.connectBtn,
                            isConnected && styles.connectBtnActive,
                            printTarget ? styles.connectBtnPrintMode : null,
                          ]}
                        >
                          {isConnecting ? (
                            <ActivityIndicator size="small" color="#FFFFFF" />
                          ) : (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                              <Feather
                                name={printTarget ? 'printer' : isConnected ? 'check' : 'link'}
                                size={12}
                                color="#FFFFFF"
                              />
                              <Text style={styles.connectBtnText}>
                                {printTarget ? 'Print Now' : isConnected ? 'Paired' : 'Connect'}
                              </Text>
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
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
                  <Feather name="printer" size={16} color="#332218" />
                  <Text style={styles.testBtnText}>Test Print Slip</Text>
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
  toggleRow: {
    gap: 8,
    marginTop: 2,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  toggleBtnActive: {},
  toggleLabel: {
    fontSize: 12,
    color: '#332218',
    fontWeight: '600',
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
  },
  emptyText: {
    fontSize: 12,
    color: '#9E8575',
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
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EDF5EE',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CCE6D1',
  },
  connectedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#218653',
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
