import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Wallet,
  Plus,
  Search,
  Trash2,
  Edit3,
  X,
  Calendar,
  TrendingDown,
} from 'lucide-react-native';
import { useAuth } from '../../../../hooks/useAuth';
import { useBusiness } from '../../../../hooks/useBusiness';
import { useCurrency } from '../../../../hooks/useCurrency';
import { useRole } from '../../../../hooks/useRole';
import { Permissions } from '../../../../constants/roles';
import ExpenseService from '../../../../services/expenseService';
import { formatDate } from '../../../../utils/formatDate';
import {
  colors,
  spacing,
  typography,
  radius,
  shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';
import EmptyState from '../../../../components/ui/EmptyState';
import ConfirmModal from '../../../../components/ui/ConfirmModal';
import SkeletonCard from '../../../../components/ui/Skeleton';
import PaginationBar from '../../../../components/ui/PaginationBar';

const CATEGORIES = [
  { value: 'rent', label: 'Rent' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'salaries', label: 'Salaries' },
  { value: 'supplies', label: 'Supplies' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'transport', label: 'Transport' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'taxes', label: 'Taxes' },
  { value: 'other', label: 'Other' },
];

const PAYMENT_METHODS = [
  { value: 'CASH', label: 'Cash' },
  { value: 'TRANSFER', label: 'Transfer' },
  { value: 'CARD', label: 'Card' },
  { value: 'MOBILE_MONEY', label: 'Mobile Money' },
  { value: 'CREDIT', label: 'Credit' },
  { value: 'OTHER', label: 'Other' },
];

const STATUS_BADGE = {
  APPROVED: { bg: colors.successSoft, fg: colors.success, label: 'Approved' },
  PENDING: { bg: colors.warningSoft, fg: colors.warning, label: 'Pending' },
  REJECTED: { bg: colors.errorSoft, fg: colors.error, label: 'Rejected' },
};

export default function ExpensesScreen() {
  const { currentStore, accessibleStores } = useAuth();
  const { activeBusiness } = useBusiness();
  const { format } = useCurrency();
  const { canAny } = useRole();

  const canManage = canAny([Permissions.EXPENSE_MANAGE, Permissions.STORE_MANAGE]);

  const [expenses, setExpenses] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, pages: 1, limit: 20 });
  const [summary, setSummary] = useState({ total: 0, byCategory: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [categoryFilter, setCategoryFilter] = useState(null);
  const [search, setSearch] = useState('');
  const [detailExpense, setDetailExpense] = useState(null);

  // Form Modal
  const [modalVisible, setModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formCategory, setFormCategory] = useState('supplies');
  const [formDescription, setFormDescription] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formMethod, setFormMethod] = useState('CASH');
  const [formReference, setFormReference] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formStoreId, setFormStoreId] = useState(
    currentStore?._id || accessibleStores?.[0]?._id || '',
  );

  // Confirm / Alert Modal
  const [formError, setFormError] = useState('');
  const [confirmState, setConfirmState] = useState({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
    buttons: [{ text: 'OK' }],
  });

  const closeConfirm = () => setConfirmState((s) => ({ ...s, visible: false }));

  const showAlert = (title, message, tone = 'warning') => {
    setConfirmState({
      visible: true,
      title,
      message,
      tone,
      buttons: [{ text: 'OK', onPress: closeConfirm }],
    });
  };

  const load = useCallback(async () => {
    try {
      setError(null);
      const params = { page, limit: 20 };
      if (categoryFilter) params.category = categoryFilter;
      if (currentStore?._id) params.storeId = currentStore._id;

      const [listData, sumData] = await Promise.all([
        ExpenseService.getExpenses(params),
        ExpenseService.getSummary(
          currentStore?._id ? { storeId: currentStore._id } : {},
        ),
      ]);

      setExpenses(listData?.expenses || []);
      const pg = listData?.pagination;
      if (pg) setPagination({ total: pg.total || 0, pages: pg.pages || 1, limit: pg.limit || 20 });
      setSummary({
        total: sumData?.total || 0,
        byCategory: sumData?.byCategory || [],
      });
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load expenses');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, categoryFilter, currentStore?._id]);

  useEffect(() => {
    setPage(1);
  }, [categoryFilter, currentStore?._id]);

  useEffect(() => {
    if (activeBusiness) load();
  }, [activeBusiness, load]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const openCreateModal = () => {
    setEditingExpense(null);
    setFormCategory('supplies');
    setFormDescription('');
    setFormAmount('');
    setFormMethod('CASH');
    setFormReference('');
    setFormNotes('');
    setFormError('');
    setFormStoreId(currentStore?._id || accessibleStores?.[0]?._id || '');
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingExpense(item);
    setFormCategory(item.category || 'other');
    setFormDescription(item.description || '');
    setFormAmount(String(item.amount ?? ''));
    setFormMethod(item.paymentMethod || 'CASH');
    setFormReference(item.reference || '');
    setFormNotes(item.notes || '');
    setFormError('');
    setFormStoreId(
      item.storeId?._id || item.storeId || currentStore?._id || accessibleStores?.[0]?._id || '',
    );
    setModalVisible(true);
  };

  const handleSave = async () => {
    setFormError('');
    const amountNum = parseFloat(formAmount);
    if (!formDescription.trim()) {
      setFormError('Please enter an expense description.');
      return;
    }
    if (isNaN(amountNum) || amountNum <= 0) {
      setFormError('Please enter a valid amount greater than 0.');
      return;
    }
    if (!editingExpense && !formStoreId) {
      setFormError('Please select a store before recording an expense.');
      return;
    }

    setSaving(true);
    try {
      if (editingExpense) {
        await ExpenseService.updateExpense(editingExpense._id, {
          category: formCategory,
          description: formDescription.trim(),
          amount: amountNum,
          paymentMethod: formMethod,
          reference: formReference.trim() || undefined,
          notes: formNotes.trim() || undefined,
        });
      } else {
        await ExpenseService.createExpense({
          storeId: formStoreId,
          category: formCategory,
          description: formDescription.trim(),
          amount: amountNum,
          date: new Date().toISOString(),
          paymentMethod: formMethod,
          reference: formReference.trim() || undefined,
          notes: formNotes.trim() || undefined,
        });
      }
      setModalVisible(false);
      load();
    } catch (err) {
      setFormError(err?.response?.data?.message || 'Failed to save expense.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (item) => {
    setConfirmState({
      visible: true,
      title: 'Delete Expense',
      message: `Are you sure you want to delete "${item.description}"?`,
      tone: 'danger',
      buttons: [
        { text: 'Cancel', style: 'cancel', onPress: closeConfirm },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            closeConfirm();
            try {
              await ExpenseService.deleteExpense(item._id);
              load();
            } catch (err) {
              showAlert('Error', err?.response?.data?.message || 'Failed to delete expense.', 'error');
            }
          },
        },
      ],
    });
  };

  const filteredExpenses = search.trim()
    ? expenses.filter((e) => {
        const q = search.trim().toLowerCase();
        return (
          e.description?.toLowerCase().includes(q) ||
          e.category?.toLowerCase().includes(q) ||
          e.reference?.toLowerCase().includes(q)
        );
      })
    : expenses;

  const renderExpense = ({ item }) => {
    const statusInfo = STATUS_BADGE[item.status] || STATUS_BADGE.APPROVED;
    const catLabel =
      CATEGORIES.find((c) => c.value === item.category)?.label || item.category;

    return (
      <TouchableOpacity activeOpacity={0.75} onPress={() => setDetailExpense(item)}>
        <Card style={[styles.card, shadows.sm]}>
          <View style={styles.cardTop}>
            <View style={styles.iconWrap}>
              <Wallet size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.desc} numberOfLines={1}>
                  {item.description}
                </Text>
                <View style={[styles.badge, { backgroundColor: statusInfo.bg }]}>
                  <Text style={[styles.badgeText, { color: statusInfo.fg }]}>
                    {statusInfo.label}
                  </Text>
                </View>
              </View>
              <Text style={styles.meta}>
                {catLabel} · {item.paymentMethod || 'CASH'} · {formatDate(item.date || item.createdAt)}
              </Text>
              {item.reference ? (
                <Text style={styles.refText}>Ref: {item.reference}</Text>
              ) : null}
            </View>
            <Text style={styles.amount}>{format(item.amount)}</Text>
          </View>

          {canManage && (
            <View style={styles.cardActions}>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => openEditModal(item)}
              >
                <Edit3 size={15} color={colors.primary} />
                <Text style={styles.actionText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => confirmDelete(item)}
              >
                <Trash2 size={15} color={colors.error} />
                <Text style={[styles.actionText, { color: colors.error }]}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </Card>
      </TouchableOpacity>
    );
  };

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader
          title="Expenses"
          showBack
          rightAction={
            canManage ? (
              <TouchableOpacity style={styles.addBtn} onPress={openCreateModal}>
                <Plus size={20} color={colors.white} />
              </TouchableOpacity>
            ) : null
          }
        />
      }
    >
      {/* Summary Banner */}
      <View style={[styles.summaryCard, shadows.sm]}>
        <View style={styles.summaryIcon}>
          <TrendingDown size={22} color={colors.error} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryLabel}>
            {currentStore ? `${currentStore.name} Total Expenses` : 'Total Expenses'}
          </Text>
          <Text style={styles.summaryValue}>{format(summary.total || 0)}</Text>
        </View>
        <View style={styles.summaryCountBox}>
          <Text style={styles.summaryCount}>{expenses.length}</Text>
          <Text style={styles.summaryCountLabel}>Entries</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search description, category or ref…"
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.gray[400]}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <X size={18} color={colors.gray[400]} />
          </TouchableOpacity>
        )}
      </View>

      {/* Category Filter Chips */}
      <View style={styles.chipsBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipsBar}
          contentContainerStyle={styles.chipsScroll}
        >
          <TouchableOpacity
            style={[styles.chip, !categoryFilter && styles.chipActive]}
            onPress={() => setCategoryFilter(null)}
          >
            <Text style={[styles.chipText, !categoryFilter && styles.chipTextActive]}>
              All
            </Text>
          </TouchableOpacity>
          {CATEGORIES.map((c) => {
            const active = categoryFilter === c.value;
            return (
              <TouchableOpacity
                key={c.value}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setCategoryFilter(active ? null : c.value)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading && expenses.length === 0 ? (
        <View style={styles.list}>
          {[1, 2, 3, 4].map((k) => (
            <SkeletonCard key={k} style={{ marginBottom: spacing[3] }} />
          ))}
        </View>
      ) : (
        <FlatList
          data={filteredExpenses}
          keyExtractor={(item) => item._id}
          renderItem={renderExpense}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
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
            error ? (
              <EmptyState
                icon={<Wallet size={40} color={colors.error} />}
                title="Couldn't load expenses"
                description={error}
                action={<Button variant="primary" title="Retry" onPress={load} />}
              />
            ) : (
              <EmptyState
                icon={<Wallet size={40} color={colors.gray[400]} />}
                title="No expenses recorded"
                description={
                  categoryFilter || search
                    ? 'Try clearing your search or category filter'
                    : 'Tap + to record your first store expense'
                }
                action={
                  !categoryFilter && !search && canManage ? (
                    <Button
                      variant="primary"
                      title="Record Expense"
                      onPress={openCreateModal}
                    />
                  ) : null
                }
              />
            )
          }
        />
      )}

      {/* Create / Edit Expense Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingExpense ? 'Edit Expense' : 'Record Expense'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={22} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {!editingExpense && accessibleStores?.length > 1 && (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Store</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: spacing[2] }}
                  >
                    {accessibleStores.map((st) => {
                      const active = formStoreId === st._id;
                      return (
                        <TouchableOpacity
                          key={st._id}
                          style={[styles.chip, active && styles.chipActive]}
                          onPress={() => setFormStoreId(st._id)}
                        >
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {st.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Category</Text>
                {!!formError && (
                  <View
                    style={{
                      backgroundColor: '#FEF2F2',
                      borderWidth: 1,
                      borderColor: '#FECACA',
                      borderRadius: radius.md,
                      paddingHorizontal: 12,
                      paddingVertical: 10,
                      marginBottom: 10,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <Text style={{ color: '#B91C1C', fontSize: 13, fontWeight: '600', flex: 1 }}>
                      {formError}
                    </Text>
                    <TouchableOpacity onPress={() => setFormError('')}>
                      <X size={16} color="#B91C1C" />
                    </TouchableOpacity>
                  </View>
                )}
                <View style={styles.wrapChips}>
                  {CATEGORIES.map((c) => {
                    const active = formCategory === c.value;
                    return (
                      <TouchableOpacity
                        key={c.value}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setFormCategory(c.value)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {c.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Description *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Monthly shop electricity bill"
                  value={formDescription}
                  onChangeText={setFormDescription}
                  placeholderTextColor={colors.gray[400]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Amount *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="0.00"
                  value={formAmount}
                  onChangeText={setFormAmount}
                  keyboardType="decimal-pad"
                  placeholderTextColor={colors.gray[400]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Payment Method</Text>
                <View style={styles.wrapChips}>
                  {PAYMENT_METHODS.map((m) => {
                    const active = formMethod === m.value;
                    return (
                      <TouchableOpacity
                        key={m.value}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setFormMethod(m.value)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {m.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Reference (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Receipt or invoice number"
                  value={formReference}
                  onChangeText={setFormReference}
                  placeholderTextColor={colors.gray[400]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.input, { height: 72, textAlignVertical: 'top' }]}
                  placeholder="Additional details…"
                  value={formNotes}
                  onChangeText={setFormNotes}
                  multiline
                  placeholderTextColor={colors.gray[400]}
                />
              </View>

              <View style={styles.modalFooter}>
                <Button
                  variant="secondary"
                  onPress={() => setModalVisible(false)}
                  style={{ flex: 1 }}
                  textStyle={{ color: colors.gray[800] }}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onPress={handleSave}
                  disabled={saving}
                  loading={saving}
                  style={{ flex: 1 }}
                  textStyle={{ color: colors.white }}
                >
                  {editingExpense ? 'Update Expense' : 'Save Expense'}
                </Button>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Expense Detail Modal */}
      <Modal
        visible={Boolean(detailExpense)}
        animationType="slide"
        transparent
        onRequestClose={() => setDetailExpense(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Expense Details</Text>
              <TouchableOpacity onPress={() => setDetailExpense(null)}>
                <X size={22} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>
            {detailExpense && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.detailHero}>
                  <Text style={styles.detailAmount}>{format(detailExpense.amount || 0)}</Text>
                  <Text style={styles.detailDesc}>{detailExpense.description}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailVal}>
                    {CATEGORIES.find((c) => c.value === detailExpense.category)?.label || detailExpense.category || '—'}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Payment Method</Text>
                  <Text style={styles.detailVal}>{detailExpense.paymentMethod || 'CASH'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={styles.detailVal}>{detailExpense.status || 'APPROVED'}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailVal}>{formatDate(detailExpense.date || detailExpense.createdAt)}</Text>
                </View>
                {detailExpense.storeId?.name ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Store</Text>
                    <Text style={styles.detailVal}>{detailExpense.storeId.name}</Text>
                  </View>
                ) : null}
                {detailExpense.reference ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Reference / Receipt ID</Text>
                    <Text style={styles.detailVal}>{detailExpense.reference}</Text>
                  </View>
                ) : null}
                {detailExpense.notes ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Notes</Text>
                    <Text style={styles.detailVal}>{detailExpense.notes}</Text>
                  </View>
                ) : null}

                <View style={[styles.modalFooter, { marginTop: spacing[5] }]}>
                  {canManage && (
                    <Button
                      variant="primary"
                      style={{ flex: 1 }}
                      textStyle={{ color: colors.white }}
                      onPress={() => {
                        const target = detailExpense;
                        setDetailExpense(null);
                        openEditModal(target);
                      }}
                    >
                      Edit
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    style={{ flex: 1 }}
                    textStyle={{ color: colors.gray[800] }}
                    onPress={() => setDetailExpense(null)}
                  >
                    Close
                  </Button>
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={confirmState.visible}
        title={confirmState.title}
        message={confirmState.message}
        tone={confirmState.tone}
        buttons={confirmState.buttons}
        onClose={closeConfirm}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    backgroundColor: colors.white,
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    padding: spacing[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryLabel: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    fontWeight: typography.weight.medium,
  },
  summaryValue: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: 2,
  },
  summaryCountBox: {
    alignItems: 'center',
    paddingLeft: spacing[3],
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  summaryCount: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.primary,
  },
  summaryCountLabel: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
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
  chipsBarWrap: {
    minHeight: 46,
    marginBottom: spacing[2],
    justifyContent: 'center',
  },
  chipsBar: {
    flexGrow: 0,
  },
  chipsScroll: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
    alignItems: 'center',
    paddingVertical: spacing[1],
  },
  detailHero: {
    alignItems: 'center',
    paddingVertical: spacing[4],
    marginBottom: spacing[3],
    backgroundColor: colors.gray[50],
    borderRadius: radius.lg,
  },
  detailAmount: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.error,
  },
  detailDesc: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: spacing[1],
    textAlign: 'center',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing[3],
  },
  detailLabel: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
  },
  detailVal: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    flexShrink: 1,
    textAlign: 'right',
  },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
    fontWeight: typography.weight.medium,
  },
  chipTextActive: {
    color: colors.white,
  },
  list: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[8],
    gap: spacing[3],
  },
  card: {
    padding: spacing[4],
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  desc: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
  },
  meta: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
  },
  refText: {
    fontSize: typography.size.xs,
    color: colors.gray[400],
    marginTop: 2,
  },
  amount: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
    color: colors.error,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[4],
    marginTop: spacing[3],
    paddingTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  actionText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing[5],
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  modalTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  fieldGroup: {
    marginBottom: spacing[4],
  },
  label: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    marginBottom: spacing[2],
  },
  wrapChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  input: {
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    fontSize: typography.size.md,
    color: colors.gray[900],
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[2],
    marginBottom: spacing[4],
  },
});
