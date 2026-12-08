// // app/(app)/(stacks)/product-fields/product.jsx
// import React, { useState, useEffect } from "react";
// import {
//   View,
//   Text,
//   FlatList,
//   TouchableOpacity,
//   ActivityIndicator,
//   Alert,
//   StyleSheet,
// } from "react-native";
// import { useRouter } from "expo-router";
// import { Plus, Edit, Trash2 } from "lucide-react-native";
// import CustomHeader from "../../../../components/ui/CustomHeader";
// import ProductFieldConfigService from "../../../../services/productFieldConfigService";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
// } from "../../../../constants/theme";

// export default function ProductFieldsScreen() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [fields, setFields] = useState([]);

//   const load = async () => {
//     setLoading(true);
//     try {
//       const config = await ProductFieldConfigService.getProductConfig();
//       setFields(config.fields || []);
//     } catch (err) {
//       Alert.alert("Error", err.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     load();
//   }, []);

//   const handleDelete = (field) => {
//     if (field.isSystem) {
//       Alert.alert(
//         "Cannot delete",
//         "This is a system field and cannot be removed.",
//       );
//       return;
//     }
//     Alert.alert(
//       "Delete field?",
//       `Existing values for "${field.label}" will be archived, not deleted. You can recover them later.`,
//       [
//         { text: "Cancel", style: "cancel" },
//         {
//           text: "Delete",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               const newFields = fields.filter((f) => f.key !== field.key);
//               await ProductFieldConfigService.updateProductConfig(newFields);
//               await load();
//             } catch (err) {
//               Alert.alert("Error", err.message);
//             }
//           },
//         },
//       ],
//     );
//   };

//   if (loading) {
//     return (
//       <View style={styles.container}>
//         <CustomHeader title="Product Fields" showBack />
//         <View style={styles.centered}>
//           <ActivityIndicator size="large" color={Colors.primary} />
//         </View>
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <CustomHeader title="Product Fields" showBack />
//       <FlatList
//         data={fields}
//         keyExtractor={(f) => f.key}
//         contentContainerStyle={styles.list}
//         ListHeaderComponent={
//           <TouchableOpacity
//             style={styles.addButton}
//             onPress={() => router.push("/product-fields/product-edit")}
//           >
//             <Plus size={20} color={Colors.white} />
//             <Text style={styles.addButtonText}>Add field</Text>
//           </TouchableOpacity>
//         }
//         renderItem={({ item }) => (
//           <View style={styles.row}>
//             <View style={{ flex: 1 }}>
//               <View style={styles.rowHeader}>
//                 <Text style={styles.label}>{item.label}</Text>
//                 {item.isSystem && (
//                   <Text style={styles.systemBadge}>System</Text>
//                 )}
//               </View>
//               <Text style={styles.meta}>
//                 {item.type} · {item.key}
//                 {item.required ? " · required" : ""}
//               </Text>
//             </View>
//             <TouchableOpacity
//               style={styles.iconButton}
//               onPress={() =>
//                 router.push({
//                   pathname: "/product-fields/product-edit",
//                   params: { key: item.key },
//                 })
//               }
//             >
//               <Edit size={18} color={Colors.primary} />
//             </TouchableOpacity>
//             {!item.isSystem && (
//               <TouchableOpacity
//                 style={styles.iconButton}
//                 onPress={() => handleDelete(item)}
//               >
//                 <Trash2 size={18} color={Colors.error} />
//               </TouchableOpacity>
//             )}
//           </View>
//         )}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   centered: { flex: 1, justifyContent: "center", alignItems: "center" },
//   list: { padding: Spacing.md },
//   addButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: Colors.primary,
//     padding: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     marginBottom: Spacing.md,
//     gap: Spacing.sm,
//   },
//   addButtonText: {
//     color: Colors.white,
//     fontWeight: "600",
//     fontSize: Typography.md,
//   },
//   row: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.sm,
//   },
//   rowHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
//   label: { fontSize: Typography.md, fontWeight: "600", color: Colors.gray900 },
//   systemBadge: {
//     backgroundColor: Colors.primary + "20",
//     color: Colors.primary,
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 1,
//     borderRadius: BorderRadius.sm,
//     fontSize: Typography.xs,
//     fontWeight: "600",
//   },
//   meta: { fontSize: Typography.xs, color: Colors.gray500, marginTop: 2 },
//   iconButton: { padding: Spacing.sm },
// });























// app/(app)/(stacks)/product-fields/product.jsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Plus, Edit, Trash2, Lock, Package, Save } from 'lucide-react-native';
import api from '../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';
import EmptyState from '../../../../components/ui/EmptyState';

export default function ProductFieldsScreen() {
  const router = useRouter();
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/product-field-config/product');
      setFields(res.data.data.fields || []);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const deleteField = (field) => {
    if (field.isSystem) {
      Alert.alert('Cannot delete', 'This is a system field and cannot be removed.');
      return;
    }
    Alert.alert(
      'Delete field?',
      `Existing values for "${field.label}" will be archived (recoverable), not deleted.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const updated = fields.filter((f) => f.key !== field.key);
              await api.put('/product-field-config/product', { fields: updated });
              await load();
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete');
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
        <View style={styles.iconWrap}>
          {item.isSystem ? (
            <Lock size={18} color={colors.gray[500]} />
          ) : (
            <Package size={18} color={colors.primary} />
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
            {!item.visible && (
              <View style={styles.hiddenBadge}>
                <Text style={styles.hiddenBadgeText}>Hidden</Text>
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
              params: { entity: 'product', key: item.key },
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
          title="Product Fields"
          showBack
          rightAction={
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: '/product-fields/[entity]/edit',
                  params: { entity: 'product' },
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
              icon={<Package size={40} color={colors.gray[400]} />}
              title="No custom fields yet"
              description="Add your first custom field to start"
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
    backgroundColor: colors.gray[50],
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
  hiddenBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
    backgroundColor: colors.warningSoft,
  },
  hiddenBadgeText: {
    fontSize: typography.size.xs,
    color: colors.warning,
    fontWeight: typography.weight.medium,
  },
  meta: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  actionBtn: { padding: spacing[2] },
});