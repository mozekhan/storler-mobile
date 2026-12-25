import React, { useState, useEffect, useCallback } from 'react';
import StorlerLoader from '../../../components/ui/StorlerLoader';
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
import { useRouter, useFocusEffect } from 'expo-router';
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
  Users,
  Tags,
  Edit3,
  ShieldAlert,
  Check,
  Sparkles,
  UserCheck,
  ScanBarcode,
} from 'lucide-react-native';
import ProductBarcodeScannerModal from '../../../components/barcode/ProductBarcodeScannerModal';
import { useAuth } from '../../../hooks/useAuth';
import { useCurrency } from '../../../hooks/useCurrency';
import TransactionService from '../../../services/transactionService';
import ProductService from '../../../services/productService';
import StoreService from '../../../services/storeService';
import AuthService from '../../../services/authService';
import PricingService from '../../../services/pricingService';
import { usePricingStore } from '../../../stores/pricingStore';
import { colors, spacing, typography, radius, shadows } from '../../../constants/tokens';
import Button from '../../../components/ui/Button';
import KeyboardAwareModal from '../../../components/ui/KeyboardAwareModal';
import { PermissionAction, ScreenPermissionGuard } from '../../../components/rbac/PermissionKit';
import { Permissions } from '../../../constants/roles';
import Card from '../../../components/ui/Card';
import EmptyState from '../../../components/ui/EmptyState';
import ConfirmModal from '../../../components/ui/ConfirmModal';

export default function SalesScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.TRANSACTION_CREATE]}
      title="Sales POS Restricted"
      message="Your current role does not have permission to access the Sales POS screen. Contact your business administrator for assistance."
    >
      <SalesScreenContent />
    </ScreenPermissionGuard>
  );
}

