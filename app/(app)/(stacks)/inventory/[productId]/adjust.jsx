// // app/(stacks)/inventory/adjust.jsx
// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   Alert,
//   ActivityIndicator,
//   StyleSheet,
//   ScrollView,
//   Modal,
// } from 'react-native';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { Package, Minus, Plus, ArrowLeft, Store, CheckCircle, X } from 'lucide-react-native';
// import InventoryService from '../../../../../services/inventoryService';
// import ProductService from '../../../../../services/productService';
// import StoreService from '../../../../../services/storeService';
// import AuthService from '../../../../../services/authService';
// import { Colors, Spacing, Typography, BorderRadius, Shadows } from '../../../../../constants/theme';

// export default function InventoryAdjust() {
//   const { productId } = useLocalSearchParams();
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [user, setUser] = useState(null);
//   const [product, setProduct] = useState(null);
//   const [inventory, setInventory] = useState(null);
//   const [stores, setStores] = useState([]);
//   const [selectedStoreId, setSelectedStoreId] = useState(null);
//   const [showStoreModal, setShowStoreModal] = useState(false);
//   const [adjustmentQuantity, setAdjustmentQuantity] = useState(0);
//   const [adjustmentReason, setAdjustmentReason] = useState('');

//   const isSuperAdmin = user?.role === 'SUPER_ADMIN';

//   useEffect(() => {
//     loadUserAndStores();
//   }, []);

//   useEffect(() => {
//     if (user && (selectedStoreId || !isSuperAdmin)) {
//       fetchData();
//     }
//   }, [productId, selectedStoreId]);

//   const loadUserAndStores = async () => {
//     try {
//       const currentUser = await AuthService.getCurrentUser();
//       setUser(currentUser);

//       if (currentUser.role === 'SUPER_ADMIN') {
//         const storesData = await StoreService.getStoreOptions();
//         setStores(storesData);
        
//         // Auto-select first store or use currentStoreId
//         const currentStoreId = currentUser.currentStoreId?._id || currentUser.currentStoreId;
//         if (currentStoreId) {
//           setSelectedStoreId(currentStoreId);
//         } else if (storesData.length === 1) {
//           setSelectedStoreId(storesData[0].value);
//         }
//       } else {
//         // Regular user - use their assigned store
//         const storeId = currentUser.storeId?._id || currentUser.storeId;
//         setSelectedStoreId(storeId);
//         setLoading(false);
//       }
//     } catch (error) {
//       console.error('Failed to load user/stores:', error);
//       Alert.alert('Error', 'Failed to load user data');
//       setLoading(false);
//     }
//   };

//   const fetchData = async () => {
//     try {
//       const [prod, inv] = await Promise.all([
//         ProductService.getProduct(productId),
//         InventoryService.getInventoryByProduct(productId, isSuperAdmin ? selectedStoreId : null),
//       ]);
//       setProduct(prod);
//       setInventory(inv);
//     } catch (error) {
//       Alert.alert('Error', error.message || 'Failed to load product data');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleAdjust = async () => {
//     if (adjustmentQuantity === 0) {
//       Alert.alert('Error', 'Please enter a quantity');
//       return;
//     }
//     if (!adjustmentReason.trim()) {
//       Alert.alert('Error', 'Please enter a reason');
//       return;
//     }
//     if (isSuperAdmin && !selectedStoreId) {
//       Alert.alert('Error', 'Please select a store');
//       return;
//     }

//     setSaving(true);
//     try {
//       const result = await InventoryService.adjustStock(
//         productId,
//         adjustmentQuantity,
//         adjustmentReason.trim(),
//         isSuperAdmin ? selectedStoreId : null
//       );

//       Alert.alert(
//         'Success',
//         `Stock adjusted from ${result.previousQuantity} to ${result.newQuantity}`,
//         [{ text: 'OK', onPress: () => router.back() }]
//       );
//     } catch (error) {
//       Alert.alert('Error', error.response?.data?.message || error.message || 'Failed to adjust stock');
//     } finally {
//       setSaving(false);
//     }
//   };

//   const getStoreName = (storeId) => {
//     const store = stores.find((s) => s.value === storeId);
//     return store ? store.label : 'Select a store';
//   };

//   const renderStoreModal = () => (
//     <Modal
//       visible={showStoreModal}
//       transparent={true}
//       animationType="slide"
//       onRequestClose={() => setShowStoreModal(false)}
//     >
//       <View style={styles.modalOverlay}>
//         <View style={styles.modalContent}>
//           <View style={styles.modalHeader}>
//             <Text style={styles.modalTitle}>Select Store</Text>
//             <TouchableOpacity onPress={() => setShowStoreModal(false)}>
//               <X size={24} color={Colors.gray500} />
//             </TouchableOpacity>
//           </View>

