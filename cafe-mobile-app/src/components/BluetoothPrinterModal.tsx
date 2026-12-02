import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Platform,
  Linking,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useCafeLanguage } from '../utils/useCafeLanguage';
import {
  bluetoothThermalService,
  BluetoothPrinterDevice,
  BluetoothPrinterConfig,
  requestBluetoothPermissions,
} from '../services/bluetoothThermalPrinterService';
import { GsapPressable } from './GsapScreenWrapper';
import { CafeBill, CafeKOT, CafeSettingsConfig } from '../types';

interface PrintTarget {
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
  const { language, tr } = useCafeLanguage();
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
  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customAddress, setCustomAddress] = useState('');

  useEffect(() => {
    if (visible) {
      setConnectedDevice(bluetoothThermalService.getConnectedPrinter());
      setConfig(bluetoothThermalService.getConfig());
      handleScanPrinters();
    }
  }, [visible]);

  const handleScanPrinters = async () => {
    setScanning(true);
    try {
      await requestBluetoothPermissions();
      const list = await bluetoothThermalService.scanForPrinters();
      setPrinters(list);
    } catch (e: any) {
      console.warn('Scan printers error:', e);
    } finally {
      setScanning(false);
    }
  };

  const handleSelectPrinter = async (printer: BluetoothPrinterDevice) => {
    setConnectingId(printer.id);
    try {
      await bluetoothThermalService.connect(printer);
      const updated = bluetoothThermalService.getConnectedPrinter();
      setConnectedDevice(updated);
      if (updated && onPrinterConnected) {
        onPrinterConnected(updated);
      }

      // Re-scan to update connection status badges
      const list = await bluetoothThermalService.scanForPrinters();
      setPrinters(list);

      Alert.alert('Printer Connected 🖨️', `Connected to ${printer.name}`);
    } catch (e: any) {
      Alert.alert('Connection Failed', e?.message || 'Could not connect to printer.');
    } finally {
      setConnectingId(null);
    }
  };

  const handleOpenPhoneBluetooth = async () => {
    try {
      if (Platform.OS === 'android') {
        await Linking.sendIntent('android.settings.BLUETOOTH_SETTINGS');
      } else {
        const canOpenPrefs = await Linking.canOpenURL('App-Prefs:Bluetooth').catch(() => false);
        if (canOpenPrefs) {
          await Linking.openURL('App-Prefs:Bluetooth');
        } else {
          await Linking.openSettings();
        }
      }
    } catch (e) {
      Alert.alert(
        'Bluetooth Settings',
        'Please open device Settings > Bluetooth to pair your thermal printer.'
      );
    }
  };

  const handleDisconnect = async () => {
    try {
      await bluetoothThermalService.disconnect();
      setConnectedDevice(null);
      const list = await bluetoothThermalService.scanForPrinters();
      setPrinters(list);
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
      Alert.alert('Test Print Sent ✅', 'Test slip dispatched to Bluetooth thermal printer.');
    } catch (e: any) {
      Alert.alert('Print Error', e?.message || 'Failed to print test slip');
    } finally {
      setTesting(false);
    }
  };

  const handleSaveCustom = async () => {
    if (!customName.trim()) {
      Alert.alert('Name Required', 'Please enter a name for the printer.');
      return;
    }
    try {
      const created = await bluetoothThermalService.addCustomPrinter(customName.trim(), customAddress.trim());
      setCustomName('');
      setCustomAddress('');
      setShowAddCustom(false);
      await handleScanPrinters();
      await handleSelectPrinter(created);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to add printer');
    }
  };

  const handleDeleteCustom = async (id: string) => {
    await bluetoothThermalService.removeCustomPrinter(id);
    await handleScanPrinters();
  };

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
                <Text style={styles.headerTitle}>{tr('Bluetooth Thermal Printer Setup')}</Text>
                <Text style={styles.headerSub}>{tr('Wireless KOT & Bill Receipt Configuration')}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Feather name="x" size={20} color="#332218" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {/* Active Status Card */}
            <View style={[styles.statusCard, connectedDevice ? styles.statusCardConnected : styles.statusCardDisconnected]}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: connectedDevice ? '#218653' : '#C18553' }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.statusTitle}>
                    {connectedDevice ? tr('Thermal Printer Connected') : tr('No Printer Connected')}
                  </Text>
                  <Text style={styles.statusDeviceName}>
                    {connectedDevice ? `${connectedDevice.name} (${connectedDevice.address || 'Active'})` : 'Select or pair a Bluetooth thermal printer below'}
                  </Text>
                </View>
                {connectedDevice ? (
                  <TouchableOpacity style={styles.disconnectBtn} onPress={handleDisconnect}>
                    <Text style={styles.disconnectText}>{tr('Disconnect')}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.bluetoothSettingsBtn} onPress={handleOpenPhoneBluetooth}>
                    <Feather name="bluetooth" size={13} color="#C18553" />
                    <Text style={styles.bluetoothSettingsBtnText}>{tr('Pair Devices')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Paper Width & Copies Selection */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>{tr('Paper Width (Thermal Roll)')}</Text>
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

              <Text style={[styles.sectionTitle, { marginTop: 10 }]}>{tr('Receipt Copies')}</Text>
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

            {/* Paired Hardware Printers List */}
            <View style={styles.sectionBox}>
              <View style={styles.scanHeader}>
                <View>
                  <Text style={styles.sectionTitle}>{tr('Available Bluetooth Thermal Printers')}</Text>
                  <Text style={styles.sectionSub}>Scans real paired devices via Android Bluetooth Classic</Text>
                </View>
                <TouchableOpacity
                  style={styles.refreshScanBtn}
                  onPress={handleScanPrinters}
                  disabled={scanning}
                >
                  {scanning ? (
                    <ActivityIndicator size="small" color="#C18553" />
                  ) : (
                    <>
                      <Feather name="refresh-cw" size={13} color="#C18553" />
                      <Text style={styles.refreshScanText}>{tr('Scan')}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {printers.length === 0 && !scanning ? (
                <View style={styles.emptyWrap}>
                  <Feather name="bluetooth" size={32} color="#D4C8BC" />
                  <Text style={styles.emptyTitle}>No Paired Thermal Printers Found</Text>
                  <Text style={styles.emptyText}>
                    Please turn on your thermal printer and pair it first in your phone's Bluetooth settings (PIN: 0000 or 1234).
                  </Text>
                  <TouchableOpacity style={styles.bluetoothSettingsBtn} onPress={handleOpenPhoneBluetooth}>
                    <Feather name="settings" size={13} color="#C18553" />
                    <Text style={styles.bluetoothSettingsBtnText}>Open Phone Bluetooth Settings</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={{ gap: 8 }}>
                  {printers.map((item) => {
                    const isConnected = connectedDevice?.id === item.id || connectedDevice?.address === item.address;
                    const isConnecting = connectingId === item.id;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.printerItemCard,
                          isConnected && styles.printerItemCardConnected,
                        ]}
                        onPress={() => handleSelectPrinter(item)}
                        disabled={isConnecting}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.printerIconWrap, isConnected && { backgroundColor: '#218653' }]}>
                          <Feather name="printer" size={18} color={isConnected ? '#FFFFFF' : '#C18553'} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={styles.printerItemTitle}>{item.name}</Text>
                            {item.bonded && (
                              <View style={styles.bondedBadge}>
                                <Text style={styles.bondedBadgeText}>PAIRED</Text>
                              </View>
                            )}
                            {item.isCustom && (
                              <View style={styles.customBadge}>
                                <Text style={styles.customBadgeText}>MANUAL</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.printerItemSub}>
                            {item.address || 'Standard RFCOMM / SPP'}
                          </Text>
                        </View>

                        {isConnecting ? (
                          <ActivityIndicator size="small" color="#C18553" />
                        ) : isConnected ? (
                          <View style={styles.connectedBadge}>
                            <Feather name="check" size={12} color="#218653" />
                            <Text style={styles.connectedBadgeText}>ACTIVE</Text>
                          </View>
                        ) : (
                          <View style={styles.connectBtn}>
                            <Text style={styles.connectBtnText}>Connect</Text>
                          </View>
                        )}

                        {item.isCustom && (
                          <TouchableOpacity
                            onPress={() => handleDeleteCustom(item.id)}
                            style={styles.deleteCustomBtn}
                          >
                            <Feather name="trash-2" size={14} color="#C74646" />
                          </TouchableOpacity>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Add Custom / MAC Address Toggle */}
              {!showAddCustom ? (
                <TouchableOpacity
                  style={styles.showAddBtn}
                  onPress={() => setShowAddCustom(true)}
                  activeOpacity={0.7}
                >
                  <Feather name="plus-circle" size={14} color="#C18553" />
                  <Text style={styles.showAddBtnText}>Add Printer by Device Name or MAC Address</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.addCustomCard}>
                  <Text style={styles.addCustomTitle}>Add Thermal Printer</Text>
                  <TextInput
                    style={styles.customInput}
                    placeholder="Printer Name (e.g. POS-58, MPT-II, Epson)"
                    placeholderTextColor="#9E8575"
                    value={customName}
                    onChangeText={setCustomName}
                  />
                  <TextInput
                    style={styles.customInput}
                    placeholder="MAC Address (optional, e.g. 00:11:22:33:44:55)"
                    placeholderTextColor="#9E8575"
                    value={customAddress}
                    onChangeText={setCustomAddress}
                    autoCapitalize="characters"
                  />
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                    <TouchableOpacity
                      style={styles.cancelCustomBtn}
                      onPress={() => setShowAddCustom(false)}
                    >
                      <Text style={styles.cancelCustomText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.saveCustomBtn}
                      onPress={handleSaveCustom}
                    >
                      <Text style={styles.saveCustomText}>Save & Connect</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.testBtn}
              onPress={handleTestPrint}
              disabled={testing || !connectedDevice}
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
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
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
    borderColor: '#EBE3DA',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
    marginBottom: 2,
  },
  sectionSub: {
    fontSize: 10,
    color: '#7B6252',
    marginBottom: 8,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 6,
  },
  pillBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
    alignItems: 'center',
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
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
    alignItems: 'center',
  },
  copyBtnActive: {
    backgroundColor: '#332218',
    borderColor: '#332218',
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
    marginBottom: 10,
  },
  refreshScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
  },
  refreshScanText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C18553',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 8,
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
  printerItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
  },
  printerItemCardConnected: {
    backgroundColor: '#EDF5EE',
    borderColor: '#218653',
  },
  printerIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  printerItemTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
  },
  printerItemSub: {
    fontSize: 10,
    color: '#7B6252',
    marginTop: 1,
  },
  bondedBadge: {
    backgroundColor: '#218653',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  bondedBadgeText: {
    fontSize: 8,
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
  connectBtn: {
    backgroundColor: '#332218',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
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
    backgroundColor: '#CCE6D1',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  connectedBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#218653',
  },
  deleteCustomBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#FAF0E4',
    marginLeft: 4,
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
    marginTop: 8,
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
    marginTop: 8,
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
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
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
    borderRadius: 10,
    backgroundColor: '#FAF0E4',
    borderWidth: 1,
    borderColor: '#E8CFB8',
  },
  testBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#332218',
  },
  doneBtn: {
    flex: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#332218',
  },
  doneBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
