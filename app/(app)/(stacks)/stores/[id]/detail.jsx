// import React, { useEffect, useState } from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   ActivityIndicator,
//   Alert,
//   TouchableOpacity,
//   TextInput,
//   StyleSheet,
// } from "react-native";
// import { useLocalSearchParams, useRouter } from "expo-router";
// import {
//   ArrowLeft,
//   Edit,
//   Trash2,
//   MapPin,
//   Phone,
//   Mail,
//   Store,
//   DollarSign,
//   Users,
//   Package,
//   ShoppingBag,
// } from "lucide-react-native";
// import StoreService from "../../../../../services/storeService";
// import AdminService from "../../../../../services/adminService";
// import { formatCurrency, formatDate } from "../../../../../utils/formatters";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../../../constants/theme";

// export default function StoreDetail() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams();
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [store, setStore] = useState(null);
//   const [stats, setStats] = useState(null);
//   const [isEditing, setIsEditing] = useState(false);
//   const [formData, setFormData] = useState({
//     name: "",
//     code: "",
//     address: { street: "", city: "", state: "", country: "", zipCode: "" },
//     phone: "",
//     email: "",
//     taxRate: "0",
//     currency: "USD",
//     isActive: true,
//   });

//   useEffect(() => {
//     fetchStore();
//   }, [id]);

//   const fetchStore = async () => {
//     try {
//       const [storeData, statsData] = await Promise.all([
//         StoreService.getStore(id),
//         AdminService.getStoreStats(id),
//       ]);
//       setStore(storeData);
//       setStats(statsData);
//       setFormData({
//         name: storeData.name,
//         code: storeData.code,
//         address: storeData.address || {
//           street: "",
//           city: "",
//           state: "",
//           country: "",
//           zipCode: "",
//         },
//         phone: storeData.phone || "",
//         email: storeData.email || "",
//         taxRate: String(storeData.taxRate || 0),
//         currency: storeData.currency || "USD",
//         isActive: storeData.isActive !== false,
//       });
//     } catch (error) {
//       Alert.alert("Error", "Failed to load store details");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSave = async () => {
//     if (!formData.name || !formData.code) {
//       Alert.alert("Error", "Please fill in all required fields");
//       return;
//     }

//     setSaving(true);
//     try {
//       await StoreService.updateStore(id, formData);
//       Alert.alert("Success", "Store updated successfully");
//       setIsEditing(false);
//       fetchStore();
//     } catch (error) {
//       Alert.alert(
//         "Error",
//         error.response?.data?.message || "Failed to update store",
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = () => {
//     Alert.alert(
//       "Delete Store",
//       "Are you sure you want to delete this store? This action cannot be undone.",
//       [
//         { text: "Cancel", style: "cancel" },
//         {
//           text: "Delete",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               await StoreService.deleteStore(id);
//               Alert.alert("Success", "Store deleted");
//               router.back();
//             } catch (error) {
//               Alert.alert("Error", "Failed to delete store");
//             }
//           },
//         },
//       ],
//     );
//   };

//   const StatCard = ({ title, value, icon: Icon, color }) => (
//     <View style={[styles.statCard, { borderLeftColor: color }]}>
//       <View style={styles.statCardContent}>
//         <View>
//           <Text style={styles.statCardTitle}>{title}</Text>
//           <Text style={styles.statCardValue}>
//             {typeof value === "number" && value > 999
//               ? `${(value / 1000).toFixed(1)}K`
//               : value}
//           </Text>
//         </View>
//         <View style={[styles.statCardIcon, { backgroundColor: color + "15" }]}>
//           <Icon size={20} color={color} />
//         </View>
//       </View>
//     </View>
//   );

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   if (!store) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorText}>Store not found</Text>
//       </View>
//     );
//   }

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <View style={styles.headerCard}>
//         <View style={styles.headerRow}>
//           <View style={styles.headerLeft}>
//             <View style={styles.iconContainer}>
//               <Store size={24} color={Colors.primary} />
//             </View>
//             <View style={styles.headerInfo}>
//               <Text style={styles.storeName}>{store.name}</Text>
//               <Text style={styles.storeCode}>Code: {store.code}</Text>
//             </View>
//           </View>
//           <View style={styles.headerActions}>
//             <TouchableOpacity
//               style={styles.actionButton}
//               onPress={() => setIsEditing(!isEditing)}
//             >
//               <Edit
//                 size={20}
//                 color={isEditing ? Colors.primary : Colors.gray500}
//               />
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={styles.actionButton}
//               onPress={handleDelete}
//             >
//               <Trash2 size={20} color={Colors.error} />
//             </TouchableOpacity>
//           </View>
//         </View>
//         <View style={styles.statusContainer}>
//           <View
//             style={[
//               styles.statusBadge,
//               store.isActive !== false
//                 ? styles.statusActive
//                 : styles.statusInactive,
//             ]}
//           >
//             <Text
//               style={[
//                 styles.statusText,
//                 store.isActive !== false
//                   ? styles.statusActiveText
//                   : styles.statusInactiveText,
//               ]}
//             >
//               {store.isActive !== false ? "Active" : "Inactive"}
//             </Text>
//           </View>
//           <Text style={styles.currencyText}>Currency: {store.currency}</Text>
//         </View>
//       </View>

