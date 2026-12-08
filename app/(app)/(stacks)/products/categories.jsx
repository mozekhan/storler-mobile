// app/(app)/(stacks)/products/categories.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Tag, ChevronRight } from 'lucide-react-native';
import api from '../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import EmptyState from '../../../../components/ui/EmptyState';

export default function CategoriesScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/products/categories');
        setCategories(res.data.data || []);
      } catch {} finally {
        setLoading(false);
      }
    })();
  }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/products?category=${encodeURIComponent(item.category)}`)}
      activeOpacity={0.7}
    >
      <View style={styles.row}>
        <View style={styles.iconWrap}>
          <Tag size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.category}</Text>
          <Text style={styles.subtext}>
            {item.subCategories?.length || 0} sub-categories
          </Text>
        </View>
        <ChevronRight size={18} color={colors.gray[400]} />
      </View>
    </TouchableOpacity>
  );

  return (
    <Screen scroll={false} padded={false} header={<ScreenHeader title="Categories" showBack />}>
      <FlatList
        data={categories}
        keyExtractor={(c) => c.category || String(c)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <EmptyState
              icon={<Tag size={40} color={colors.gray[400]} />}
              title="No categories yet"
              description="Categories are created automatically when you add products"
            />
          )
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing[4] },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconWrap: {
    width: 44, height: 44, borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  name: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  subtext: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
});