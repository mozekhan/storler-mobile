// app/(app)/(stacks)/products/bulk-barcodes.jsx
// Batch Barcode Label Selection, Quantity Configuration & PDF Export Screen.
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Search, CheckSquare, Square, Printer, Share2, Minus, Plus } from 'lucide-react-native';
import api from '../../../../services/api';
import useAuthStore from '../../../../stores/authStore';
import LabelPrintService, { LABEL_SIZE_OPTIONS } from '../../../../services/labelPrintService';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import { colors, spacing, radius } from '../../../../constants/tokens';

export default function BulkBarcodesScreen() {
  const currentStore = useAuthStore((s) => s.currentStore);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedMap, setSelectedMap] = useState({}); // { [productId]: quantity }
  const [labelSize, setLabelSize] = useState('A4_SHEET');
  const [barcodeType, setBarcodeType] = useState('CODE128');
  const [showPrice, setShowPrice] = useState(true);
  const [printing, setPrinting] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/products', { params: { page: 1, limit: 100 } });
      setProducts(res.data?.data?.products || []);
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.barcode?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q),
    );
  }, [products, search]);

  const toggleSelect = (productId) => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[productId]) delete next[productId];
      else next[productId] = 1;
      return next;
    });
  };

  const setQty = (productId, qty) => {
    const safe = Math.max(1, Math.min(250, parseInt(qty, 10) || 1));
    setSelectedMap((prev) => ({ ...prev, [productId]: safe }));
  };

  const selectAllFiltered = () => {
    setSelectedMap((prev) => {
      const next = { ...prev };
      filtered.forEach((p) => {
        if (!next[p._id]) next[p._id] = 1;
      });
      return next;
    });
  };

  const clearSelection = () => setSelectedMap({});

  const selectedEntries = Object.entries(selectedMap);
  const totalLabels = selectedEntries.reduce((sum, [, qty]) => sum + Number(qty || 1), 0);

  const runBatchPrint = async (action) => {
    if (selectedEntries.length === 0) {
      return Alert.alert('No Products Selected', 'Select at least one product to print labels.');
    }
    if (totalLabels > 500) {
      return Alert.alert('Batch Too Large', 'Maximum 500 labels per print job. Please reduce quantities.');
    }
    setPrinting(true);
    try {
      await LabelPrintService.saveAndPrintLabelsPdf({
        items: selectedEntries.map(([productId, quantity]) => ({ productId, quantity })),
        labelSize,
        barcodeType,
        storeId: currentStore?._id || null,
        action,
        fields: {
          showBusinessName: true,
          showProductName: true,
          showSku: true,
          showPrice,
          showCategory: false,
        },
      });
    } catch (err) {
      Alert.alert('Bulk Print Error', err?.response?.data?.message || err?.message || 'Failed to generate labels');
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title="Bulk Barcode Labels" showBack />}
    >
      <View style={styles.topControls}>
        <View style={styles.searchBox}>
          <Search size={16} color={colors.gray[400]} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by name, SKU, barcode, category..."
            placeholderTextColor={colors.gray[400]}
          />
        </View>

        <View style={styles.metaBar}>
          <Text style={styles.metaText}>
            {selectedEntries.length} products · {totalLabels} labels
          </Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity onPress={selectAllFiltered}>
              <Text style={styles.linkText}>Select All</Text>
            </TouchableOpacity>
            {selectedEntries.length > 0 && (
              <TouchableOpacity onPress={clearSelection}>
                <Text style={[styles.linkText, { color: colors.error }]}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.sizeRow}>
          {LABEL_SIZE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[styles.chip, labelSize === opt.key && styles.chipActive]}
              onPress={() => setLabelSize(opt.key)}
            >
              <Text style={[styles.chipText, labelSize === opt.key && styles.chipTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.toggleBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              style={[styles.chip, barcodeType === 'CODE128' && styles.chipActive]}
              onPress={() => setBarcodeType('CODE128')}
            >
              <Text style={[styles.chipText, barcodeType === 'CODE128' && styles.chipTextActive]}>Code 128</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.chip, barcodeType === 'QR' && styles.chipActive]}
              onPress={() => setBarcodeType('QR')}
            >
              <Text style={[styles.chipText, barcodeType === 'QR' && styles.chipTextActive]}>QR</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={styles.toggleLabel}>Price</Text>
            <Switch value={showPrice} onValueChange={setShowPrice} />
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 14, paddingBottom: 100 }}
          renderItem={({ item }) => {
            const qty = selectedMap[item._id];
            const isSelected = Boolean(qty);
            return (
              <View style={[styles.itemCard, isSelected && styles.itemCardSelected]}>
                <TouchableOpacity
                  style={styles.itemLeft}
                  onPress={() => toggleSelect(item._id)}
                  activeOpacity={0.7}
                >
                  {isSelected ? (
                    <CheckSquare size={20} color={colors.primary} />
                  ) : (
                    <Square size={20} color={colors.gray[400]} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.itemSub} numberOfLines={1}>
                      {item.barcode || item.sku} · {item.category}
                    </Text>
                  </View>
                </TouchableOpacity>

                {isSelected && (
                  <View style={styles.qtyBox}>
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(item._id, qty - 1)}>
                      <Minus size={14} color={colors.gray[700]} />
                    </TouchableOpacity>
                    <TextInput
                      style={styles.qtyInput}
                      value={String(qty)}
                      onChangeText={(t) => setQty(item._id, t.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                    />
                    <TouchableOpacity style={styles.qtyBtn} onPress={() => setQty(item._id, qty + 1)}>
                      <Plus size={14} color={colors.gray[700]} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.btnSecondary, (printing || totalLabels === 0) && { opacity: 0.5 }]}
          onPress={() => runBatchPrint('share')}
          disabled={printing || totalLabels === 0}
        >
          <Share2 size={16} color={colors.primary} />
          <Text style={styles.btnSecondaryText}>Export PDF</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.btnPrimary, (printing || totalLabels === 0) && { opacity: 0.5 }]}
          onPress={() => runBatchPrint('print')}
          disabled={printing || totalLabels === 0}
        >
          {printing ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Printer size={16} color="#FFFFFF" />
              <Text style={styles.btnPrimaryText}>Print ({totalLabels})</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topControls: {
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: radius.md,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 14, color: '#0F172A' },
  metaBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  metaText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  linkText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  sizeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  toggleBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleLabel: { fontSize: 13, fontWeight: '600', color: '#334155' },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  chipActive: { borderColor: colors.primary, backgroundColor: '#EEF2FF' },
  chipText: { fontSize: 11.5, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 8,
  },
  itemCardSelected: { borderColor: colors.primary, backgroundColor: '#F8FAFF' },
  itemLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  itemName: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  itemSub: { fontSize: 11.5, color: '#64748B', marginTop: 2, fontFamily: 'monospace' },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    width: 40,
    height: 28,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    padding: 0,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  btnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  btnSecondaryText: { color: colors.primary, fontWeight: '700', fontSize: 14 },
  btnPrimary: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  btnPrimaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
