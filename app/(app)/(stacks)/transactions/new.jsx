// app/(app)/(stacks)/transactions/new.jsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Search, Plus, Minus, X, ShoppingBag, Trash2,
} from 'lucide-react-native';
import { useCurrency } from '../../../../hooks/useCurrency';
import { useBusiness } from '../../../../hooks/useBusiness';
import api from '../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';

export default function NewTransactionScreen() {
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const { format } = useCurrency();

  const [search, setSearch] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [cart, setCart] = useState([]);
  const [saving, setSaving] = useState(false);

  const searchProducts = async (term) => {
    if (term.length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await api.get('/products', { params: { search: term, limit: 10 } });
      setResults(res.data.data.products || []);
    } finally {
      setSearching(false);
    }
  };

  const onChangeSearch = (v) => {
    setSearch(v);
    searchProducts(v);
  };

  const addProduct = (product) => {
    const existing = cart.find((c) => c.productId === product._id);
    if (existing) {
      setCart(cart.map((c) =>
        c.productId === product._id ? { ...c, quantity: c.quantity + 1 } : c,
      ));
    } else {
      setCart([...cart, {
        productId: product._id,
        name: product.name,
        sku: product.sku,
        unitPrice: product.unitPrice,
        taxRate: product.taxRate || 0,
        quantity: 1,
      }]);
    }
    setSearch('');
    setResults([]);
  };

  const updateQty = (productId, delta) => {
    setCart(cart.flatMap((c) => {
      if (c.productId !== productId) return [c];
      const newQty = c.quantity + delta;
      return newQty <= 0 ? [] : [{ ...c, quantity: newQty }];
    }));
  };

  const removeItem = (productId) => {
    setCart(cart.filter((c) => c.productId !== productId));
  };

  const subtotal = cart.reduce((s, c) => s + c.unitPrice * c.quantity, 0);
  const tax = cart.reduce((s, c) => s + (c.unitPrice * c.quantity * c.taxRate) / 100, 0);
  const total = subtotal + tax;

  const createTxn = async () => {
    if (cart.length === 0) {
      Alert.alert('Empty cart', 'Add at least one product');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/transactions/with-items', {
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
      });
      const txn = res.data.data;
      Alert.alert('Success', 'Transaction created — Sales QR generated', [
        { text: 'View', onPress: () => router.replace(`/transactions/${txn._id}`) },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<ScreenHeader title="New Sale" showBack />}
      scroll={false}
    >
      {/* Product search */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Search size={18} color={colors.gray[400]} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products to add…"
            value={search}
            onChangeText={onChangeSearch}
            placeholderTextColor={colors.gray[400]}
          />
          {searching && <Text style={styles.searchingText}>…</Text>}
        </View>

        {results.length > 0 && (
          <Card style={styles.resultsCard} elevated>
            <FlatList
              data={results}
              keyExtractor={(p) => p._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.resultItem}
                  onPress={() => addProduct(item)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.resultName}>{item.name}</Text>
                    <Text style={styles.resultSku}>SKU: {item.sku}</Text>
                  </View>
                  <Text style={styles.resultPrice}>{format(item.unitPrice)}</Text>
                  <Plus size={18} color={colors.primary} />
                </TouchableOpacity>
              )}
              keyboardShouldPersistTaps="handled"
            />
          </Card>
        )}
      </View>

      {/* Cart */}
      <FlatList
        data={cart}
        keyExtractor={(c) => c.productId}
        contentContainerStyle={styles.cartList}
        renderItem={({ item }) => (
          <Card style={styles.cartItem}>
            <View style={styles.cartRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cartName}>{item.name}</Text>
                <Text style={styles.cartSku}>{item.sku}</Text>
                <Text style={styles.cartPrice}>{format(item.unitPrice)} each</Text>
              </View>
              <View style={styles.qtyControls}>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => updateQty(item.productId, -1)}
                >
                  <Minus size={16} color={colors.gray[700]} />
                </TouchableOpacity>
                <Text style={styles.qtyText}>{item.quantity}</Text>
                <TouchableOpacity
                  style={styles.qtyBtn}
                  onPress={() => updateQty(item.productId, 1)}
                >
                  <Plus size={16} color={colors.gray[700]} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.qtyBtn, styles.removeBtn]}
                  onPress={() => removeItem(item.productId)}
                >
                  <Trash2 size={16} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          <View style={styles.emptyCart}>
            <ShoppingBag size={40} color={colors.gray[300]} />
            <Text style={styles.emptyText}>Cart is empty</Text>
            <Text style={styles.emptyHint}>Search for products above to add</Text>
          </View>
        }
      />

      {/* Summary + Create */}
      {cart.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>{format(subtotal)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Tax</Text>
            <Text style={styles.summaryValue}>{format(tax)}</Text>
          </View>
          <View style={[styles.summaryRow, styles.summaryTotalRow]}>
            <Text style={styles.summaryTotalLabel}>Total</Text>
            <Text style={styles.summaryTotalValue}>{format(total)}</Text>
          </View>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            loading={saving}
            onPress={createTxn}
            style={{ marginTop: spacing[3] }}
          >
            Create Transaction
          </Button>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchWrap: {
    padding: spacing[4],
    zIndex: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    fontSize: typography.size.md,
    color: colors.gray[900],
  },
  searchingText: { color: colors.gray[400], paddingRight: spacing[2] },
  resultsCard: {
    marginTop: spacing[2],
    maxHeight: 240,
    ...shadows.lg,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing[3],
  },
  resultName: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  resultSku: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  resultPrice: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
  },
  cartList: { padding: spacing[4], paddingTop: 0 },
  cartItem: { marginBottom: spacing[2] },
  cartRow: { flexDirection: 'row', alignItems: 'center' },
  cartName: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  cartSku: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  cartPrice: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    marginTop: 2,
  },
  qtyControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  qtyBtn: {
    width: 32, height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.gray[100],
    alignItems: 'center', justifyContent: 'center',
  },
  removeBtn: { backgroundColor: colors.errorSoft, marginLeft: spacing[1] },
  qtyText: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    minWidth: 28,
    textAlign: 'center',
  },
  emptyCart: {
    alignItems: 'center',
    paddingVertical: spacing[12],
  },
  emptyText: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    marginTop: spacing[3],
  },
  emptyHint: {
    fontSize: typography.size.sm,
    color: colors.gray[400],
    marginTop: spacing[1],
  },
  footer: {
    backgroundColor: colors.white,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[1],
  },
  summaryLabel: { fontSize: typography.size.sm, color: colors.gray[600] },
  summaryValue: { fontSize: typography.size.sm, color: colors.gray[900] },
  summaryTotalRow: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing[2],
    marginTop: spacing[2],
  },
  summaryTotalLabel: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  summaryTotalValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
});