//           <FlatList
//             data={stores}
//             keyExtractor={(item) => item.value}
//             renderItem={({ item }) => (
//               <TouchableOpacity
//                 style={[
//                   styles.storeItem,
//                   selectedStoreId === item.value && styles.storeItemSelected,
//                 ]}
//                 onPress={() => {
//                   setSelectedStoreId(item.value);
//                   setShowStoreModal(false);
//                 }}
//               >
//                 <Store size={20} color={selectedStoreId === item.value ? Colors.white : Colors.gray500} />
//                 <Text
//                   style={[
//                     styles.storeItemText,
//                     selectedStoreId === item.value && styles.storeItemTextSelected,
//                   ]}
//                 >
//                   {item.label}
//                 </Text>
//                 {selectedStoreId === item.value && (
//                   <CheckCircle size={16} color={Colors.white} />
//                 )}
//               </TouchableOpacity>
//             )}
//             ListEmptyComponent={() => (
//               <Text style={styles.emptyText}>No stores available</Text>
//             )}
//           />
//         </View>
//       </View>
//     </Modal>
//   );

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   if (!product || !inventory) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorText}>Product not found</Text>
//         <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
//           <Text style={styles.backButtonText}>Go Back</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <View style={styles.productCard}>
//         <View style={styles.productHeader}>
//           <Package size={24} color={Colors.primary} />
//           <Text style={styles.productName}>{product.name}</Text>
//         </View>
//         <Text style={styles.productSku}>SKU: {product.sku}</Text>
//         <Text style={styles.productCategory}>{product.category}</Text>
//         {isSuperAdmin && selectedStoreId && (
//           <View style={styles.productStoreInfo}>
//             <Store size={14} color={Colors.gray500} />
//             <Text style={styles.productStoreText}>
//               Store: {getStoreName(selectedStoreId)}
//             </Text>
//           </View>
//         )}
//       </View>

//       {isSuperAdmin && (
//         <View style={styles.storeSelectorContainer}>
//           <Text style={styles.label}>Select Store *</Text>
//           <TouchableOpacity
//             style={styles.storeSelector}
//             onPress={() => setShowStoreModal(true)}
//           >
//             <View style={styles.storeSelectorLeft}>
//               <Store size={20} color={Colors.primary} />
//               <Text style={styles.storeSelectorText}>
//                 {getStoreName(selectedStoreId)}
//               </Text>
//             </View>
//             <Text style={styles.chevron}>▼</Text>
//           </TouchableOpacity>
//           {!selectedStoreId && (
//             <Text style={styles.warningText}>⚠️ Please select a store</Text>
//           )}
//         </View>
//       )}

//       <View style={styles.statsContainer}>
//         <View style={styles.statCard}>
//           <Text style={styles.statLabel}>Current Stock</Text>
//           <Text style={styles.statValue}>{inventory.quantity || 0}</Text>
//         </View>
//         <View style={styles.statCard}>
//           <Text style={styles.statLabel}>Reserved</Text>
//           <Text style={styles.statValue}>{inventory.reservedQuantity || 0}</Text>
//         </View>
//         <View style={styles.statCard}>
//           <Text style={styles.statLabel}>Available</Text>
//           <Text style={[styles.statValue, styles.availableValue]}>
//             {(inventory.quantity || 0) - (inventory.reservedQuantity || 0)}
//           </Text>
//         </View>
//         <View style={styles.statCard}>
//           <Text style={styles.statLabel}>Reorder Point</Text>
//           <Text style={styles.statValue}>{inventory.reorderPoint || 5}</Text>
//         </View>
//       </View>

//       <View style={styles.adjustCard}>
//         <Text style={styles.sectionTitle}>Adjustment Details</Text>

//         <View style={styles.field}>
//           <Text style={styles.label}>Adjustment Quantity</Text>
//           <View style={styles.quantityRow}>
//             <TouchableOpacity
//               style={styles.quantityButton}
//               onPress={() => setAdjustmentQuantity(prev => prev - 1)}
//             >
//               <Minus size={20} color={Colors.gray500} />
//             </TouchableOpacity>
//             <TextInput
//               style={styles.quantityInput}
//               keyboardType="numeric"
//               value={String(adjustmentQuantity)}
//               onChangeText={(text) => setAdjustmentQuantity(parseInt(text) || 0)}
//             />
//             <TouchableOpacity
//               style={styles.quantityButton}
//               onPress={() => setAdjustmentQuantity(prev => prev + 1)}
//             >
//               <Plus size={20} color={Colors.gray500} />
//             </TouchableOpacity>
//           </View>
//           <Text style={styles.helperText}>Positive to add, negative to remove</Text>
//         </View>

