import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Modal,
  FlatList,
  StyleSheet,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  Package,
  Send,
  Store,
  ChevronDown,
} from 'lucide-react-native';
import { useAuth } from '../../../hooks/useAuth';
import { useCurrency } from '../../../hooks/useCurrency';
import TransactionService from '../../../services/transactionService';
import ProductService from '../../../services/productService';
import StoreService from '../../../services/storeService';
import AuthService from '../../../services/authService';
import { colors, spacing, typography, radius, shadows } from '../../../constants/tokens';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import ConfirmModal from '../../../components/ui/ConfirmModal';

export default function SalesScreen() {
  const { user: authUser, currentStore, storeVersion } = useAuth();
  const { format } = useCurrency();
  const router = useRouter();

  const [user, setUser] = useState(authUser || null);
  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState(currentStore?._id || null);
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [searchModal, setSearchModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
    buttons: [{ text: 'OK' }],
  });

  const isSuperAdmin = (user?.role || authUser?.role) === 'SUPER_ADMIN';

  const showAlert = (title, message, buttons = [{ text: 'OK' }], tone = 'info') => {
    setAlertModal({ visible: true, title, message, tone, buttons });
  };

  const closeAlert = () => {
    setAlertModal((prev) => ({ ...prev, visible: false }));
  };

  const loadUserAndStores = useCallback(async () => {
    try {
      const currentUser = await AuthService.getCachedUser();
      setUser(currentUser);
      if (currentUser?.role === 'SUPER_ADMIN') {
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

  const fetchProducts = useCallback(async () => {
    if (!selectedStoreId) {
      setProducts([]);
      return;
    }
    setLoadingProducts(true);
    try {
      const result = await ProductService.getProducts({
        limit: 100,
        sortBy: 'name',
        sortOrder: 'asc',
        isActive: 'true',
        inStock: 'true',
        storeId: selectedStoreId,
      });
      setProducts(result?.products || []);
    } catch (err) {
      showAlert('Error', 'Failed to load products. Please try again.', [{ text: 'OK' }], 'error');
    } finally {
      setLoadingProducts(false);
      setRefreshing(false);
    }
  }, [selectedStoreId]);

  useEffect(() => {
    loadUserAndStores();
  }, [loadUserAndStores, storeVersion]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchProducts(), loadUserAndStores()]);
  };

  const filteredProducts = searchTerm.trim()
    ? products.filter(
        (p) =>
          p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.brand?.toLowerCase().includes(searchTerm.toLowerCase()),
      )
    : products;

  const addToCart = (product, qty = 1) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product._id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          productId: product._id,
          name: product.name,
          sku: product.sku,
          unitPrice: product.unitPrice || 0,
          quantity: qty,
          taxRate: product.taxRate || 0,
          product,
        },
      ];
    });
  };

  const updateQuantity = (productId, nextQty) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i)),
    );
  };

  const clearCart = () => {
    if (cartItems.length === 0) return;
    showAlert(
      'Clear Cart',
      'Remove all items from the current sale?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear All', style: 'destructive', onPress: () => setCartItems([]) },
      ],
      'warning',
    );
  };

  const subtotal = cartItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const taxTotal = cartItems.reduce(
    (sum, i) => sum + (i.unitPrice * i.quantity * (i.taxRate || 0)) / 100,
    0,
  );
  const grandTotal = subtotal + taxTotal;

  const submitTransaction = () => {
    if (cartItems.length === 0) {
      showAlert('Empty Cart', 'Please add at least one product first.', [{ text: 'OK' }], 'warning');
      return;
    }
    if (isSuperAdmin && !selectedStoreId) {
      showAlert('Store Required', 'Please select a store before creating a sale.', [{ text: 'OK' }], 'warning');
      return;
    }

    const lowStock = cartItems.filter(
      (i) => i.product?.inventory && i.product.inventory.quantity < i.quantity,
    );
    if (lowStock.length > 0) {
      showAlert(
        'Low Stock Warning',
        `Insufficient stock for:\n${lowStock
          .map((i) => `• ${i.name}: ${i.quantity} ordered (${i.product.inventory.quantity} avail.)`)
          .join('\n')}\n\nProceed anyway?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: proceedWithSubmission },
        ],
        'warning',
      );
      return;
    }
    proceedWithSubmission();
  };

  const proceedWithSubmission = async () => {
    setSubmitting(true);
    try {
      const items = cartItems.map((i) => ({ productId: i.productId, quantity: i.quantity }));
      const transaction = await TransactionService.createTransactionWithItems(
        items,
        isSuperAdmin ? selectedStoreId : null,
      );

      setCartItems([]);
      showAlert(
        'Sale Created',
        `Transaction: ${transaction.transactionNumber}\nTotal: ${format(transaction.totalAmount || grandTotal)}\n\nSales QR is ready for payment.`,
        [
          {
            text: 'Done',
            style: 'cancel',
          },
          {
            text: 'View Receipt & QR',
            onPress: () =>
              router.push({
                pathname: '/(app)/(modals)/receipt-preview',
                params: {
                  transactionId: transaction._id,
                  qrData: transaction.salesQR,
                  qrType: 'SALES',
                  transactionNumber: transaction.transactionNumber,
                  mode: 'sales',
                },
              }),
          },
        ],
        'success',
      );
    } catch (err) {
      showAlert(
        'Submission Failed',
        err.response?.data?.message || err.message || 'Failed to create transaction.',
        [{ text: 'OK' }],
        'error',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedStoreLabel =
    stores.find((s) => s.value === selectedStoreId)?.label || 'Select store...';

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Text style={styles.pageTitle}>New Sale</Text>
          <Text style={styles.pageSub}>
            {cartItems.length} {cartItems.length === 1 ? 'item' : 'items'} in cart
          </Text>
        </View>
        <View style={styles.topActions}>
          {cartItems.length > 0 && (
            <TouchableOpacity style={styles.iconBtn} onPress={clearCart} disabled={submitting}>
              <Trash2 size={18} color={colors.error} />
            </TouchableOpacity>
          )}
          <Button
            size="sm"
            variant="primary"
            onPress={() => setSearchModal(true)}
            icon={<Plus size={16} color={colors.white} />}
          >
            Add Items
          </Button>
        </View>
      </View>

      {/* Super Admin Store Picker */}
      {isSuperAdmin && stores.length > 0 && (
        <TouchableOpacity
          style={styles.storeBar}
          onPress={() => setShowStoreDropdown(true)}
          activeOpacity={0.75}
        >
          <Store size={16} color={colors.primary} />
          <Text style={styles.storeBarText} numberOfLines={1}>
            {selectedStoreLabel}
          </Text>
          <ChevronDown size={16} color={colors.gray[500]} />
        </TouchableOpacity>
      )}

      {/* Cart Body */}
      {cartItems.length === 0 ? (
        <View style={styles.emptyWrap}>
          <EmptyState
            icon={<ShoppingCart size={44} color={colors.primary} />}
            title="Your cart is empty"
            description="Browse in-stock products to start a new transaction and generate a Sales QR."
            action={
              <Button
                variant="primary"
                onPress={() => setSearchModal(true)}
                icon={<Search size={18} color={colors.white} />}
              >
                Browse Products
              </Button>
            }
          />
        </View>
      ) : (
        <>
          <ScrollView
            style={styles.cartList}
            contentContainerStyle={styles.cartContent}
            showsVerticalScrollIndicator={false}
          >
            {cartItems.map((item) => {
              const inv = item.product?.inventory;
              const isLow = inv && inv.quantity < item.quantity;
              return (
                <Card key={item.productId} style={styles.cartCard}>
                  <View style={styles.cartRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.itemMeta}>
                        SKU: {item.sku || 'N/A'} · {format(item.unitPrice)} each
                      </Text>
                      {isLow && (
                        <View style={styles.warnBadge}>
                          <AlertCircle size={12} color={colors.errorDark} />
                          <Text style={styles.warnText}>
                            Only {inv.quantity} available
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.itemTotal}>
                      {format(item.unitPrice * item.quantity)}
                    </Text>
                  </View>

                  <View style={styles.stepperRow}>
                    <View style={styles.stepper}>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => updateQuantity(item.productId, item.quantity - 1)}
                        disabled={submitting}
                      >
                        <Minus size={16} color={colors.gray[700]} />
                      </TouchableOpacity>
                      <Text style={styles.stepValue}>{item.quantity}</Text>
                      <TouchableOpacity
                        style={styles.stepBtn}
                        onPress={() => updateQuantity(item.productId, item.quantity + 1)}
                        disabled={submitting}
                      >
                        <Plus size={16} color={colors.gray[700]} />
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      onPress={() => updateQuantity(item.productId, 0)}
                      disabled={submitting}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Trash2 size={18} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </Card>
              );
            })}
          </ScrollView>

          {/* Sticky Checkout Bar */}
          <View style={styles.checkoutBar}>
            <View style={styles.summaryRows}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal</Text>
                <Text style={styles.summaryVal}>{format(subtotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tax</Text>
                <Text style={styles.summaryVal}>{format(taxTotal)}</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalVal}>{format(grandTotal)}</Text>
              </View>
            </View>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
              onPress={submitTransaction}
              icon={<Send size={18} color={colors.white} />}
            >
              Create Sale & Generate QR
            </Button>
          </View>
        </>
      )}

      {/* Product Search Modal */}
      <Modal
        visible={searchModal}
        animationType="slide"
        transparent
        onRequestClose={() => setSearchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Add Products</Text>
              <TouchableOpacity onPress={() => setSearchModal(false)}>
                <X size={22} color={colors.gray[500]} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Search size={18} color={colors.gray[400]} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by name, SKU, or brand..."
                placeholderTextColor={colors.gray[400]}
                value={searchTerm}
                onChangeText={setSearchTerm}
                autoFocus
              />
              {searchTerm.length > 0 && (
                <TouchableOpacity onPress={() => setSearchTerm('')}>
                  <X size={16} color={colors.gray[400]} />
                </TouchableOpacity>
              )}
            </View>

            {loadingProducts ? (
              <View style={styles.centerPad}>
                <ActivityIndicator size="large" color={colors.primary} />
              </View>
            ) : (
              <FlatList
                data={filteredProducts}
                keyExtractor={(item) => item._id}
                contentContainerStyle={styles.productList}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                renderItem={({ item }) => {
                  const inCartQty =
                    cartItems.find((c) => c.productId === item._id)?.quantity || 0;
                  const stockQty = item.inventory?.quantity ?? null;
                  const outOfStock = stockQty !== null && stockQty <= 0;

                  return (
                    <TouchableOpacity
                      style={[
                        styles.productRow,
                        inCartQty > 0 && styles.productRowActive,
                        outOfStock && { opacity: 0.5 },
                      ]}
                      disabled={outOfStock}
                      onPress={() => addToCart(item, 1)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.productName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.productMeta}>
                          {item.sku} {item.category ? `· ${item.category}` : ''}
                        </Text>
                        {stockQty !== null && (
                          <Text
                            style={[
                              styles.stockText,
                              { color: outOfStock ? colors.error : colors.successDark },
                            ]}
                          >
                            {outOfStock ? 'Out of stock' : `${stockQty} in stock`}
                          </Text>
                        )}
                      </View>
                      <View style={styles.productRight}>
                        <Text style={styles.productPrice}>{format(item.unitPrice || 0)}</Text>
                        {inCartQty > 0 && (
                          <View style={styles.inCartPill}>
                            <CheckCircle2 size={12} color={colors.successDark} />
                            <Text style={styles.inCartText}>{inCartQty}</Text>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <EmptyState
                    icon={<Package size={40} color={colors.gray[400]} />}
                    title="No products found"
                    description="Try another search term or pull down to refresh."
                  />
                }
              />
            )}

            <View style={styles.sheetFooter}>
              <Button fullWidth onPress={() => setSearchModal(false)}>
                Done ({cartItems.length} items)
              </Button>
            </View>
          </View>
        </View>
      </Modal>

      {/* Store Dropdown Modal for Super Admin */}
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
            <ScrollView style={{ padding: spacing[4] }}>
              {stores.map((s) => (
                <TouchableOpacity
                  key={s.value}
                  style={[
                    styles.productRow,
                    s.value === selectedStoreId && styles.productRowActive,
                  ]}
                  onPress={() => {
                    setSelectedStoreId(s.value);
                    setCartItems([]);
                    setShowStoreDropdown(false);
                  }}
                >
                  <Text style={styles.productName}>{s.label}</Text>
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pageTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  pageSub: { fontSize: typography.size.xs, color: colors.gray[500] },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  iconBtn: {
    padding: spacing[2],
    borderRadius: radius.md,
    backgroundColor: colors.errorSoft,
  },
  storeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.primary + '20',
  },
  storeBarText: {
    flex: 1,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.primaryDark,
  },
  emptyWrap: { flex: 1, justifyContent: 'center' },
  cartList: { flex: 1 },
  cartContent: { padding: spacing[4], gap: spacing[3] },
  cartCard: { marginBottom: 0 },
  cartRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing[3] },
  itemName: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  itemMeta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  itemTotal: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  warnBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  warnText: { fontSize: typography.size.xs, color: colors.errorDark },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.gray[100],
    borderRadius: radius.md,
    padding: 2,
  },
  stepBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.sm,
  },
  stepValue: {
    minWidth: 36,
    textAlign: 'center',
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  checkoutBar: {
    backgroundColor: colors.white,
    padding: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.md,
  },
  summaryRows: { marginBottom: spacing[3], gap: spacing[1] },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: typography.size.sm, color: colors.gray[500] },
  summaryVal: { fontSize: typography.size.sm, color: colors.gray[800], fontWeight: typography.weight.medium },
  totalRow: {
    marginTop: spacing[1],
    paddingTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
  totalLabel: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  totalVal: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.primaryDark,
  },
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
    minHeight: '55%',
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: spacing[4],
    paddingHorizontal: spacing[3],
    backgroundColor: colors.gray[100],
    borderRadius: radius.md,
    minHeight: 44,
    gap: spacing[2],
  },
  searchInput: {
    flex: 1,
    fontSize: typography.size.base,
    color: colors.gray[900],
  },
  centerPad: { paddingVertical: spacing[10], alignItems: 'center' },
  productList: { paddingHorizontal: spacing[4], paddingBottom: spacing[4] },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.gray[200],
    marginBottom: spacing[2],
    backgroundColor: colors.white,
  },
  productRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  productName: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  productMeta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  stockText: { fontSize: typography.size.xs, fontWeight: typography.weight.medium, marginTop: 2 },
  productRight: { alignItems: 'flex-end', gap: 4 },
  productPrice: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  inCartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.successSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
    gap: 3,
  },
  inCartText: { fontSize: 11, fontWeight: typography.weight.bold, color: colors.successDark },
  sheetFooter: {
    padding: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
