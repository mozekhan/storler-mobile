import React, { useState, useEffect, useRef, useCallback } from "react";
import StorlerLoader from '../../../components/ui/StorlerLoader';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Modal,
  StyleSheet,
  RefreshControl,
} from "react-native";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Scan,
  RefreshCw,
  X,
  Store,
  ChevronDown,
  Wallet,
} from "lucide-react-native";
import TransactionService from "../../../services/transactionService";
import PaymentService from "../../../services/paymentService";
import StoreService from "../../../services/storeService";
import AuthService from "../../../services/authService";
import { useAuth } from "../../../hooks/useAuth";
import { useCurrency } from "../../../hooks/useCurrency";
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
} from "../../../constants/tokens";
import Button from "../../../components/ui/Button";
import KeyboardAwareModal from "../../../components/ui/KeyboardAwareModal";
import { ScreenPermissionGuard } from "../../../components/rbac/PermissionKit";
import { Permissions } from "../../../constants/roles";
import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import ConfirmModal from "../../../components/ui/ConfirmModal";

const PAYMENT_METHODS = [
  { id: "CASH", label: "Cash" },
  { id: "CARD", label: "Card" },
  { id: "TRANSFER", label: "Transfer" },
  { id: "MOBILE_MONEY", label: "Mobile Money" },
  { id: "CREDIT", label: "Credit" },
];

export default function FinanceScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.PAYMENT_PROCESS, Permissions.PAYMENT_REFUND]}
      title="Finance Access Restricted"
      message="Your current role does not have permission to process payments or access Finance operations. Contact your business administrator for assistance."
    >
      <FinanceScreenContent />
    </ScreenPermissionGuard>
  );
}

