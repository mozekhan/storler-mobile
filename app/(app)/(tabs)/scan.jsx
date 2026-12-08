import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter, useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import {
  QrCode,
  X,
  Flashlight,
  FlashlightOff,
  SwitchCamera,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  CreditCard,
  Package,
  FileText,
  Eye,
  Keyboard,
  Search,
  Zap,
  ShieldAlert,
  ArrowRight,
} from "lucide-react-native";
import TransactionService from "../../../services/transactionService";
import { useAuth } from "../../../hooks/useAuth";
import { useCurrency } from "../../../hooks/useCurrency";
import { colors, spacing, radius, shadows } from "../../../constants/tokens";

const FRAME_SIZE = 250;

const ROLE_LABELS = {
  SUPER_ADMIN: "Admin",
  STORE_MANAGER: "Manager",
  FINANCE: "Finance",
  WAREHOUSE: "Warehouse",
  SALES_ATTENDANT: "Sales",
};

const ACTION_CONFIG = {
  PROCEED_TO_PAYMENT: {
    label: "Process Payment",
    subtitle: "Open Finance checkout for this order",
    allowedRoles: ["FINANCE", "STORE_MANAGER", "SUPER_ADMIN"],
    icon: CreditCard,
    color: colors.primary,
  },
  PROCEED_TO_WAREHOUSE: {
    label: "Release Stock",
    subtitle: "Open Warehouse release queue for this order",
    allowedRoles: ["WAREHOUSE", "STORE_MANAGER", "SUPER_ADMIN"],
    icon: Package,
    color: colors.success,
  },
  PROCEED_TO_INVOICE: {
    label: "Open Invoice Receipt",
    subtitle: "View and print the release invoice",
    allowedRoles: [
      "FINANCE",
      "WAREHOUSE",
      "SALES_ATTENDANT",
      "STORE_MANAGER",
      "SUPER_ADMIN",
    ],
    icon: FileText,
    color: colors.info,
  },
  COMPLETE_TRANSACTION: {
    label: "View Final Receipt",
    subtitle: "Transaction verified and complete",
    allowedRoles: [
      "FINANCE",
      "WAREHOUSE",
      "SALES_ATTENDANT",
      "STORE_MANAGER",
      "SUPER_ADMIN",
    ],
    icon: CheckCircle2,
    color: colors.success,
  },
  VIEW_DETAILS: {
    label: "View Transaction",
    subtitle: "Inspect full transaction history and status",
    allowedRoles: [
      "FINANCE",
      "WAREHOUSE",
      "SALES_ATTENDANT",
      "STORE_MANAGER",
      "SUPER_ADMIN",
    ],
    icon: Eye,
    color: colors.primary,
  },
};

const QR_TYPE_BADGES = {
  SALES: { label: "SALES QR", bg: "#EEF2FF", text: "#4F46E5" },
  PAYMENT: { label: "PAYMENT QR", bg: "#ECFDF5", text: "#059669" },
  RELEASE: { label: "RELEASE QR", bg: "#FEF3C7", text: "#D97706" },
  INVOICE: { label: "INVOICE QR", bg: "#EFF6FF", text: "#2563EB" },
};

