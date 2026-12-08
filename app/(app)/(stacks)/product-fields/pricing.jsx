// app/(app)/(stacks)/product-fields/pricing.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Plus, Edit, Trash2, Lock, DollarSign } from 'lucide-react-native';
import api from '../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import EmptyState from '../../../../components/ui/EmptyState';

export default function PricingFieldsScreen() {
  const router = useRouter();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/product-field-config/pricing');
      setFields(res.data.data.fields || []);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const deleteField = (field) => {
    if (field.isSystem) {
      Alert.alert('Cannot delete', 'This is a system field and cannot be removed.');
      return;
    }
    Alert.alert(
      'Delete field?',
      `Existing values for "${field.label}" will be archived.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const updated = fields.filter((f) => f.key !== field.key);
              await api.put('/product-field-config/pricing', { fields: updated });
              await load();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const renderField = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: colors.successSoft }]}>
          {item.isSystem ? (
            <Lock size={18} color={colors.gray[500]} />
          ) : (
            <DollarSign size={18} color={colors.success} />
          )}
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={styles.label}>{item.label}</Text>
            {item.isSystem && (
              <View style={styles.systemBadge}>
                <Text style={styles.systemBadgeText}>System</Text>
              </View>
            )}
          </View>
          <Text style={styles.meta}>
            {item.type} · {item.key}
            {item.required ? ' · required' : ''}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() =>
            router.push({
              pathname: '/product-fields/[entity]/edit',
              params: { entity: 'pricing', key: item.key },
            })
          }
        >
          <Edit size={18} color={colors.primary} />
        </TouchableOpacity>
        {!item.isSystem && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => deleteField(item)}
            disabled={saving}
          >
            <Trash2 size={18} color={colors.error} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader
          title="Pricing Fields"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: '/product-fields/[entity]/edit',
                  params: { entity: 'pricing' },
                })
              }
              style={styles.addBtn}
            >
              <Plus size={20} color={colors.white} />
            </TouchableOpacity>
          }
        />
      }
    >
      <FlatList
        data={fields}
        keyExtractor={(f) => f.key}
        renderItem={renderField}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <EmptyState
              icon={<DollarSign size={40} color={colors.gray[400]} />}
              title="No pricing fields yet"
              description="Add a price type like Wholesale or Distributor"
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  addBtn: {
    width: 40, height: 40, borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  list: { padding: spacing[4] },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  iconWrap: {
    width: 40, height: 40, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], flexWrap: 'wrap' },
  label: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  systemBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.gray[100],
  },
  systemBadgeText: {
    fontSize: typography.size.xs,
    color: colors.gray[600],
    fontWeight: typography.weight.medium,
  },
  meta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  actionBtn: { padding: spacing[2] },
});