function FinanceScreenContent() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { currentStore, storeVersion } = useAuth();
  const { format } = useCurrency();

  const [user, setUser] = useState(null);
  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState(
    currentStore?._id || null,
  );
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [pendingPayments, setPendingPayments] = useState([]);
  const [methodSummary, setMethodSummary] = useState([]);

  const [paymentModal, setPaymentModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentReference, setPaymentReference] = useState("");

  const processedQrDataRef = useRef(null);

  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: "",
    message: "",
    tone: "info",
    buttons: [{ text: "OK" }],
  });

  const isSuperAdmin =
    user?.effectiveBusinessRole === "BUSINESS_OWNER" ||
    user?.role === "BUSINESS_OWNER" ||
    user?.role === "SUPER_ADMIN";

  const showAlert = (
    title,
    message,
    buttons = [{ text: "OK" }],
    tone = "info",
  ) => {
    setAlertModal({ visible: true, title, message, tone, buttons });
  };

  const closeAlert = () =>
    setAlertModal((prev) => ({ ...prev, visible: false }));

  const loadUserAndStores = useCallback(async () => {
    try {
      const currentUser = await AuthService.getCachedUser();
      setUser(currentUser);
      if (
        currentUser?.effectiveBusinessRole === "BUSINESS_OWNER" ||
        currentUser?.role === "BUSINESS_OWNER" ||
        currentUser?.role === "SUPER_ADMIN"
      ) {
        const storesData = await StoreService.getStoreOptions();
        setStores(storesData || []);
        const sid =
          currentStore?._id ||
          currentUser.currentStoreId?._id ||
          currentUser.currentStoreId ||
          storesData?.[0]?.value ||
          null;
        setSelectedStoreId(sid);
      } else {
        setSelectedStoreId(
          currentStore?._id ||
            currentUser?.storeId?._id ||
            currentUser?.storeId ||
            null,
        );
      }
    } catch (err) {
      console.error("Failed to load user/stores:", err);
    }
  }, [currentStore?._id]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setStatsLoading(true);
    try {
      const txParams = {
        status: "SALES_QR",
        limit: 20,
        ...(isSuperAdmin && selectedStoreId
          ? { storeId: selectedStoreId }
          : {}),
      };
      const [txRes, statsRes] = await Promise.allSettled([
        TransactionService.getTransactions(txParams),
        selectedStoreId
          ? PaymentService.getPaymentStats({ storeId: selectedStoreId })
          : Promise.resolve({ byMethod: [] }),
      ]);
      if (txRes.status === "fulfilled") {
        setPendingPayments(txRes.value?.transactions || []);
      }
      if (statsRes.status === "fulfilled") {
        setMethodSummary(statsRes.value?.byMethod || []);
      }
    } catch (err) {
      console.error("Finance fetch error:", err);
    } finally {
      setLoading(false);
      setStatsLoading(false);
      setRefreshing(false);
    }
  }, [user, isSuperAdmin, selectedStoreId]);

  useEffect(() => {
    loadUserAndStores();
  }, [loadUserAndStores, storeVersion]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (
      params.transactionId &&
      params.mode === "pay" &&
      params.qrData &&
      processedQrDataRef.current !== params.qrData
    ) {
      processedQrDataRef.current = params.qrData;
      handleQRScanResult(params.qrData);
    }
  }, [params.transactionId, params.mode, params.qrData]);

  const handleQRScanResult = async (qrData) => {
    try {
      const result = await TransactionService.scanSalesQR(qrData);
      if (result?.isValid && result.transaction) {
        openPaymentModal(result.transaction);
      }
    } catch (err) {
      showAlert(
        "Scan Error",
        err.response?.data?.message ||
          err.message ||
          "Failed to validate Sales QR",
        [{ text: "OK" }],
        "error",
      );
    }
  };

  const openPaymentModal = (tx) => {
    setSelectedTransaction(tx);
    setAmountPaid(String(tx.totalAmount ?? ""));
    setPaymentReference("");
    setPaymentMethod("CASH");
    setPaymentModal(true);
  };

  const processPayment = async () => {
    if (!selectedTransaction || !amountPaid) {
      showAlert(
        "Missing Amount",
        "Please enter the amount received.",
        [{ text: "OK" }],
        "warning",
      );
      return;
    }
    const amount = parseFloat(amountPaid);
    if (
      Number.isNaN(amount) ||
      amount < (selectedTransaction.totalAmount || 0)
    ) {
      showAlert(
        "Insufficient Amount",
        "Amount received is less than the transaction total.",
        [{ text: "OK" }],
        "warning",
      );
      return;
    }

    setProcessing(true);
    try {
      const result = await TransactionService.processPayment(
        selectedTransaction._id,
        paymentMethod,
        amount,
        paymentReference.trim() || undefined,
        {},
      );
      setPaymentModal(false);
      const paymentQR = result.paymentQR || result.transaction?.paymentQR;
      const txId = selectedTransaction._id;
      setSelectedTransaction(null);
      fetchData();

      showAlert(
        "Payment Processed",
        `Paid: ${format(amount)}\nChange: ${format(result.change || 0)}\nTransaction: ${result.transaction?.transactionNumber || ""}`,
        [
          { text: "Done", style: "cancel" },
          ...(paymentQR
            ? [
                {
                  text: "View Receipt",
                  onPress: () =>
                    router.push({
                      pathname: "/(app)/(modals)/receipt-preview",
                      params: {
                        transactionId: txId,
                        qrData: paymentQR,
                        qrType: "PAYMENT",
                        mode: "payment",
                      },
                    }),
                },
              ]
            : []),
        ],
        "success",
      );
    } catch (err) {
      showAlert(
        "Payment Failed",
        err.response?.data?.message ||
          err.message ||
          "Failed to process payment",
        [{ text: "OK" }],
        "error",
      );
    } finally {
      setProcessing(false);
    }
  };

  const selectedStoreLabel =
    stores.find((s) => s.value === selectedStoreId)?.label || "Select store...";
  const changeAmount =
    selectedTransaction && amountPaid
      ? (parseFloat(amountPaid) || 0) - (selectedTransaction.totalAmount || 0)
      : 0;

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchData();
            }}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBanner}>
          <View style={styles.headerOrbTop} pointerEvents="none" />
          <View style={styles.headerOrbBottom} pointerEvents="none" />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Finance &amp; Cashier</Text>
            <Text style={styles.subtitle}>
              Process pending sales and verify payments
            </Text>
          </View>
          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => {
              setRefreshing(true);
              fetchData();
            }}
          >
            <RefreshCw size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {isSuperAdmin && stores.length > 0 && (
          <TouchableOpacity
            style={styles.storeBar}
            onPress={() => setShowStoreDropdown(true)}
          >
            <Store size={16} color={colors.primary} />
            <Text style={styles.storeBarText} numberOfLines={1}>
              {selectedStoreLabel}
            </Text>
            <ChevronDown size={16} color={colors.gray[500]} />
          </TouchableOpacity>
        )}

        {/* <View style={styles.actionsRow}>
          <Button
            variant="primary"
            style={{ flex: 1 }}
            onPress={() => router.push('/(app)/(tabs)/scan')}
            icon={<Scan size={18} color={colors.white} />}
          >
            Scan Sales QR
          </Button>
          <Button
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => router.push('/(app)/(stacks)/payments')}
            icon={<CreditCard size={18} color={colors.gray[800]} />}
          >
            All Payments
          </Button>
          <Button
            variant="outline"
            onPress={() => router.push('/(app)/(stacks)/expenses')}
            icon={<Wallet size={18} color={colors.primary} />}
          >
            Expenses
          </Button>
        </View> */}
        <View style={styles.actionsRow}>
          <View style={styles.actionItem}>
            <Button
              variant="primary"
              onPress={() => router.push("/(app)/(tabs)/scan")}
              icon={<Scan size={18} color={colors.white} />}
            >
              Scan QR
            </Button>
          </View>

          <View style={styles.actionItem}>
            <Button
              variant="secondary"
              onPress={() => router.push("/(app)/(stacks)/payments")}
              icon={<CreditCard size={18} color={colors.gray[800]} />}
            >
              Payments
            </Button>
          </View>

          <View style={styles.actionItem}>
            <Button
              variant="outline"
              onPress={() => router.push("/(app)/(stacks)/expenses")}
              icon={<Wallet size={18} color={colors.primary} />}
            >
              Expenses
            </Button>
          </View>
        </View>

        <Text style={styles.sectionTitle}>
          Pending Payments ({pendingPayments.length})
        </Text>

        {loading && !refreshing ? (
          <View style={styles.centerPad}>
            <StorlerLoader />
          </View>
        ) : pendingPayments.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              icon={<CheckCircle2 size={36} color={colors.success} />}
              title="All caught up"
              description="No pending sales awaiting payment right now."
            />
          </Card>
        ) : (
          pendingPayments.map((tx) => (
            <Card
              key={tx._id}
              onPress={() => openPaymentModal(tx)}
              style={styles.txCard}
            >
              <View style={styles.txRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.txNum}>{tx.transactionNumber}</Text>
                  <Text style={styles.txMeta}>
                    {tx.salesAttendantId?.firstName}{" "}
                    {tx.salesAttendantId?.lastName} · {tx.items?.length || 0}{" "}
                    items
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={styles.txAmount}>
                    {format(tx.totalAmount || 0)}
                  </Text>
                  <View style={styles.pendingPill}>
                    <Clock size={12} color={colors.warningDark} />
                    <Text style={styles.pendingText}>Awaiting Payment</Text>
                  </View>
                </View>
              </View>
            </Card>
          ))
        )}
      </ScrollView>

      {/* Process Payment Modal — keyboard-aware across iOS & Android */}
      <KeyboardAwareModal
        visible={paymentModal}
        onClose={() => setPaymentModal(false)}
        header={
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Process Payment</Text>
            <TouchableOpacity onPress={() => setPaymentModal(false)}>
              <X size={22} color={colors.gray[500]} />
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={styles.sheetBody}
      >
        {selectedTransaction && (
          <>
            <View style={styles.amountHero}>
              <Text style={styles.amountHeroLabel}>
                {selectedTransaction.transactionNumber}
              </Text>
              <Text style={styles.amountHeroValue}>
                {format(selectedTransaction.totalAmount || 0)}
              </Text>
            </View>

            <Text style={styles.fieldLabel}>Payment Method</Text>
            <View style={styles.methodChips}>
              {PAYMENT_METHODS.map((m) => (
                <TouchableOpacity
                  key={m.id}
                  style={[
                    styles.methodChip,
                    paymentMethod === m.id && styles.methodChipActive,
                  ]}
                  onPress={() => setPaymentMethod(m.id)}
                >
                  <Text
                    style={[
                      styles.methodChipText,
                      paymentMethod === m.id && styles.methodChipTextActive,
                    ]}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Amount Received</Text>
            <TextInput
              style={styles.inputBox}
              keyboardType="decimal-pad"
              value={amountPaid}
              onChangeText={setAmountPaid}
              placeholder="0.00"
              placeholderTextColor={colors.gray[400]}
            />
            <Text
              style={[
                styles.changeText,
                {
                  color:
                    changeAmount < 0 ? colors.error : colors.successDark,
                },
              ]}
            >
              Change: {format(Math.max(0, changeAmount))}
            </Text>

            <Text style={styles.fieldLabel}>Reference (Optional)</Text>
            <TextInput
              style={styles.inputBox}
              value={paymentReference}
              onChangeText={setPaymentReference}
              placeholder="Receipt or transfer reference"
              placeholderTextColor={colors.gray[400]}
            />

            <View style={styles.modalFooter}>
              <Button
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => setPaymentModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                style={{ flex: 2 }}
                loading={processing}
                onPress={processPayment}
              >
                Confirm Payment
              </Button>
            </View>
          </>
        )}
      </KeyboardAwareModal>

      {/* Store Dropdown Modal */}
      <Modal
        visible={showStoreDropdown}
        transparent
        animationType="fade"
        onRequestClose={() => setShowStoreDropdown(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Store</Text>
              <TouchableOpacity onPress={() => setShowStoreDropdown(false)}>
                <X size={22} color={colors.gray[500]} />
              </TouchableOpacity>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody}>
              {stores.map((s) => (
                <TouchableOpacity
                  key={s.value}
                  style={[
                    styles.storeOption,
                    s.value === selectedStoreId && styles.storeOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedStoreId(s.value);
                    setShowStoreDropdown(false);
                  }}
                >
                  <Text style={styles.storeOptionText}>{s.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        tone={alertModal.tone}
        buttons={alertModal.buttons}
        onClose={closeAlert}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 10, paddingTop: spacing[3], paddingBottom: spacing[10] },
  headerBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#5B4FE9",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: spacing[2],
    paddingBottom: 22,
    marginHorizontal: -10,
    marginTop: -spacing[3],
    marginBottom: spacing[4],
    overflow: "hidden",
    position: "relative",
  },
  headerOrbTop: {
    position: "absolute",
    top: -36,
    right: -28,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
  },
  headerOrbBottom: {
    position: "absolute",
    bottom: -40,
    left: -24,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "rgba(167, 139, 250, 0.2)",
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: typography.size.xs,
    color: "rgba(255,255,255,0.85)",
    marginTop: 3,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  storeBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    backgroundColor: colors.primarySoft,
    padding: spacing[3],
    borderRadius: radius.lg,
    marginBottom: spacing[3],
  },
  storeBarText: {
    flex: 1,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.primaryDark,
  },
  // actionsRow: {
  //   flexDirection: 'row',
  //   gap: spacing[2],
  //   marginBottom: spacing[5],
  // },
  actionsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: spacing[1],
    marginBottom: spacing[5],
  },

  actionItem: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  centerPad: { paddingVertical: spacing[8], alignItems: "center" },
  emptyCard: { marginBottom: spacing[4], alignItems: "center" },
  emptySimple: { fontSize: typography.size.sm, color: colors.gray[500] },
  txCard: { marginBottom: spacing[3] },
  txRow: { flexDirection: "row", alignItems: "center", gap: spacing[3] },
  txNum: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  txMeta: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  txAmount: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.primaryDark,
  },
  pendingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.warningSoft,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
    marginTop: 4,
  },
  pendingText: {
    fontSize: 11,
    color: colors.warningDark,
    fontWeight: typography.weight.medium,
  },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  methodName: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  methodCount: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  methodTotal: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: "flex-end",
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: "85%",
  },
  sheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  sheetTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  sheetBody: { padding: spacing[4], paddingBottom: spacing[8] },
  amountHero: {
    backgroundColor: colors.primarySoft,
    borderRadius: radius.lg,
    padding: spacing[4],
    alignItems: "center",
    marginBottom: spacing[4],
  },
  amountHeroLabel: { fontSize: typography.size.xs, color: colors.primaryDark },
  amountHeroValue: {
    fontSize: typography.size["2xl"],
    fontWeight: typography.weight.bold,
    color: colors.primaryDark,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    marginBottom: spacing[2],
    marginTop: spacing[2],
  },
  methodChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  methodChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  methodChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  methodChipText: { fontSize: typography.size.sm, color: colors.gray[700] },
  methodChipTextActive: {
    color: colors.white,
    fontWeight: typography.weight.semibold,
  },
  inputBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    minHeight: 46,
    fontSize: typography.size.base,
    color: colors.gray[900],
    backgroundColor: colors.white,
  },
  changeText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    marginTop: spacing[1],
  },
  modalFooter: {
    flexDirection: "row",
    gap: spacing[3],
    marginTop: spacing[5],
  },
  storeOption: {
    padding: spacing[3],
    borderRadius: radius.md,
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  storeOptionActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  storeOptionText: { fontSize: typography.size.base, color: colors.gray[900] },
});
