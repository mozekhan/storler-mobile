// components/print/BluetoothPrinterModal.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Switch,
} from 'react-native';
import {
  Bluetooth,
  BluetoothOff,
  CheckCircle,
  XCircle,
  RefreshCw,
  Printer,
  Scan,
  AlertTriangle,
  Bug,
} from 'lucide-react-native';
import { Colors, Spacing, Typography, BorderRadius } from '../../constants/theme';
import PrinterService from '../../services/printer/PrinterService';
import { PRINTER_TYPES } from '../../services/printer/ReceiptFormatter';

export default function BluetoothPrinterModal({
  visible,
  onClose,
  onPrintComplete,
  receiptData,
  receiptType = 'SALES',
}) {
  const [loading, setLoading] = useState(false);
  const [connectingAddr, setConnectingAddr] = useState(null);
  const [devices, setDevices] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [paperSize, setPaperSize] = useState('58mm');
  const [autoConnect, setAutoConnect] = useState(true);
  const [currentDevice, setCurrentDevice] = useState(null);
  const [detectedType, setDetectedType] = useState(PRINTER_TYPES.UNKNOWN);
  const [statusError, setStatusError] = useState('');
  const [diagnosticResults, setDiagnosticResults] = useState(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const applyConnectionStatus = useCallback((status) => {
    setIsConnected(Boolean(status?.connected));
    if (status?.connected && status?.device) {
      setCurrentDevice(status.device);
      const name = String(status.device.name || '').toUpperCase();
      if (name.includes('DATECS') || name.includes('DPP') || name.includes('BT-SPP')) {
        setDetectedType(PRINTER_TYPES.DATECS_DPP250);
      } else {
        setDetectedType(PRINTER_TYPES.GENERIC_ESCPOS);
      }
      setStatusError('');
    } else {
      setCurrentDevice(null);
      setDetectedType(PRINTER_TYPES.UNKNOWN);
    }
  }, []);

  useEffect(() => {
    const unsub = PrinterService.addConnectionListener(applyConnectionStatus);
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [applyConnectionStatus]);

  const loadSettings = useCallback(async () => {
    try {
      const [size, auto] = await Promise.all([
        PrinterService.getPaperSize(),
        PrinterService.getAutoConnect(),
      ]);
      setPaperSize(size || '58mm');
      setAutoConnect(auto !== undefined ? auto : true);
    } catch {}
  }, []);

  const mergeDevices = useCallback((incoming) => {
    if (!Array.isArray(incoming) || incoming.length === 0) return;
    setDevices((prev) => {
      const map = new Map();
      for (const d of prev) {
        if (d?.address) map.set(d.address, d);
      }
      for (const d of incoming) {
        if (d?.address) {
          const existing = map.get(d.address);
          map.set(d.address, existing ? { ...existing, ...d } : d);
        }
      }
      return Array.from(map.values());
    });
  }, []);

  const loadPairedDevices = useCallback(async () => {
    try {
      const pairedDevices = await PrinterService.getPairedDevices();
      setDevices(pairedDevices || []);
      const lastErr = PrinterService.getLastError();
      setStatusError(lastErr || '');
    } catch (error) {
      setStatusError(error?.message || 'Failed to load paired devices');
    }
  }, []);

  const initializeBluetooth = useCallback(async () => {
    setLoading(true);
    setStatusError('');
    try {
      const initialized = await PrinterService.initialize();
      const lastErr = PrinterService.getLastError();
      if (lastErr) setStatusError(lastErr);
      if (initialized) {
        await loadPairedDevices();
        applyConnectionStatus(PrinterService.getConnectionStatus());
      }
    } catch (error) {
      setStatusError(error?.message || 'Failed to initialize Bluetooth');
    } finally {
      setLoading(false);
    }
  }, [loadPairedDevices, applyConnectionStatus]);

  useEffect(() => {
    if (visible) {
      initializeBluetooth();
      loadSettings();
    }
  }, [visible, initializeBluetooth, loadSettings]);

  const scanForDevices = async () => {
    if (scanning) return;
    setScanning(true);
    setStatusError('');
    try {
      const scannedDevices = await PrinterService.scanForDevices(7000, (foundDevice) => {
        mergeDevices([foundDevice]);
      });
      if (Array.isArray(scannedDevices) && scannedDevices.length > 0) {
        mergeDevices(scannedDevices);
      }
      const lastErr = PrinterService.getLastError();
      if (lastErr) setStatusError(lastErr);
    } catch (error) {
      const msg = error?.message || 'Failed to scan for Bluetooth devices';
      setStatusError(msg);
      Alert.alert('Scan Error', msg);
    } finally {
      setScanning(false);
    }
  };

  const connectToDevice = async (device) => {
    if (connectingAddr) return;
    setConnectingAddr(device.address);
    setStatusError('');
    try {
      const success = await PrinterService.connectToPrinter(device);
      if (success) {
        applyConnectionStatus(PrinterService.getConnectionStatus());
        Alert.alert('Connected', `Connected to ${device.name || 'Printer'}`);
      } else {
        const reason =
          PrinterService.getLastError() ||
          'Could not connect to printer. Make sure it is powered on, paired in Bluetooth settings, and within range.';
        setStatusError(reason);
        Alert.alert('Connection Failed', reason);
      }
    } catch (error) {
      const reason = error?.message || 'Failed to connect to printer';
      setStatusError(reason);
      Alert.alert('Connection Failed', reason);
    } finally {
      setConnectingAddr(null);
    }
  };

  const disconnectPrinter = async () => {
    try {
      await PrinterService.disconnect();
      applyConnectionStatus(PrinterService.getConnectionStatus());
    } catch {
      Alert.alert('Error', 'Failed to disconnect printer');
    }
  };

  const handlePrint = async () => {
    if (!isConnected) {
      Alert.alert('Not Connected', 'Please connect to a Bluetooth printer first.');
      return;
    }
    if (isPrinting) return;

    setIsPrinting(true);
    try {
      const printData = {
        store: receiptData?.store || {},
        transaction: receiptData?.transaction || {},
        items: Array.isArray(receiptData?.items) ? receiptData.items : [],
        releasedItems: Array.isArray(receiptData?.releasedItems)
          ? receiptData.releasedItems
          : undefined,
        summary: receiptData?.summary || {},
        staff: receiptData?.staff || {},
        payment: receiptData?.payment || {},
        invoice: receiptData?.invoice || {},
        qrCode: receiptData?.qrCode ? String(receiptData.qrCode) : null,
      };

      let result;
      switch (String(receiptType || 'SALES').toUpperCase()) {
        case 'SALES':
          result = await PrinterService.printSalesReceipt(printData);
          break;
        case 'PAYMENT':
          result = await PrinterService.printPaymentReceipt(printData);
          break;
        case 'RELEASE':
          result = await PrinterService.printReleaseReceipt(printData);
          break;
        case 'INVOICE':
          result = await PrinterService.printInvoiceReceipt(printData);
          break;
        case 'FINAL':
          result = await PrinterService.printFinalReceipt(printData);
          break;
        default:
          result = await PrinterService.printSalesReceipt(printData);
      }

      if (!result?.success) {
        throw new Error(result?.error || 'Printer did not report a successful print.');
      }

      Alert.alert('Printed', 'Receipt sent to thermal printer.');
      onPrintComplete?.();
      onClose?.();
    } catch (error) {
      Alert.alert(
        'Print Failed',
        error?.message || 'Unable to print receipt. Ensure printer has paper and is connected.',
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const runDiagnostics = async () => {
    setShowDiagnostics(true);
    setLoading(true);
    try {
      const results = await PrinterService.diagnosticPrint();
      setDiagnosticResults(results);
      const anySuccess = results.some((r) => r.success);
      if (anySuccess) {
        Alert.alert('Diagnostics Passed', 'Printer responded successfully. Try printing again.');
      } else {
        Alert.alert(
          'Diagnostics Failed',
          'Printer connected but did not respond. Power-cycle the printer and ensure it is in ESC/POS receipt mode.',
          [
            { text: 'Try Pure ESC/POS', onPress: tryPureEscPos },
            { text: 'OK', style: 'cancel' },
          ],
        );
      }
    } catch (error) {
      Alert.alert('Diagnostic Error', error?.message || 'Diagnostic failed');
    } finally {
      setLoading(false);
    }
  };

  const tryPureEscPos = async () => {
    setLoading(true);
    try {
      await PrinterService.printPureEscPos(receiptData, receiptType);
      Alert.alert('Success', 'Pure ESC/POS print sent.');
    } catch (error) {
      Alert.alert('Failed', error?.message || 'Pure ESC/POS print failed');
    } finally {
      setLoading(false);
    }
  };

  const handleTestPrint = async () => {
    setLoading(true);
    try {
      await PrinterService.testPrint();
      Alert.alert('Success', 'Test print sent! Check your printer.');
    } catch (error) {
      Alert.alert('Test Print Failed', error?.message || 'Failed to send test print');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadPairedDevices();
    applyConnectionStatus(PrinterService.getConnectionStatus());
    setRefreshing(false);
  };

  const togglePaperSize = async (size) => {
    if (paperSize === size) return;
    await PrinterService.setPaperSize(size);
    setPaperSize(size);
  };

  const toggleAutoConnect = async (value) => {
    await PrinterService.setAutoConnect(value);
    setAutoConnect(value);
  };

  const renderDevice = ({ item }) => {
    const isConnectedDevice =
      isConnected &&
      currentDevice &&
      (currentDevice.address === item.address || currentDevice.id === item.id);
    const isConnectingThis = connectingAddr === item.address;

    return (
      <TouchableOpacity
        style={[styles.deviceItem, isConnectedDevice && styles.deviceConnected]}
        onPress={() => connectToDevice(item)}
        disabled={isConnectedDevice || Boolean(connectingAddr)}
      >
        <View style={styles.deviceIcon}>
          <Printer size={22} color={isConnectedDevice ? Colors.success : Colors.gray700} />
        </View>
        <View style={styles.deviceInfo}>
          <Text style={styles.deviceName}>{item.name || 'Bluetooth Printer'}</Text>
          <Text style={styles.deviceAddress}>
            {item.address} • {item.type === 'ble' ? 'BLE' : item.paired ? 'Paired Classic' : 'Classic'}
          </Text>
        </View>
        {isConnectingThis ? (
          <ActivityIndicator size="small" color={Colors.primary} />
        ) : isConnectedDevice ? (
          <View style={styles.connectedBadge}>
            <CheckCircle size={15} color={Colors.success} />
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        ) : (
          <Text style={styles.connectHint}>Connect</Text>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderLeft}>
              <Bluetooth size={22} color={Colors.primary} />
              <Text style={styles.modalTitle}>Bluetooth Thermal Printer</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <XCircle size={24} color={Colors.gray500} />
            </TouchableOpacity>
          </View>

          {/* Connection Status */}
          <View style={styles.statusContainer}>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Status:</Text>
              {isConnected ? (
                <View style={styles.statusConnected}>
                  <CheckCircle size={14} color={Colors.success} />
                  <Text style={styles.statusTextConnected}>
                    Connected ({currentDevice?.name || 'Printer'})
                  </Text>
                </View>
              ) : (
                <View style={styles.statusDisconnected}>
                  <BluetoothOff size={14} color={Colors.error} />
                  <Text style={styles.statusTextDisconnected}>Disconnected</Text>
                </View>
              )}
            </View>
            {isConnected && detectedType !== PRINTER_TYPES.UNKNOWN && (
              <Text style={styles.detectedType}>
                Mode: {detectedType} ({currentDevice?.transport || 'bluetooth'})
              </Text>
            )}
            {isConnected && (
              <TouchableOpacity style={styles.disconnectButton} onPress={disconnectPrinter}>
                <Text style={styles.disconnectText}>Disconnect</Text>
              </TouchableOpacity>
            )}
          </View>

          {!!statusError && (
            <View style={styles.errorBanner}>
              <AlertTriangle size={16} color="#B45309" />
              <Text style={styles.errorBannerText}>{statusError}</Text>
              {statusError.toLowerCase().includes('permission') ? (
                <TouchableOpacity onPress={() => PrinterService.openBluetoothSettings()}>
                  <Text style={styles.errorBannerAction}>Settings</Text>
                </TouchableOpacity>
              ) : statusError.toLowerCase().includes('off') ||
                statusError.toLowerCase().includes('disabled') ? (
                <TouchableOpacity
                  onPress={() => {
                    PrinterService.enableBluetooth();
                    setTimeout(initializeBluetooth, 1200);
                  }}
                >
                  <Text style={styles.errorBannerAction}>Enable</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {/* Settings */}
          <View style={styles.settingsContainer}>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Paper Size</Text>
              <View style={styles.paperSizeButtons}>
                {['80mm', '58mm'].map((sz) => (
                  <TouchableOpacity
                    key={sz}
                    style={[styles.paperSizeButton, paperSize === sz && styles.paperSizeActive]}
                    onPress={() => togglePaperSize(sz)}
                  >
                    <Text
                      style={[
                        styles.paperSizeText,
                        paperSize === sz && styles.paperSizeTextActive,
                      ]}
                    >
                      {sz}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Auto-Connect</Text>
              <Switch
                value={autoConnect}
                onValueChange={toggleAutoConnect}
                trackColor={{ false: Colors.gray300, true: Colors.primary }}
                thumbColor={Colors.white}
              />
            </View>
          </View>

          {/* Diagnostics */}
          {showDiagnostics && diagnosticResults && (
            <View style={styles.diagnosticsContainer}>
              <Text style={styles.diagnosticsTitle}>Diagnostic Results</Text>
              {diagnosticResults.map((result, idx) => (
                <View key={idx} style={styles.diagnosticRow}>
                  <View
                    style={[
                      styles.diagnosticDot,
                      { backgroundColor: result.success ? Colors.success : Colors.error },
                    ]}
                  />
                  <Text style={styles.diagnosticMethod}>{result.method}</Text>
                  <Text
                    style={[
                      styles.diagnosticStatus,
                      { color: result.success ? Colors.success : Colors.error },
                    ]}
                  >
                    {result.success ? 'PASS' : 'FAIL'}
                  </Text>
                </View>
              ))}
              <TouchableOpacity
                style={styles.closeDiagnosticsButton}
                onPress={() => setShowDiagnostics(false)}
              >
                <Text style={styles.closeDiagnosticsText}>Hide</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Device List */}
          <View style={styles.deviceListContainer}>
            <View style={styles.deviceListHeader}>
              <Text style={styles.deviceListTitle}>
                Available Printers {scanning ? '(Scanning…)' : `(${devices.length})`}
              </Text>
              <View style={styles.deviceActions}>
                <TouchableOpacity onPress={scanForDevices} disabled={scanning}>
                  {scanning ? (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  ) : (
                    <Scan size={20} color={Colors.primary} />
                  )}
                </TouchableOpacity>
                <TouchableOpacity onPress={handleRefresh} disabled={refreshing}>
                  <RefreshCw size={20} color={refreshing ? Colors.gray400 : Colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {loading && devices.length === 0 ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Searching paired printers…</Text>
              </View>
            ) : devices.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Printer size={44} color={Colors.gray300} />
                <Text style={styles.emptyText}>No Bluetooth printers found</Text>
                <Text style={styles.emptySubtext}>
                  Turn on your printer and pair it in Android/iOS Bluetooth Settings, or tap Scan to discover nearby BLE printers.
                </Text>
                <TouchableOpacity
                  style={styles.scanButton}
                  onPress={scanForDevices}
                  disabled={scanning}
                >
                  {scanning ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Scan size={18} color={Colors.white} />
                  )}
                  <Text style={styles.scanButtonText}>
                    {scanning ? 'Scanning…' : 'Scan for Printers'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <FlatList
                data={devices}
                keyExtractor={(item) => item.address || item.id}
                renderItem={renderDevice}
                contentContainerStyle={styles.deviceList}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
                }
              />
            )}
          </View>

          {/* Action Buttons */}
          <View style={styles.footer}>
            {isConnected && (
              <View style={styles.secondaryFooterRow}>
                <TouchableOpacity
                  style={[styles.testButton, { flex: 1 }]}
                  onPress={handleTestPrint}
                  disabled={isPrinting || loading}
                >
                  <Bug size={16} color={Colors.primary} />
                  <Text style={styles.testButtonText}>Test Print</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.diagnosticButton, { flex: 1 }]}
                  onPress={runDiagnostics}
                  disabled={isPrinting || loading}
                >
                  <AlertTriangle size={16} color={Colors.warning} />
                  <Text style={styles.diagnosticButtonText}>Diagnostics</Text>
                </TouchableOpacity>
              </View>
            )}

            {receiptData && (
              <TouchableOpacity
                style={[
                  styles.printButton,
                  (!isConnected || isPrinting) && styles.printButtonDisabled,
                ]}
                onPress={handlePrint}
                disabled={!isConnected || isPrinting}
              >
                {isPrinting ? (
                  <ActivityIndicator color={Colors.white} size="small" />
                ) : (
                  <>
                    <Printer size={20} color={Colors.white} />
                    <Text style={styles.printButtonText}>Print Receipt</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius['3xl'],
    borderTopRightRadius: BorderRadius['3xl'],
    padding: Spacing['2xl'],
    maxHeight: '92%',
    minHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  modalTitle: {
    fontSize: Typography.lg,
    fontWeight: 'bold',
    color: Colors.gray900,
  },
  statusContainer: {
    backgroundColor: Colors.gray50,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingRight: 88,
  },
  statusLabel: { fontSize: Typography.sm, color: Colors.gray600 },
  statusConnected: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1 },
  statusTextConnected: { fontSize: Typography.sm, color: Colors.success, fontWeight: '600' },
  statusDisconnected: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statusTextDisconnected: { fontSize: Typography.sm, color: Colors.error, fontWeight: '600' },
  detectedType: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 4 },
  disconnectButton: {
    position: 'absolute',
    right: Spacing.md,
    top: Spacing.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    backgroundColor: Colors.error + '20',
    borderRadius: BorderRadius.sm,
  },
  disconnectText: { fontSize: Typography.xs, color: Colors.error, fontWeight: '600' },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  errorBannerText: { flex: 1, fontSize: Typography.xs, color: '#92400E' },
  errorBannerAction: { fontSize: Typography.xs, fontWeight: '700', color: Colors.primary },
  settingsContainer: {
    backgroundColor: Colors.gray50,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  settingLabel: { fontSize: Typography.sm, color: Colors.gray700, fontWeight: '500' },
  paperSizeButtons: { flexDirection: 'row', gap: Spacing.sm },
  paperSizeButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray300,
  },
  paperSizeActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  paperSizeText: { fontSize: Typography.sm, color: Colors.gray700 },
  paperSizeTextActive: { color: Colors.white, fontWeight: '600' },
  diagnosticsContainer: {
    backgroundColor: Colors.gray50,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  diagnosticsTitle: { fontSize: Typography.md, fontWeight: '600', color: Colors.gray900, marginBottom: 6 },
  diagnosticRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 3, gap: 8 },
  diagnosticDot: { width: 8, height: 8, borderRadius: 4 },
  diagnosticMethod: { flex: 1, fontSize: Typography.sm, color: Colors.gray700 },
  diagnosticStatus: { fontSize: Typography.sm, fontWeight: '600' },
  closeDiagnosticsButton: { marginTop: 6, alignSelf: 'flex-end' },
  closeDiagnosticsText: { fontSize: Typography.sm, color: Colors.primary },
  deviceListContainer: { flex: 1 },
  deviceListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  deviceListTitle: { fontSize: Typography.md, fontWeight: '600', color: Colors.gray900 },
  deviceActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  deviceList: { paddingBottom: Spacing.md },
  deviceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.gray50,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.gray200,
  },
  deviceConnected: { borderColor: Colors.success, backgroundColor: Colors.success + '10' },
  deviceIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  deviceInfo: { flex: 1 },
  deviceName: { fontSize: Typography.md, fontWeight: '600', color: Colors.gray900 },
  deviceAddress: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
  connectHint: { fontSize: Typography.xs, fontWeight: '600', color: Colors.primary },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.success + '20',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
  },
  connectedText: { fontSize: Typography.xs, color: Colors.success, fontWeight: '600' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 32 },
  loadingText: { marginTop: Spacing.md, color: Colors.gray500 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 24 },
  emptyText: { fontSize: Typography.md, fontWeight: '600', color: Colors.gray700, marginTop: Spacing.md },
  emptySubtext: {
    fontSize: Typography.sm,
    color: Colors.gray500,
    marginTop: Spacing.xs,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.md,
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing['2xl'],
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  scanButtonText: { color: Colors.white, fontWeight: '600' },
  footer: {
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.gray200,
    gap: Spacing.sm,
  },
  secondaryFooterRow: { flexDirection: 'row', gap: Spacing.sm },
  printButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  printButtonDisabled: { opacity: 0.5 },
  printButtonText: { color: Colors.white, fontWeight: '600', fontSize: Typography.md },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
    gap: Spacing.xs,
  },
  testButtonText: { color: Colors.primary, fontWeight: '600', fontSize: Typography.sm },
  diagnosticButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.warning,
    gap: Spacing.xs,
  },
  diagnosticButtonText: { color: Colors.warning, fontWeight: '600', fontSize: Typography.sm },
});