//       {/* Stats */}
//       {stats && (
//         <View style={styles.statsContainer}>
//           <StatCard
//             title="Users"
//             value={stats.users}
//             icon={Users}
//             color={Colors.primary}
//           />
//           <StatCard
//             title="Products"
//             value={stats.products}
//             icon={Package}
//             color={Colors.success}
//           />
//           <StatCard
//             title="Transactions"
//             value={stats.transactions?.total || 0}
//             icon={ShoppingBag}
//             color={Colors.warning}
//           />
//           <StatCard
//             title="Revenue"
//             value={stats.revenue?.total || 0}
//             icon={DollarSign}
//             color={Colors.primary}
//           />
//         </View>
//       )}

//       {isEditing ? (
//         <View style={styles.editCard}>
//           <Text style={styles.sectionTitle}>Edit Store</Text>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Store Name *</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.name}
//               onChangeText={(text) => setFormData({ ...formData, name: text })}
//               placeholderTextColor={Colors.gray400}
//             />
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Store Code *</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.code}
//               onChangeText={(text) =>
//                 setFormData({ ...formData, code: text.toUpperCase() })
//               }
//               placeholderTextColor={Colors.gray400}
//             />
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Phone</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.phone}
//               onChangeText={(text) => setFormData({ ...formData, phone: text })}
//               placeholderTextColor={Colors.gray400}
//             />
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Email</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.email}
//               onChangeText={(text) =>
//                 setFormData({ ...formData, email: text.toLowerCase() })
//               }
//               autoCapitalize="none"
//               placeholderTextColor={Colors.gray400}
//             />
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Address</Text>
//             <TextInput
//               style={[styles.formInput, styles.formInputMargin]}
//               placeholder="Street"
//               value={formData.address.street}
//               onChangeText={(text) =>
//                 setFormData({
//                   ...formData,
//                   address: { ...formData.address, street: text },
//                 })
//               }
//               placeholderTextColor={Colors.gray400}
//             />
//             <View style={styles.formRow}>
//               <View style={[styles.formField, styles.halfField]}>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="City"
//                   value={formData.address.city}
//                   onChangeText={(text) =>
//                     setFormData({
//                       ...formData,
//                       address: { ...formData.address, city: text },
//                     })
//                   }
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>
//               <View style={[styles.formField, styles.halfField]}>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="State"
//                   value={formData.address.state}
//                   onChangeText={(text) =>
//                     setFormData({
//                       ...formData,
//                       address: { ...formData.address, state: text },
//                     })
//                   }
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>
//             </View>
//             <View style={styles.formRow}>
//               <View style={[styles.formField, styles.halfField]}>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="Country"
//                   value={formData.address.country}
//                   onChangeText={(text) =>
//                     setFormData({
//                       ...formData,
//                       address: { ...formData.address, country: text },
//                     })
//                   }
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>
//               <View style={[styles.formField, styles.halfField]}>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="Zip Code"
//                   value={formData.address.zipCode}
//                   onChangeText={(text) =>
//                     setFormData({
//                       ...formData,
//                       address: { ...formData.address, zipCode: text },
//                     })
//                   }
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>
//             </View>
//           </View>
//           <View style={styles.formRow}>
//             <View style={[styles.formField, styles.halfField]}>
//               <Text style={styles.formLabel}>Tax Rate %</Text>
//               <TextInput
//                 style={styles.formInput}
//                 value={formData.taxRate}
//                 onChangeText={(text) =>
//                   setFormData({ ...formData, taxRate: text })
//                 }
//                 keyboardType="decimal-pad"
//                 placeholderTextColor={Colors.gray400}
//               />
//             </View>
//             <View style={[styles.formField, styles.halfField]}>
//               <Text style={styles.formLabel}>Currency</Text>
//               <TextInput
//                 style={styles.formInput}
//                 value={formData.currency}
//                 onChangeText={(text) =>
//                   setFormData({ ...formData, currency: text.toUpperCase() })
//                 }
//                 placeholderTextColor={Colors.gray400}
//               />
//             </View>
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Status</Text>
//             <View style={styles.statusPicker}>
//               <TouchableOpacity
//                 style={[
//                   styles.statusOption,
//                   formData.isActive && styles.statusOptionActive,
//                 ]}
//                 onPress={() => setFormData({ ...formData, isActive: true })}
//               >
//                 <Text
//                   style={[
//                     styles.statusOptionText,
//                     formData.isActive && styles.statusOptionTextActive,
//                   ]}
//                 >
//                   Active
//                 </Text>
//               </TouchableOpacity>
//               <TouchableOpacity
//                 style={[
//                   styles.statusOption,
//                   !formData.isActive && styles.statusOptionActive,
//                 ]}
//                 onPress={() => setFormData({ ...formData, isActive: false })}
//               >
//                 <Text
//                   style={[
//                     styles.statusOptionText,
//                     !formData.isActive && styles.statusOptionTextActive,
//                   ]}
//                 >
//                   Inactive
//                 </Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//           <View style={styles.buttonRow}>
//             <TouchableOpacity
//               style={[styles.button, styles.cancelButton]}
//               onPress={() => {
//                 setIsEditing(false);
//                 fetchStore();
//               }}
//             >
//               <Text style={styles.cancelButtonText}>Cancel</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={[
//                 styles.button,
//                 styles.submitButton,
//                 saving && styles.buttonDisabled,
//               ]}
//               onPress={handleSave}
//               disabled={saving}
//             >
//               <Text style={styles.submitButtonText}>
//                 {saving ? "Saving..." : "Save"}
//               </Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       ) : (
//         <>
//           <View style={styles.detailsCard}>
//             <Text style={styles.sectionTitle}>Store Details</Text>
//             {store.address && (store.address.street || store.address.city) && (
//               <View style={styles.detailRow}>
//                 <MapPin size={16} color={Colors.gray500} />
//                 <Text style={styles.detailValue}>
//                   {[
//                     store.address.street,
//                     store.address.city,
//                     store.address.state,
//                     store.address.country,
//                   ]
//                     .filter(Boolean)
//                     .join(", ")}
//                 </Text>
//               </View>
//             )}
//             {store.phone && (
//               <View style={styles.detailRow}>
//                 <Phone size={16} color={Colors.gray500} />
//                 <Text style={styles.detailValue}>{store.phone}</Text>
//               </View>
//             )}
//             {store.email && (
//               <View style={styles.detailRow}>
//                 <Mail size={16} color={Colors.gray500} />
//                 <Text style={styles.detailValue}>{store.email}</Text>
//               </View>
//             )}
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Tax Rate</Text>
//               <Text style={styles.detailValue}>{store.taxRate || 0}%</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Currency</Text>
//               <Text style={styles.detailValue}>{store.currency}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Created</Text>
//               <Text style={styles.detailValue}>
//                 {formatDate(store.createdAt)}
//               </Text>
//             </View>
//           </View>

