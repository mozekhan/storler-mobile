// components/barcode/ProductBarcodeScannerModal.jsx
// Context-aware product barcode scanner supporting POS continuous mode, Catalogue view, and Inventory selection.
import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import {
  X,
  Flashlight,
  FlashlightOff,
  SwitchCamera,
  RefreshCw,
  Keyboard,
  Camera,
  CheckCircle2,
  AlertCircle,
  Pause,
  Play,
  History,
} from 'lucide-react-native';
import BarcodeService from '../../services/barcodeService';
import { colors, radius } from '../../constants/tokens';

const BARCODE_TYPES = ['code128', 'ean13', 'ean8', 'upc_a', 'upc_e', 'code39', 'qr'];

const MODE_META = {
  pos: {
    title: 'Scan to Add to Cart',
    hint: 'Point camera at a product barcode. Continuous scan stays open for multiple items.',
    continuousDefault: true,
  },
  catalogue: {
    title: 'Scan Product Barcode',
    hint: 'Scan a product barcode to open its full product details.',
    continuousDefault: false,
  },
  inventory: {
    title: 'Scan for Inventory',
    hint: 'Scan a product barcode to select it for stock adjustment or counting.',
    continuousDefault: false,
  },
};

export default function ProductBarcodeScannerModal({
  visible,
  mode = 'pos',
  storeId = null,
  customerId = null,
  priceListId = null,
  onClose,
  onProductResolved,
}) {
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const [cameraLayout, setCameraLayout] = useState({ width: 0, height: 0 });
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState('back');
  const [torchOn, setTorchOn] = useState(false);
  const [paused, setPaused] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [resolving, setResolving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error' | 'warn', text: string }
  const [recentScans, setRecentScans] = useState([]);

  // CameraX on Android renders a black surface if CameraView mounts before the Modal's native window is attached.
  const [cameraMounted, setCameraMounted] = useState(false);
  const [cameraSession, setCameraSession] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const lastScanRef = useRef({ code: '', ts: 0 });
  const busyRef = useRef(false);
  const mountTimerRef = useRef(null);
  const meta = MODE_META[mode] || MODE_META.catalogue;
  const continuous = meta.continuousDefault;

  const startCameraSurface = useCallback(() => {
    if (mountTimerRef.current) {
      clearTimeout(mountTimerRef.current);
      mountTimerRef.current = null;
    }
    setCameraReady(false);
    setCameraError('');
    mountTimerRef.current = setTimeout(() => {
      requestAnimationFrame(() => {
        setCameraSession((s) => s + 1);
        setCameraMounted(true);
      });
    }, 120);
  }, []);

  const restartCamera = useCallback(() => {
    setCameraMounted(false);
    setCameraReady(false);
    setCameraError('');
    setTorchOn(false);
    startCameraSurface();
  }, [startCameraSurface]);

  useEffect(() => {
    if (visible) {
      setPaused(false);
      setFeedback(null);
      setManualCode('');
      setCameraMounted(false);
      setCameraReady(false);
      setCameraError('');
      if (permission && !permission.granted && permission.canAskAgain) {
        requestPermission().catch(() => {});
      }
      // Safety fallback in case Modal.onShow does not fire on a platform
      mountTimerRef.current = setTimeout(() => {
        requestAnimationFrame(() => {
          setCameraSession((s) => s + 1);
          setCameraMounted(true);
        });
      }, 220);
    } else {
      if (mountTimerRef.current) {
        clearTimeout(mountTimerRef.current);
        mountTimerRef.current = null;
      }
      setCameraMounted(false);
      setCameraReady(false);
      setCameraError('');
      setTorchOn(false);
    }
    return () => {
      if (mountTimerRef.current) {
        clearTimeout(mountTimerRef.current);
        mountTimerRef.current = null;
      }
    };
  }, [visible]);

  // Re-bind camera cleanly when switching back from manual mode or after permission is granted
  useEffect(() => {
    if (visible && !manualMode && permission?.granted && !cameraMounted) {
      startCameraSurface();
    }
  }, [visible, manualMode, permission?.granted, cameraMounted, startCameraSurface]);

  const handleResolveCode = async (rawCode) => {
    const code = String(rawCode || '').trim();
    if (!code || busyRef.current) return;

    const now = Date.now();
    if (lastScanRef.current.code === code && now - lastScanRef.current.ts < 1400) {
      return;
    }
    lastScanRef.current = { code, ts: now };
    busyRef.current = true;
    setResolving(true);

    try {
      const result = await BarcodeService.resolveBarcode(code, {
        context: mode,
        storeId,
        customerId,
        priceListId,
      });

      if (result.status === 'PRODUCT_INACTIVE' || result.status === 'UNAVAILABLE_IN_STORE') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        setFeedback({ type: 'warn', text: result.message });
        return;
      }

      if (result.status === 'OUT_OF_STOCK' && mode === 'pos') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        setFeedback({ type: 'warn', text: result.message });
        return;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      const prod = result.product;
      setRecentScans((prev) => [
        { code, name: prod?.name || code, ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
        ...prev.slice(0, 7),
      ]);

      const customMsg = await onProductResolved?.(result);
      setFeedback({
        type: 'success',
        text: typeof customMsg === 'string' ? customMsg : `Found: ${prod?.name || code}`,
      });

      if (!continuous) {
        setTimeout(() => {
          onClose?.();
        }, 220);
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      const msg =
        err?.response?.data?.message ||
        (err?.response ? 'Unknown barcode or product not found.' : 'Network error. Check connection and retry.');
      setFeedback({ type: 'error', text: msg });
    } finally {
      setResolving(false);
      setTimeout(() => {
        busyRef.current = false;
      }, 350);
    }
  };

  const handleBarcodeScanned = ({ data }) => {
    if (paused || resolving || manualMode) return;
    if (data) handleResolveCode(data);
  };

  const handleManualSubmit = () => {
    if (!manualCode.trim()) return;
    handleResolveCode(manualCode.trim());
    setManualCode('');
  };

  if (!visible) return null;

  const permissionLoading = !permission;
  const hasCameraPermission = permission?.granted === true;
  const isCameraActive = visible && cameraMounted && hasCameraPermission && !manualMode;
  const torchSupported = facing === 'back';

  const SCAN_BOX_W = Math.min(270, Math.max(220, (cameraLayout.width || winWidth) - 56));
  const SCAN_BOX_H = 160;
  const camW = cameraLayout.width || winWidth;
  const camH = cameraLayout.height || Math.max(360, winHeight - 210);
  const topMaskH = Math.max(0, Math.floor((camH - SCAN_BOX_H) / 2));
  const bottomMaskH = Math.max(0, camH - SCAN_BOX_H - topMaskH);
  const sideMaskW = Math.max(0, Math.floor((camW - SCAN_BOX_W) / 2));

  return (
    <Modal
      visible={visible}
      animationType="fade"
      hardwareAccelerated
      presentationStyle="fullScreen"
      onShow={startCameraSurface}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingTop: Math.max(insets.top, Platform.OS === 'ios' ? 48 : 30) + 6 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{meta.title}</Text>
            <Text style={styles.sub} numberOfLines={1}>{meta.hint}</Text>
          </View>
          {!manualMode && hasCameraPermission && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => {
                setTorchOn(false);
                setFacing((f) => (f === 'back' ? 'front' : 'back'));
              }}
              accessibilityLabel="Switch camera"
            >
              <SwitchCamera size={19} color="#FFFFFF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity style={styles.iconBtn} onPress={onClose} accessibilityLabel="Close scanner">
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Scanner / Manual Area */}
        {permissionLoading && !manualMode ? (
          <View style={styles.cameraLoadingWrap}>
            <ActivityIndicator size="large" color="#34D399" />
            <Text style={styles.cameraLoadingText}>Checking camera permission…</Text>
          </View>
        ) : manualMode || !hasCameraPermission ? (
          <View style={styles.manualContainer}>
            <View style={styles.manualCard}>
              <Text style={styles.manualTitle}>
                {hasCameraPermission ? 'Manual Barcode Entry' : 'Camera Permission Needed'}
              </Text>
              <Text style={styles.manualDesc}>
                {hasCameraPermission
                  ? 'Type or paste the barcode printed on the product label.'
                  : 'Grant camera access to scan barcodes, or enter the barcode manually below.'}
              </Text>

              {!hasCameraPermission && (
                <TouchableOpacity style={styles.permBtn} onPress={() => requestPermission()}>
                  <Camera size={16} color="#FFFFFF" />
                  <Text style={styles.permBtnText}>Allow Camera Access</Text>
                </TouchableOpacity>
              )}

              <View style={styles.manualRow}>
                <TextInput
                  style={styles.manualInput}
                  value={manualCode}
                  onChangeText={setManualCode}
                  placeholder="e.g. STL-7K2M-9X4P8R2Q"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                  returnKeyType="search"
                  onSubmitEditing={handleManualSubmit}
                />
                <TouchableOpacity
                  style={[styles.lookupBtn, resolving && { opacity: 0.6 }]}
                  onPress={handleManualSubmit}
                  disabled={resolving}
                >
                  {resolving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.lookupBtnText}>Find</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <View
            style={styles.cameraWrap}
            collapsable={false}
            onLayout={(e) => {
              const { width, height } = e.nativeEvent.layout;
              if (width > 0 && height > 0) {
                setCameraLayout((prev) =>
                  prev.width === width && prev.height === height ? prev : { width, height },
                );
              }
            }}
          >
            {cameraMounted && (
              <CameraView
                key={`barcode-cam-${facing}-${cameraSession}`}
                style={StyleSheet.absoluteFill}
                facing={facing}
                active={isCameraActive}
                enableTorch={torchSupported && torchOn}
                barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
                onCameraReady={() => {
                  setCameraReady(true);
                  setCameraError('');
                }}
                onMountError={(e) => {
                  setCameraReady(false);
                  setCameraError(e?.message || 'Camera preview failed to start.');
                }}
                onBarcodeScanned={paused || !cameraReady ? undefined : handleBarcodeScanned}
              />
            )}
            {cameraError ? (
              <View style={[styles.frameOverlay, { width: camW, height: camH }]} pointerEvents="box-none">
                <View style={styles.cameraErrorCard}>
                  <AlertCircle size={26} color="#F87171" />
                  <Text style={styles.cameraErrorTitle}>Camera Unavailable</Text>
                  <Text style={styles.cameraErrorText}>{cameraError}</Text>
                  <View style={styles.cameraErrorActions}>
                    <TouchableOpacity style={styles.retryBtn} onPress={restartCamera}>
                      <RefreshCw size={15} color="#FFFFFF" />
                      <Text style={styles.retryBtnText}>Retry Camera</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.manualFallbackBtn} onPress={() => setManualMode(true)}>
                      <Keyboard size={15} color="#E2E8F0" />
                      <Text style={styles.manualFallbackText}>Manual Entry</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : (
              <View style={[styles.maskOverlay, { width: camW, height: camH }]} pointerEvents="none">
                <View style={[styles.maskBand, { width: camW, height: topMaskH }]} />
                <View style={{ width: camW, height: SCAN_BOX_H, flexDirection: 'row' }}>
                  <View style={[styles.maskBand, { width: sideMaskW, height: SCAN_BOX_H }]} />
                  <View
                    style={[
                      styles.scanBox,
                      { width: SCAN_BOX_W, height: SCAN_BOX_H },
                      paused && { borderColor: '#F59E0B' },
                    ]}
                  >
                    {(!cameraReady || resolving) && <ActivityIndicator size="large" color="#FFFFFF" />}
                    {cameraReady && paused && !resolving && (
                      <Text style={styles.pausedBadge}>PAUSED</Text>
                    )}
                  </View>
                  <View style={[styles.maskBand, { flex: 1, height: SCAN_BOX_H }]} />
                </View>
                <View style={[styles.maskBottom, { width: camW, height: bottomMaskH }]}>
                  <Text style={styles.frameTip}>
                    {cameraReady ? 'Align barcode inside the frame' : 'Starting camera…'}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Non-blocking status feedback banner */}
        {feedback && (
          <View
            style={[
              styles.feedbackBar,
              feedback.type === 'success'
                ? styles.fbSuccess
                : feedback.type === 'warn'
                ? styles.fbWarn
                : styles.fbError,
            ]}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={18} color="#FFFFFF" />
            ) : (
              <AlertCircle size={18} color="#FFFFFF" />
            )}
            <Text style={styles.feedbackText} numberOfLines={2}>
              {feedback.text}
            </Text>
          </View>
        )}

        {/* Recent session scan history */}
        {recentScans.length > 0 && (
          <View style={styles.historyWrap}>
            <View style={styles.historyHeader}>
              <History size={13} color="#94A3B8" />
              <Text style={styles.historyLabel}>Recent Scans</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {recentScans.map((s, i) => (
                <View key={`${s.code}-${i}`} style={styles.historyChip}>
                  <Text style={styles.historyChipText} numberOfLines={1}>
                    {s.name} ({s.ts})
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Bottom Controls */}
        <View
          style={[
            styles.controlsBar,
            { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 32 : 34) + 8 },
          ]}
        >
          <TouchableOpacity
            style={[styles.ctrlBtn, (manualMode || !hasCameraPermission || !torchSupported) && { opacity: 0.45 }]}
            onPress={() => setTorchOn((v) => !v)}
            disabled={manualMode || !hasCameraPermission || !torchSupported}
          >
            {torchOn && torchSupported ? <Flashlight size={18} color="#FDE047" /> : <FlashlightOff size={18} color="#FFFFFF" />}
            <Text style={styles.ctrlText}>Flash</Text>
          </TouchableOpacity>

          {continuous && !manualMode && hasCameraPermission && (
            <TouchableOpacity style={styles.ctrlBtn} onPress={() => setPaused((v) => !v)}>
              {paused ? <Play size={18} color="#34D399" /> : <Pause size={18} color="#FFFFFF" />}
              <Text style={styles.ctrlText}>{paused ? 'Resume' : 'Pause'}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.ctrlBtn}
            onPress={() => {
              setManualMode((prev) => {
                const next = !prev;
                if (next) {
                  setTorchOn(false);
                  setCameraMounted(false);
                }
                return next;
              });
            }}
          >
            {manualMode ? <Camera size={18} color="#FFFFFF" /> : <Keyboard size={18} color="#FFFFFF" />}
            <Text style={styles.ctrlText}>{manualMode ? 'Camera' : 'Manual'}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.ctrlBtn, styles.doneBtn]} onPress={onClose}>
            <Text style={styles.doneBtnText}>{continuous ? 'Done' : 'Close'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F172A' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: Platform.OS === 'ios' ? 54 : 36,
    paddingBottom: 14,
    paddingHorizontal: 18,
    backgroundColor: '#0F172A',
  },
  title: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  sub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraWrap: { flex: 1, position: 'relative', backgroundColor: '#000000' },
  cameraLoadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
    gap: 12,
  },
  cameraLoadingText: { color: '#CBD5E1', fontSize: 13, fontWeight: '600' },
  cameraErrorCard: {
    width: '84%',
    backgroundColor: 'rgba(15,23,42,0.92)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cameraErrorTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  cameraErrorText: { color: '#94A3B8', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  cameraErrorActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  retryBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  manualFallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#334155',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  manualFallbackText: { color: '#E2E8F0', fontSize: 13, fontWeight: '700' },
  frameOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,23,42,0.45)',
  },
  maskOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    flexDirection: 'column',
  },
  maskBand: {
    backgroundColor: 'rgba(15,23,42,0.48)',
  },
  maskBottom: {
    backgroundColor: 'rgba(15,23,42,0.48)',
    alignItems: 'center',
    paddingTop: 18,
  },
  scanBox: {
    width: 270,
    height: 160,
    borderWidth: 2.5,
    borderColor: '#34D399',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  pausedBadge: {
    backgroundColor: '#F59E0B',
    color: '#0F172A',
    fontWeight: '800',
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  frameTip: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
    backgroundColor: 'rgba(15,23,42,0.72)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  manualContainer: { flex: 1, justifyContent: 'center', padding: 20 },
  manualCard: {
    backgroundColor: '#1E293B',
    borderRadius: 18,
    padding: 20,
    gap: 12,
  },
  manualTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  manualDesc: { color: '#94A3B8', fontSize: 13, lineHeight: 19 },
  permBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 11,
    borderRadius: radius.md,
  },
  permBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  manualRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  manualInput: {
    flex: 1,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 46,
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  lookupBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 18,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lookupBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  feedbackBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  fbSuccess: { backgroundColor: '#059669' },
  fbWarn: { backgroundColor: '#D97706' },
  fbError: { backgroundColor: '#DC2626' },
  feedbackText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', flex: 1 },
  historyWrap: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
  },
  historyHeader: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  historyLabel: { color: '#94A3B8', fontSize: 11, fontWeight: '700' },
  historyChip: {
    backgroundColor: '#334155',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    maxWidth: 190,
  },
  historyChipText: { color: '#E2E8F0', fontSize: 11, fontWeight: '600' },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 42 : 40,
    backgroundColor: '#0F172A',
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  ctrlBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#1E293B',
  },
  ctrlText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  doneBtn: { backgroundColor: colors.primary },
  doneBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