//         <View style={styles.field}>
//           <Text style={styles.label}>Reason <Text style={styles.required}>*</Text></Text>
//           <TextInput
//             style={styles.reasonInput}
//             placeholder="Enter reason for adjustment (e.g., Stock count, Damaged, Return)"
//             value={adjustmentReason}
//             onChangeText={setAdjustmentReason}
//             multiline
//             numberOfLines={3}
//             placeholderTextColor={Colors.gray400}
//           />
//         </View>

//         <View style={styles.buttonRow}>
//           <TouchableOpacity
//             style={[styles.button, styles.cancelButton]}
//             onPress={() => router.back()}
//           >
//             <Text style={styles.cancelButtonText}>Cancel</Text>
//           </TouchableOpacity>
//           <TouchableOpacity
//             style={[styles.button, styles.submitButton, (saving || (isSuperAdmin && !selectedStoreId)) && styles.buttonDisabled]}
//             onPress={handleAdjust}
//             disabled={saving || (isSuperAdmin && !selectedStoreId)}
//           >
//             {saving ? (
//               <ActivityIndicator color={Colors.white} size="small" />
//             ) : (
//               <Text style={styles.submitButtonText}>Adjust Stock</Text>
//             )}
//           </TouchableOpacity>
//         </View>
//       </View>

//       {renderStoreModal()}
//     </ScrollView>
//   );
// }