//           {stats && (
//             <View style={styles.revenueCard}>
//               <Text style={styles.sectionTitle}>Revenue Overview</Text>
//               <View style={styles.revenueGrid}>
//                 <View style={styles.revenueItem}>
//                   <Text style={styles.revenueLabel}>Today</Text>
//                   <Text style={[styles.revenueValue, styles.primaryValue]}>
//                     {formatCurrency(stats.revenue?.today || 0)}
//                   </Text>
//                 </View>
//                 <View style={styles.revenueItem}>
//                   <Text style={styles.revenueLabel}>This Month</Text>
//                   <Text style={[styles.revenueValue, styles.successValue]}>
//                     {formatCurrency(stats.revenue?.thisMonth || 0)}
//                   </Text>
//                 </View>
//                 <View style={styles.revenueItem}>
//                   <Text style={styles.revenueLabel}>Total</Text>
//                   <Text style={[styles.revenueValue, styles.primaryValue]}>
//                     {formatCurrency(stats.revenue?.total || 0)}
//                   </Text>
//                 </View>
//               </View>
//             </View>
//           )}
//         </>
//       )}

//       <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
//         <ArrowLeft size={20} color={Colors.gray700} />
//         <Text style={styles.backButtonText}>Back</Text>
//       </TouchableOpacity>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   content: { padding: Spacing.md },
//   loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
//   errorContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
//   errorText: { color: Colors.gray500 },
//   headerCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   headerRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//   },
//   headerLeft: { flexDirection: "row", alignItems: "center" },
//   iconContainer: {
//     width: 48,
//     height: 48,
//     backgroundColor: Colors.primary + "10",
//     borderRadius: BorderRadius.full,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   headerInfo: { marginLeft: Spacing.md },
//   storeName: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   storeCode: { fontSize: Typography.sm, color: Colors.gray500 },
//   headerActions: { flexDirection: "row" },
//   actionButton: { padding: Spacing.sm },
//   statusContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginTop: Spacing.sm,
//     paddingTop: Spacing.sm,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray100,
//   },
//   statusBadge: {
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.xs,
//     borderRadius: BorderRadius.sm,
//   },
//   statusText: { fontSize: Typography.xs, fontWeight: "500" },
//   statusActive: { backgroundColor: Colors.success + "20" },
//   statusActiveText: { color: Colors.success },
//   statusInactive: { backgroundColor: Colors.error + "20" },
//   statusInactiveText: { color: Colors.error },
//   currencyText: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//     marginLeft: Spacing.md,
//   },
//   statsContainer: {
//     flexDirection: "row",
//     flexWrap: "wrap",
//     marginBottom: Spacing.md,
//   },
//   statCard: {
//     width: "48%",
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.sm,
//     borderLeftWidth: 4,
//     ...Shadows.sm,
//   },
//   statCardContent: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//   },
//   statCardTitle: { fontSize: Typography.xs, color: Colors.gray500 },
//   statCardValue: {
//     fontSize: Typography.xl,
//     fontWeight: "bold",
//     color: Colors.gray900,
//     marginTop: Spacing.xs,
//   },
//   statCardIcon: { padding: Spacing.sm, borderRadius: BorderRadius.full },
//   detailsCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   sectionTitle: {
//     fontSize: Typography.lg,
//     fontWeight: "600",
//     color: Colors.gray900,
//     marginBottom: Spacing.md,
//   },
//   detailRow: {
//     flexDirection: "row",
//     alignItems: "center",
//     paddingVertical: Spacing.sm,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//   },
//   detailLabel: { fontSize: Typography.sm, color: Colors.gray600, width: "40%" },
//   detailValue: {
//     fontSize: Typography.sm,
//     fontWeight: "500",
//     color: Colors.gray900,
//     flex: 1,
//     marginLeft: Spacing.sm,
//   },
//   revenueCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   revenueGrid: { flexDirection: "row" },
//   revenueItem: { flex: 1, alignItems: "center" },
//   revenueLabel: { fontSize: Typography.xs, color: Colors.gray500 },
//   revenueValue: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     marginTop: Spacing.xs,
//   },
//   primaryValue: { color: Colors.primary },
//   successValue: { color: Colors.success },
//   editCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   formField: { marginBottom: Spacing.md },
//   formLabel: {
//     fontSize: Typography.sm,
//     fontWeight: "500",
//     color: Colors.gray700,
//     marginBottom: Spacing.xs,
//   },
//   formInput: {
//     borderWidth: 1,
//     borderColor: Colors.gray300,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     fontSize: Typography.md,
//   },
//   formInputMargin: { marginBottom: Spacing.sm },
//   formRow: { flexDirection: "row", gap: Spacing.sm },
//   halfField: { flex: 1 },
//   statusPicker: { flexDirection: "row", gap: Spacing.sm },
//   statusOption: {
//     flex: 1,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.sm,
//     backgroundColor: Colors.gray100,
//     alignItems: "center",
//   },
//   statusOptionActive: { backgroundColor: Colors.primary },
//   statusOptionText: { fontSize: Typography.sm, color: Colors.gray700 },
//   statusOptionTextActive: { color: Colors.white },
//   buttonRow: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md },
//   button: {
//     flex: 1,
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   cancelButton: { backgroundColor: Colors.gray200 },
//   cancelButtonText: { fontWeight: "600", color: Colors.gray700 },
//   submitButton: { backgroundColor: Colors.primary },
//   submitButtonText: { fontWeight: "600", color: Colors.white },
//   buttonDisabled: { opacity: 0.7 },
//   backButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     paddingVertical: Spacing.md,
//     backgroundColor: Colors.gray200,
//     borderRadius: BorderRadius.lg,
//     marginTop: Spacing.sm,
//   },
//   backButtonText: {
//     color: Colors.gray700,
//     fontWeight: "600",
//     marginLeft: Spacing.sm,
//   },
// });






















