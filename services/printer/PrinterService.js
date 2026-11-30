// services/printer/PrinterService.js
//
// Reconstructed from the original 50-line comment header (Round 19) and
// the 18-method interface BluetoothPrinterModal.jsx + usePrinter.js call.
// Uses react-native-thermal-pos-printer (installed in package.json).

import { Platform, PermissionsAndroid } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import ReactNativePosPrinter from 'react-native-thermal-pos-printer';
import ReceiptFormatter, { PRINTER_TYPES } from './ReceiptFormatter';
import PrinterStorage from './PrinterStorage';
import { generateQRCodeImage } from './QRCodeGenerator';

const PAPER_SIZE_KEY = 'printer_paper_size';
const AUTO_CONNECT_KEY = 'printer_auto_connect';
const DEFAULT_PRINTER_KEY = 'printer_default_device';

class PrinterService {
  static instance = null;

  constructor() {
    if (PrinterService.instance) return PrinterService.instance;
    this.currentPrinter = null;
    this.connectionState = 'disconnected';
    this.connectionListeners = [];
    this.isInitialized = false;
    PrinterService.instance = this;
  }

  static getInstance() {
    if (!PrinterService.instance) {
      PrinterService.instance = new PrinterService();
    }
    return PrinterService.instance;
  }

  // ============================================================
  // PERMISSIONS
  // ============================================================

