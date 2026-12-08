// services/printer/PrinterService.js
// Dual-engine Bluetooth Thermal Printer Service supporting:
// 1. react-native-thermal-pos-printer (Classic Bluetooth SPP bonded printers + raw ESC/POS)
// 2. expo-bluetooth-printer (BLE discovery/GATT printing + Classic RFCOMM fallback + BT state helpers)

import { Platform, PermissionsAndroid } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ReceiptFormatter from './ReceiptFormatter';
import { generateQRCodeImage, generateQRCodeEscPosRaster } from './QRCodeGenerator';

const PAPER_SIZE_KEY = 'printer_paper_size';
const AUTO_CONNECT_KEY = 'printer_auto_connect';
const DEFAULT_PRINTER_KEY = 'printer_default_device';

function loadPosPrinter() {
  try {
    const mod = require('react-native-thermal-pos-printer');
    return mod?.default || mod?.ReactNativePosPrinter || mod || null;
  } catch (err) {
    console.warn('[PrinterService] react-native-thermal-pos-printer unavailable:', err?.message);
    return null;
  }
}

function loadExpoBluetoothPrinter() {
  try {
    const mod = require('expo-bluetooth-printer');
    return mod?.default || mod || null;
  } catch (err) {
    console.warn('[PrinterService] expo-bluetooth-printer unavailable:', err?.message);
    return null;
  }
}

function cleanAddress(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/^(bt|ble|lan|usb):/i, '')
    .trim();
}

function normalizeDevice(raw, defaultType = 'classic', transport = 'posprinter', paired = false) {
  if (!raw) return null;
  const address = cleanAddress(
    raw.address || raw.inner_mac_address || raw.deviceId || raw.id || '',
  );
  if (!address) return null;

  const name =
    (raw.name || raw.device_name || '').trim() ||
    `Bluetooth Printer (${address.slice(-5)})`;

  const rawType = String(raw.type || defaultType).toLowerCase();
  const type = rawType === 'ble' ? 'ble' : 'classic';

  return {
    id: address,
    name,
    address,
    type,
    transport,
    paired: Boolean(paired || raw.paired),
    rssi: raw.rssi,
  };
}

class PrinterService {
  static instance = null;

  constructor() {
    if (PrinterService.instance) return PrinterService.instance;
    this.currentPrinter = null;
    this.connectionState = 'disconnected';
    this.connectionListeners = [];
    this.isInitialized = false;
    this.lastError = null;
    this._posPrinter = null;
    this._expoBt = null;
    PrinterService.instance = this;
  }

  static getInstance() {
    if (!PrinterService.instance) {
      PrinterService.instance = new PrinterService();
    }
    return PrinterService.instance;
  }

  _getPosPrinter() {
    if (!this._posPrinter) {
      this._posPrinter = loadPosPrinter();
    }
    return this._posPrinter;
  }

  _getExpoBt() {
    if (!this._expoBt) {
      this._expoBt = loadExpoBluetoothPrinter();
    }
    return this._expoBt;
  }

  getLastError() {
    return this.lastError;
  }

  // ============================================================
  // PERMISSIONS & BLUETOOTH ADAPTER STATE
  // ============================================================