// app/(app)/(stacks)/stores/[id].jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Store, Edit, MapPin, Phone, Mail, DollarSign, Users, Package,
  ShoppingBag, AlertTriangle, CheckCircle, XCircle, Clock,
} from 'lucide-react-native';
import { useAuth } from '../../../../../hooks/useAuth';
import { useCurrency } from '../../../../../hooks/useCurrency';
import { formatDate } from '../../../../../utils/formatDate';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Card from '../../../../../components/ui/Card';
import Button from '../../../../../components/ui/Button';

export default function StoreDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { format } = useCurrency();
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/stores/${id}`);
        setStore(res.data.data);
      } catch {
        Alert.alert('Error', 'Failed to load store');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Store" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }
  if (!store) {
    return (
      <Screen header={<ScreenHeader title="Store" showBack />}>
        <View style={styles.center}><Text>Store not found</Text></View>
      </Screen>
    );
  }

  const isActive = store.isActive !== false;
  const stats = store.stats || {};
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  return (
    <Screen
      header={
        <ScreenHeader
          title="Store"
          showBack
          rightAction={
            canEdit && (
              <TouchableOpacity
                onPress={() => router.push(`/stores/${id}/edit`)}
                style={styles.headerBtn}
              >
                <Edit size={20} color={colors.primary} />
              </TouchableOpacity>
            )
          }
        />
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.heroIcon}>
              <Store size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{store.name}</Text>
              <Text style={styles.code}>Code: {store.code}</Text>
            </View>
            <View style={[
              styles.statusBadge,
              { backgroundColor: isActive ? colors.successSoft : colors.gray[100] },
            ]}>
              {isActive ? (
                <CheckCircle size={14} color={colors.success} />
              ) : (
                <XCircle size={14} color={colors.gray[500]} />
              )}
              <Text style={[
                styles.statusText,
                { color: isActive ? colors.success : colors.gray[600] },
              ]}>
                {isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Contact */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          {store.address && (store.address.street || store.address.city) && (
            <DetailRow
              icon={MapPin}
              label="Address"
              value={[
                store.address.street,
                store.address.city,
                store.address.state,
                store.address.country,
              ].filter(Boolean).join(', ')}
            />
          )}
          {store.phone && <DetailRow icon={Phone} label="Phone" value={store.phone} />}
          {store.email && <DetailRow icon={Mail} label="Email" value={store.email} />}
        </Card>

        {/* Stats */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Statistics</Text>
          <View style={styles.statsGrid}>
            <StatCell icon={Users} label="Staff" value={stats.users || 0} />
            <StatCell icon={Package} label="Products" value={stats.products || 0} />
            <StatCell
              icon={ShoppingBag}
              label="Transactions"
              value={stats.transactions?.total || 0}
            />
            <StatCell
              icon={CheckCircle}
              label="Completed"
              value={stats.transactions?.completed || 0}
              color={colors.success}
            />
            <StatCell
              icon={Clock}
              label="Pending"
              value={stats.transactions?.pending || 0}
              color={colors.warning}
            />
            <StatCell
              icon={AlertTriangle}
              label="Low stock"
              value={stats.inventory?.lowStockCount || 0}
              color={colors.warning}
            />
          </View>
        </Card>

        {/* Revenue */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Revenue</Text>
          <DetailRow
            icon={DollarSign}
            label="Today"
            value={format(stats.revenue?.today || 0)}
            bold
          />
          <DetailRow
            icon={DollarSign}
            label="This month"
            value={format(stats.revenue?.thisMonth || 0)}
            bold
          />
          {stats.revenue?.total !== undefined && (
            <DetailRow
              icon={DollarSign}
              label="All time"
              value={format(stats.revenue.total)}
              bold
            />
          )}
        </Card>

        {/* Settings */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <DetailRow
            icon={DollarSign}
            label="Currency"
            value={store.currency || 'NGN'}
          />
          <DetailRow
            icon={DollarSign}
            label="Tax rate"
            value={`${store.taxRate || 0}%`}
          />
          <DetailRow
            icon={Clock}
            label="Created"
            value={formatDate(store.createdAt)}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

function DetailRow({ icon: Icon, label, value, bold }) {
  return (
    <View style={styles.detailRow}>
      <Icon size={16} color={colors.gray[500]} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, bold && { color: colors.primary }]}>
        {value}
      </Text>
    </View>
  );
}

function StatCell({ icon: Icon, label, value, color }) {
  return (
    <View style={styles.statCell}>
      <Icon size={16} color={color || colors.gray[500]} />
      <Text style={[styles.statCellValue, color && { color }]}>{value}</Text>
      <Text style={styles.statCellLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { padding: 8 },
  heroCard: { marginBottom: spacing[3] },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  heroIcon: {
    width: 64, height: 64, borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  name: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  code: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  statusText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  section: { marginBottom: spacing[3] },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    width: 100,
  },
  detailValue: {
    fontSize: typography.size.sm,
    color: colors.gray[900],
    fontWeight: typography.weight.medium,
    flex: 1,
    textAlign: 'right',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  statCell: {
    width: '31%',
    backgroundColor: colors.gray[50],
    borderRadius: radius.md,
    padding: spacing[3],
    alignItems: 'center',
  },
  statCellValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: spacing[1],
  },
  statCellLabel: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
    textAlign: 'center',
  },
});