function SalesScreenContent() {
  const { user: authUser, currentStore, storeVersion } = useAuth();
  const { format } = useCurrency();
  const router = useRouter();

  const [user, setUser] = useState(authUser || null);
  const [stores, setStores] = useState([]);
  const [selectedStoreId, setSelectedStoreId] = useState(currentStore?._id || null);
  const [showStoreDropdown, setShowStoreDropdown] = useState(false);
  const [scannerVisible, setScannerVisible] = useState(false);

  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cartItems, setCartItems] = useState([]);
  const [searchModal, setSearchModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Universal Pricing Engine POS state
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [priceLists, setPriceLists] = useState([]);
  const [selectedPriceList, setSelectedPriceList] = useState(null);
  const [showPriceListModal, setShowPriceListModal] = useState(false);
  const [pricingEval, setPricingEval] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [pricingError, setPricingError] = useState('');
  const [negotiateItem, setNegotiateItem] = useState(null);
  const [negotiatePriceInput, setNegotiatePriceInput] = useState('');
  const [negotiateReasonInput, setNegotiateReasonInput] = useState('');
  const [approvalToken, setApprovalToken] = useState('');
  const [requestingApproval, setRequestingApproval] = useState(false);

  const pricingSettings = usePricingStore((s) => s.settings);
  const storePriceLists = usePricingStore((s) => s.priceLists);
  const pricingRevision = usePricingStore((s) => s.revision);
  const fetchPricingConfig = usePricingStore((s) => s.fetchPricingConfig);

  const negotiationEnabled = pricingSettings?.negotiation?.mode !== 'DISABLED';

  const [alertModal, setAlertModal] = useState({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
    buttons: [{ text: 'OK' }],
  });

  const isSuperAdmin =
    (user?.role || authUser?.role) === 'SUPER_ADMIN' ||
    (user?.role || authUser?.role) === 'BUSINESS_OWNER';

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
      if (currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'BUSINESS_OWNER') {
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

  // Sync authoritative Pricing Settings, Price Lists & Customers on focus, store switch, or settings change
  useFocusEffect(
    useCallback(() => {
      fetchPricingConfig(selectedStoreId, { force: true }).catch(() => {});
    }, [selectedStoreId, fetchPricingConfig]),
  );

  useEffect(() => {
    if (Array.isArray(storePriceLists) && storePriceLists.length > 0) {
      setPriceLists(storePriceLists);
    }
  }, [storePriceLists]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [lists, custs] = await Promise.all([
          PricingService.listPriceLists().catch(() => []),
          PricingService.listCustomers().catch(() => []),
        ]);
        if (!active) return;
        setPriceLists(lists || []);
        setCustomers(custs || []);
      } catch (_) {}
    })();
    return () => {
      active = false;
    };
  }, [storeVersion, pricingRevision]);

  // Live server-authoritative pricing evaluation whenever cart, customer, price list, token, or pricing settings change
  useEffect(() => {
    if (cartItems.length === 0) {
      setPricingEval(null);
      setPricingError('');
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setEvaluating(true);
      setPricingError('');
      try {
        const result = await PricingService.evaluateCart({
          storeId: selectedStoreId,
          customerId: selectedCustomer?._id || null,
          priceListId: selectedPriceList?._id || null,
          approvalToken: approvalToken.trim() || null,
          items: cartItems.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            unitCode: i.unitCode || 'BASE',
            ...(i.requestedUnitPrice != null ? { requestedUnitPrice: i.requestedUnitPrice } : {}),
            ...(i.overrideReason ? { overrideReason: i.overrideReason } : {}),
          })),
        });
        if (!cancelled) {
          setPricingEval(result);
          setPricingError('');
        }
      } catch (err) {
        if (!cancelled) {
          setPricingEval(null);
          setPricingError(
            err?.response?.data?.message || 'Unable to verify prices with server. Please retry before checkout.',
          );
        }
      } finally {
        if (!cancelled) setEvaluating(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cartItems, selectedCustomer, selectedPriceList, selectedStoreId, approvalToken, pricingRevision]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchProducts(),
      loadUserAndStores(),
      fetchPricingConfig(selectedStoreId, { force: true }),
    ]);
  };

  const filteredProducts = searchTerm.trim()
    ? products.filter(
        (p) =>
          p.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.barcode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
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

  const updateUnitCode = (productId, unitCode) => {
    setCartItems((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, unitCode: unitCode || 'BASE', requestedUnitPrice: undefined, overrideReason: '' }
          : i,
      ),
    );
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

  const localSubtotal = cartItems.reduce((sum, i) => sum + (i.requestedUnitPrice ?? i.unitPrice) * i.quantity, 0);
  const localTaxTotal = cartItems.reduce(
    (sum, i) => sum + ((i.requestedUnitPrice ?? i.unitPrice) * i.quantity * (i.taxRate || 0)) / 100,
    0,
  );
  const subtotal = pricingEval?.summary?.subtotal ?? localSubtotal;
  const discountTotal = pricingEval?.summary?.discountTotal ?? 0;
  const taxTotal = pricingEval?.summary?.taxTotal ?? localTaxTotal;
  const grandTotal = pricingEval?.summary?.totalAmount ?? (localSubtotal + localTaxTotal);
  const requiresApproval = Boolean(pricingEval?.summary?.requiresApproval);
  const pricingViolations = pricingEval?.summary?.violations || [];

  const evalByProductId = new Map(
    (pricingEval?.items || []).map((l) => [String(l.productId), l]),
  );

  const openNegotiateModal = (item) => {
    const evaluated = evalByProductId.get(String(item.productId));
    setNegotiateItem(item);
    setNegotiatePriceInput(
      String(item.requestedUnitPrice ?? evaluated?.unitPrice ?? item.unitPrice ?? ''),
    );
    setNegotiateReasonInput(item.overrideReason || '');
  };

  const applyNegotiatedPrice = () => {
    if (!negotiateItem) return;
    const parsed = Number(negotiatePriceInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      showAlert('Invalid Price', 'Please enter a valid price.', [{ text: 'OK' }], 'warning');
      return;
    }
    setCartItems((prev) =>
      prev.map((i) =>
        i.productId === negotiateItem.productId
          ? {
              ...i,
              requestedUnitPrice: parsed,
              overrideReason: negotiateReasonInput.trim() || 'Negotiated at POS',
            }
          : i,
      ),
    );
    setNegotiateItem(null);
  };

  const handleRequestApproval = async () => {
    setRequestingApproval(true);
    try {
      const approval = await PricingService.requestApproval({
        storeId: selectedStoreId,
        customerId: selectedCustomer?._id || null,
        priceListId: selectedPriceList?._id || null,
        contextType: 'POS_SALE',
        reason:
          cartItems.find((i) => i.overrideReason)?.overrideReason ||
          'Customer price negotiation at POS',
        items: cartItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitCode: i.unitCode || 'BASE',
          ...(i.requestedUnitPrice != null ? { requestedUnitPrice: i.requestedUnitPrice } : {}),
          ...(i.overrideReason ? { overrideReason: i.overrideReason } : {}),
        })),
      });
      showAlert(
        'Approval Requested',
        `Request sent to your manager for approval.\nOnce approved, enter the Approval Token to complete the sale.\n\nRequest ID: ${String(approval?._id || '').slice(-6).toUpperCase()}`,
        [{ text: 'OK' }],
        'success',
      );
    } catch (err) {
      showAlert(
        'Request Failed',
        err.response?.data?.message || err.message || 'Could not request approval.',
        [{ text: 'OK' }],
        'error',
      );
    } finally {
      setRequestingApproval(false);
    }
  };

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
    if (requiresApproval) {
      showAlert(
        'Manager Approval Required',
        pricingViolations[0] ||
          'One or more negotiated prices exceed your authorization. Request manager approval first.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Request Approval', onPress: handleRequestApproval },
        ],
        'warning',
      );
      return;
    }

    setSubmitting(true);
    try {
      const items = cartItems.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        unitCode: i.unitCode || 'BASE',
        ...(i.requestedUnitPrice != null ? { requestedUnitPrice: i.requestedUnitPrice } : {}),
        ...(i.overrideReason ? { overrideReason: i.overrideReason } : {}),
      }));
      const transaction = await TransactionService.createTransactionWithItems(
        items,
        isSuperAdmin ? selectedStoreId : null,
        {
          customerId: selectedCustomer?._id || null,
          priceListId: selectedPriceList?._id || null,
          approvalToken: approvalToken.trim() || null,
        },
      );

      setCartItems([]);
      setSelectedCustomer(null);
      setApprovalToken('');
      setPricingEval(null);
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
          <TouchableOpacity
            style={[styles.iconBtn, { backgroundColor: '#EEF2FF', borderColor: '#C7D2FE', borderWidth: 1 }]}
            onPress={() => setScannerVisible(true)}
            disabled={submitting}
            accessibilityLabel="Scan product barcode"
          >
            <ScanBarcode size={19} color={colors.primary} />
          </TouchableOpacity>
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

      {/* Customer & Price List Selector Bar */}
      <View style={styles.pricingBar}>
        <TouchableOpacity
          style={[
            styles.pricingPill,
            selectedCustomer && styles.pricingPillSelected,
          ]}
          onPress={() => setShowCustomerModal(true)}
          activeOpacity={0.75}
        >
          <View style={[styles.pricingPillIcon, selectedCustomer && styles.pricingPillIconSelected]}>
            <Users size={14} color={selectedCustomer ? '#FFFFFF' : colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pricingPillMicro}>CUSTOMER</Text>
            <Text style={styles.pricingPillText} numberOfLines={1}>
              {selectedCustomer ? selectedCustomer.name : 'Walk-in Customer'}
            </Text>
          </View>
          <ChevronDown size={14} color={colors.gray[400]} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.pricingPill,
            selectedPriceList && styles.pricingPillSelected,
          ]}
          onPress={() => setShowPriceListModal(true)}
          activeOpacity={0.75}
        >
          <View style={[styles.pricingPillIcon, selectedPriceList && styles.pricingPillIconSelected]}>
            <Tags size={14} color={selectedPriceList ? '#FFFFFF' : colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.pricingPillMicro}>PRICE LIST</Text>
            <Text style={styles.pricingPillText} numberOfLines={1}>
              {selectedPriceList
                ? selectedPriceList.name
                : pricingEval?.summary?.priceListName || 'Business Default'}
            </Text>
          </View>
          <ChevronDown size={14} color={colors.gray[400]} />
        </TouchableOpacity>
      </View>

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
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {cartItems.map((item) => {
              const inv = item.product?.inventory;
              const matchedUnit = Array.isArray(item.product?.sellingUnits)
                ? item.product.sellingUnits.find(
                    (u) => String(u.code || u.unitCode || '').toUpperCase() === (item.unitCode || 'BASE').toUpperCase(),
                  )
                : null;
              const convFactor = Number(matchedUnit?.conversionFactor || 1);
              const maxSellableQty =
                inv && typeof inv.quantity === 'number'
                  ? Math.max(0, Math.floor(inv.quantity / Math.max(1, convFactor)))
                  : null;
              const isLow = inv && inv.quantity < item.quantity * convFactor;
              const evalLine = evalByProductId.get(String(item.productId));
              const displayUnitPrice = evalLine?.unitPrice ?? item.requestedUnitPrice ?? item.unitPrice;
              const displayLineTotal = evalLine?.lineTotal ?? displayUnitPrice * item.quantity;
              const effectiveMode = evalLine?.pricingSnapshot?.effectivePricingMode || evalLine?.pricingMode || null;
              const canNegotiateItem =
                effectiveMode === 'FIXED'
                  ? false
                  : effectiveMode === 'NEGOTIABLE'
                  ? true
                  : Boolean(negotiationEnabled);
              return (
                <Card key={item.productId} style={styles.cartCard}>
                  <View style={styles.cartRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      <Text style={styles.itemMeta}>
                        SKU: {item.sku || 'N/A'} · {format(displayUnitPrice)}/{evalLine?.unitName || item.unitCode || 'unit'}
                        {evalLine?.pricingSnapshot?.priceListName ? ` · ${evalLine.pricingSnapshot.priceListName}` : ''}
                        {evalLine?.pricingSnapshot?.appliedTier ? ` · Tier ${evalLine.pricingSnapshot.appliedTier.minQty}+` : ''}
                        {evalLine?.discountAmount > 0 ? ` · -${format(evalLine.discountAmount)}` : ''}
                      </Text>
                      {Array.isArray(item.product?.sellingUnits) && item.product.sellingUnits.length > 0 && (
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          style={{ marginTop: 6 }}
                          contentContainerStyle={{ gap: 6 }}
                        >
                          {[
                            { code: 'BASE', name: item.product?.baseUnit?.name || item.product?.unitOfMeasure || 'Unit' },
                            ...item.product.sellingUnits.map((u) => ({
                              code: String(u.code || u.unitCode || '').toUpperCase(),
                              name: `${u.name || u.unitName || u.code} (×${u.conversionFactor || 1})`,
                            })),
                          ].map((u) => {
                            const active = (item.unitCode || 'BASE').toUpperCase() === u.code;
                            return (
                              <TouchableOpacity
                                key={u.code}
                                onPress={() => updateUnitCode(item.productId, u.code)}
                                style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 3,
                                  borderRadius: 6,
                                  borderWidth: 1,
                                  borderColor: active ? colors.primary : colors.border,
                                  backgroundColor: active ? colors.primarySoft || '#EEF2FF' : colors.white,
                                }}
                              >
                                <Text
                                  style={{
                                    fontSize: 11,
                                    fontWeight: active ? '700' : '500',
                                    color: active ? colors.primary : colors.gray[600],
                                  }}
                                >
                                  {u.name}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </ScrollView>
                      )}
                      {evalLine?.requiresApproval && (
                        <View style={styles.warnBadge}>
                          <ShieldAlert size={12} color={colors.errorDark} />
                          <Text style={styles.warnText} numberOfLines={2}>
                            {evalLine.violations?.[0] || 'Requires manager approval'}
                          </Text>
                        </View>
                      )}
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
                      {format(displayLineTotal)}
                    </Text>
                  </View>

                  <View style={styles.stepperRow}>
                    <CartQuantityStepper
                      quantity={item.quantity}
                      maxQty={maxSellableQty}
                      disabled={submitting}
                      onDecrement={() => updateQuantity(item.productId, item.quantity - 1)}
                      onIncrement={() => updateQuantity(item.productId, item.quantity + 1)}
                      onCommit={(nextQty) => updateQuantity(item.productId, nextQty)}
                    />
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      {canNegotiateItem && (
                        <PermissionAction
                          anyOf={[Permissions.PRICING_OVERRIDE]}
                          restrictedTitle="Price Override Not Allowed"
                          restrictedMessage="Your current role does not have permission to negotiate or override product prices. Contact your sales manager or business administrator."
                          style={styles.negotiateBtn}
                          onPress={() => openNegotiateModal(item)}
                          disabled={submitting}
                        >
                          <Edit3 size={13} color={colors.primary} />
                          <Text style={styles.negotiateBtnText}>
                            {item.requestedUnitPrice != null ? 'Edited' : 'Negotiate'}
                          </Text>
                        </PermissionAction>
                      )}
                      <TouchableOpacity
                        onPress={() => updateQuantity(item.productId, 0)}
                        disabled={submitting}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Trash2 size={18} color={colors.error} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Card>
              );
            })}
          </ScrollView>

          {/* Sticky Checkout Bar */}
          <View style={styles.checkoutBar}>
            {Boolean(pricingError) && (
              <View style={[styles.approvalBanner, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
                <AlertCircle size={16} color="#DC2626" />
                <Text style={[styles.approvalBannerSub, { flex: 1, color: '#991B1B', marginLeft: 6 }]}>
                  {pricingError}
                </Text>
              </View>
            )}
            {requiresApproval && (
              <View style={styles.approvalBanner}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.approvalBannerTitle}>Manager Approval Required</Text>
                  <Text style={styles.approvalBannerSub} numberOfLines={2}>
                    {pricingViolations[0] || 'Price exceeds your discount limit.'}
                  </Text>
                  <TextInput
                    style={{
                      marginTop: 6,
                      backgroundColor: '#FFFFFF',
                      borderWidth: 1,
                      borderColor: '#FCD34D',
                      borderRadius: 6,
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      fontSize: 12,
                      color: '#0F172A',
                    }}
                    placeholder="Paste manager PA-... approval token"
                    placeholderTextColor="#94A3B8"
                    value={approvalToken}
                    onChangeText={setApprovalToken}
                    autoCapitalize="none"
                  />
                </View>
                <TouchableOpacity
                  style={styles.approvalBtn}
                  onPress={handleRequestApproval}
                  disabled={requestingApproval}
                >
                  <Text style={styles.approvalBtnText}>
                    {requestingApproval ? 'Sending…' : 'Request'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            <View style={styles.summaryRows}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>
                  Subtotal {evaluating ? '(calculating…)' : ''}
                </Text>
                <Text style={styles.summaryVal}>{format(subtotal)}</Text>
              </View>
              {discountTotal > 0 && (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: colors.successDark || '#15803d' }]}>
                    Discount Savings
                  </Text>
                  <Text style={[styles.summaryVal, { color: colors.successDark || '#15803d' }]}>
                    -{format(discountTotal)}
                  </Text>
                </View>
              )}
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
                <StorlerLoader />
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

      {/* Customer Picker Modal */}
      <Modal
        visible={showCustomerModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowCustomerModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.pickerHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Customer</Text>
                <Text style={styles.pickerSubtitle}>
                  {customers.length} saved customer{customers.length === 1 ? '' : 's'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.pickerCloseBtn}
                onPress={() => setShowCustomerModal(false)}
              >
                <X size={18} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <View style={styles.pickerSearchWrap}>
              <Search size={16} color={colors.gray[400]} />
              <TextInput
                style={styles.pickerSearchInput}
                placeholder="Search by name, phone, or email..."
                placeholderTextColor={colors.gray[400]}
                value={customerSearch}
                onChangeText={setCustomerSearch}
              />
              {customerSearch.length > 0 && (
                <TouchableOpacity onPress={() => setCustomerSearch('')}>
                  <X size={15} color={colors.gray[400]} />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView
              style={styles.pickerScroll}
              contentContainerStyle={{ paddingBottom: spacing[4], gap: 8 }}
              showsVerticalScrollIndicator={false}
            >
              {/* Walk-in Customer Card */}
              <TouchableOpacity
                style={[
                  styles.pickerOptionCard,
                  !selectedCustomer && styles.pickerOptionCardActive,
                ]}
                activeOpacity={0.75}
                onPress={() => {
                  setSelectedCustomer(null);
                  setShowCustomerModal(false);
                }}
              >
                <View style={[styles.pickerAvatar, !selectedCustomer && styles.pickerAvatarActive]}>
                  <Users size={18} color={!selectedCustomer ? '#FFFFFF' : '#5B4FE9'} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.pickerOptionTitle}>Walk-in Customer</Text>
                  <Text style={styles.pickerOptionMeta}>Standard retail sale · No customer account</Text>
                </View>
                {!selectedCustomer && (
                  <View style={styles.pickerCheckCircle}>
                    <Check size={13} color="#FFFFFF" strokeWidth={3} />
                  </View>
                )}
              </TouchableOpacity>

              {(() => {
                const q = customerSearch.trim().toLowerCase();
                const filtered = customers.filter(
                  (c) =>
                    !q ||
                    c.name?.toLowerCase().includes(q) ||
                    c.phone?.toLowerCase().includes(q) ||
                    c.email?.toLowerCase().includes(q),
                );
                if (filtered.length === 0) {
                  return (
                    <View style={styles.pickerEmpty}>
                      <Text style={styles.pickerEmptyText}>
                        No customers match "{customerSearch}"
                      </Text>
                    </View>
                  );
                }
                return filtered.map((c) => {
                  const isSelected = selectedCustomer?._id === c._id;
                  const initials = String(c.name || '?')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <TouchableOpacity
                      key={c._id}
                      style={[
                        styles.pickerOptionCard,
                        isSelected && styles.pickerOptionCardActive,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => {
                        setSelectedCustomer(c);
                        setShowCustomerModal(false);
                      }}
                    >
                      <View style={[styles.pickerAvatar, isSelected && styles.pickerAvatarActive]}>
                        <Text
                          style={[
                            styles.pickerAvatarText,
                            isSelected && { color: '#FFFFFF' },
                          ]}
                        >
                          {initials}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.pickerTitleRow}>
                          <Text style={styles.pickerOptionTitle} numberOfLines={1}>
                            {c.name}
                          </Text>
                          {c.customerGroupId?.name ? (
                            <View style={styles.pickerTagPill}>
                              <Text style={styles.pickerTagText}>
                                {c.customerGroupId.name}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.pickerOptionMeta} numberOfLines={1}>
                          {[c.phone, c.email].filter(Boolean).join(' · ') || 'Saved customer'}
                        </Text>
                      </View>
                      {isSelected && (
                        <View style={styles.pickerCheckCircle}>
                          <Check size={13} color="#FFFFFF" strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                });
              })()}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Price List Picker Modal */}
      <Modal
        visible={showPriceListModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowPriceListModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.pickerHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Price List</Text>
                <Text style={styles.pickerSubtitle}>
                  Choose pricing tier for this transaction
                </Text>
              </View>
              <TouchableOpacity
                style={styles.pickerCloseBtn}
                onPress={() => setShowPriceListModal(false)}
              >
                <X size={18} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.pickerScroll}
              contentContainerStyle={{ paddingBottom: spacing[4], gap: 8 }}
              showsVerticalScrollIndicator={false}
            >
              {/* Auto / Business Default */}
              <TouchableOpacity
                style={[
                  styles.pickerOptionCard,
                  !selectedPriceList && styles.pickerOptionCardActive,
                ]}
                activeOpacity={0.75}
                onPress={() => {
                  setSelectedPriceList(null);
                  setShowPriceListModal(false);
                }}
              >
                <View style={[styles.pickerAvatar, !selectedPriceList && styles.pickerAvatarActive]}>
                  <Sparkles size={18} color={!selectedPriceList ? '#FFFFFF' : '#5B4FE9'} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.pickerTitleRow}>
                    <Text style={styles.pickerOptionTitle}>Auto / Business Default</Text>
                    <View style={styles.pickerTagPill}>
                      <Text style={styles.pickerTagText}>AUTO</Text>
                    </View>
                  </View>
                  <Text style={styles.pickerOptionMeta}>
                    Applies customer group, contract, or store default pricing automatically
                  </Text>
                </View>
                {!selectedPriceList && (
                  <View style={styles.pickerCheckCircle}>
                    <Check size={13} color="#FFFFFF" strokeWidth={3} />
                  </View>
                )}
              </TouchableOpacity>

              {priceLists.length === 0 ? (
                <View style={styles.pickerEmpty}>
                  <Text style={styles.pickerEmptyText}>
                    No custom price lists configured yet. Using business default pricing.
                  </Text>
                </View>
              ) : (
                priceLists.map((pl) => {
                  const isSelected = selectedPriceList?._id === pl._id;
                  return (
                    <TouchableOpacity
                      key={pl._id}
                      style={[
                        styles.pickerOptionCard,
                        isSelected && styles.pickerOptionCardActive,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => {
                        setSelectedPriceList(pl);
                        setShowPriceListModal(false);
                      }}
                    >
                      <View style={[styles.pickerAvatar, isSelected && styles.pickerAvatarActive]}>
                        <Tags size={17} color={isSelected ? '#FFFFFF' : '#5B4FE9'} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.pickerTitleRow}>
                          <Text style={styles.pickerOptionTitle} numberOfLines={1}>
                            {pl.name}
                          </Text>
                          {pl.code ? (
                            <View style={styles.pickerCodePill}>
                              <Text style={styles.pickerCodeText}>{pl.code}</Text>
                            </View>
                          ) : null}
                          {pl.isDefault ? (
                            <View style={styles.pickerTagPill}>
                              <Text style={styles.pickerTagText}>DEFAULT</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.pickerOptionMeta} numberOfLines={1}>
                          {pl.description || pl.type || 'Custom price list'}
                        </Text>
                      </View>
                      {isSelected && (
                        <View style={styles.pickerCheckCircle}>
                          <Check size={13} color="#FFFFFF" strokeWidth={3} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Negotiate / Override Price Modal — keyboard-aware across iOS & Android */}
      <KeyboardAwareModal
        visible={Boolean(negotiateItem)}
        animationType="fade"
        onClose={() => setNegotiateItem(null)}
        header={
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Negotiate Price</Text>
            <TouchableOpacity onPress={() => setNegotiateItem(null)}>
              <X size={22} color={colors.gray[500]} />
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: spacing[4], paddingVertical: spacing[3] }}
      >
        <Text style={{ fontSize: 13, color: colors.gray[600], marginBottom: 10 }}>
          {negotiateItem?.name}
        </Text>
        <TextInput
          style={styles.modalInput}
          keyboardType="numeric"
          placeholder="Proposed Unit Price"
          value={negotiatePriceInput}
          onChangeText={setNegotiatePriceInput}
        />
        <TextInput
          style={styles.modalInput}
          placeholder="Reason (e.g. Bulk customer bargain)"
          value={negotiateReasonInput}
          onChangeText={setNegotiateReasonInput}
        />
        <TextInput
          style={styles.modalInput}
          placeholder="Manager Approval Token (optional)"
          value={approvalToken}
          onChangeText={setApprovalToken}
        />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
          <Button variant="ghost" style={{ flex: 1 }} onPress={() => setNegotiateItem(null)}>
            Cancel
          </Button>
          <Button variant="primary" style={{ flex: 1 }} onPress={applyNegotiatedPrice}>
            Apply Price
          </Button>
        </View>
      </KeyboardAwareModal>

      <ConfirmModal
        visible={alertModal.visible}
        title={alertModal.title}
        message={alertModal.message}
        tone={alertModal.tone}
        buttons={alertModal.buttons}
        onClose={closeAlert}
      />
      <ProductBarcodeScannerModal
        visible={scannerVisible}
        mode="pos"
        storeId={selectedStoreId}
        customerId={selectedCustomer?._id || null}
        priceListId={selectedPriceList?._id || null}
        onClose={() => setScannerVisible(false)}
        onProductResolved={(result) => {
          const prod = result?.product;
          if (!prod) return;
          const existing = cartItems.find((i) => String(i.productId) === String(prod._id));
          const nextQty = (existing?.quantity || 0) + 1;
          addToCart(prod, 1);
          return existing
            ? `Updated ${prod.name} (Qty: ${nextQty})`
            : `Added ${prod.name} to cart`;
        }}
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
  pricingBar: {
    flexDirection: 'row',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pricingPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  pricingPillText: {
    flex: 1,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.gray[800],
  },
  negotiateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  negotiateBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  approvalBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 10,
  },
  approvalBannerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  approvalBannerSub: {
    fontSize: 11,
    color: '#B45309',
  },
  approvalBtn: {
    backgroundColor: '#D97706',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
  },
  approvalBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
    color: colors.gray[900],
    backgroundColor: colors.gray[50],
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
  pricingPillSelected: {
    borderColor: '#5B4FE9',
    backgroundColor: '#F5F3FF',
  },
  pricingPillIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pricingPillIconSelected: {
    backgroundColor: '#5B4FE9',
  },
  pricingPillMicro: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  pickerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: 16,
    maxHeight: '80%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 12,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pickerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  pickerCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 12,
  },
  pickerSearchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
  },
  pickerScroll: {
    maxHeight: 400,
  },
  pickerOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8ECF4',
    backgroundColor: '#FFFFFF',
  },
  pickerOptionCardActive: {
    borderColor: '#5B4FE9',
    backgroundColor: '#F5F3FF',
  },
  pickerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerAvatarActive: {
    backgroundColor: '#5B4FE9',
  },
  pickerAvatarText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#5B4FE9',
  },
  pickerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  pickerOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  pickerOptionMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  pickerTagPill: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  pickerTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065F46',
  },
  pickerCodePill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  pickerCodeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4338CA',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pickerCheckCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#5B4FE9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerEmpty: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  pickerEmptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
  },
  stepInput: {
    minWidth: 46,
    maxWidth: 68,
    height: 30,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: colors.gray[900],
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 0,
  },
});

function CartQuantityStepper({
  quantity,
  maxQty,
  disabled,
  onDecrement,
  onIncrement,
  onCommit,
}) {
  const [draft, setDraft] = useState(String(quantity));

  useEffect(() => {
    setDraft(String(quantity));
  }, [quantity]);

  const commitDraft = () => {
    const parsed = parseInt(draft, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      setDraft(String(quantity));
      return;
    }
    const clamped =
      typeof maxQty === 'number' && maxQty > 0 ? Math.min(parsed, maxQty) : parsed;
    setDraft(String(clamped));
    if (clamped !== quantity) {
      onCommit(clamped);
    }
  };

  return (
    <View style={styles.stepper}>
      <TouchableOpacity
        style={styles.stepBtn}
        onPress={onDecrement}
        disabled={disabled}
      >
        <Minus size={16} color={colors.gray[700]} />
      </TouchableOpacity>
      <TextInput
        style={styles.stepInput}
        value={draft}
        onChangeText={(txt) => {
          const digits = txt.replace(/[^0-9]/g, '');
          setDraft(digits);
          const parsed = parseInt(digits, 10);
          if (!Number.isNaN(parsed) && parsed >= 1) {
            const clamped =
              typeof maxQty === 'number' && maxQty > 0 ? Math.min(parsed, maxQty) : parsed;
            if (clamped !== quantity) onCommit(clamped);
          }
        }}
        onBlur={commitDraft}
        onSubmitEditing={commitDraft}
        keyboardType="number-pad"
        returnKeyType="done"
        selectTextOnFocus
        editable={!disabled}
        accessibilityLabel="Item quantity"
      />
      <TouchableOpacity
        style={styles.stepBtn}
        onPress={onIncrement}
        disabled={disabled}
      >
        <Plus size={16} color={colors.gray[700]} />
      </TouchableOpacity>
    </View>
  );
}
