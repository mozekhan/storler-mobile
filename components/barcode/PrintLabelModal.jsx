// components/barcode/PrintLabelModal.jsx
// Individual Product Barcode Label Configurator, Preview & Print/Share Modal.
import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Switch,
  TextInput,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { X, Printer, Share2, Minus, Plus } from 'lucide-react-native';
import BarcodePreview from './BarcodePreview';
import LabelPrintService, { LABEL_SIZE_OPTIONS } from '../../services/labelPrintService';
import { colors, radius, spacing } from '../../constants/tokens';

export default function PrintLabelModal({
  visible,
  product,
  priceText = '',
  storeId = null,
  onClose,
}) {
  const [labelSize, setLabelSize] = useState('50x30');
  const [barcodeType, setBarcodeType] = useState('CODE128');
  const [copiesText, setCopiesText] = useState('1');
  const [showBusinessName, setShowBusinessName] = useState(true);
  const [showPrice, setShowPrice] = useState(true);
  const [showSku, setShowSku] = useState(true);
  const [showCategory, setShowCategory] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!visible || !product) return null;

  const copies = Math.max(1, Math.min(250, parseInt(copiesText, 10) || 1));

  const runPrint = async (action) => {
    setBusy(true);
    try {
      await LabelPrintService.saveAndPrintLabelsPdf({
        items: [{ productId: product._id, quantity: copies }],
        labelSize,
        barcodeType,
        storeId,
        action,
        fields: {
          showBusinessName,
          showProductName: true,
          showSku,
          showPrice,
          showCategory,
        },
      });
    } catch (err) {
      Alert.alert('Label Print Error', err?.response?.data?.message || err?.message || 'Could not generate label PDF.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Print Barcode Label</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.gray[600]} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            <BarcodePreview
              value={product.barcode || product.sku}
              type={barcodeType}
              productName={product.name}
              sku={showSku ? product.sku : ''}
              priceText={showPrice ? priceText : ''}
            />

            <Text style={styles.sectionLabel}>Barcode Type</Text>
            <View style={styles.chipRow}>
              {[
                { key: 'CODE128', label: 'Code 128 (Recommended)' },
                { key: 'QR', label: 'QR Code' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.chip, barcodeType === opt.key && styles.chipActive]}
                  onPress={() => setBarcodeType(opt.key)}
                >
                  <Text style={[styles.chipText, barcodeType === opt.key && styles.chipTextActive]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.sectionLabel}>Label Size</Text>
            <View style={styles.chipRow}>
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

            <Text style={styles.sectionLabel}>Number of Labels</Text>
            <View style={styles.qtyRow}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setCopiesText(String(Math.max(1, copies - 1)))}
              >
                <Minus size={16} color={colors.gray[700]} />
              </TouchableOpacity>
              <TextInput
                style={styles.qtyInput}
                value={copiesText}
                onChangeText={(t) => setCopiesText(t.replace(/[^0-9]/g, ''))}
                onBlur={() => setCopiesText(String(copies))}
                keyboardType="number-pad"
              />
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => setCopiesText(String(Math.min(250, copies + 1)))}
              >
                <Plus size={16} color={colors.gray[700]} />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionLabel}>Label Fields</Text>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show Business / Store Name</Text>
              <Switch value={showBusinessName} onValueChange={setShowBusinessName} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show Selling Price</Text>
              <Switch value={showPrice} onValueChange={setShowPrice} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show SKU</Text>
              <Switch value={showSku} onValueChange={setShowSku} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show Category</Text>
              <Switch value={showCategory} onValueChange={setShowCategory} />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.btnSecondary, busy && { opacity: 0.6 }]}
              onPress={() => runPrint('share')}
              disabled={busy}
            >
              <Share2 size={16} color={colors.primary} />
              <Text style={styles.btnSecondaryText}>Export PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnPrimary, busy && { opacity: 0.6 }]}
              onPress={() => runPrint('print')}
              disabled={busy}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Printer size={16} color="#FFFFFF" />
                  <Text style={styles.btnPrimaryText}>Print ({copies})</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.52)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  title: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  closeBtn: { padding: 4 },
  body: { padding: 18, gap: 10 },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: '#475569', marginTop: 6, textTransform: 'uppercase' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  chipActive: { borderColor: colors.primary, backgroundColor: '#EEF2FF' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#334155' },
  chipTextActive: { color: colors.primary, fontWeight: '700' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyInput: {
    width: 72,
    height: 40,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleLabel: { fontSize: 14, color: '#1E293B', fontWeight: '500' },
  footer: {
    flexDirection: 'row',
    gap: 10,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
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