export default function ScanScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { format } = useCurrency();
  const [permission, requestPermission] = useCameraPermissions();

  const [isFocused, setIsFocused] = useState(false);
  const [cameraSession, setCameraSession] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  const [facing, setFacing] = useState("back");
  const [torchOn, setTorchOn] = useState(false);
  const [autoProceed, setAutoProceed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [scanSuccessPulse, setScanSuccessPulse] = useState(false);

  // Scanned result sheet state
  const [scanResult, setScanResult] = useState(null);
  const [scanError, setScanError] = useState(null);

  // Manual lookup modal state
  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualQuery, setManualQuery] = useState("");
  const [manualSearching, setManualSearching] = useState(false);
  const [manualResults, setManualResults] = useState([]);
  const [manualError, setManualError] = useState("");

  const lockedRef = useRef(false);
  const lastScanRef = useRef({ data: null, time: 0 });
  const autoTimerRef = useRef(null);
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  const userRole = String(user?.role || "").toUpperCase();
  const torchSupported = facing === "back";

  const setScanLock = useCallback((val) => {
    lockedRef.current = val;
    setLocked(val);
  }, []);

  const resetScanner = useCallback(() => {
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    setScanResult(null);
    setScanError(null);
    setScanSuccessPulse(false);
    setLoading(false);
    lastScanRef.current = { data: null, time: 0 };
    setScanLock(false);
  }, [setScanLock]);

  // Mount camera cleanly on next animation frame after tab focus to prevent Android black CameraX surface
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setCameraReady(false);
      setCameraError("");
      resetScanner();

      const rafId = requestAnimationFrame(() => {
        if (!cancelled) {
          setCameraSession((s) => s + 1);
          setIsFocused(true);
        }
      });

      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
        setIsFocused(false);
        setCameraReady(false);
        setTorchOn(false);
        if (autoTimerRef.current) {
          clearTimeout(autoTimerRef.current);
          autoTimerRef.current = null;
        }
      };
    }, [resetScanner]),
  );

  // Animated scanning beam
  useEffect(() => {
    if (!isFocused || locked || manualModalVisible) {
      scanLineAnim.stopAnimation();
      return;
    }

    scanLineAnim.setValue(0);
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: FRAME_SIZE - 8,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [isFocused, locked, manualModalVisible, scanLineAnim]);

  // Route to the exact downstream screen & params required by the app
  const executeWorkflowAction = useCallback(
    (result) => {
      if (!result?.transaction) return;

      const { transaction, qrType, nextAction, rawQrData } = result;
      const txnId = transaction._id;
      const txnNumber = transaction.transactionNumber || "";
      const invoiceNumber = transaction.finalInvoiceNumber || "";

      setTorchOn(false);
      setScanResult(null);

      if (nextAction === "PROCEED_TO_PAYMENT") {
        const salesQrPayload = transaction.salesQRData || rawQrData;
        router.push({
          pathname: "/(app)/(tabs)/finance",
          params: {
            transactionId: txnId,
            qrData: salesQrPayload,
            mode: "pay",
            transactionNumber: txnNumber,
          },
        });
        return;
      }

      if (nextAction === "PROCEED_TO_WAREHOUSE") {
        const paymentQrPayload = transaction.paymentQRData || rawQrData;
        router.push({
          pathname: "/(app)/(tabs)/warehouse",
          params: {
            transactionId: txnId,
            qrData: paymentQrPayload,
            mode: "release",
            transactionNumber: txnNumber,
          },
        });
        return;
      }

      if (nextAction === "PROCEED_TO_INVOICE") {
        router.push({
          pathname: "/(app)/(modals)/receipt-preview",
          params: {
            transactionId: txnId,
            qrType: "INVOICE",
            mode: "invoice",
            transactionNumber: txnNumber,
            invoiceNumber,
            qrData: transaction.invoiceQR || transaction.releaseQR || "",
          },
        });
        return;
      }

      if (nextAction === "COMPLETE_TRANSACTION") {
        router.push({
          pathname: "/(app)/(modals)/receipt-preview",
          params: {
            transactionId: txnId,
            qrType: "FINAL",
            mode: "final",
            transactionNumber: txnNumber,
            invoiceNumber,
            qrData: transaction.invoiceQR || "",
          },
        });
        return;
      }

      router.push({
        pathname: "/(app)/(modals)/transaction-detail",
        params: {
          transactionId: txnId,
          transactionNumber: txnNumber,
          qrType: qrType || "",
        },
      });
    },
    [router],
  );

  const openTransactionDetails = useCallback(
    (transaction, qrType = "") => {
      if (!transaction?._id) return;
      setTorchOn(false);
      setScanResult(null);
      setManualModalVisible(false);
      router.push({
        pathname: "/(app)/(modals)/transaction-detail",
        params: {
          transactionId: transaction._id,
          transactionNumber: transaction.transactionNumber || "",
          qrType,
        },
      });
    },
    [router],
  );

  const processQRData = useCallback(
    async (rawInput) => {
      const cleaned = String(rawInput || "").trim();
      if (!cleaned) {
        setScanLock(false);
        return;
      }

      setLoading(true);
      setScanError(null);

      try {
        const validation = await TransactionService.validateQR(cleaned);

        if (!validation?.isValid || !validation?.transaction) {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error,
          ).catch(() => {});
          setScanError({
            title: "Invalid QR Code",
            message:
              validation?.error ||
              "This QR code is not a valid Storler transaction QR.",
          });
          return;
        }

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
        setScanSuccessPulse(true);

        const actionKey = validation.nextAction || "VIEW_DETAILS";
        const actionMeta =
          ACTION_CONFIG[actionKey] || ACTION_CONFIG.VIEW_DETAILS;
        const canPerformAction =
          !userRole || actionMeta.allowedRoles.includes(userRole);

        const normalizedResult = {
          transaction: validation.transaction,
          qrType: String(validation.qrType || "SALES").toUpperCase(),
          nextAction: actionKey,
          nextStep: validation.nextStep || "VIEW",
          status:
            validation.status || validation.transaction?.status || "UNKNOWN",
          rawQrData: cleaned,
          canPerformAction,
        };

        if (autoProceed && canPerformAction) {
          autoTimerRef.current = setTimeout(() => {
            executeWorkflowAction(normalizedResult);
          }, 550);
        } else {
          setScanResult(normalizedResult);
        }
      } catch (err) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
          () => {},
        );
        const serverMsg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to verify QR code. Check your connection and try again.";
        setScanError({
          title: "Verification Failed",
          message: serverMsg,
        });
      } finally {
        setLoading(false);
      }
    },
    [autoProceed, executeWorkflowAction, setScanLock, userRole],
  );

  const handleBarCodeScanned = useCallback(
    ({ data }) => {
      if (lockedRef.current || manualModalVisible) return;
      const trimmed = String(data || "").trim();
      if (!trimmed) return;

      const now = Date.now();
      if (
        lastScanRef.current.data === trimmed &&
        now - lastScanRef.current.time < 2500
      ) {
        return;
      }

      lastScanRef.current = { data: trimmed, time: now };
      setScanLock(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      processQRData(trimmed);
    },
    [manualModalVisible, processQRData, setScanLock],
  );

  // Manual Transaction Lookup — loads recent transactions immediately + supports server & client search
  const loadManualTransactions = useCallback(async (queryText = "") => {
    setManualSearching(true);
    setManualError("");
    try {
      const q = String(queryText || "").trim();
      const res = await TransactionService.getTransactions({
        limit: 20,
        ...(q ? { search: q } : {}),
      });
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.transactions)
          ? res.transactions
          : Array.isArray(res?.items)
            ? res.items
            : [];

      setManualResults(list);
      if (list.length === 0) {
        setManualError(
          q
            ? `No transaction found matching "${q}".`
            : "No recent transactions found.",
        );
      }
    } catch (err) {
      setManualError(
        err?.response?.data?.message ||
          err?.message ||
          "Search failed. Try again.",
      );
    } finally {
      setManualSearching(false);
    }
  }, []);

  const openManualModal = () => {
    setManualQuery("");
    setManualError("");
    setManualModalVisible(true);
    loadManualTransactions("");
  };

  // Instant client-side filter over loaded transactions while typing
  const displayedManualResults = useMemo(() => {
    const q = manualQuery.trim().toLowerCase();
    if (!q) return manualResults;
    return manualResults.filter(
      (t) =>
        String(t.transactionNumber || "")
          .toLowerCase()
          .includes(q) ||
        String(t.finalInvoiceNumber || "")
          .toLowerCase()
          .includes(q) ||
        String(t.status || "")
          .toLowerCase()
          .includes(q),
    );
  }, [manualResults, manualQuery]);

  const handleManualSelect = (txn) => {
    setManualModalVisible(false);
    const status = String(txn.status || "").toUpperCase();
    let nextAction = "VIEW_DETAILS";
    let qrType = "SALES";
    let rawQr = txn.salesQRData || "";

    if (status === "SALES_QR" || status === "PENDING") {
      nextAction = "PROCEED_TO_PAYMENT";
      qrType = "SALES";
      rawQr = txn.salesQRData || "";
    } else if (status === "PAID" || status === "PAYMENT_QR") {
      nextAction = "PROCEED_TO_WAREHOUSE";
      qrType = "PAYMENT";
      rawQr = txn.paymentQRData || "";
    } else if (status === "PARTIALLY_RELEASED") {
      nextAction = "PROCEED_TO_WAREHOUSE";
      qrType = "RELEASE";
      rawQr = txn.releaseQRData || txn.paymentQRData || "";
    } else if (status === "RELEASE_QR") {
      nextAction = "PROCEED_TO_INVOICE";
      qrType = "RELEASE";
      rawQr = txn.releaseQRData || "";
    } else if (status === "COMPLETED" || status === "INVOICE_QR") {
      nextAction = "COMPLETE_TRANSACTION";
      qrType = "INVOICE";
      rawQr = txn.invoiceQRData || "";
    }

    const actionMeta = ACTION_CONFIG[nextAction] || ACTION_CONFIG.VIEW_DETAILS;
    const canPerformAction =
      !userRole || actionMeta.allowedRoles.includes(userRole);

    setScanLock(true);
    setScanResult({
      transaction: txn,
      qrType,
      nextAction,
      status,
      rawQrData: rawQr,
      canPerformAction,
    });
  };

  // Permission Gate
  if (!permission) {
    return (
      <View style={[styles.permissionContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[
          styles.permissionContainer,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
        ]}
      >
        <View style={styles.permissionCard}>
          <View style={styles.permissionIconWrap}>
            <QrCode size={42} color={colors.primary} />
          </View>
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionText}>
            Allow camera access to scan Sales, Payment, Release, and Final
            Invoice QR codes.
          </Text>
          <TouchableOpacity
            style={styles.permissionPrimaryBtn}
            onPress={requestPermission}
            activeOpacity={0.85}
          >
            <Text style={styles.permissionPrimaryText}>Enable Camera</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.permissionSecondaryBtn}
            onPress={openManualModal}
            activeOpacity={0.8}
          >
            <Keyboard size={16} color={colors.primary} />
            <Text style={styles.permissionSecondaryText}>
              Look Up by Transaction #
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.backLink}
            onPress={() => router.back()}
          >
            <Text style={styles.backLinkText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const activeActionMeta = scanResult
    ? ACTION_CONFIG[scanResult.nextAction] || ACTION_CONFIG.VIEW_DETAILS
    : null;
  const ActiveActionIcon = activeActionMeta?.icon || Eye;
  const qrBadge = scanResult
    ? QR_TYPE_BADGES[scanResult.qrType] || {
        label: `${scanResult.qrType || "QR"} CODE`,
        bg: colors.gray[100],
        text: colors.gray[700],
      }
    : null;

  const isCameraActive =
    isFocused && !manualModalVisible && !scanResult && !scanError;

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* Full-screen live camera layer */}
      {isFocused && (
        <CameraView
          key={`cam-${facing}-${cameraSession}`}
          style={StyleSheet.absoluteFill}
          facing={facing}
          active={isCameraActive}
          enableTorch={torchSupported && torchOn}
          onCameraReady={() => {
            setCameraReady(true);
            setCameraError("");
          }}
          onMountError={(e) => {
            setCameraError(e?.message || "Camera could not start. Tap retry.");
          }}
          onBarcodeScanned={
            locked || manualModalVisible ? undefined : handleBarCodeScanned
          }
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
        />
      )}

      {/* Overlay HUD — properly padded with safe-area insets and centered viewfinder */}
      <View style={styles.overlay} pointerEvents="box-none">
        {/* Top Controls */}
        <View
          style={[styles.topBar, { paddingTop: Math.max(insets.top, 24) + 10 }]}
        >
          <TouchableOpacity
            style={styles.iconPill}
            onPress={() => {
              setTorchOn(false);
              router.back();
            }}
            accessibilityLabel="Close scanner"
          >
            <X color="#FFFFFF" size={20} />
          </TouchableOpacity>

          <View style={styles.centerTitlePill}>
            <QrCode color="#FFFFFF" size={15} />
            <Text style={styles.titleText}>QR Scanner</Text>
            {ROLE_LABELS[userRole] && (
              <View style={styles.roleTag}>
                <Text style={styles.roleTagText}>{ROLE_LABELS[userRole]}</Text>
              </View>
            )}
          </View>

          <View style={styles.rightControls}>
            {torchSupported && (
              <TouchableOpacity
                style={[styles.iconPill, torchOn && styles.iconPillActive]}
                onPress={() => setTorchOn((v) => !v)}
                accessibilityLabel="Toggle flashlight"
              >
                {torchOn ? (
                  <Flashlight color="#FCD34D" size={19} />
                ) : (
                  <FlashlightOff color="#FFFFFF" size={19} />
                )}
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.iconPill}
              onPress={() => {
                setTorchOn(false);
                setFacing((f) => (f === "back" ? "front" : "back"));
              }}
              accessibilityLabel="Switch camera"
            >
              <SwitchCamera color="#FFFFFF" size={19} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Dead-Center Viewfinder */}
        <View style={styles.scanCenter} pointerEvents="box-none">
          <View
            style={[
              styles.frame,
              scanSuccessPulse && styles.frameSuccess,
              scanError && styles.frameError,
            ]}
          >
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {!locked && !manualModalVisible && cameraReady && (
              <Animated.View
                style={[
                  styles.laserLine,
                  { transform: [{ translateY: scanLineAnim }] },
                ]}
              />
            )}

            {loading && (
              <View style={styles.frameLoader}>
                <ActivityIndicator size="large" color="#FFFFFF" />
                <Text style={styles.frameLoaderText}>Verifying QR...</Text>
              </View>
            )}

            {!cameraReady && !cameraError && (
              <View style={styles.frameLoader}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.frameLoaderText}>Starting camera...</Text>
              </View>
            )}

            {Boolean(cameraError) && (
              <TouchableOpacity
                style={styles.frameLoader}
                onPress={() => {
                  setCameraError("");
                  setCameraSession((s) => s + 1);
                }}
              >
                <RefreshCw size={22} color="#FFFFFF" />
                <Text style={styles.frameLoaderText}>Tap to retry camera</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.guidePill}>
            <Text style={styles.guideTitle}>
              Position Storler QR inside the frame
            </Text>
            <Text style={styles.guideSubtitle}>
              Sales · Payment · Warehouse Release · Final Invoice
            </Text>
          </View>
        </View>

        {/* Bottom Controls */}
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 14) + 10 },
          ]}
        >
          <View style={styles.controlsRow}>
            <TouchableOpacity
              style={[styles.toolChip, autoProceed && styles.toolChipActive]}
              onPress={() => setAutoProceed((v) => !v)}
              activeOpacity={0.85}
            >
              <Zap
                size={15}
                color={autoProceed ? "#FCD34D" : "#FFFFFF"}
                fill={autoProceed ? "#FCD34D" : "transparent"}
              />
              <Text style={styles.toolChipText}>
                Auto-Proceed {autoProceed ? "ON" : "OFF"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.toolChip}
              onPress={openManualModal}
              activeOpacity={0.85}
            >
              <Keyboard size={15} color="#FFFFFF" />
              <Text style={styles.toolChipText}>Manual Code</Text>
            </TouchableOpacity>
          </View>

          {locked && !loading && !scanResult && !scanError && (
            <TouchableOpacity
              style={styles.rescanPill}
              onPress={resetScanner}
              activeOpacity={0.85}
            >
              <RefreshCw size={15} color="#FFFFFF" />
              <Text style={styles.rescanPillText}>Tap to Scan Again</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Scanned Transaction Bottom Sheet */}
      <Modal
        visible={Boolean(scanResult)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={resetScanner}
      >
        <View style={styles.sheetOverlay}>
          <View
            style={[
              styles.sheetCard,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}
          >
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderLeft}>
                {qrBadge && (
                  <View
                    style={[
                      styles.qrTypeBadge,
                      { backgroundColor: qrBadge.bg },
                    ]}
                  >
                    <Text
                      style={[styles.qrTypeBadgeText, { color: qrBadge.text }]}
                    >
                      {qrBadge.label}
                    </Text>
                  </View>
                )}
                <Text style={styles.sheetTitle}>
                  {scanResult?.transaction?.transactionNumber || "Transaction"}
                </Text>
              </View>
              <TouchableOpacity
                onPress={resetScanner}
                style={styles.sheetCloseBtn}
              >
                <X size={20} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <View style={styles.summaryBox}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Status</Text>
                <Text style={styles.summaryValue}>
                  {scanResult?.status || "UNKNOWN"}
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Items</Text>
                <Text style={styles.summaryValue}>
                  {scanResult?.transaction?.items?.length || 0} item(s)
                </Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Amount</Text>
                <Text style={styles.summaryTotal}>
                  {format(scanResult?.transaction?.totalAmount || 0)}
                </Text>
              </View>
              {scanResult?.transaction?.storeId?.name && (
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Branch</Text>
                  <Text style={styles.summaryValue}>
                    {scanResult.transaction.storeId.name}
                  </Text>
                </View>
              )}
            </View>

            {/* Unreleased / Partially Released Items Breakdown */}
            {(() => {
              const items = scanResult?.transaction?.items || [];
              const unreleased = items
                .map((it) => {
                  const ordered = Number(it?.quantity || 0);
                  const released = Number(it?.releasedQuantity || 0);
                  const remaining = Math.max(0, ordered - released);
                  return {
                    name: it?.name || it?.productId?.name || "Item",
                    ordered,
                    released,
                    remaining,
                  };
                })
                .filter((x) => x.remaining > 0);
              const totalRemaining = unreleased.reduce((s, x) => s + x.remaining, 0);
              const totalReleased = items.reduce((s, it) => s + Number(it?.releasedQuantity || 0), 0);
              const isPartialOrPendingRelease =
                scanResult?.status === "PARTIALLY_RELEASED" ||
                (unreleased.length > 0 &&
                  ["PAID", "PAYMENT_QR", "PARTIALLY_RELEASED"].includes(scanResult?.status));

              if (!isPartialOrPendingRelease || unreleased.length === 0) return null;

              return (
                <View
                  style={{
                    backgroundColor: "#FFFBEB",
                    borderWidth: 1,
                    borderColor: "#F59E0B",
                    borderRadius: 12,
                    padding: 12,
                    marginBottom: 14,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: "#92400E",
                      marginBottom: 6,
                    }}
                  >
                    {totalReleased > 0
                      ? `PARTIALLY RELEASED · ${totalRemaining} Unreleased Unit(s) Remaining`
                      : `AWAITING RELEASE · ${totalRemaining} Unreleased Unit(s)`}
                  </Text>
                  {unreleased.slice(0, 6).map((u, idx) => (
                    <View
                      key={idx}
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        paddingVertical: 3,
                        borderTopWidth: idx > 0 ? 1 : 0,
                        borderTopColor: "#FDE68A",
                      }}
                    >
                      <Text
                        style={{ fontSize: 12, color: "#78350F", flex: 1, paddingRight: 8 }}
                        numberOfLines={1}
                      >
                        {u.name} ({u.released}/{u.ordered} rel)
                      </Text>
                      <Text style={{ fontSize: 12, fontWeight: "700", color: "#B45309" }}>
                        {u.remaining} left
                      </Text>
                    </View>
                  ))}
                  {unreleased.length > 6 && (
                    <Text style={{ fontSize: 11, color: "#92400E", marginTop: 4 }}>
                      +{unreleased.length - 6} more unreleased item(s)
                    </Text>
                  )}
                </View>
              );
            })()}

            {scanResult && !scanResult.canPerformAction && (
              <View style={styles.roleWarningBox}>
                <ShieldAlert size={18} color={colors.warningDark} />
                <Text style={styles.roleWarningText}>
                  Next step ({activeActionMeta?.label}) requires{" "}
                  {activeActionMeta?.allowedRoles
                    .filter((r) => r !== "SUPER_ADMIN")
                    .map((r) => ROLE_LABELS[r] || r)
                    .join(" / ")}{" "}
                  role. You can still view transaction details.
                </Text>
              </View>
            )}

            <View style={styles.sheetActions}>
              {scanResult?.canPerformAction ? (
                <TouchableOpacity
                  style={[
                    styles.primaryActionBtn,
                    {
                      backgroundColor:
                        activeActionMeta?.color || colors.primary,
                    },
                  ]}
                  onPress={() => executeWorkflowAction(scanResult)}
                  activeOpacity={0.85}
                >
                  <ActiveActionIcon size={18} color="#FFFFFF" />
                  <Text style={styles.primaryActionText}>
                    {activeActionMeta?.label}
                  </Text>
                  <ArrowRight size={17} color="#FFFFFF" />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.primaryActionBtn,
                    { backgroundColor: colors.primary },
                  ]}
                  onPress={() =>
                    openTransactionDetails(
                      scanResult?.transaction,
                      scanResult?.qrType,
                    )
                  }
                  activeOpacity={0.85}
                >
                  <Eye size={18} color="#FFFFFF" />
                  <Text style={styles.primaryActionText}>
                    View Transaction Details
                  </Text>
                </TouchableOpacity>
              )}

              <View style={styles.secondaryActionsRow}>
                {scanResult?.canPerformAction &&
                  scanResult?.nextAction !== "VIEW_DETAILS" && (
                    <TouchableOpacity
                      style={styles.secondaryActionBtn}
                      onPress={() =>
                        openTransactionDetails(
                          scanResult?.transaction,
                          scanResult?.qrType,
                        )
                      }
                    >
                      <Eye size={16} color={colors.gray[700]} />
                      <Text style={styles.secondaryActionText}>Details</Text>
                    </TouchableOpacity>
                  )}

                <TouchableOpacity
                  style={styles.secondaryActionBtn}
                  onPress={resetScanner}
                >
                  <RefreshCw size={16} color={colors.gray[700]} />
                  <Text style={styles.secondaryActionText}>Scan Next</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Error Modal */}
      <Modal
        visible={Boolean(scanError)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={resetScanner}
      >
        <View style={styles.errorOverlay}>
          <View style={styles.errorCard}>
            <View style={styles.errorIconWrap}>
              <AlertCircle size={32} color={colors.error} />
            </View>
            <Text style={styles.errorTitle}>
              {scanError?.title || "Scan Error"}
            </Text>
            <Text style={styles.errorMessage}>{scanError?.message}</Text>
            <View style={styles.errorActions}>
              <TouchableOpacity
                style={styles.errorSecondaryBtn}
                onPress={() => {
                  setScanError(null);
                  openManualModal();
                }}
              >
                <Text style={styles.errorSecondaryText}>Manual Lookup</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.errorPrimaryBtn}
                onPress={resetScanner}
              >
                <Text style={styles.errorPrimaryText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Manual Transaction Lookup Modal */}
      <Modal
        visible={manualModalVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => setManualModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.sheetOverlay}
        >
          <View
            style={[
              styles.sheetCard,
              {
                maxHeight: "82%",
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Manual Transaction Lookup</Text>
                <Text style={styles.manualHint}>
                  Search by receipt # (e.g. STR-2026-...) or tap a recent order
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setManualModalVisible(false)}
                style={styles.sheetCloseBtn}
              >
                <X size={20} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchRow}>
              <TextInput
                style={styles.searchInput}
                placeholder="e.g. STR-2026-000012"
                placeholderTextColor={colors.gray[400]}
                value={manualQuery}
                onChangeText={setManualQuery}
                autoCapitalize="characters"
                returnKeyType="search"
                onSubmitEditing={() => loadManualTransactions(manualQuery)}
              />
              <TouchableOpacity
                style={styles.searchBtn}
                onPress={() => loadManualTransactions(manualQuery)}
                disabled={manualSearching}
              >
                {manualSearching ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Search size={18} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>

            {Boolean(manualError) && (
              <Text style={styles.manualErrorText}>{manualError}</Text>
            )}

            <FlatList
              data={displayedManualResults}
              keyExtractor={(item) => item._id}
              style={styles.manualList}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                !manualSearching ? (
                  <View style={styles.manualEmpty}>
                    <Text style={styles.manualEmptyText}>
                      No transactions match your search.
                    </Text>
                  </View>
                ) : null
              }
              renderItem={({ item: txn }) => (
                <TouchableOpacity
                  style={styles.manualRow}
                  onPress={() => handleManualSelect(txn)}
                  activeOpacity={0.75}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.manualTxnNo}>
                      {txn.transactionNumber || txn._id}
                    </Text>
                    <Text style={styles.manualTxnMeta}>
                      {txn.status || "UNKNOWN"} · {txn.items?.length || 0}{" "}
                      item(s)
                    </Text>
                  </View>
                  <Text style={styles.manualTxnAmount}>
                    {format(txn.totalAmount || 0)}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  // overlay: {
  //   ...StyleSheet.absoluteFillObject,
  //   justifyContent: 'space-between',
  // },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "flex-start",
  },

  // Top bar
  // topBar: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   justifyContent: 'space-between',
  //   paddingHorizontal: spacing[4],
  //   paddingBottom: spacing[3],
  //   backgroundColor: 'rgba(0,0,0,0.35)',
  // },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    backgroundColor: "rgba(0,0,0,0.35)",
    zIndex: 10,
    elevation: 10,
  },
  rightControls: { flexDirection: "row", gap: 8 },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconPillActive: {
    backgroundColor: "rgba(81, 69, 205, 0.92)",
    borderWidth: 1,
    borderColor: "#FCD34D",
  },
  centerTitlePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  titleText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
  roleTag: {
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  roleTagText: { color: "#E2E8F0", fontSize: 10, fontWeight: "700" },

  scanCenter: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing[16],
    paddingHorizontal: spacing[4],
    zIndex: 3,
  },
  frame: {
    width: FRAME_SIZE,
    height: FRAME_SIZE,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.65)",
    backgroundColor: "transparent",
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  frameSuccess: { borderColor: "#22C55E", borderWidth: 3 },
  frameError: { borderColor: "#EF4444", borderWidth: 3 },
  corner: {
    position: "absolute",
    width: 30,
    height: 30,
    borderColor: colors.primary,
    borderWidth: 4,
  },
  cornerTL: {
    top: -1,
    left: -1,
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderTopLeftRadius: 12,
  },
  cornerTR: {
    top: -1,
    right: -1,
    borderBottomWidth: 0,
    borderLeftWidth: 0,
    borderTopRightRadius: 12,
  },
  cornerBL: {
    bottom: -1,
    left: -1,
    borderTopWidth: 0,
    borderRightWidth: 0,
    borderBottomLeftRadius: 12,
  },
  cornerBR: {
    bottom: -1,
    right: -1,
    borderTopWidth: 0,
    borderLeftWidth: 0,
    borderBottomRightRadius: 12,
  },
  laserLine: {
    position: "absolute",
    top: 4,
    left: 12,
    right: 12,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#22C55E",
  },
  frameLoader: {
    backgroundColor: "rgba(15, 23, 42, 0.82)",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: radius.lg,
    alignItems: "center",
    gap: 8,
  },
  frameLoaderText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  // guidePill: {
  //   marginTop: spacing[5],
  //   backgroundColor: 'rgba(15, 23, 42, 0.72)',
  //   paddingHorizontal: 16,
  //   paddingVertical: 10,
  //   borderRadius: radius.lg,
  //   alignItems: 'center',
  // },
  guidePill: {
    position: "absolute",
    top: "80%",
    alignSelf: "center",
    marginTop: FRAME_SIZE / 2 + spacing[5],
    backgroundColor: "rgba(15, 23, 42, 0.72)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.lg,
    alignItems: "center",
  },
  guideTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
  },
  guideSubtitle: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 11,
    marginTop: 2,
    textAlign: "center",
  },

  // Bottom bar
  bottomBar: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    backgroundColor: "rgba(0,0,0,0.35)",
    zIndex: 10,
    elevation: 10,
  },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  toolChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(15, 23, 42, 0.82)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  toolChipActive: {
    backgroundColor: "rgba(81, 69, 205, 0.9)",
    borderColor: "#FCD34D",
  },
  toolChipText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  rescanPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  rescanPillText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },

  // Permission view
  permissionContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing[5],
  },
  permissionCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing[5],
    alignItems: "center",
    ...shadows.md,
  },
  permissionIconWrap: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[3],
  },
  permissionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.gray[900],
    textAlign: "center",
  },
  permissionText: {
    fontSize: 14,
    color: colors.gray[600],
    textAlign: "center",
    lineHeight: 21,
    marginTop: 8,
    marginBottom: spacing[4],
  },
  permissionPrimaryBtn: {
    width: "100%",
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: radius.lg,
    alignItems: "center",
  },
  permissionPrimaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 15 },
  permissionSecondaryBtn: {
    marginTop: 10,
    width: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  permissionSecondaryText: {
    color: colors.primary,
    fontWeight: "600",
    fontSize: 14,
  },
  backLink: { marginTop: spacing[3], padding: 8 },
  backLinkText: { color: colors.gray[500], fontWeight: "600", fontSize: 14 },

  // Bottom sheets
  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.52)",
    justifyContent: "flex-end",
  },
  sheetCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing[4],
    paddingTop: 10,
    ...shadows.lg,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gray[300],
    marginBottom: spacing[3],
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: spacing[3],
    gap: 10,
  },
  sheetHeaderLeft: { flex: 1, gap: 6 },
  qrTypeBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  qrTypeBadgeText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.4 },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: colors.gray[900] },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.gray[100],
    alignItems: "center",
    justifyContent: "center",
  },

  summaryBox: {
    backgroundColor: colors.gray[50],
    borderRadius: radius.lg,
    padding: spacing[4],
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: { fontSize: 13, color: colors.gray[500], fontWeight: "500" },
  summaryValue: { fontSize: 13, color: colors.gray[900], fontWeight: "600" },
  summaryTotal: { fontSize: 16, color: colors.primary, fontWeight: "800" },

  roleWarningBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: colors.warningSoft,
    padding: spacing[3],
    borderRadius: radius.md,
    marginTop: spacing[3],
  },
  roleWarningText: {
    flex: 1,
    fontSize: 12,
    color: colors.warningDark,
    lineHeight: 18,
    fontWeight: "500",
  },

  sheetActions: { marginTop: spacing[4], gap: 10 },
  primaryActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.lg,
  },
  primaryActionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  secondaryActionsRow: { flexDirection: "row", gap: 10 },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.gray[100],
  },
  secondaryActionText: {
    color: colors.gray[700],
    fontSize: 13,
    fontWeight: "600",
  },

  // Error modal
  errorOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing[5],
  },
  errorCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing[5],
    alignItems: "center",
    ...shadows.lg,
  },
  errorIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.errorSoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing[2],
  },
  errorTitle: { fontSize: 17, fontWeight: "700", color: colors.gray[900] },
  errorMessage: {
    fontSize: 14,
    color: colors.gray[600],
    textAlign: "center",
    lineHeight: 20,
    marginTop: 6,
    marginBottom: spacing[4],
  },
  errorActions: { flexDirection: "row", gap: 10, width: "100%" },
  errorSecondaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.lg,
    backgroundColor: colors.gray[100],
    alignItems: "center",
  },
  errorSecondaryText: {
    color: colors.gray[700],
    fontWeight: "600",
    fontSize: 13,
  },
  errorPrimaryBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: "center",
  },
  errorPrimaryText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },

  // Manual lookup
  manualHint: { fontSize: 12, color: colors.gray[500], marginTop: 2 },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: spacing[2] },
  searchInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.gray[50],
  },
  searchBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  manualErrorText: {
    color: colors.error,
    fontSize: 12,
    marginBottom: spacing[2],
  },
  manualList: { maxHeight: 320 },
  manualEmpty: { paddingVertical: 28, alignItems: "center" },
  manualEmptyText: { fontSize: 13, color: colors.gray[500] },
  manualRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  manualTxnNo: { fontSize: 14, fontWeight: "700", color: colors.gray[900] },
  manualTxnMeta: { fontSize: 12, color: colors.gray[500], marginTop: 2 },
  manualTxnAmount: { fontSize: 14, fontWeight: "700", color: colors.primary },
});
