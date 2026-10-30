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
} from '../services/bluetoothThermalPrinterService';
import { COLORS, FONT_SIZES, RADIUS, SHADOWS, SPACING } from '../theme/cafeTheme';
import { GsapPressable } from './GsapScreenWrapper';

interface BluetoothPrinterModalProps {
  visible: boolean;
  onClose: () => void;
  onPrinterConnected?: (device: BluetoothPrinterDevice) => void;
}

export const BluetoothPrinterModal: React.FC<BluetoothPrinterModalProps> = ({
  visible,
  onClose,
  onPrinterConnected,
}) => {
  const [printers, setPrinters] = useState<BluetoothPrinterDevice[]>([]);
  const [scanning, setScanning] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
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
      handleScan();
    }
  }, [visible]);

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

  const handleConnect = async (printer: BluetoothPrinterDevice) => {
    setConnectingId(printer.id);
    try {
      await bluetoothThermalService.connect(printer);
      const updated = bluetoothThermalService.getConnectedPrinter();
      setConnectedDevice(updated);
      if (updated && onPrinterConnected) {
        onPrinterConnected(updated);
      }
      Alert.alert('Connected! 🖨️', `Connected to ${printer.name}`);
    } catch (e: any) {
      Alert.alert('Connection Error', e?.message || 'Failed to connect printer');
    } finally {
      setConnectingId(null);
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.sheetContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <Feather name="bluetooth" size={20} color="#C18553" />
              <View>
                <Text style={styles.headerTitle}>Bluetooth Thermal Printer</Text>
                <Text style={styles.headerSub}>Wireless KOT & Bill Receipt Setup</Text>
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
                <Text style={styles.sectionTitle}>Available Bluetooth Printers</Text>
                <TouchableOpacity
                  style={styles.refreshScanBtn}
                  onPress={handleScan}
                  disabled={scanning}
                >
                  {scanning ? (
                    <ActivityIndicator size="small" color="#C18553" />
                  ) : (
                    <>
                      <Feather name="refresh-cw" size={13} color="#C18553" />
                      <Text style={styles.refreshScanText}>Scan Nearby</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {printers.length === 0 ? (
                <View style={styles.emptyWrap}>
                  <Feather name="radio" size={24} color="#A8998C" />
                  <Text style={styles.emptyText}>No Bluetooth thermal printer detected nearby.</Text>
                </View>
              ) : (
                <View style={styles.printerList}>
                  {printers.map((p) => {
                    const isConnected = connectedDevice?.id === p.id;
                    const isConnecting = connectingId === p.id;

                    return (
                      <View key={p.id} style={styles.printerItem}>
                        <View style={styles.printerIconWrap}>
                          <Feather name="printer" size={18} color="#332218" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.printerName}>{p.name}</Text>
                          {p.address ? <Text style={styles.printerAddr}>{p.address}</Text> : null}
                        </View>

                        {isConnected ? (
                          <View style={styles.connectedBadge}>
                            <Feather name="check" size={13} color="#218653" />
                            <Text style={styles.connectedBadgeText}>Paired</Text>
                          </View>
                        ) : (
                          <TouchableOpacity
                            style={styles.connectBtn}
                            onPress={() => handleConnect(p)}
                            disabled={isConnecting}
                          >
                            {isConnecting ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                              <Text style={styles.connectBtnText}>Connect</Text>
                            )}
                          </TouchableOpacity>
                        )}
                      </View>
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
              <Text style={styles.doneBtnText}>Done</Text>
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
  headerTitle: {
    fontSize: 16,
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
    paddingVertical: 6,
    borderRadius: 6,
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