  async requestPermissions() {
    if (Platform.OS !== 'android') return true;

    try {
      const apiLevel = Number(Platform.Version) || 0;
      const requiredPermissions =
        apiLevel >= 31
          ? [
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            ]
          : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];

      // Check already granted first
      const checks = await Promise.all(
        requiredPermissions.map((p) => PermissionsAndroid.check(p).catch(() => false)),
      );
      if (checks.every(Boolean)) {
        return true;
      }

      const result = await PermissionsAndroid.requestMultiple(requiredPermissions);
      const granted = requiredPermissions.every(
        (p) => result[p] === PermissionsAndroid.RESULTS.GRANTED,
      );

      if (!granted) {
        this.lastError =
          'Bluetooth permission denied. Please grant Nearby Devices / Bluetooth permission in Settings.';
      }
      return granted;
    } catch (error) {
      console.error('[PrinterService] Permission error:', error);
      // Fallback to expo-bluetooth-printer permission helper if available
      try {
        const expoBt = this._getExpoBt();
        if (expoBt?.hasBluetoothPermissions?.()) return true;
        expoBt?.requestPermissions?.();
      } catch {}
      this.lastError = error?.message || 'Bluetooth permission error';
      return false;
    }
  }

  isBluetoothEnabled() {
    if (Platform.OS !== 'android') return true;
    try {
      const expoBt = this._getExpoBt();
      if (typeof expoBt?.isBluetoothEnabled === 'function') {
        return Boolean(expoBt.isBluetoothEnabled());
      }
    } catch {}
    return true;
  }

  enableBluetooth() {
    try {
      const expoBt = this._getExpoBt();
      if (typeof expoBt?.enableBluetooth === 'function') {
        expoBt.enableBluetooth();
        return true;
      }
    } catch (err) {
      console.warn('[PrinterService] enableBluetooth error:', err?.message);
    }
    return false;
  }

  openBluetoothSettings() {
    try {
      const expoBt = this._getExpoBt();
      if (typeof expoBt?.openSettings === 'function') {
        expoBt.openSettings();
        return true;
      }
    } catch {}
    return false;
  }

  // ============================================================
  // INITIALIZATION
  // ============================================================

  async initialize({ autoConnectIfSaved = true } = {}) {
    this.lastError = null;
    try {
      const granted = await this.requestPermissions();
      if (!granted) {
        throw new Error(
          this.lastError ||
            'Bluetooth permission denied. Allow Nearby Devices / Bluetooth access to find printers.',
        );
      }

      // Check Bluetooth adapter state on Android
      if (Platform.OS === 'android' && !this.isBluetoothEnabled()) {
        this.enableBluetooth();
        this.lastError = 'Bluetooth is turned off. Please enable Bluetooth and try again.';
        return false;
      }

      // Initialize native PosPrinter module if available
      const posPrinter = this._getPosPrinter();
      if (posPrinter && typeof posPrinter.init === 'function') {
        try {
          await posPrinter.init();
        } catch (initErr) {
          console.warn('[PrinterService] PosPrinter.init warning:', initErr?.message);
        }
      }

      // Load persisted settings
      const paperSize = (await AsyncStorage.getItem(PAPER_SIZE_KEY)) || '58mm';
      const autoConnect = (await AsyncStorage.getItem(AUTO_CONNECT_KEY)) !== 'false';
      ReceiptFormatter.setPaperSize(paperSize);

      this.isInitialized = true;

      if (autoConnectIfSaved && autoConnect && !this.isConnected()) {
        await this.tryAutoConnect();
      }

      return true;
    } catch (error) {
      this.lastError = error?.message || 'Failed to initialize Bluetooth';
      console.error('[PrinterService] initialize failed:', error);
      return false;
    }
  }

  async tryAutoConnect() {
    try {
      const saved = await AsyncStorage.getItem(DEFAULT_PRINTER_KEY);
      if (!saved) return false;
      const device = JSON.parse(saved);
      if (!device?.address) return false;
      return await this.connectToPrinter(device);
    } catch (error) {
      console.warn('[PrinterService] auto-connect failed:', error?.message);
      return false;
    }
  }

  // ============================================================
  // DEVICE DISCOVERY (Paired Classic + BLE Scan)
  // ============================================================

  async getPairedDevices() {
    this.lastError = null;
    const byAddress = new Map();

    const granted = await this.requestPermissions();
    if (!granted) return [];

    if (Platform.OS === 'android' && !this.isBluetoothEnabled()) {
      this.lastError = 'Bluetooth is turned off. Please turn on Bluetooth in your device settings.';
      return [];
    }

    // 1. Primary: react-native-thermal-pos-printer bonded devices
    const posPrinter = this._getPosPrinter();
    if (posPrinter) {
      try {
        const rawList =
          (await posPrinter.getDeviceList?.()) ||
          (await posPrinter.getBluetoothPairedDevices?.()) ||
          [];
        for (const item of rawList || []) {
          const normalized = normalizeDevice(item, 'classic', 'posprinter', true);
          if (normalized) {
            byAddress.set(normalized.address, normalized);
          }
        }
      } catch (err) {
        const msg = err?.message || '';
        console.warn('[PrinterService] PosPrinter.getDeviceList failed:', msg);
        if (/disabled|off/i.test(msg)) {
          this.lastError = 'Bluetooth is turned off. Please enable Bluetooth and try again.';
        } else {
          this.lastError = msg || 'Failed to read paired Bluetooth devices';
        }
      }
    }

    // 2. Fallback: expo-bluetooth-printer classic bonded devices if PosPrinter returned none
    const expoBt = this._getExpoBt();
    if (byAddress.size === 0 && expoBt && typeof expoBt.scanForBtDevices === 'function') {
      try {
        const expoBonded = await this._scanExpoBt('SP02', 2500);
        for (const d of expoBonded) {
          if (!byAddress.has(d.address)) {
            byAddress.set(d.address, { ...d, paired: true, type: 'classic', transport: 'expo-classic' });
          }
        }
      } catch (err) {
        console.warn('[PrinterService] ExpoBT bonded fallback failed:', err?.message);
      }
    }

    return Array.from(byAddress.values());
  }

  _scanExpoBt(triggerName = '', timeoutMs = 6000, onDeviceFoundCb = null) {
    const expoBt = this._getExpoBt();
    if (!expoBt || typeof expoBt.scanForBtDevices !== 'function') {
      return Promise.resolve([]);
    }

    return new Promise((resolve) => {
      const found = new Map();
      const subs = [];
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        subs.forEach((s) => {
          try {
            s?.remove?.();
          } catch {}
        });
        resolve(Array.from(found.values()));
      };

      const addDevice = (raw) => {
        const dev = normalizeDevice(
          raw,
          raw?.type === 'classic' ? 'classic' : 'ble',
          raw?.type === 'classic' ? 'expo-classic' : 'expo-ble',
          raw?.type === 'classic',
        );
        if (!dev) return;
        if (!found.has(dev.address)) {
          found.set(dev.address, dev);
          try {
            onDeviceFoundCb?.(dev);
          } catch {}
        }
      };

      if (typeof expoBt.addListener === 'function') {
        try {
          subs.push(
            expoBt.addListener('onDeviceFound', (payload) => {
              if (Array.isArray(payload?.devices)) {
                payload.devices.forEach(addDevice);
              } else if (payload?.address) {
                addDevice(payload);
              }
            }),
          );
          subs.push(expoBt.addListener('onScanCompleted', finish));
          subs.push(
            expoBt.addListener('onScanError', (err) => {
              if (err?.message) {
                this.lastError = err.message;
              }
              finish();
            }),
          );
        } catch (err) {
          console.warn('[PrinterService] ExpoBT listener error:', err?.message);
        }
      }

      const timer = setTimeout(finish, timeoutMs);

      Promise.resolve(expoBt.scanForBtDevices(triggerName)).catch((err) => {
        console.warn('[PrinterService] ExpoBT scanForBtDevices error:', err?.message);
        finish();
      });
    });
  }

  async scanForDevices(timeoutMs = 7000, onDeviceFoundCb = null) {
    this.lastError = null;
    const byAddress = new Map();

    const granted = await this.requestPermissions();
    if (!granted) return [];

    if (Platform.OS === 'android' && !this.isBluetoothEnabled()) {
      this.enableBluetooth();
      this.lastError = 'Bluetooth is turned off. Please enable Bluetooth and try again.';
      return [];
    }

    // 1. Always gather OS-paired classic Bluetooth devices first
    const paired = await this.getPairedDevices();
    for (const d of paired) {
      byAddress.set(d.address, d);
      try {
        onDeviceFoundCb?.(d);
      } catch {}
    }

    // 2. Also run BLE scan via expo-bluetooth-printer for nearby BLE printers
    try {
      const bleDevices = await this._scanExpoBt('', timeoutMs, (dev) => {
        if (!byAddress.has(dev.address)) {
          byAddress.set(dev.address, dev);
          onDeviceFoundCb?.(dev);
        }
      });
      for (const d of bleDevices) {
        if (!byAddress.has(d.address)) {
          byAddress.set(d.address, d);
        }
      }
    } catch (err) {
      console.warn('[PrinterService] BLE scan warning:', err?.message);
    }

    // Sort: paired classic devices first, then named devices, then unnamed BLE
    return Array.from(byAddress.values()).sort((a, b) => {
      if (a.paired !== b.paired) return a.paired ? -1 : 1;
      const aUnnamed = a.name.startsWith('Bluetooth Printer (');
      const bUnnamed = b.name.startsWith('Bluetooth Printer (');
      if (aUnnamed !== bUnnamed) return aUnnamed ? 1 : -1;
      return a.name.localeCompare(b.name);
    });
  }

  // ============================================================
  // CONNECTION
  // ============================================================

  _connectViaExpoBt(name, address, deviceType = 'classic', timeoutMs = 12000) {
    const expoBt = this._getExpoBt();
    if (!expoBt || typeof expoBt.connectToDevice !== 'function') {
      return Promise.reject(new Error('Expo Bluetooth Printer module is not available'));
    }

    return new Promise((resolve, reject) => {
      const subs = [];
      let settled = false;

      const cleanup = () => {
        clearTimeout(timer);
        subs.forEach((s) => {
          try {
            s?.remove?.();
          } catch {}
        });
      };

      const ok = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(true);
      };

      const fail = (msg) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error(msg || 'Failed to connect via Bluetooth'));
      };

      if (typeof expoBt.addListener === 'function') {
        try {
          subs.push(expoBt.addListener('onConnectSuccess', ok));
          subs.push(
            expoBt.addListener('onConnectError', (e) => fail(e?.message || 'Connection failed')),
          );
        } catch {}
      }

      const timer = setTimeout(
        () => fail('Connection timed out. Ensure the printer is powered on and nearby.'),
        timeoutMs,
      );

      Promise.resolve(expoBt.connectToDevice(name || 'Printer', address, deviceType)).catch(
        (err) => fail(err?.message || 'Bluetooth connection failed'),
      );
    });
  }

  async connectToPrinter(device) {
    this.lastError = null;
    this.connectionState = 'connecting';
    this.notifyListeners();

    try {
      const rawAddress = cleanAddress(device?.address || device?.id);
      if (!rawAddress) {
        throw new Error('Device Bluetooth address is missing');
      }

      const granted = await this.requestPermissions();
      if (!granted) {
        throw new Error(this.lastError || 'Bluetooth permission denied');
      }

      if (Platform.OS === 'android' && !this.isBluetoothEnabled()) {
        this.enableBluetooth();
        throw new Error('Bluetooth is disabled. Enable Bluetooth and try again.');
      }

      const name = (device?.name || 'Thermal Printer').trim();
      const isBle = device?.type === 'ble' || device?.transport === 'expo-ble';
      let connectedTransport = null;

      if (isBle) {
        await this._connectViaExpoBt(name, rawAddress, 'ble');
        connectedTransport = 'expo-ble';
      } else {
        // 1. Primary Classic SPP via react-native-thermal-pos-printer (RAW MAC address, NO bt: prefix!)
        const posPrinter = this._getPosPrinter();
        let posErr = null;

        if (posPrinter && typeof posPrinter.connectPrinter === 'function') {
          try {
            await posPrinter.connectPrinter(rawAddress, { type: 'BLUETOOTH' });
            connectedTransport = 'posprinter';
          } catch (err) {
            posErr = err;
            console.warn('[PrinterService] PosPrinter.connectPrinter failed, trying fallback:', err?.message);
          }
        }

        // 2. Fallback Classic RFCOMM via expo-bluetooth-printer
        if (!connectedTransport) {
          try {
            await this._connectViaExpoBt(name, rawAddress, 'classic');
            connectedTransport = 'expo-classic';
          } catch (expoErr) {
            throw new Error(
              posErr?.message ||
                expoErr?.message ||
                'Could not connect to printer. Ensure it is powered on, paired in Bluetooth settings, and not connected to another device.',
            );
          }
        }
      }

      this.currentPrinter = {
        id: rawAddress,
        name,
        address: rawAddress,
        type: isBle ? 'ble' : 'classic',
        transport: connectedTransport,
      };
      this.connectionState = 'connected';
      this.lastError = null;

      await AsyncStorage.setItem(DEFAULT_PRINTER_KEY, JSON.stringify(this.currentPrinter));
      this.notifyListeners();
      return true;
    } catch (error) {
      this.connectionState = 'error';
      this.lastError = error?.message || 'Failed to connect to printer';
      console.error('[PrinterService] connectToPrinter failed:', error);
      this.notifyListeners();
      return false;
    }
  }

  async disconnect() {
    const transport = this.currentPrinter?.transport;
    try {
      if (transport === 'posprinter') {
        const posPrinter = this._getPosPrinter();
        await posPrinter?.disconnectPrinter?.();
      } else if (transport === 'expo-ble' || transport === 'expo-classic') {
        const expoBt = this._getExpoBt();
        await expoBt?.disconnectFromDevice?.();
      } else {
        const posPrinter = this._getPosPrinter();
        await posPrinter?.disconnectPrinter?.().catch(() => {});
        const expoBt = this._getExpoBt();
        await expoBt?.disconnectFromDevice?.().catch(() => {});
      }
    } catch (error) {
      console.warn('[PrinterService] disconnect error:', error?.message);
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
      error: this.lastError,
    };
  }

  addConnectionListener(listener) {
    this.connectionListeners.push(listener);
    try {
      listener(this.getConnectionStatus());
    } catch {}
    return () => {
      this.connectionListeners = this.connectionListeners.filter((l) => l !== listener);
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
      throw new Error('Printer not connected. Connect a Bluetooth printer first.');
    }

    const paperSize = await this.getPaperSize();
    ReceiptFormatter.setPaperSize(paperSize);

    const nodes = ReceiptFormatter.formatReceipt(
      receiptData,
      type,
      this.currentPrinter?.name || '',
    );

    if (
      this.currentPrinter?.transport === 'expo-ble' ||
      this.currentPrinter?.transport === 'expo-classic'
    ) {
      return this._printNodesViaExpoBt(nodes, paperSize);
    }

    return this._printNodesViaPosPrinter(nodes, paperSize);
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
  // SEQUENTIAL ESC/POS PRINTING (PosPrinter transport)
  // ============================================================

  /**
   * Builds standard ESC/POS Model 2 QR code byte sequence (GS ( k).
   * Works reliably in-stream on virtually all 58mm and 80mm thermal printers.
   */
  _buildEscPosQrBytes(qrPayload, paperSize = '58mm', moduleSizeOverride = null) {
    const ESC = 0x1b;
    const GS = 0x1d;
    const LF = 0x0a;

    // Encode UTF-8 bytes of the QR payload
    const dataBytes = [];
    const str = String(qrPayload || '');
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      if (code < 0x80) {
        dataBytes.push(code);
      } else if (code < 0x800) {
        dataBytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      } else {
        dataBytes.push(
          0xe0 | (code >> 12),
          0x80 | ((code >> 6) & 0x3f),
          0x80 | (code & 0x3f),
        );
      }
    }

    const storeLen = dataBytes.length + 3;
    const pL = storeLen & 0xff;
    const pH = (storeLen >> 8) & 0xff;

    // Auto-tune module size so QR fits within printable dot width (384px for 58mm, 576px for 80mm)
    let moduleSize = moduleSizeOverride || (paperSize === '80mm' ? 6 : 5);
    if (paperSize === '58mm' && dataBytes.length > 180) {
      moduleSize = 4;
    } else if (paperSize === '80mm' && dataBytes.length > 260) {
      moduleSize = 5;
    }

    return [
      ESC, 0x61, 0x01, // Center align
      // Select QR model 2
      GS, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00,
      // Set module size (dots per module)
      GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, moduleSize,
      // Set error correction level M (49 = 0x31)
      GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31,
      // Store QR payload in symbol storage area
      GS, 0x28, 0x6b, pL, pH, 0x31, 0x50, 0x30,
      ...dataBytes,
      // Print stored QR symbol
      GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30,
      LF,
      ESC, 0x61, 0x00, // Reset to left align
    ];
  }

  async _printNodesViaPosPrinter(nodes, paperSize) {
    const posPrinter = this._getPosPrinter();
    if (!posPrinter) {
      return { success: false, error: 'Thermal printer native module unavailable' };
    }

    const ESC = 0x1b;
    const GS = 0x1d;
    const LF = 0x0a;
    const width = paperSize === '80mm' ? 46 : 30;
    // Exact printing area width in dots: 58mm = 384 (0x0180), 80mm = 576 (0x0240)
    const dotWidth = paperSize === '80mm' ? 576 : 384;
    const wL = dotWidth & 0xff;
    const wH = (dotWidth >> 8) & 0xff;
    let buffer = [
      ESC, 0x40,            // Initialize printer
      ESC, 0x4d, 0x00,      // Force Font A (12x24) for predictable column count
      GS, 0x4c, 0x00, 0x00, // Reset left margin to 0
      GS, 0x57, wL, wH,     // Set exact printing area width (384 for 58mm, 576 for 80mm)
      ESC, 0x33, 30,        // Clean line spacing
    ];

    const pushText = (str) => {
      const safe = String(str || '');
      for (let i = 0; i < safe.length; i++) {
        const code = safe.charCodeAt(i);
        buffer.push(code >= 0x20 && code <= 0x7e ? code : 0x20);
      }
    };

    const flushBuffer = async () => {
      if (buffer.length === 0) return;
      const toSend = buffer;
      buffer = [];
      const res = await this._sendRaw(toSend);
      if (!res.success) {
        throw new Error(res.error || 'Failed to write to printer');
      }
    };

    try {
      for (const node of nodes || []) {
        switch (node.type) {
          case 'text': {
            const style = node.style || {};
            const align = style.align === 'center' ? 1 : style.align === 'right' ? 2 : 0;
            // size 1 = normal (0x00), 2 = 2x2 (0x11), 3 = 3x3 (0x22), 4 = 1x width 2x height (0x01)
            const scale =
              style.size === 2
                ? 0x11
                : style.size === 3
                  ? 0x22
                  : style.size === 4
                    ? 0x01
                    : 0x00;
            buffer.push(ESC, 0x61, align);
            buffer.push(ESC, 0x45, style.bold ? 1 : 0);
            buffer.push(GS, 0x21, scale);
            pushText(node.content || '');
            buffer.push(LF);
            buffer.push(GS, 0x21, 0x00);
            buffer.push(ESC, 0x45, 0);
            buffer.push(ESC, 0x61, 0);
            break;
          }
          case 'line': {
            buffer.push(ESC, 0x61, 0);
            const ch = node.style === 'dashed' ? '-' : '=';
            pushText(ch.repeat(width));
            buffer.push(LF);
            break;
          }
          case 'qr': {
            const qrPayload = String(node.content || '').trim();
            if (!qrPayload) break;

            // Flush preceding text first so QR prints in the exact receipt position
            await flushBuffer();

            if (qrPayload.startsWith('data:image/')) {
              if (typeof posPrinter.printImage === 'function') {
                const base64 = qrPayload.replace(/^data:image\/\w+;base64,/, '');
                await posPrinter.printImage(base64, { align: 'CENTER' });
              }
            } else {
              // Print QR as universal 1-bit ESC/POS GS v 0 raster bitmap (works on 100% of 58mm & 80mm printers!)
              let printedQr = false;
              try {
                const raster = generateQRCodeEscPosRaster(qrPayload, {
                  paperSize,
                  errorCorrectionLevel: 'M',
                  quietZoneModules: 4,
                  chunkHeight: 24,
                });
                if (raster?.chunks?.length) {
                  await this._sendRaw([ESC, 0x61, 0x01]);
                  for (const chunk of raster.chunks) {
                    const res = await this._sendRaw(chunk);
                    if (!res.success) {
                      throw new Error(res.error || 'Failed to write QR raster chunk');
                    }
                    await new Promise((r) => setTimeout(r, 25));
                  }
                  await this._sendRaw([LF, ESC, 0x61, 0x00]);
                  printedQr = true;
                }
              } catch (rasterErr) {
                console.warn('[PrinterService] GS v 0 QR raster failed, trying fallback:', rasterErr?.message);
              }

              // Fallback 1: PNG bitmap via posPrinter.printImage
              if (!printedQr && typeof posPrinter.printImage === 'function') {
                try {
                  const img = generateQRCodeImage(qrPayload, {
                    errorCorrectionLevel: 'M',
                    moduleScale: paperSize === '80mm' ? 7 : 5,
                    quietZoneModules: 4,
                    maxWidthPx: paperSize === '80mm' ? 520 : 360,
                  });
                  if (img?.base64) {
                    await posPrinter.printImage(img.base64, { align: 'CENTER' });
                    printedQr = true;
                  }
                } catch {}
              }

              // Fallback 2: Native ESC/POS GS ( k command
              if (!printedQr) {
                const qrBytes = this._buildEscPosQrBytes(qrPayload, paperSize, node.moduleScale);
                buffer.push(...qrBytes);
              }
            }
            break;
          }
          case 'feed': {
            buffer.push(ESC, 0x64, node.lines || 3);
            break;
          }
          case 'cut': {
            buffer.push(GS, 0x56, 0x42, 0x03);
            break;
          }
          default:
            break;
        }
      }

      await flushBuffer();
      return { success: true };
    } catch (error) {
      console.error('[PrinterService] _printNodesViaPosPrinter failed:', error);
      return { success: false, error: error?.message || 'Print failed' };
    }
  }

  // ============================================================
  // SEQUENTIAL PRINTING (ExpoBluetoothPrinter BLE / Classic fallback)
  // ============================================================

  async _printNodesViaExpoBt(nodes, paperSize = '58mm') {
    const expoBt = this._getExpoBt();
    if (!expoBt) {
      return { success: false, error: 'Expo Bluetooth Printer module unavailable' };
    }

    const width = paperSize === '80mm' ? 46 : 30;

    try {
      for (const node of nodes || []) {
        switch (node.type) {
          case 'text': {
            const align = node.style?.align || 'left';
            const content = String(node.content || '');
            if (content.length > 0 && typeof expoBt.printText === 'function') {
              await expoBt.printText(content, align);
            }
            break;
          }
          case 'line': {
            const ch = node.style === 'dashed' ? '-' : '=';
            if (typeof expoBt.printText === 'function') {
              await expoBt.printText(ch.repeat(width), 'left');
            } else if (typeof expoBt.printSeparator === 'function') {
              await expoBt.printSeparator(ch);
            }
            break;
          }
          case 'qr': {
            const qrPayload = String(node.content || '').trim();
            if (qrPayload && !qrPayload.startsWith('data:image/') && typeof expoBt.printQRCode === 'function') {
              await expoBt.printQRCode(qrPayload);
            }
            break;
          }
          case 'feed': {
            if (typeof expoBt.skipLines === 'function') {
              await expoBt.skipLines(node.lines || 2);
            }
            break;
          }
          default:
            break;
        }
      }
      return { success: true };
    } catch (error) {
      console.error('[PrinterService] _printNodesViaExpoBt failed:', error);
      return { success: false, error: error?.message || 'Bluetooth print failed' };
    }
  }

  // ============================================================
  // SEND RAW (chunked for Bluetooth SPP reliability)
  // ============================================================

  async _sendRaw(bytes) {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }

    const posPrinter = this._getPosPrinter();
    const rawFn =
      posPrinter?.sendRawCommand?.bind(posPrinter) ||
      posPrinter?.printRaw?.bind(posPrinter) ||
      posPrinter?.printRawData?.bind(posPrinter);

    if (!rawFn) {
      return { success: false, error: 'No raw-print method available on printer library' };
    }

    try {
      const CHUNK_SIZE = 512;
      for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
        const chunk = bytes.slice(i, i + CHUNK_SIZE);
        await rawFn(chunk);
        if (i + CHUNK_SIZE < bytes.length) {
          await new Promise((r) => setTimeout(r, 20));
        }
      }
      return { success: true };
    } catch (error) {
      console.error('[PrinterService] _sendRaw failed:', error);
      return { success: false, error: error?.message || 'Raw print failed' };
    }
  }

  // ============================================================
  // TEST + DIAGNOSTICS
  // ============================================================

  async testPrint() {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }

    if (
      this.currentPrinter?.transport === 'expo-ble' ||
      this.currentPrinter?.transport === 'expo-classic'
    ) {
      const expoBt = this._getExpoBt();
      await expoBt.printText('TEST PRINT', 'center');
      await expoBt.printText('Storler Printer Connected OK', 'center');
      await expoBt.printText(new Date().toLocaleString(), 'center');
      await expoBt.skipLines(3);
      return { success: true };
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
    push('TEST PRINT');
    bytes.push(LF);
    bytes.push(GS, 0x21, 0x00);
    push('Storler Printer Connected OK');
    bytes.push(LF);
    push(new Date().toLocaleString());
    bytes.push(LF);
    bytes.push(ESC, 0x64, 4);
    bytes.push(GS, 0x56, 0x42, 0x03);
    const res = await this._sendRaw(bytes);
    if (!res.success) throw new Error(res.error || 'Test print failed');
    return res;
  }

  async diagnosticPrint() {
    const results = [];

    const tryMethod = async (name, fn) => {
      try {
        const res = await fn();
        if (res && res.success === false) {
          throw new Error(res.error || 'Failed');
        }
        results.push({ method: name, success: true });
      } catch (err) {
        results.push({ method: name, success: false, error: err?.message });
      }
    };

    await tryMethod('TEST_PRINT', async () => this.testPrint());
    await tryMethod('PURE_ESCPOS', async () => this.printPureEscPos({}, 'SALES'));

    return results;
  }

  async printPureEscPos(receiptData, receiptType) {
    if (!this.isConnected()) {
      throw new Error('Printer not connected');
    }

    if (
      this.currentPrinter?.transport === 'expo-ble' ||
      this.currentPrinter?.transport === 'expo-classic'
    ) {
      const expoBt = this._getExpoBt();
      const data = receiptData || {};
      await expoBt.printText(`=== ${receiptType || 'RECEIPT'} ===`, 'center');
      await expoBt.printText(`TXN: ${data.transaction?.number || 'N/A'}`, 'left');
      await expoBt.printText(`Date: ${new Date().toLocaleString()}`, 'left');
      await expoBt.printSeparator('-');
      await expoBt.printText(`TOTAL: ${Number(data.summary?.totalAmount || 0).toFixed(2)}`, 'left');
      await expoBt.skipLines(3);
      return { success: true };
    }

    const ESC = 0x1b;
    const bytes = [ESC, 0x40];
    const push = (s) => {
      for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    };
    const newline = () => bytes.push(0x0a);

    const data = receiptData || {};
    push(`=== ${receiptType || 'RECEIPT'} ===`);
    newline();
    push(`TXN: ${data.transaction?.number || 'N/A'}`);
    newline();
    push(`Date: ${new Date().toLocaleString()}`);
    newline();
    push('--------------------');
    newline();
    push(`TOTAL: ${Number(data.summary?.totalAmount || 0).toFixed(2)}`);
    newline();
    bytes.push(ESC, 0x64, 3);
    bytes.push(0x1d, 0x56, 0x42, 0x03);
    const res = await this._sendRaw(bytes);
    if (!res.success) throw new Error(res.error || 'Pure ESC/POS print failed');
    return res;
  }
}

export default PrinterService.getInstance();
