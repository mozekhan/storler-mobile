// components/ui/CategoryPicker.jsx
// Business-scoped product category dropdown with search and "+ Add Category" duplicate-safe creation.
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { ChevronDown, Search, Plus, Check, X, Tag } from 'lucide-react-native';
import api from '../../services/api';
import { colors, spacing, radius, typography } from '../../constants/tokens';

function normalize(val) {
  return String(val || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export default function CategoryPicker({
  label = 'Category',
  value = '',
  onChange,
  required = false,
  placeholder = 'Select a category',
}) {
  const [open, setOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [creating, setCreating] = useState(false);
  const [addError, setAddError] = useState('');

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await api.get('/products/categories');
      const names = Array.isArray(res.data?.data) ? res.data.data : [];
      setCategories(names);
    } catch {
      // Fallback gracefully if offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const filtered = useMemo(() => {
    const q = normalize(search);
    if (!q) return categories;
    return categories.filter((c) => normalize(c).includes(q));
  }, [categories, search]);

  const handleSelect = (cat) => {
    onChange?.(cat);
    setOpen(false);
    setSearch('');
    setAdding(false);
    setAddError('');
  };

  const handleCreateCategory = async () => {
    const cleaned = String(newName || '').trim().replace(/\s+/g, ' ');
    if (cleaned.length < 2) {
      setAddError('Category name must be at least 2 characters.');
      return;
    }
    const existingLocal = categories.find((c) => normalize(c) === normalize(cleaned));
    if (existingLocal) {
      setAddError(`"${existingLocal}" already exists. Tap it in the list to select it.`);
      return;
    }

    setCreating(true);
    setAddError('');
    try {
      const res = await api.post('/products/categories', { name: cleaned });
      const createdName = res.data?.data?.name || cleaned;
      setCategories((prev) =>
        [...prev, createdName].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' })),
      );
      setNewName('');
      setAdding(false);
      handleSelect(createdName);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not create category';
      setAddError(msg);
      if (err.response?.data?.existingCategory?.name) {
        const exName = err.response.data.existingCategory.name;
        if (!categories.some((c) => normalize(c) === normalize(exName))) {
          setCategories((prev) => [...prev, exName]);
        }
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.req}> *</Text> : null}
      </Text>

      <TouchableOpacity
        style={styles.trigger}
        onPress={() => {
          setOpen(true);
          loadCategories();
        }}
        activeOpacity={0.75}
      >
        <View style={styles.triggerLeft}>
          <Tag size={16} color={value ? colors.primary : colors.gray[400]} />
          <Text style={[styles.triggerText, !value && styles.placeholder]} numberOfLines={1}>
            {value || placeholder}
          </Text>
        </View>
        <ChevronDown size={18} color={colors.gray[500]} />
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setOpen(false)} style={styles.closeBtn}>
                <X size={20} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>

            <View style={styles.searchBox}>
              <Search size={16} color={colors.gray[400]} />
              <TextInput
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
                placeholder="Search categories..."
                placeholderTextColor={colors.gray[400]}
              />
            </View>

            {adding ? (
              <View style={styles.addCard}>
                <Text style={styles.addTitle}>New Category</Text>
                <TextInput
                  style={styles.addInput}
                  value={newName}
                  onChangeText={(t) => {
                    setNewName(t);
                    if (addError) setAddError('');
                  }}
                  placeholder="e.g. Frozen Foods"
                  placeholderTextColor={colors.gray[400]}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleCreateCategory}
                />
                {!!addError && <Text style={styles.addError}>{addError}</Text>}
                <View style={styles.addActions}>
                  <TouchableOpacity
                    style={styles.cancelAddBtn}
                    onPress={() => {
                      setAdding(false);
                      setNewName('');
                      setAddError('');
                    }}
                  >
                    <Text style={styles.cancelAddText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.saveAddBtn, creating && { opacity: 0.6 }]}
                    onPress={handleCreateCategory}
                    disabled={creating}
                  >
                    {creating ? (
                      <ActivityIndicator size="small" color={colors.white} />
                    ) : (
                      <Text style={styles.saveAddText}>Save & Select</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.addTrigger}
                onPress={() => {
                  setAdding(true);
                  setNewName(search.trim());
                  setAddError('');
                }}
              >
                <Plus size={16} color={colors.primary} />
                <Text style={styles.addTriggerText}>+ Add Category</Text>
              </TouchableOpacity>
            )}

            {loading && categories.length === 0 ? (
              <View style={styles.loadingWrap}>
                <ActivityIndicator color={colors.primary} />
              </View>
            ) : (
              <FlatList
                data={filtered}
                keyExtractor={(item) => item}
                keyboardShouldPersistTaps="handled"
                style={styles.list}
                ListEmptyComponent={
                  <Text style={styles.emptyText}>No matching categories. Tap "+ Add Category" to create one.</Text>
                }
                renderItem={({ item }) => {
                  const selected = normalize(item) === normalize(value);
                  return (
                    <TouchableOpacity
                      style={[styles.optionRow, selected && styles.optionRowSelected]}
                      onPress={() => handleSelect(item)}
                    >
                      <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                        {item}
                      </Text>
                      {selected && <Check size={18} color={colors.primary} />}
                    </TouchableOpacity>
                  );
                }}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing[3] },
  label: {
    fontSize: typography.size.sm,
    fontWeight: '600',
    color: colors.gray[700],
    marginBottom: 6,
  },
  req: { color: colors.danger },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  triggerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  triggerText: { fontSize: typography.size.base, color: colors.gray[900], flex: 1 },
  placeholder: { color: colors.gray[400] },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '80%',
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.gray[900] },
  closeBtn: { padding: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: colors.gray[50],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.gray[200],
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.gray[900] },
  addTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft || '#EEF2FF',
  },
  addTriggerText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  addCard: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.gray[50],
    borderWidth: 1,
    borderColor: colors.gray[200],
    gap: 8,
  },
  addTitle: { fontSize: 13, fontWeight: '700', color: colors.gray[800] },
  addInput: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    color: colors.gray[900],
  },
  addError: { fontSize: 12, color: colors.danger, fontWeight: '500' },
  addActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  cancelAddBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.sm },
  cancelAddText: { fontSize: 13, fontWeight: '600', color: colors.gray[600] },
  saveAddBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radius.sm,
    backgroundColor: colors.primary,
  },
  saveAddText: { fontSize: 13, fontWeight: '700', color: colors.white },
  loadingWrap: { paddingVertical: 32, alignItems: 'center' },
  list: { marginTop: 8, paddingHorizontal: 16 },
  emptyText: { textAlign: 'center', color: colors.gray[500], paddingVertical: 24, fontSize: 13 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
  },
  optionRowSelected: { backgroundColor: colors.primarySoft || '#EEF2FF' },
  optionText: { fontSize: 15, color: colors.gray[800], fontWeight: '500' },
  optionTextSelected: { color: colors.primary, fontWeight: '700' },
});
