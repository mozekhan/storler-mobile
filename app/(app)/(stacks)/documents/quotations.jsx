import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  Alert,
  Share,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, FileDown, Share2, ArrowRightCircle, Check, X } from 'lucide-react-native';
import StudioAndDocumentsService from '../../../../services/studioAndDocumentsService';
import api from '../../../../services/api';
import { useCurrency } from '../../../../hooks/useCurrency';
import { colors, spacing, radius } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import Input from '../../../../components/ui/Input';
import KeyboardAwareModal from '../../../../components/ui/KeyboardAwareModal';
import { PermissionAction } from '../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../constants/roles';
import PaginationBar from '../../../../components/ui/PaginationBar';

export default function QuotationsMobileScreen() {
  const router = useRouter();
  const { format } = useCurrency();
  const [quotations, setQuotations] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 15 });
  const [availableTemplates, setAvailableTemplates] = useState([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('QT_CLASSIC_PROFESSIONAL');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('');
  const [notes, setNotes] = useState('');
  const [termsList, setTermsList] = useState(['Prices are valid until the expiry date shown.']);
  const [includePaymentAccount, setIncludePaymentAccount] = useState(false);
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, pRes, tplRes] = await Promise.all([
        api.get('/v1/quotations', { params: { page, limit: 15 } }),
        api.get('/products', { params: { limit: 60 } }),
        StudioAndDocumentsService.listDesignTemplates('QUOTATION').catch(() => ({ all: [] })),
      ]);
      setQuotations(qRes.data?.data || []);
      const pg = qRes.data?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 15 });
      setProducts(pRes.data.data?.products || pRes.data.data || []);
      const allTpls = tplRes?.all || [];
      setAvailableTemplates(allTpls);
      const defTpl = allTpls.find((t) => t.isDefault) || allTpls[0];
      if (defTpl) setSelectedTemplateId(defTpl._id || defTpl.code);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to load quotations');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleProduct = (prod) => {
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.productId === prod._id);
      if (existing) return prev.filter((i) => i.productId !== prod._id);
      return [
        ...prev,
        {
          productId: prod._id,
          name: prod.name,
          quantity: 1,
          unitPrice: prod.unitPrice || prod.price || 0,
        },
      ];
    });
  };

  const handleCreate = async () => {
    if (!customerName.trim()) {
      Alert.alert('Validation', 'Customer name is required');
      return;
    }
    if (selectedItems.length === 0) {
      Alert.alert('Validation', 'Select at least one product');
      return;
    }
    setCreating(true);
    try {
      await StudioAndDocumentsService.createQuotation({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        deliveryFee: Number(deliveryFee || 0),
        notes: notes.trim(),
        termsList: termsList.map((t) => t.trim()).filter(Boolean),
        paymentAccountDetails:
          includePaymentAccount && (bankName.trim() || accountName.trim() || accountNumber.trim() || paymentNote.trim())
            ? {
                bankName: bankName.trim(),
                accountName: accountName.trim(),
                accountNumber: accountNumber.trim(),
                paymentNote: paymentNote.trim(),
              }
            : undefined,
        selectedTemplateId,
        issueNow: true,
        items: selectedItems,
      });
      setShowCreate(false);
      setCustomerName('');
      setCustomerPhone('');
      setDeliveryFee('');
      setNotes('');
      setTermsList(['Prices are valid until the expiry date shown.']);
      setIncludePaymentAccount(false);
      setBankName('');
      setAccountName('');
      setAccountNumber('');
      setPaymentNote('');
      setSelectedItems([]);
      load();
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to create quotation');
    } finally {
      setCreating(false);
    }
  };

  const handleConvert = (q) => {
    Alert.alert(
      'Convert to Sale',
      `Convert ${q.quotationNumber} (${format(q.totalAmount)}) into an official Storler Sales Transaction?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Convert Now',
          onPress: async () => {
            setBusyId(q._id);
            try {
              const res = await StudioAndDocumentsService.convertQuotationToSale(q._id);
              Alert.alert('Converted!', `Created Transaction ${res.transaction?.transactionNumber || ''}`, [
                { text: 'OK', onPress: () => load() },
              ]);
            } catch (err) {
              Alert.alert('Conversion Failed', err.response?.data?.message || err.message);
            } finally {
              setBusyId(null);
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const canConvert = ['ISSUED', 'SENT', 'VIEWED', 'ACCEPTED'].includes(item.status);
    return (
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.qNum}>{item.quotationNumber} • v{item.revisionNumber || 1}</Text>
            <Text style={styles.qCustomer}>{item.customerSnapshot?.name}</Text>
            <Text style={styles.qDate}>Valid until {new Date(item.expiryDate).toLocaleDateString()}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.qTotal}>{format(item.totalAmount)}</Text>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.chipBtn}
            onPress={() => StudioAndDocumentsService.downloadQuotationPdf(item._id, item.quotationNumber)}
          >
            <FileDown size={14} color={colors.gray[700]} />
            <Text style={styles.chipText}>PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.chipBtn}
            onPress={async () => {
              const s = await StudioAndDocumentsService.shareQuotation(item._id);
              await Share.share({ message: `Quotation ${s.quotationNumber} (${format(s.totalAmount)}) Token: ${s.shareToken}` });
              load();
            }}
          >
            <Share2 size={14} color={colors.gray[700]} />
            <Text style={styles.chipText}>Share</Text>
          </TouchableOpacity>
          {['ISSUED', 'SENT', 'VIEWED'].includes(item.status) && (
            <PermissionAction
              anyOf={[Permissions.QUOTATION_APPROVE]}
              restrictedTitle="Approval Not Allowed"
              restrictedMessage="Your current role does not have permission to approve quotations. Contact your sales manager or business administrator for assistance."
              style={[styles.chipBtn, { backgroundColor: '#DCFCE7' }]}
              onPress={async () => {
                await StudioAndDocumentsService.transitionQuotationStatus(item._id, 'ACCEPTED');
                load();
              }}
            >
              <Check size={14} color="#15803D" />
              <Text style={[styles.chipText, { color: '#15803D' }]}>Accept</Text>
            </PermissionAction>
          )}
          {canConvert && (
            <PermissionAction
              anyOf={[Permissions.QUOTATION_CONVERT]}
              restrictedTitle="Conversion Not Allowed"
              restrictedMessage="Your current role does not have permission to convert quotations into sales. Contact your business administrator for assistance."
              style={[styles.chipBtn, { backgroundColor: colors.primary }]}
              onPress={() => handleConvert(item)}
              disabled={busyId === item._id}
            >
              <ArrowRightCircle size={14} color="#fff" />
              <Text style={[styles.chipText, { color: '#fff' }]}>
                {busyId === item._id ? 'Converting…' : 'Convert to Sale'}
              </Text>
            </PermissionAction>
          )}
        </View>
      </Card>
    );
  };

  return (
    <Screen
      scroll={false}
      padded={false}
      header={
        <ScreenHeader
          title="Quotations"
          showBack
          rightAction={
            <PermissionAction
              anyOf={[Permissions.QUOTATION_CREATE]}
              compact
              restrictedTitle="Cannot Create Quotations"
              restrictedMessage="Your current role can view quotations, but does not have permission to create new quotations. Contact your business administrator for assistance."
              onPress={() => setShowCreate(true)}
              style={styles.addBtn}
            >
              <Plus size={18} color="#fff" />
            </PermissionAction>
          }
        />
      }
    >
      <FlatList
        data={quotations}
        keyExtractor={(i) => i._id}
        renderItem={renderItem}
        refreshing={loading}
        onRefresh={load}
        contentContainerStyle={styles.listContent}
        ListFooterComponent={
          <PaginationBar
            page={page}
            totalPages={pagination.pages}
            total={pagination.total}
            loading={loading}
            onPageChange={setPage}
          />
        }
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No quotations yet. Tap + to prepare an official quote.</Text>
            </View>
          )
        }
      />

      <KeyboardAwareModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        header={
          <View style={[styles.sheetHead, { paddingHorizontal: 18, paddingTop: 16 }]}>
            <Text style={styles.sheetTitle}>New Quotation</Text>
            <TouchableOpacity onPress={() => setShowCreate(false)}>
              <X size={20} color={colors.gray[600]} />
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 20 }}
      >
              <Input label="Customer Name *" value={customerName} onChangeText={setCustomerName} placeholder="e.g. Acme Retail Ltd" />
              <Input label="Customer Phone" value={customerPhone} onChangeText={setCustomerPhone} placeholder="Optional" keyboardType="phone-pad" />
              <Input label="Delivery Fee" value={deliveryFee} onChangeText={setDeliveryFee} placeholder="0" keyboardType="numeric" />
              <Input label="Notes (Optional)" value={notes} onChangeText={setNotes} placeholder="Additional notes for the customer" multiline />

              {/* Multiple Terms & Conditions */}
              <View style={{ marginTop: 8, marginBottom: 10 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <Text style={styles.label}>Terms & Conditions ({termsList.length})</Text>
                  <TouchableOpacity onPress={() => setTermsList((prev) => [...prev, ''])}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>+ Add Term</Text>
                  </TouchableOpacity>
                </View>
                {termsList.map((term, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <View style={{ flex: 1 }}>
                      <Input
                        value={term}
                        onChangeText={(txt) =>
                          setTermsList((prev) => prev.map((t, i) => (i === idx ? txt : t)))
                        }
                        placeholder={`Term ${idx + 1}`}
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => setTermsList((prev) => prev.filter((_, i) => i !== idx))}
                      style={{ padding: 6 }}
                    >
                      <X size={16} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              {/* Optional Payment Account Details */}
              <View style={{ marginBottom: 12 }}>
                <TouchableOpacity
                  onPress={() => setIncludePaymentAccount((v) => !v)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingVertical: 10,
                    paddingHorizontal: 12,
                    borderRadius: 10,
                    backgroundColor: includePaymentAccount ? '#EEF2FF' : colors.gray[50],
                    borderWidth: 1,
                    borderColor: includePaymentAccount ? '#C7D2FE' : colors.gray[200],
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.gray[800] }}>
                    Include Payment Account Details (Optional)
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                    {includePaymentAccount ? 'Enabled' : 'Add'}
                  </Text>
                </TouchableOpacity>
                {includePaymentAccount && (
                  <View style={{ marginTop: 8 }}>
                    <Input label="Bank Name" value={bankName} onChangeText={setBankName} placeholder="e.g. GTBank" />
                    <Input label="Account Name" value={accountName} onChangeText={setAccountName} placeholder="e.g. Storler Trading Ltd" />
                    <Input label="Account Number" value={accountNumber} onChangeText={setAccountNumber} placeholder="e.g. 0123456789" keyboardType="number-pad" />
                    <Input label="Payment Note (Optional)" value={paymentNote} onChangeText={setPaymentNote} placeholder="e.g. Use Quotation # as reference" />
                  </View>
                )}
              </View>
              {availableTemplates.length > 0 && (
                <>
                  <Text style={styles.label}>Quotation Design Template ({availableTemplates.length})</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      {availableTemplates.map((t) => {
                        const tid = t._id || t.code;
                        const active = selectedTemplateId === tid;
                        return (
                          <TouchableOpacity
                            key={tid}
                            onPress={() => setSelectedTemplateId(tid)}
                            style={{
                              paddingHorizontal: 10,
                              paddingVertical: 6,
                              borderRadius: 8,
                              backgroundColor: active ? colors.primary : colors.gray[100],
                            }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '600', color: active ? '#fff' : colors.gray[700] }}>
                              {t.name}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </>
              )}
              <Text style={styles.label}>Select Products ({selectedItems.length} selected)</Text>
              {products.map((p) => {
                const isSel = selectedItems.some((i) => i.productId === p._id);
                return (
                  <TouchableOpacity
                    key={p._id}
                    onPress={() => toggleProduct(p)}
                    style={[styles.prodRow, isSel && styles.prodRowSel]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.prodName}>{p.name}</Text>
                      <Text style={styles.prodSub}>{p.sku} • {format(p.unitPrice || p.price || 0)}</Text>
                    </View>
                    <Text style={{ fontWeight: '700', color: isSel ? colors.primary : colors.gray[400] }}>
                      {isSel ? 'Selected' : '+ Add'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
              <Button variant="primary" fullWidth loading={creating} onPress={handleCreate} style={{ marginTop: 14 }}>
                Issue Quotation
              </Button>
      </KeyboardAwareModal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: { backgroundColor: colors.primary, padding: 8, borderRadius: radius.full },
  listContent: { padding: spacing[4], paddingBottom: spacing[8] },
  card: { marginBottom: spacing[3] },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between' },
  qNum: { fontSize: 11, fontWeight: '700', color: colors.primary },
  qCustomer: { fontSize: 15, fontWeight: '700', color: colors.gray[900], marginTop: 2 },
  qDate: { fontSize: 11, color: colors.gray[500], marginTop: 2 },
  qTotal: { fontSize: 15, fontWeight: '800', color: colors.gray[900] },
  statusBadge: { marginTop: 4, backgroundColor: '#EEF2FF', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: '700', color: colors.primary },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: spacing[3] },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
  },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.gray[700] },
  empty: { padding: spacing[8], alignItems: 'center' },
  emptyText: { fontSize: 13, color: colors.gray[500], textAlign: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing[4] },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: colors.gray[900] },
  label: { fontSize: 12, fontWeight: '700', color: colors.gray[700], marginVertical: 6 },
  prodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderWidth: 1,
    borderColor: colors.gray[200],
    borderRadius: radius.md,
    marginBottom: 6,
  },
  prodRowSel: { borderColor: colors.primary, backgroundColor: '#F5F3FF' },
  prodName: { fontSize: 13, fontWeight: '600', color: colors.gray[900] },
  prodSub: { fontSize: 11, color: colors.gray[500] },
});
