import React, { useState, useEffect, useRef, useCallback } from 'react';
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
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  Package,
  Truck,
  Scan,
  Search,
  RefreshCw,
  Plus,
  Minus,
  X,
  Store,
  ChevronDown,
  CheckCircle2,
} from 'lucide-react-native';
import WarehouseService from '../../../services/warehouseService';
import TransactionService from '../../../services/transactionService';
import InventoryService from '../../../services/inventoryService';
import StoreService from '../../../services/storeService';
import AuthService from '../../../services/authService';
import { useAuth } from '../../../hooks/useAuth';
import { useCurrency } from '../../../hooks/useCurrency';
import { colors, spacing, typography, radius, shadows } from '../../../constants/tokens';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import ConfirmModal from '../../../components/ui/ConfirmModal';
import { ScreenPermissionGuard } from '../../../components/rbac/PermissionKit';
import { Permissions } from '../../../constants/roles';

export default function WarehouseScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.INVENTORY_RELEASE, Permissions.INVENTORY_ADJUST]}
      title="Warehouse Access Restricted"
      message="Your current role does not have permission to access Warehouse release operations. Contact your business administrator for assistance."
    >
      <WarehouseScreenContent />
    </ScreenPermissionGuard>
  );
}

function WarehouseScreenContent() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { currentStore, storeVersion } = useAuth();
  const { format } = useCurrency();

  const [user, setUser] = useState(null);
  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState(currentStore?._id || null);
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [releaseQueue, setReleaseQueue] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [warehouseStats, setWarehouseStats] = useState({ pendingReleases: 0, lowStockItems: 0 });
  const [searchTerm, setSearchTerm] = useState('');

  const [releaseModal, setReleaseModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [releasedItems, setReleasedItems] = useState({});
  const [processingRelease, setProcessingRelease] = useState(false);

  const processedQrDataRef = useRef(null);

  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
    buttons: [{ text: 'OK' }],
  });

  const isSuperAdmin =
    user?.effectiveBusinessRole === 'BUSINESS_OWNER' ||
    user?.role === 'BUSINESS_OWNER' ||
    user?.role === 'SUPER_ADMIN';

  const showAlert = (title, message, buttons = [{ text: 'OK' }], tone = 'info') => {
    setAlertModal({ visible: true, title, message, tone, buttons });
  };
  const closeAlert = () => setAlertModal((prev) => ({ ...prev, visible: false }));

  const loadUserAndStores = useCallback(async () => {
    try {
      const currentUser = await AuthService.getCachedUser();
      setUser(currentUser);
      if (
        currentUser?.effectiveBusinessRole === 'BUSINESS_OWNER' ||
        currentUser?.role === 'BUSINESS_OWNER' ||
        currentUser?.role === 'SUPER_ADMIN'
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
          currentStore?._id || currentUser?.storeId?._id || currentUser?.storeId || null,
        );
      }
    } catch (err) {
      console.error('Failed to load user/stores:', err);
    }
  }, [currentStore?._id]);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const sid = isSuperAdmin ? selectedStoreId : null;
      const [queueRes, invRes, statsRes] = await Promise.allSettled([
        WarehouseService.getReleaseQueue(sid),
        InventoryService.getInventory({
          limit: 20,
          sortBy: 'quantity',
          sortOrder: 'asc',
          ...(isSuperAdmin && selectedStoreId ? { storeId: selectedStoreId } : {}),
        }),
        WarehouseService.getStats(sid),
      ]);

      if (queueRes.status === 'fulfilled') {
        setReleaseQueue(queueRes.value?.transactions || queueRes.value || []);
      }
      if (invRes.status === 'fulfilled') {
        setInventory(invRes.value?.inventory || []);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value) {
        setWarehouseStats(statsRes.value);
      }
    } catch (err) {
      console.error('Warehouse fetch error:', err);
    } finally {
      setLoading(false);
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
      params.mode === 'release' &&
      params.qrData &&
      processedQrDataRef.current !== params.qrData
    ) {
      processedQrDataRef.current = params.qrData;
      handleQRScanResult(params.qrData);
    }
  }, [params.transactionId, params.mode, params.qrData]);

  const handleQRScanResult = async (qrData) => {
    try {
      const result = await TransactionService.scanPaymentQR(qrData);
      if (result?.isValid && result.transaction) {
        openReleaseModal(result.transaction);
      }
    } catch (err) {
      showAlert(
        'Scan Error',
        err.response?.data?.message || err.message || 'Failed to validate Payment QR',
        [{ text: 'OK' }],
        'error',
      );
    }
  };

  const openReleaseModal = (tx) => {
    setSelectedTransaction(tx);
    const init = {};
    tx.items?.forEach((i) => {
      const pid = i.productId?._id || i.productId;
      const purchased = Number(i.quantity || 0);
      const alreadyReleased = Number(i.releasedQuantity || 0);
      const remaining = Math.max(0, purchased - alreadyReleased);
      if (pid) init[pid] = remaining;
    });
    setReleasedItems(init);
    setReleaseModal(true);
  };

  const processRelease = async () => {
    if (!selectedTransaction) return;
    const items = Object.entries(releasedItems)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));

    if (items.length === 0) {
      showAlert('Specify Quantities', 'Please set at least one item quantity to release.', [{ text: 'OK' }], 'warning');
      return;
    }

    setProcessingRelease(true);
    try {
      const result = await TransactionService.releaseStock(selectedTransaction._id, items);
      const txId = selectedTransaction._id;
      setReleaseModal(false);
      setSelectedTransaction(null);
      fetchData();

      const releasedBatchQty = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
      const isPartial = Boolean(result.isPartialRelease);
      showAlert(
        isPartial ? 'Partial Release Recorded' : 'Stock Released',
        isPartial
          ? `Released ${releasedBatchQty} unit(s) (Batch #${result.releaseBatch || 1}).\n${result.remainingTotalQty} unit(s) remaining — eligible for next release.`
          : `Invoice: ${result.invoiceNumber || ''}\nReleased ${releasedBatchQty} unit(s). Order fully released!`,
        [
          { text: 'Done', style: 'cancel' },
          ...(result.releaseQR
            ? [
                {
                  text: isPartial ? 'Partial Release Receipt' : 'Release Receipt',
                  onPress: () =>
                    router.push({
                      pathname: '/(app)/(modals)/receipt-preview',
                      params: {
                        transactionId: txId,
                        qrData: result.releaseQR,
                        qrType: 'RELEASE',
                        invoiceNumber: result.invoiceNumber || '',
                        mode: 'release',
                      },
                    }),
                },
              ]
            : []),
          ...(result.transaction?.invoiceQR
            ? [
                {
                  text: 'Final Invoice',
                  onPress: () =>
                    router.push({
                      pathname: '/(app)/(modals)/receipt-preview',
                      params: {
                        transactionId: txId,
                        qrData: result.transaction.invoiceQR,
                        qrType: 'INVOICE',
                        invoiceNumber: result.invoiceNumber,
                        mode: 'invoice',
                      },
                    }),
                },
              ]
            : []),
        ],
        isPartial ? 'warning' : 'success',
      );
    } catch (err) {
      showAlert(
        'Release Failed',
        err.response?.data?.message || err.message || 'Failed to release stock',
        [{ text: 'OK' }],
        'error',
      );
    } finally {
      setProcessingRelease(false);
    }
  };

  const filteredInventory = searchTerm.trim()
    ? inventory.filter(
        (item) =>
          item.productId?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.productId?.sku?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : inventory;

  const selectedStoreLabel =
    stores.find((s) => s.value === selectedStoreId)?.label || 'Select store...';

  return (
    <View style={styles.root}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchData(); }} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBanner}>
          <View style={styles.headerOrbTop} pointerEvents="none" />
          <View style={styles.headerOrbBottom} pointerEvents="none" />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Warehouse</Text>
            <Text style={styles.subtitle}>Verify payments and release stock orders</Text>
          </View>
          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => { setRefreshing(true); fetchData(); }}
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

        <View style={styles.statsRow}>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Pending Releases</Text>
            <Text style={styles.statValue}>{warehouseStats.pendingReleases || 0}</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statLabel}>Low Stock Items</Text>
            <Text style={[styles.statValue, { color: colors.warningDark }]}>
              {warehouseStats.lowStockItems || 0}
            </Text>
          </Card>
        </View>

        <View style={styles.actionsRow}>
          <Button
            variant="primary"
            style={{ flex: 1 }}
            onPress={() => router.push('/(app)/(tabs)/scan')}
            icon={<Scan size={18} color={colors.white} />}
          >
            Scan Payment QR
          </Button>
          <Button
            variant="secondary"
            style={{ flex: 1 }}
            onPress={() => router.push('/(app)/(stacks)/inventory')}
            icon={<Package size={18} color={colors.gray[800]} />}
          >
            Full Inventory
          </Button>
        </View>

        <Text style={styles.sectionTitle}>Release Queue ({releaseQueue.length})</Text>
        {loading && !refreshing ? (
          <StorlerLoader />
        ) : releaseQueue.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              icon={<Truck size={36} color={colors.gray[400]} />}
              title="No pending releases"
              description="Paid transactions ready for warehouse dispatch will appear here."
            />
          </Card>
        ) : (
          releaseQueue.map((tx) => {
            const totalPurchased = (tx.items || []).reduce((s, i) => s + Number(i.quantity || 0), 0);
            const totalReleased = (tx.items || []).reduce((s, i) => s + Number(i.releasedQuantity || 0), 0);
            const remainingQty = Math.max(0, totalPurchased - totalReleased);
            const isPartial =
              tx.status === 'PARTIALLY_RELEASED' ||
              tx.warehouseStatus === 'PARTIAL' ||
              tx.isPartialRelease ||
              (totalReleased > 0 && remainingQty > 0);
            const unreleasedItems = (tx.items || []).filter(
              (i) => Math.max(0, Number(i.quantity || 0) - Number(i.releasedQuantity || 0)) > 0,
            );
            return (
              <Card key={tx._id} onPress={() => openReleaseModal(tx)} style={styles.txCard}>
                <View style={styles.txRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txNum}>{tx.transactionNumber}</Text>
                    <Text style={styles.txMeta}>
                      {isPartial
                        ? `Released ${totalReleased}/${totalPurchased} · ${remainingQty} remaining`
                        : `${tx.items?.length || 0} items · ${format(tx.totalAmount || 0)}`}
                    </Text>
                    {isPartial && unreleasedItems.length > 0 && (
                      <Text style={{ fontSize: 11, color: '#92400E', marginTop: 4 }} numberOfLines={2}>
                        Unreleased:{' '}
                        {unreleasedItems
                          .map((i) => {
                            const rem = Math.max(0, Number(i.quantity || 0) - Number(i.releasedQuantity || 0));
                            return `${i.name || i.productId?.name || 'Item'} (${rem} left)`;
                          })
                          .join(', ')}
                      </Text>
                    )}
                  </View>
                  <View
                    style={[
                      styles.readyPill,
                      isPartial && { backgroundColor: '#FEF3C7', borderColor: '#F59E0B', borderWidth: 1 },
                    ]}
                  >
                    <CheckCircle2 size={12} color={isPartial ? '#B45309' : colors.successDark} />
                    <Text style={[styles.readyText, isPartial && { color: '#92400E' }]}>
                      {isPartial ? `Partial · ${remainingQty} Left` : 'Paid · Release'}
                    </Text>
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Release Modal */}
      <Modal
        visible={releaseModal}
        transparent
        animationType="slide"
        onRequestClose={() => setReleaseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Release Stock</Text>
              <TouchableOpacity onPress={() => setReleaseModal(false)}>
                <X size={22} color={colors.gray[500]} />
              </TouchableOpacity>
            </View>
            {selectedTransaction && (
              <ScrollView contentContainerStyle={styles.sheetBody}>
                <Text style={styles.txNum}>{selectedTransaction.transactionNumber}</Text>
                <Text style={[styles.txMeta, { marginBottom: spacing[4] }]}>
                  Confirm quantities to release from warehouse
                </Text>

                {selectedTransaction.items?.map((item, idx) => {
                  const pid = item.productId?._id || item.productId;
                  const qty = releasedItems[pid] ?? 0;
                  const purchasedQty = Number(item.quantity || 0);
                  const alreadyReleased = Number(item.releasedQuantity || 0);
                  const remainingQty = Math.max(0, purchasedQty - alreadyReleased);
                  return (
                    <View key={item._id || idx} style={styles.releaseRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.releaseName}>{item.name || item.productId?.name}</Text>
                        <Text style={styles.txMeta}>
                          Ordered: {purchasedQty}
                          {alreadyReleased > 0 ? ` · Released: ${alreadyReleased}` : ''}
                          {` · Remaining: ${remainingQty}`}
                        </Text>
                      </View>
                      {remainingQty === 0 ? (
                        <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#166534' }}>Done</Text>
                        </View>
                      ) : (
                        <View style={styles.stepper}>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() =>
                              setReleasedItems((prev) => ({ ...prev, [pid]: Math.max(0, qty - 1) }))
                            }
                          >
                            <Minus size={14} color={colors.gray[700]} />
                          </TouchableOpacity>
                          <Text style={styles.stepVal}>{qty}</Text>
                          <TouchableOpacity
                            style={styles.stepBtn}
                            onPress={() =>
                              setReleasedItems((prev) => ({
                                ...prev,
                                [pid]: Math.min(remainingQty, qty + 1),
                              }))
                            }
                          >
                            <Plus size={14} color={colors.gray[700]} />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}

                <View style={styles.modalFooter}>
                  <Button
                    variant="secondary"
                    style={{ flex: 1 }}
                    onPress={() => setReleaseModal(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="primary"
                    style={{ flex: 2 }}
                    loading={processingRelease}
                    onPress={processRelease}
                  >
                    Confirm Release
                  </Button>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#5B4FE9',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: spacing[2],
    paddingBottom: 22,
    marginHorizontal: -10,
    marginTop: -spacing[3],
    marginBottom: spacing[4],
    overflow: 'hidden',
    position: 'relative',
  },
  headerOrbTop: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerOrbBottom: {
    position: 'absolute',
    bottom: -40,
    left: -24,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  subtitle: { fontSize: typography.size.xs, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeBar: {
    flexDirection: 'row',
    alignItems: 'center',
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
  statsRow: { flexDirection: 'row', gap: spacing[3], marginBottom: spacing[3] },
  statCard: { flex: 1 },
  statLabel: { fontSize: typography.size.xs, color: colors.gray[500] },
  statValue: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: 4,
  },
  actionsRow: { flexDirection: 'row', gap: spacing[2], marginBottom: spacing[5] },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[4],
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  viewAll: {
    fontSize: typography.size.sm,
    color: colors.primary,
    fontWeight: typography.weight.medium,
    marginBottom: spacing[3],
  },
  emptyCard: { marginBottom: spacing[3], alignItems: 'center' },
  emptySimple: { fontSize: typography.size.sm, color: colors.gray[500] },
  txCard: { marginBottom: spacing[2] },
  invCard: { marginBottom: spacing[2] },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  txNum: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  txMeta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  readyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.successSoft,
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  readyText: { fontSize: 11, fontWeight: typography.weight.semibold, color: colors.successDark },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    minHeight: 44,
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  searchInput: { flex: 1, fontSize: typography.size.base, color: colors.gray[900] },
  invQty: { fontSize: typography.size.base, fontWeight: typography.weight.bold, color: colors.gray[900] },
  invAvail: { fontSize: typography.size.xs, fontWeight: typography.weight.medium, marginTop: 2 },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  releaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  releaseName: { fontSize: typography.size.base, fontWeight: typography.weight.medium, color: colors.gray[900] },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray[100],
    borderRadius: radius.md,
    padding: 2,
  },
  stepBtn: {
    width: 30,
    height: 30,
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    minWidth: 30,
    textAlign: 'center',
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  modalFooter: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[5] },
  storeOption: {
    padding: spacing[3],
    borderRadius: radius.md,
    marginBottom: spacing[2],
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  storeOptionActive: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  storeOptionText: { fontSize: typography.size.base, color: colors.gray[900] },
});