  async requestPermissions() {
    if (Platform.OS !== 'android') return true;
    try {
      const permissions =
        Platform.Version >= 31
          ? [
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            ]
          : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];

      const result = await PermissionsAndroid.requestMultiple(permissions);
      return permissions.every(
        (p) => result[p] === PermissionsAndroid.RESULTS.GRANTED
      );
    } catch (error) {
      console.error('[PrinterService] Permission error:', error);
      return false;
    }
  }

  // ============================================================
  // INITIALIZATION
  // ============================================================

  async initialize() {
    if (this.isInitialized) return true;
    try {
      const granted = await this.requestPermissions();
      if (!granted) throw new Error('Bluetooth permission denied');

      // Load persisted settings
      const paperSize = (await AsyncStorage.getItem(PAPER_SIZE_KEY)) || '58mm';
      const autoConnect = (await AsyncStorage.getItem(AUTO_CONNECT_KEY)) !== 'false';
      ReceiptFormatter.setPaperSize(paperSize);

      this.isInitialized = true;

      // Auto-connect if configured
      if (autoConnect) {
        await this.tryAutoConnect();
      }

      return true;
    } catch (error) {
      console.error('[PrinterService] initialize failed:', error);
      return false;
    }
  }

  async tryAutoConnect() {
    try {
      const saved = await AsyncStorage.getItem(DEFAULT_PRINTER_KEY);
      if (!saved) return;
      const device = JSON.parse(saved);
      await this.connectToPrinter(device);
    } catch (error) {
      console.warn('[PrinterService] auto-connect failed:', error.message);
    }
  }

  // ============================================================
  // DEVICE DISCOVERY
  // ============================================================

  async getPairedDevices() {
    try {
      const list = await ReactNativePosPrinter.getBluetoothPairedDevices?.() ||
                   await ReactNativePosPrinter.getDeviceList?.() ||
                   [];
      return (list || []).map((d) => ({
        name: d.device_name || d.name || 'Unknown printer',
        address: d.inner_mac_address || d.address || d.deviceId || d.id,
      }));
    } catch (error) {
      console.error('[PrinterService] getPairedDevices failed:', error);
      return [];
    }
  }

  async scanForDevices(timeoutMs = 8000) {
    try {
      // Most versions of the library only expose getPairedDevices.
      // Some expose scanDevices — try if available.
      if (typeof ReactNativePosPrinter.scanDevices === 'function') {
        await ReactNativePosPrinter.scanDevices();
        await new Promise((r) => setTimeout(r, timeoutMs));
      }
      return await this.getPairedDevices();
    } catch (error) {
      console.error('[PrinterService] scanForDevices failed:', error);
      return this.getPairedDevices();
    }
  }

  // ============================================================
  // CONNECTION
  // ============================================================

  async connectToPrinter(device) {
    this.connectionState = 'connecting';
    this.notifyListeners();

    try {
      if (!device?.address) {
        throw new Error('Device address is required');
      }

      // Normalise for the library
      const address =
        device.address.startsWith('bt:') || device.address.startsWith('ble:')
          ? device.address
          : Platform.OS === 'ios'
            ? `ble:${device.address}`
            : `bt:${device.address}`;

      if (typeof ReactNativePosPrinter.connectPrinter === 'function') {
        await ReactNativePosPrinter.connectPrinter(address);
      } else if (typeof ReactNativePosPrinter.connect === 'function') {
        await ReactNativePosPrinter.connect(address);
      }

      this.currentPrinter = {
        name: device.name || 'Printer',
        address: device.address,
      };
      this.connectionState = 'connected';

      await AsyncStorage.setItem(
        DEFAULT_PRINTER_KEY,
        JSON.stringify(this.currentPrinter)
      );

      this.notifyListeners();
      return true;
    } catch (error) {
      this.connectionState = 'error';
      console.error('[PrinterService] connectToPrinter failed:', error);
      this.notifyListeners();
      return false;
    }
  }

  async disconnect() {
    try {
      if (typeof ReactNativePosPrinter.closeConn === 'function') {
        await ReactNativePosPrinter.closeConn();
      } else if (typeof ReactNativePosPrinter.disconnect === 'function') {
        await ReactNativePosPrinter.disconnect();
      }
    } catch (error) {
      console.warn('[PrinterService] disconnect error:', error.message);
    } finally {
      this.currentPrinter = null;
      this.connectionState = 'disconnected';
      this.notifyListeners();
    }
  }

  // ============================================================
  // STATUS
  // ============================================================

  isConnected() {
    return this.connectionState === 'connected' && this.currentPrinter !== null;
  }

  getCurrentDevice() {
    return this.currentPrinter;
  }

  getConnectionStatus() {
    return {
      state: this.connectionState,
      device: this.currentPrinter,
      connected: this.connectionState === 'connected',
    };
  }

  addConnectionListener(listener) {
    this.connectionListeners.push(listener);
    try {
      listener(this.getConnectionStatus());
    } catch {}
    return () => {
      this.connectionListeners = this.connectionListeners.filter(
        (l) => l !== listener
      );
    };
  }

  notifyListeners() {
    const status = this.getConnectionStatus();
    this.connectionListeners.forEach((l) => {
      try {
        l(status);
      } catch {}
    });
  }

  // ============================================================
  // SETTINGS
  // ============================================================

  async getPaperSize() {
    return (await AsyncStorage.getItem(PAPER_SIZE_KEY)) || '58mm';
  }

  async setPaperSize(size) {
    const normalised = size === '80mm' ? '80mm' : '58mm';
    await AsyncStorage.setItem(PAPER_SIZE_KEY, normalised);
    ReceiptFormatter.setPaperSize(normalised);
  }

  async getAutoConnect() {
    const v = await AsyncStorage.getItem(AUTO_CONNECT_KEY);
    return v !== 'false';
  }

  async setAutoConnect(enabled) {
    await AsyncStorage.setItem(AUTO_CONNECT_KEY, enabled ? 'true' : 'false');
  }

  // ============================================================
  // PRINTING — high-level per-type methods
  // ============================================================

  async _formatAndPrint(receiptData, type) {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }

    const paperSize = await this.getPaperSize();
    ReceiptFormatter.setPaperSize(paperSize);

    const nodes = ReceiptFormatter.formatReceipt(
      receiptData,
      type,
      this.currentPrinter?.name || ''
    );

    // Convert nodes -> bytes, then send
    const bytes = await this._nodesToBytes(nodes);
    return this._sendRaw(bytes);
  }

  async printSalesReceipt(receiptData) {
    return this._formatAndPrint(receiptData, 'SALES');
  }

  async printPaymentReceipt(receiptData) {
    return this._formatAndPrint(receiptData, 'PAYMENT');
  }

  async printReleaseReceipt(receiptData) {
    return this._formatAndPrint(receiptData, 'RELEASE');
  }

  async printInvoiceReceipt(receiptData) {
    return this._formatAndPrint(receiptData, 'INVOICE');
  }

  async printFinalReceipt(receiptData) {
    return this._formatAndPrint(receiptData, 'FINAL');
  }

  // ============================================================
  // NODES -> BYTES (uses EscPosPrinter-style commands)
  // ============================================================

  async _nodesToBytes(nodes) {
    const ESC = 0x1b;
    const GS = 0x1d;
    const LF = 0x0a;
    const bytes = [];
    const paperSize = await this.getPaperSize();
    const width = paperSize === '80mm' ? 48 : 32;

    const pushText = (str) => {
      for (let i = 0; i < str.length; i++) {
        const code = str.charCodeAt(i);
        bytes.push(code >= 0x20 && code <= 0x7e ? code : 0x3f);
      }
    };
    const setAlign = (mode) => bytes.push(ESC, 0x61, mode);
    const setBold = (on) => bytes.push(ESC, 0x45, on ? 1 : 0);
    const setSize = (scale) => bytes.push(GS, 0x21, scale);
    const newline = () => bytes.push(LF);
    const feedLines = (n) => bytes.push(ESC, 0x64, n);
    const cut = () => bytes.push(GS, 0x56, 0x42, 0x03);

    // Initialize
    bytes.push(ESC, 0x40);
    bytes.push(ESC, 0x33, 30);

    for (const node of nodes || []) {
      switch (node.type) {
        case 'text': {
          const style = node.style || {};
          const align =
            style.align === 'center' ? 1 : style.align === 'right' ? 2 : 0;
          const scale =
            style.size === 2 ? 0x11 : style.size === 3 ? 0x22 : 0x00;
          setAlign(align);
          setBold(!!style.bold);
          setSize(scale);
          pushText(node.content || '');
          newline();
          setSize(0x00);
          setBold(false);
          setAlign(0);
          break;
        }
        case 'line': {
          setAlign(0);
          pushText('-'.repeat(width));
          newline();
          break;
        }
        case 'qr': {
          try {
            const image = generateQRCodeImage(node.content, {
              errorCorrectionLevel: 'M',
              moduleScale: node.moduleScale || 6,
              quietZoneModules: 4,
              maxWidthPx: paperSize === '80mm' ? 520 : 360,
              fullWidthPx: paperSize === '80mm' ? 576 : 384,
            });
            if (image?.base64) {
              // printImage accepts a base64 string via the library
              if (typeof ReactNativePosPrinter.printImage === 'function') {
                setAlign(1);
                await ReactNativePosPrinter.printImage(image.base64);
                newline();
                setAlign(0);
              } else {
                // Fallback: emit the raw payload as text
                setAlign(1);
                pushText(String(node.content || '').substring(0, width));
                newline();
                setAlign(0);
              }
            } else {
              setAlign(1);
              pushText(String(node.content || '').substring(0, width));
              newline();
              setAlign(0);
            }
          } catch (e) {
            setAlign(1);
            pushText(String(node.content || '').substring(0, width));
            newline();
            setAlign(0);
          }
          break;
        }
        case 'feed': {
          feedLines(node.lines || 3);
          break;
        }
        case 'cut': {
          cut();
          break;
        }
        default:
          break;
      }
    }

    return bytes;
  }

  // ============================================================
  // SEND RAW
  // ============================================================

  async _sendRaw(bytes) {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }
    try {
      if (typeof ReactNativePosPrinter.printRawData === 'function') {
        await ReactNativePosPrinter.printRawData(bytes);
      } else if (typeof ReactNativePosPrinter.printRaw === 'function') {
        await ReactNativePosPrinter.printRaw(bytes);
      } else {
        throw new Error('No raw-print method available on printer library');
      }
      return { success: true };
    } catch (error) {
      console.error('[PrinterService] _sendRaw failed:', error);
      return { success: false, error: error.message };
    }
  }

  // ============================================================
  // TEST + DIAGNOSTICS
  // ============================================================

  async testPrint() {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }
    const ESC = 0x1b;
    const GS = 0x1d;
    const LF = 0x0a;
    const bytes = [ESC, 0x40];
    const push = (s) => {
      for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    };
    bytes.push(ESC, 0x61, 1); // center
    bytes.push(GS, 0x21, 0x11); // double size
    push('TEST PRINT'); bytes.push(LF);
    bytes.push(GS, 0x21, 0x00);
    push('Printer connected OK'); bytes.push(LF);
    push(new Date().toLocaleString()); bytes.push(LF);
    bytes.push(ESC, 0x64, 4);
    bytes.push(GS, 0x56, 0x42, 0x03);
    return this._sendRaw(bytes);
  }

  async diagnosticPrint() {
    const results = [];

    const tryMethod = async (name, fn) => {
      try {
        await fn();
        results.push({ method: name, success: true });
      } catch (err) {
        results.push({ method: name, success: false, error: err.message });
      }
    };

    await tryMethod('ESC_POS_TEXT_ONLY', async () => {
      const ESC = 0x1b;
      const bytes = [ESC, 0x40];
      const text = 'DIAGNOSTIC';
      for (let i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i));
      bytes.push(0x0a);
      await this._sendRaw(bytes);
    });

    await tryMethod('PURE_ESCPOS', async () => {
      await this.printPureEscPos({}, 'SALES');
    });

    return results;
  }

  async printPureEscPos(receiptData, receiptType) {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }
    const ESC = 0x1b;
    const bytes = [ESC, 0x40];
    const push = (s) => {
      for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    };
    const newline = () => bytes.push(0x0a);

    // Minimal receipt — no QR, no styling
    const data = receiptData || {};
    push(`=== ${receiptType || 'RECEIPT'} ===`); newline();
    push(`TXN: ${data.transaction?.number || 'N/A'}`); newline();
    push(`Date: ${new Date().toLocaleString()}`); newline();
    push('--------------------'); newline();
    push(`TOTAL: ${(data.summary?.totalAmount || 0).toFixed(2)}`); newline();
    bytes.push(ESC, 0x64, 3);
    bytes.push(0x1d, 0x56, 0x42, 0x03);
    return this._sendRaw(bytes);
  }
}

export default PrinterService.getInstance();