// // Styles remain the same with addition of store selector styles
// const styles = StyleSheet.create({
//   // ... existing styles ...
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   content: { padding: Spacing.md, paddingBottom: Spacing['3xl'] },
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorText: { color: Colors.gray500 },
//   productCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   productHeader: { flexDirection: 'row', alignItems: 'center' },
//   productName: { fontSize: Typography.lg, fontWeight: 'bold', color: Colors.gray900, marginLeft: Spacing.sm },
//   productSku: { fontSize: Typography.sm, color: Colors.gray500, marginTop: 2 },
//   productCategory: { fontSize: Typography.sm, color: Colors.gray500 },
//   productStoreInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginTop: Spacing.xs,
//     paddingTop: Spacing.xs,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray100,
//   },
//   productStoreText: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     marginLeft: Spacing.xs,
//   },
//   storeSelectorContainer: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   storeSelector: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     borderWidth: 1,
//     borderColor: Colors.gray300,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     backgroundColor: Colors.gray50,
//   },
//   storeSelectorLeft: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   storeSelectorText: {
//     fontSize: Typography.md,
//     color: Colors.gray900,
//     marginLeft: Spacing.sm,
//   },
//   chevron: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//   },
//   warningText: {
//     color: Colors.error,
//     fontSize: Typography.xs,
//     marginTop: Spacing.xs,
//   },
//   // ... rest of existing styles ...
//   statsContainer: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: Spacing.md },
//   statCard: {
//     width: '48%',
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.sm,
//     alignItems: 'center',
//     ...Shadows.sm,
//   },
//   statLabel: { fontSize: Typography.xs, color: Colors.gray500 },
//   statValue: { fontSize: Typography.xl, fontWeight: 'bold', color: Colors.gray900, marginTop: Spacing.xs },
//   availableValue: { color: Colors.primary },
//   adjustCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     ...Shadows.sm,
//   },
//   sectionTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.gray900, marginBottom: Spacing.md },
//   field: { marginBottom: Spacing.md },
//   label: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray700, marginBottom: Spacing.xs },
//   required: { color: Colors.error },
//   quantityRow: { flexDirection: 'row', alignItems: 'center' },
//   quantityButton: {
//     width: 44,
//     height: 44,
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   quantityInput: {
//     flex: 1,
//     textAlign: 'center',
//     fontSize: Typography.xl,
//     fontWeight: 'bold',
//     borderBottomWidth: 2,
//     borderBottomColor: Colors.gray300,
//     paddingVertical: Spacing.sm,
//     marginHorizontal: Spacing.md,
//   },
//   helperText: { fontSize: Typography.xs, color: Colors.gray500, marginTop: Spacing.xs },
//   reasonInput: {
//     borderWidth: 1,
//     borderColor: Colors.gray300,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.md,
//     fontSize: Typography.md,
//     minHeight: 80,
//     textAlignVertical: 'top',
//   },
//   buttonRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
//   button: { flex: 1, paddingVertical: Spacing.md, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center' },
//   cancelButton: { backgroundColor: Colors.gray200 },
//   cancelButtonText: { fontWeight: '600', color: Colors.gray700 },
//   submitButton: { backgroundColor: Colors.primary },
//   submitButtonText: { fontWeight: '600', color: Colors.white },
//   buttonDisabled: { opacity: 0.7 },
//   backButton: { backgroundColor: Colors.primary, paddingVertical: Spacing.md, paddingHorizontal: Spacing['2xl'], borderRadius: BorderRadius.lg, marginTop: Spacing.md },
//   backButtonText: { color: Colors.white, fontWeight: '600' },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: 'rgba(0,0,0,0.5)',
//     justifyContent: 'flex-end',
//   },
//   modalContent: {
//     backgroundColor: Colors.white,
//     borderTopLeftRadius: BorderRadius['3xl'],
//     borderTopRightRadius: BorderRadius['3xl'],
//     padding: Spacing['2xl'],
//     maxHeight: '70%',
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingBottom: Spacing.md,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//   },
//   modalTitle: {
//     fontSize: Typography.lg,
//     fontWeight: '600',
//     color: Colors.gray900,
//   },
//   storeItem: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     padding: Spacing.md,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//     gap: Spacing.md,
//   },
//   storeItemSelected: {
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//   },
//   storeItemText: {
//     fontSize: Typography.md,
//     color: Colors.gray900,
//     flex: 1,
//   },
//   storeItemTextSelected: {
//     color: Colors.white,
//   },
//   emptyText: {
//     textAlign: 'center',
//     color: Colors.gray500,
//     padding: Spacing['2xl'],
//   },
// });






















// app/(app)/(stacks)/inventory/[productId]/adjust.jsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Minus, Plus, Package } from 'lucide-react-native';
import api from '../../../../../services/api';
import useAuthStore from '../../../../../stores/authStore';
import {
  colors, spacing, typography, radius,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Card from '../../../../../components/ui/Card';
import Button from '../../../../../components/ui/Button';
import { ScreenPermissionGuard } from '../../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../../constants/roles';
import Input from '../../../../../components/ui/Input';

const REASON_PRESETS = [
  'Restock',
  'Stock Count Correction',
  'Damaged Goods',
  'Expired',
  'Customer Return',
];

export default function AdjustStockScreen() {
  return (
    <ScreenPermissionGuard
      anyOf={[Permissions.INVENTORY_ADJUST]}
      title="Stock Adjustment Restricted"
      message="Your current role does not have permission to adjust inventory quantities. Contact your warehouse manager or business administrator."
    >
      <AdjustStockScreenContent />
    </ScreenPermissionGuard>
  );
}

function AdjustStockScreenContent() {
  const { productId } = useLocalSearchParams();
  const router = useRouter();
  const currentStore = useAuthStore((s) => s.currentStore);
  const [inv, setInv] = useState(null);
  const [mode, setMode] = useState('add'); // 'add' | 'remove' | 'set'
  const [amountText, setAmountText] = useState('0');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/inventory/product/${productId}`);
        setInv(res.data.data);
      } catch {}
    })();
  }, [productId]);

  const currentQty = Number(inv?.quantity ?? 0);
  const parsedAmount = Math.max(0, parseInt(amountText, 10) || 0);
  const delta =
    mode === 'add'
      ? parsedAmount
      : mode === 'remove'
      ? -parsedAmount
      : parsedAmount - currentQty;
  const resultingStock = currentQty + delta;

  const stepAmount = (step) => {
    const next = Math.max(0, parsedAmount + step);
    setAmountText(String(next));
  };

  const submit = async () => {
    if (delta === 0) return Alert.alert('No Change', 'Enter a quantity that changes the stock level.');
    if (resultingStock < 0) {
      return Alert.alert(
        'Invalid Stock Level',
        `Cannot remove ${Math.abs(delta)} units when current stock is ${currentQty}.`,
      );
    }
    if (!reason.trim()) return Alert.alert('Reason Required', 'Please enter or select a reason for this adjustment.');

    setSaving(true);
    try {
      const storeId = inv?.storeId?._id || inv?.storeId || currentStore?._id || undefined;
      await api.post('/inventory/adjust', {
        productId,
        storeId,
        quantity: delta,
        reason: reason.trim(),
      });
      Alert.alert('Success', `Stock updated (${currentQty} → ${resultingStock})`, [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Error', err.response?.data?.message || 'Adjustment failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      header={<ScreenHeader title="Adjust Stock" showBack />}
      keyboardAvoiding
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {inv && (
          <Card style={styles.productCard}>
            <View style={styles.productRow}>
              <View style={styles.iconWrap}>
                <Package size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{inv.product?.name}</Text>
                <Text style={styles.sku}>SKU: {inv.product?.sku}</Text>
                <Text style={styles.current}>Current stock: {currentQty} units</Text>
              </View>
            </View>
          </Card>
        )}

        <Text style={styles.sectionTitle}>Adjustment Type</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: spacing[3] }}>
          {[
            { id: 'add', label: '+ Add Stock' },
            { id: 'remove', label: '− Remove Stock' },
            { id: 'set', label: '= Set Exact' },
          ].map((opt) => {
            const active = mode === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => {
                  setMode(opt.id);
                  if (opt.id === 'set') setAmountText(String(currentQty));
                  else setAmountText('0');
                }}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: radius.md,
                  borderWidth: 1.5,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? (colors.primarySoft || '#EEF2FF') : colors.white,
                  alignItems: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? '700' : '600',
                    color: active ? colors.primary : colors.gray[700],
                  }}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>
          {mode === 'set' ? 'Target Stock Quantity' : 'Quantity'}
        </Text>
        <View style={styles.qtyRow}>
          <Button
            variant="secondary"
            size="sm"
            onPress={() => stepAmount(-1)}
            style={styles.qtyBtn}
          >
            <Minus size={16} color={colors.gray[700]} />
          </Button>
          <View style={styles.qtyDisplay}>
            <TextInput
              value={amountText}
              onChangeText={(txt) => setAmountText(txt.replace(/[^0-9]/g, ''))}
              onBlur={() => setAmountText(String(parsedAmount))}
              keyboardType="number-pad"
              selectTextOnFocus
              style={[
                styles.qtyValue,
                {
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  minWidth: 100,
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  textAlign: 'center',
                  backgroundColor: colors.white,
                  color:
                    resultingStock < 0
                      ? colors.error
                      : delta > 0
                      ? colors.success
                      : delta < 0
                      ? colors.error
                      : colors.gray[900],
                },
              ]}
            />
            <Text
              style={[
                styles.qtyHint,
                resultingStock < 0 && { color: colors.error, fontWeight: '700' },
              ]}
            >
              {resultingStock < 0
                ? `Cannot go below 0 (would be ${resultingStock})`
                : `New stock: ${currentQty} → ${resultingStock} (${delta >= 0 ? '+' : ''}${delta})`}
            </Text>
          </View>
          <Button
            variant="secondary"
            size="sm"
            onPress={() => stepAmount(1)}
            style={styles.qtyBtn}
          >
            <Plus size={16} color={colors.gray[700]} />
          </Button>
        </View>

        <Text style={styles.sectionTitle}>Reason *</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing[3] }}>
          {REASON_PRESETS.map((preset) => {
            const active = reason.trim().toLowerCase() === preset.toLowerCase();
            return (
              <TouchableOpacity
                key={preset}
                onPress={() => setReason(preset)}
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: radius.full,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.border,
                  backgroundColor: active ? (colors.primarySoft || '#EEF2FF') : colors.white,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: active ? '700' : '500',
                    color: active ? colors.primary : colors.gray[700],
                  }}
                >
                  {preset}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <Input
          value={reason}
          onChangeText={setReason}
          placeholder="e.g. Stock count correction, Damaged goods, Return"
          multiline
          numberOfLines={3}
        />

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          onPress={submit}
          style={{ marginTop: spacing[4] }}
        >
          Confirm Adjustment
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  productCard: { marginBottom: spacing[4] },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconWrap: {
    width: 56, height: 56, borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  name: { fontSize: typography.size.md, fontWeight: typography.weight.semibold, color: colors.gray[900] },
  sku: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  current: { fontSize: typography.size.sm, color: colors.primary, marginTop: 4, fontWeight: typography.weight.medium },
  sectionTitle: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing[3],
    marginTop: spacing[4],
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
  },
  qtyBtn: { width: 56, height: 56, paddingHorizontal: 0 },
  qtyDisplay: { flex: 1, alignItems: 'center' },
  qtyValue: { fontSize: typography.size['3xl'], fontWeight: typography.weight.bold },
  qtyHint: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
});