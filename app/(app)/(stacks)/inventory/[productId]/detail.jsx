// // app/(stacks)/inventory/[productId]/detail.jsx
// import React, { useEffect, useState } from 'react';
// import {
//   View,
//   Text,
//   ScrollView,
//   ActivityIndicator,
//   Alert,
//   TouchableOpacity,
//   TextInput,
//   StyleSheet,
//   Modal,
//   FlatList,
// } from 'react-native';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { 
//   ArrowLeft, 
//   Package, 
//   Edit, 
//   Trash2, 
//   Plus, 
//   Minus, 
//   MapPin, 
//   DollarSign, 
//   AlertCircle,
//   Store,
//   CheckCircle,
//   X,
//   ChevronDown,
// } from 'lucide-react-native';
// import InventoryService from '../../../../../services/inventoryService';
// import ProductService from '../../../../../services/productService';
// import StoreService from '../../../../../services/storeService';
// import AuthService from '../../../../../services/authService';
// import { formatCurrency, formatDate } from '../../../../../utils/formatters';
// import { Colors, Spacing, Typography, BorderRadius, Shadows } from '../../../../../constants/theme';
// import CustomHeader from '../../../../../components/ui/CustomHeader';

// export default function InventoryDetail() {
//   const router = useRouter();
//   const { productId, storeId } = useLocalSearchParams();
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [user, setUser] = useState(null);
//   const [inventory, setInventory] = useState(null);
//   const [product, setProduct] = useState(null);
//   const [movements, setMovements] = useState([]);
//   const [stores, setStores] = useState([]);
//   const [selectedStoreId, setSelectedStoreId] = useState(null);
//   const [showStoreModal, setShowStoreModal] = useState(false);
//   const [showAdjustModal, setShowAdjustModal] = useState(false);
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
        
//         const currentStoreId = currentUser.currentStoreId?._id || currentUser.currentStoreId;
//         if (currentStoreId) {
//           setSelectedStoreId(currentStoreId);
//         } else if (storesData.length === 1) {
//           setSelectedStoreId(storesData[0].value);
//         }
//       } else {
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
//       const storeId = isSuperAdmin ? selectedStoreId : null;
      
//       const [inv, prod] = await Promise.all([
//         InventoryService.getInventoryByProduct(productId, storeId),
//         ProductService.getProduct(productId),
//       ]);
      
//       setInventory(inv);
//       setProduct(prod);
//       setMovements(inv?.movements || []);
//     } catch (error) {
//       Alert.alert('Error', error.message || 'Failed to load inventory details');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleAdjustStock = async () => {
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
//         [{ 
//           text: 'OK', 
//           onPress: () => { 
//             setShowAdjustModal(false); 
//             setAdjustmentQuantity(0); 
//             setAdjustmentReason(''); 
//             fetchData(); 
//           } 
//         }]
//       );
//     } catch (error) {
//       Alert.alert('Error', error.response?.data?.message || error.message || 'Failed to adjust stock');
//     } finally {
//       setSaving(false);
//     }
//   };

//   const getStockStatus = () => {
//     const quantity = inventory?.quantity || 0;
//     const reorderPoint = inventory?.reorderPoint || 5;

//     if (quantity === 0) {
//       return { label: 'Out of Stock', color: Colors.error, icon: AlertCircle };
//     } else if (quantity <= reorderPoint) {
//       return { label: 'Low Stock', color: Colors.warning, icon: AlertCircle };
//     } else {
//       return { label: 'In Stock', color: Colors.success, icon: Package };
//     }
//   };

//   const getStoreName = (storeId) => {
//     const store = stores.find((s) => s.value === storeId);
//     return store ? store.label : 'Unknown Store';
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

//   if (!inventory || !product) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorText}>Inventory not found</Text>
//         <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
//           <ArrowLeft size={20} color={Colors.gray700} />
//           <Text style={styles.backButtonText}>Go Back</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   const status = getStockStatus();

//   return (
//     <View style={styles.container}>
//       <CustomHeader title="Inventory Details" showBack={true} />
      
//       <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
//         {/* Store Selector for Super Admin */}
//         {isSuperAdmin && (
//           <View style={styles.storeSelectorContainer}>
//             <Text style={styles.storeSelectorLabel}>Store</Text>
//             <TouchableOpacity
//               style={styles.storeSelector}
//               onPress={() => setShowStoreModal(true)}
//             >
//               <View style={styles.storeSelectorLeft}>
//                 <Store size={18} color={Colors.primary} />
//                 <Text style={styles.storeSelectorText}>
//                   {selectedStoreId ? getStoreName(selectedStoreId) : 'Select a store...'}
//                 </Text>
//               </View>
//               <ChevronDown size={18} color={Colors.gray500} />
//             </TouchableOpacity>
//             {!selectedStoreId && (
//               <Text style={styles.warningText}>⚠️ Please select a store to view inventory</Text>
//             )}
//           </View>
//         )}

//         {/* Product Header Card */}
//         <View style={styles.headerCard}>
//           <View style={styles.headerRow}>
//             <View style={styles.iconContainer}>
//               <Package size={24} color={Colors.primary} />
//             </View>
//             <View style={styles.headerInfo}>
//               <Text style={styles.productName}>{product.name}</Text>
//               <Text style={styles.productSku}>SKU: {product.sku}</Text>
//             </View>
//             <View style={[styles.statusBadge, { backgroundColor: status.color + '20' }]}>
//               <Text style={[styles.statusText, { color: status.color }]}>{status.label}</Text>
//             </View>
//           </View>
//           <Text style={styles.productCategory}>{product.category}</Text>
//           {isSuperAdmin && selectedStoreId && (
//             <View style={styles.storeInfoRow}>
//               <Store size={14} color={Colors.gray500} />
//               <Text style={styles.storeInfoText}>
//                 Store: {getStoreName(selectedStoreId)}
//               </Text>
//             </View>
//           )}
//         </View>

//         {/* Statistics Cards */}
//         <View style={styles.statsContainer}>
//           <View style={styles.statCard}>
//             <Text style={styles.statLabel}>Current Stock</Text>
//             <Text style={styles.statValue}>{inventory.quantity || 0}</Text>
//           </View>
//           <View style={styles.statCard}>
//             <Text style={styles.statLabel}>Reserved</Text>
//             <Text style={styles.statValue}>{inventory.reservedQuantity || 0}</Text>
//           </View>
//           <View style={styles.statCard}>
//             <Text style={styles.statLabel}>Available</Text>
//             <Text style={[styles.statValue, styles.availableValue]}>
//               {(inventory.quantity || 0) - (inventory.reservedQuantity || 0)}
//             </Text>
//           </View>
//           <View style={styles.statCard}>
//             <Text style={styles.statLabel}>Reorder Point</Text>
//             <Text style={styles.statValue}>{inventory.reorderPoint || 5}</Text>
//           </View>
//         </View>

//         {/* Location Card */}
//         <View style={styles.locationCard}>
//           <Text style={styles.sectionTitle}>Warehouse Location</Text>
//           <View style={styles.locationGrid}>
//             <View style={styles.locationItem}>
//               <MapPin size={16} color={Colors.gray500} />
//               <Text style={styles.locationLabel}>Aisle</Text>
//               <Text style={styles.locationValue}>{inventory.warehouseLocation?.aisle || 'N/A'}</Text>
//             </View>
//             <View style={styles.locationItem}>
//               <MapPin size={16} color={Colors.gray500} />
//               <Text style={styles.locationLabel}>Shelf</Text>
//               <Text style={styles.locationValue}>{inventory.warehouseLocation?.shelf || 'N/A'}</Text>
//             </View>
//             <View style={styles.locationItem}>
//               <MapPin size={16} color={Colors.gray500} />
//               <Text style={styles.locationLabel}>Bin</Text>
//               <Text style={styles.locationValue}>{inventory.warehouseLocation?.bin || 'N/A'}</Text>
//             </View>
//           </View>
//         </View>

//         {/* Pricing Card */}
//         <View style={styles.priceCard}>
//           <Text style={styles.sectionTitle}>Pricing</Text>
//           <View style={styles.priceGrid}>
//             <View style={styles.priceItem}>
//               <Text style={styles.priceLabel}>Unit Price</Text>
//               <Text style={styles.priceValue}>{formatCurrency(product.unitPrice)}</Text>
//             </View>
//             <View style={styles.priceItem}>
//               <Text style={styles.priceLabel}>Cost Price</Text>
//               <Text style={styles.priceValue}>{product.costPrice ? formatCurrency(product.costPrice) : 'N/A'}</Text>
//             </View>
//             <View style={styles.priceItem}>
//               <Text style={styles.priceLabel}>Tax Rate</Text>
//               <Text style={styles.priceValue}>{product.taxRate || 0}%</Text>
//             </View>
//             <View style={styles.priceItem}>
//               <Text style={styles.priceLabel}>Total Value</Text>
//               <Text style={[styles.priceValue, styles.totalValue]}>
//                 {formatCurrency((inventory.quantity || 0) * (product.unitPrice || 0))}
//               </Text>
//             </View>
//           </View>
//         </View>

//         {/* Adjust Button */}
//         <TouchableOpacity 
//           style={[styles.adjustButton, (!selectedStoreId && isSuperAdmin) && styles.adjustButtonDisabled]} 
//           onPress={() => setShowAdjustModal(true)}
//           disabled={!selectedStoreId && isSuperAdmin}
//         >
//           <Text style={styles.adjustButtonText}>Adjust Stock</Text>
//         </TouchableOpacity>

//         {/* Movements */}
//         {movements.length > 0 && (
//           <View style={styles.movementsCard}>
//             <Text style={styles.sectionTitle}>Recent Movements</Text>
//             {movements.slice(0, 5).map((movement, index) => (
//               <View key={index} style={styles.movementRow}>
//                 <View style={styles.movementInfo}>
//                   <Text style={styles.movementAction}>{movement.action}</Text>
//                   <Text style={styles.movementUser}>
//                     {movement.actorId?.firstName} {movement.actorId?.lastName}
//                   </Text>
//                 </View>
//                 <View style={styles.movementDetails}>
//                   <Text style={styles.movementQuantity}>
//                     {movement.details?.after?.quantity !== undefined &&
//                       `${movement.details?.before?.quantity || 0} → ${movement.details?.after?.quantity}`}
//                   </Text>
//                   <Text style={styles.movementTime}>{formatDate(movement.timestamp)}</Text>
//                 </View>
//               </View>
//             ))}
//             {movements.length > 5 && (
//               <TouchableOpacity 
//                 style={styles.viewMoreButton}
//                 onPress={() => router.push(`/inventory/${productId}/history`)}
//               >
//                 <Text style={styles.viewMore}>View All {movements.length} Movements</Text>
//               </TouchableOpacity>
//             )}
//           </View>
//         )}

//         <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
//           <ArrowLeft size={20} color={Colors.gray700} />
//           <Text style={styles.backButtonText}>Back</Text>
//         </TouchableOpacity>
//       </ScrollView>

//       {/* Store Selection Modal */}
//       {renderStoreModal()}

//       {/* Adjust Stock Modal */}
//       <Modal visible={showAdjustModal} animationType="slide" transparent={true}>
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalContent}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>Adjust Stock</Text>
//               <TouchableOpacity onPress={() => { 
//                 setShowAdjustModal(false); 
//                 setAdjustmentQuantity(0); 
//                 setAdjustmentReason(''); 
//               }}>
//                 <X size={24} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>

//             <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalBodyContent}>
//               <View style={styles.productInfoCard}>
//                 <Text style={styles.productInfoName}>{product.name}</Text>
//                 <Text style={styles.productInfoSku}>SKU: {product.sku}</Text>
//                 {isSuperAdmin && selectedStoreId && (
//                   <View style={styles.modalStoreInfo}>
//                     <Store size={14} color={Colors.primary} />
//                     <Text style={styles.modalStoreInfoText}>
//                       Store: {getStoreName(selectedStoreId)}
//                     </Text>
//                   </View>
//                 )}
//                 <View style={styles.productInfoStats}>
//                   <View style={styles.productInfoStat}>
//                     <Text style={styles.productInfoStatLabel}>Current Stock</Text>
//                     <Text style={styles.productInfoStatValue}>{inventory.quantity || 0}</Text>
//                   </View>
//                   <View style={styles.productInfoStat}>
//                     <Text style={styles.productInfoStatLabel}>Reserved</Text>
//                     <Text style={styles.productInfoStatValue}>{inventory.reservedQuantity || 0}</Text>
//                   </View>
//                   <View style={styles.productInfoStat}>
//                     <Text style={styles.productInfoStatLabel}>Available</Text>
//                     <Text style={[styles.productInfoStatValue, styles.availableValue]}>
//                       {(inventory.quantity || 0) - (inventory.reservedQuantity || 0)}
//                     </Text>
//                   </View>
//                   <View style={styles.productInfoStat}>
//                     <Text style={styles.productInfoStatLabel}>Reorder Point</Text>
//                     <Text style={styles.productInfoStatValue}>{inventory.reorderPoint || 5}</Text>
//                   </View>
//                 </View>
//               </View>

//               <View style={styles.field}>
//                 <Text style={styles.label}>Adjustment Quantity</Text>
//                 <View style={styles.quantityRow}>
//                   <TouchableOpacity 
//                     style={styles.quantityButton} 
//                     onPress={() => setAdjustmentQuantity(prev => prev - 1)}
//                   >
//                     <Minus size={20} color={Colors.gray500} />
//                   </TouchableOpacity>
//                   <TextInput
//                     style={styles.quantityInput}
//                     keyboardType="numeric"
//                     value={String(adjustmentQuantity)}
//                     onChangeText={(text) => setAdjustmentQuantity(parseInt(text) || 0)}
//                   />
//                   <TouchableOpacity 
//                     style={styles.quantityButton} 
//                     onPress={() => setAdjustmentQuantity(prev => prev + 1)}
//                   >
//                     <Plus size={20} color={Colors.gray500} />
//                   </TouchableOpacity>
//                 </View>
//                 <Text style={styles.helperText}>Positive to add, negative to remove</Text>
//               </View>

//               <View style={styles.field}>
//                 <Text style={styles.label}>Reason <Text style={styles.required}>*</Text></Text>
//                 <TextInput
//                   style={styles.reasonInput}
//                   placeholder="Enter reason for adjustment"
//                   value={adjustmentReason}
//                   onChangeText={setAdjustmentReason}
//                   multiline
//                   numberOfLines={3}
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>

//               <View style={styles.buttonRow}>
//                 <TouchableOpacity
//                   style={[styles.button, styles.cancelButton]}
//                   onPress={() => { 
//                     setShowAdjustModal(false); 
//                     setAdjustmentQuantity(0); 
//                     setAdjustmentReason(''); 
//                   }}
//                 >
//                   <Text style={styles.cancelButtonText}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[
//                     styles.button, 
//                     styles.submitButton, 
//                     (saving || (isSuperAdmin && !selectedStoreId)) && styles.buttonDisabled
//                   ]}
//                   onPress={handleAdjustStock}
//                   disabled={saving || (isSuperAdmin && !selectedStoreId)}
//                 >
//                   <Text style={styles.submitButtonText}>
//                     {saving ? 'Adjusting...' : 'Adjust Stock'}
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </ScrollView>
//           </View>
//         </View>
//       </Modal>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   scrollView: { flex: 1 },
//   content: { padding: Spacing.md, paddingBottom: Spacing['3xl'] },
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorText: { color: Colors.gray500, fontSize: Typography.lg },

//   // Store Selector
//   storeSelectorContainer: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   storeSelectorLabel: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray700,
//     marginBottom: Spacing.xs,
//   },
//   storeSelector: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'space-between',
//     borderWidth: 1,
//     borderColor: Colors.gray300,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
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
//   warningText: {
//     color: Colors.error,
//     fontSize: Typography.xs,
//     marginTop: Spacing.xs,
//   },

//   // Header Card
//   headerCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   headerRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
//   iconContainer: {
//     width: 48,
//     height: 48,
//     backgroundColor: Colors.primary + '10',
//     borderRadius: BorderRadius.full,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   headerInfo: {
//     flex: 1,
//     marginLeft: Spacing.md,
//   },
//   productName: {
//     fontSize: Typography.lg,
//     fontWeight: 'bold',
//     color: Colors.gray900,
//   },
//   productSku: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//   },
//   statusBadge: {
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//     borderRadius: BorderRadius.sm,
//   },
//   statusText: {
//     fontSize: Typography.xs,
//     fontWeight: '500',
//   },
//   productCategory: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     marginTop: Spacing.xs,
//   },
//   storeInfoRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginTop: Spacing.xs,
//     paddingTop: Spacing.xs,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray100,
//   },
//   storeInfoText: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     marginLeft: Spacing.xs,
//   },

//   // Stats
//   statsContainer: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginBottom: Spacing.md,
//     gap: Spacing.sm,
//   },
//   statCard: {
//     width: '48%',
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.sm,
//     ...Shadows.sm,
//     alignItems: 'center',
//   },
//   statLabel: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//   },
//   statValue: {
//     fontSize: Typography.xl,
//     fontWeight: 'bold',
//     color: Colors.gray900,
//     marginTop: Spacing.xs,
//   },
//   availableValue: {
//     color: Colors.primary,
//   },

//   // Location
//   locationCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   sectionTitle: {
//     fontSize: Typography.lg,
//     fontWeight: '600',
//     color: Colors.gray900,
//     marginBottom: Spacing.md,
//   },
//   locationGrid: {
//     flexDirection: 'row',
//     justifyContent: 'space-around',
//   },
//   locationItem: {
//     alignItems: 'center',
//   },
//   locationLabel: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//     marginTop: 2,
//   },
//   locationValue: {
//     fontSize: Typography.md,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },

//   // Pricing
//   priceCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   priceGrid: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//   },
//   priceItem: {
//     width: '50%',
//     paddingVertical: Spacing.sm,
//   },
//   priceLabel: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//   },
//   priceValue: {
//     fontSize: Typography.md,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },
//   totalValue: {
//     color: Colors.primary,
//   },

//   // Adjust Button
//   adjustButton: {
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//     paddingVertical: Spacing.md,
//     alignItems: 'center',
//     marginBottom: Spacing.md,
//   },
//   adjustButtonDisabled: {
//     backgroundColor: Colors.gray400,
//   },
//   adjustButtonText: {
//     color: Colors.white,
//     fontWeight: '600',
//   },

//   // Movements
//   movementsCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   movementRow: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     paddingVertical: Spacing.sm,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//   },
//   movementInfo: {
//     flex: 1,
//   },
//   movementAction: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },
//   movementUser: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//   },
//   movementDetails: {
//     alignItems: 'flex-end',
//   },
//   movementQuantity: {
//     fontSize: Typography.sm,
//     color: Colors.gray700,
//   },
//   movementTime: {
//     fontSize: Typography.xs,
//     color: Colors.gray400,
//   },
//   viewMoreButton: {
//     marginTop: Spacing.sm,
//     paddingVertical: Spacing.sm,
//     alignItems: 'center',
//   },
//   viewMore: {
//     fontSize: Typography.sm,
//     color: Colors.primary,
//     fontWeight: '500',
//   },

//   // Back Button
//   backButton: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: Spacing.md,
//     backgroundColor: Colors.gray200,
//     borderRadius: BorderRadius.lg,
//     marginTop: Spacing.sm,
//   },
//   backButtonText: {
//     color: Colors.gray700,
//     fontWeight: '600',
//     marginLeft: Spacing.sm,
//   },

//   // Modal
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
//     maxHeight: '85%',
//   },
//   modalHeader: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginBottom: Spacing.md,
//   },
//   modalTitle: {
//     fontSize: Typography.xl,
//     fontWeight: 'bold',
//     color: Colors.gray900,
//   },
//   modalBody: {},
//   modalBodyContent: {
//     paddingBottom: Spacing.md,
//   },
//   modalStoreInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: Colors.primary + '10',
//     padding: Spacing.xs,
//     borderRadius: BorderRadius.sm,
//     marginBottom: Spacing.sm,
//   },
//   modalStoreInfoText: {
//     fontSize: Typography.sm,
//     color: Colors.primary,
//     marginLeft: Spacing.xs,
//     fontWeight: '500',
//   },
//   productInfoCard: {
//     backgroundColor: Colors.gray50,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//   },
//   productInfoName: {
//     fontSize: Typography.md,
//     fontWeight: 'bold',
//     color: Colors.gray900,
//   },
//   productInfoSku: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//   },
//   productInfoStats: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     marginTop: Spacing.sm,
//   },
//   productInfoStat: {
//     width: '50%',
//     paddingVertical: 2,
//   },
//   productInfoStatLabel: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//   },
//   productInfoStatValue: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray900,
//   },

//   // Form Fields
//   field: {
//     marginBottom: Spacing.md,
//   },
//   label: {
//     fontSize: Typography.sm,
//     fontWeight: '500',
//     color: Colors.gray700,
//     marginBottom: Spacing.xs,
//   },
//   required: {
//     color: Colors.error,
//   },
//   quantityRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//   },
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
//   helperText: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//     marginTop: Spacing.xs,
//   },
//   reasonInput: {
//     borderWidth: 1,
//     borderColor: Colors.gray300,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.md,
//     fontSize: Typography.md,
//     minHeight: 60,
//     textAlignVertical: 'top',
//   },

//   // Buttons
//   buttonRow: {
//     flexDirection: 'row',
//     gap: Spacing.sm,
//     marginTop: Spacing.md,
//   },
//   button: {
//     flex: 1,
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   cancelButton: {
//     backgroundColor: Colors.gray200,
//   },
//   cancelButtonText: {
//     fontWeight: '600',
//     color: Colors.gray700,
//   },
//   submitButton: {
//     backgroundColor: Colors.primary,
//   },
//   submitButtonText: {
//     fontWeight: '600',
//     color: Colors.white,
//   },
//   buttonDisabled: {
//     opacity: 0.7,
//   },

//   // Store Modal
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























// app/(app)/(stacks)/inventory/[productId]/detail.jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Package, AlertTriangle, MapPin, TrendingUp, History, Plus, Edit3, X,
} from 'lucide-react-native';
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
import KeyboardAwareModal from '../../../../../components/ui/KeyboardAwareModal';
import { PermissionAction } from '../../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../../constants/roles';

export default function InventoryDetailScreen() {
  const { productId, storeId } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();
  const [inv, setInv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locModal, setLocModal] = useState(false);
  const [savingLoc, setSavingLoc] = useState(false);
  const [locForm, setLocForm] = useState({ zone: '', aisle: '', shelf: '', bin: '', reorderPoint: '' });

  const openLocationEditor = () => {
    setLocForm({
      zone: inv?.warehouseLocation?.zone || '',
      aisle: inv?.warehouseLocation?.aisle || '',
      shelf: inv?.warehouseLocation?.shelf || '',
      bin: inv?.warehouseLocation?.bin || '',
      reorderPoint: String(inv?.reorderPoint ?? 5),
    });
    setLocModal(true);
  };

  const handleSaveLocation = async () => {
    if (!inv?._id) return;
    setSavingLoc(true);
    try {
      const res = await api.patch(`/inventory/${inv._id}/location`, {
        zone: locForm.zone.trim(),
        aisle: locForm.aisle.trim(),
        shelf: locForm.shelf.trim(),
        bin: locForm.bin.trim(),
        reorderPoint: locForm.reorderPoint !== '' ? Number(locForm.reorderPoint) : undefined,
      });
      const updated = res.data?.data;
      setInv((prev) => ({
        ...prev,
        warehouseLocation: updated?.warehouseLocation || {
          zone: locForm.zone.trim(),
          aisle: locForm.aisle.trim(),
          shelf: locForm.shelf.trim(),
          bin: locForm.bin.trim(),
        },
        reorderPoint: updated?.reorderPoint ?? prev.reorderPoint,
      }));
      setLocModal(false);
      Alert.alert('Saved', 'Warehouse location updated.');
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update warehouse location');
    } finally {
      setSavingLoc(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/inventory/product/${productId}`, {
          params: storeId ? { storeId: String(storeId) } : undefined,
        });
        setInv(res.data.data);
      } catch {
        Alert.alert('Error', 'Failed to load inventory');
      } finally {
        setLoading(false);
      }
    })();
  }, [productId, storeId]);

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Inventory" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }
  if (!inv) {
    return (
      <Screen header={<ScreenHeader title="Inventory" showBack />}>
        <View style={styles.center}><Text>Not found</Text></View>
      </Screen>
    );
  }

  const isOut = inv.quantity === 0;
  const isLow = inv.quantity <= inv.reorderPoint;
  const available = (inv.quantity || 0) - (inv.reservedQuantity || 0);

  return (
    <Screen
      scroll={false}
      padded={false}
      header={<ScreenHeader title={inv.product?.name || 'Inventory'} showBack />}
    >
      <ScrollView contentContainerStyle={styles.content}>
        {/* Status hero */}
        <Card style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={[styles.iconLarge, {
              backgroundColor: isOut ? colors.errorSoft : isLow ? colors.warningSoft : colors.successSoft,
            }]}>
              <Package size={32} color={isOut ? colors.error : isLow ? colors.warning : colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>{inv.product?.name || 'Product'}</Text>
              <Text style={styles.productSku}>SKU: {inv.product?.sku || '—'}</Text>
              {!!inv.storeId?.name && (
                <Text style={{ fontSize: 11.5, color: colors.primary, fontWeight: '600', marginTop: 2 }}>
                  Store: {inv.storeId.name}
                </Text>
              )}
            </View>
            <View style={[styles.statusBadge, {
              backgroundColor: isOut ? colors.errorSoft : isLow ? colors.warningSoft : colors.successSoft,
            }]}>
              <Text style={[styles.statusText, {
                color: isOut ? colors.error : isLow ? colors.warning : colors.success,
              }]}>
                {isOut ? 'Out of stock' : isLow ? 'Low stock' : 'In stock'}
              </Text>
            </View>
          </View>
        </Card>

        {/* Stats grid */}
        <View style={styles.statsGrid}>
          <StatCard label="Current" value={inv.quantity || 0} accent />
          <StatCard label="Reserved" value={inv.reservedQuantity || 0} />
          <StatCard label="Available" value={available} highlight />
          <StatCard label="Reorder at" value={inv.reorderPoint || 5} />
        </View>

        {/* Warehouse location */}
        <Card style={styles.card}>
          <View style={[styles.cardHeader, { justifyContent: 'space-between' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <MapPin size={18} color={colors.gray[600]} />
              <Text style={styles.cardTitle}>Warehouse location</Text>
            </View>
            <PermissionAction
              anyOf={[Permissions.INVENTORY_ADJUST]}
              restrictedTitle="Location Edit Not Allowed"
              restrictedMessage="Your current role can view warehouse locations, but does not have permission to update inventory locations. Contact your warehouse manager or business administrator."
              onPress={openLocationEditor}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8, borderRadius: radius.md, backgroundColor: colors.primarySoft }}
            >
              <Edit3 size={14} color={colors.primary} />
              <Text style={{ fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.primary }}>
                Edit
              </Text>
            </PermissionAction>
          </View>
          <View style={styles.locationGrid}>
            <LocationCell label="Zone" value={inv.warehouseLocation?.zone} />
            <LocationCell label="Aisle" value={inv.warehouseLocation?.aisle} />
            <LocationCell label="Shelf" value={inv.warehouseLocation?.shelf} />
            <LocationCell label="Bin" value={inv.warehouseLocation?.bin} />
          </View>
        </Card>

        {/* Warehouse Location Edit Modal — keyboard-aware & scrollable */}
        <KeyboardAwareModal
          visible={locModal}
          onClose={() => setLocModal(false)}
          header={
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderBottomWidth: 1, borderBottomColor: colors.gray[100] }}>
              <Text style={{ fontSize: typography.size.lg, fontWeight: typography.weight.bold, color: colors.gray[900] }}>
                Set Warehouse Location
              </Text>
              <TouchableOpacity onPress={() => setLocModal(false)}>
                <X size={22} color={colors.gray[600]} />
              </TouchableOpacity>
            </View>
          }
          contentContainerStyle={{ padding: spacing[5] }}
        >
          {[
            { key: 'zone', label: 'Zone', placeholder: 'e.g. Zone A, Cold Storage' },
            { key: 'aisle', label: 'Aisle', placeholder: 'e.g. Aisle 02' },
            { key: 'shelf', label: 'Shelf / Rack', placeholder: 'e.g. Shelf 3' },
            { key: 'bin', label: 'Bin / Slot', placeholder: 'e.g. Bin B12' },
            { key: 'reorderPoint', label: 'Reorder Point (Low Stock Alert)', placeholder: 'e.g. 10', numeric: true },
          ].map((f) => (
            <View key={f.key} style={{ marginBottom: spacing[3] }}>
              <Text style={{ fontSize: typography.size.xs, fontWeight: typography.weight.semibold, color: colors.gray[700], marginBottom: 4 }}>
                {f.label}
              </Text>
              <TextInput
                style={{
                  backgroundColor: colors.gray[50],
                  borderWidth: 1,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                  paddingHorizontal: spacing[3],
                  paddingVertical: spacing[2] + 2,
                  fontSize: typography.size.md,
                  color: colors.gray[900],
                }}
                value={locForm[f.key]}
                onChangeText={(v) => setLocForm((prev) => ({ ...prev, [f.key]: v }))}
                placeholder={f.placeholder}
                placeholderTextColor={colors.gray[400]}
                keyboardType={f.numeric ? 'number-pad' : 'default'}
              />
            </View>
          ))}

          <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] }}>
            <Button variant="secondary" style={{ flex: 1 }} onPress={() => setLocModal(false)}>
              Cancel
            </Button>
            <Button variant="primary" style={{ flex: 1 }} loading={savingLoc} onPress={handleSaveLocation}>
              Save Location
            </Button>
          </View>
        </KeyboardAwareModal>

        {/* Recent movements */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <History size={18} color={colors.gray[600]} />
            <Text style={styles.cardTitle}>Recent activity</Text>
          </View>
          {inv.movements && inv.movements.length > 0 ? (
            inv.movements.slice(0, 10).map((m) => (
              <View key={m._id} style={styles.movementRow}>
                <View style={styles.movementIcon}>
                  <TrendingUp size={14} color={colors.gray[600]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.movementAction}>{m.action}</Text>
                  <Text style={styles.movementTime}>{formatDate(m.timestamp)}</Text>
                </View>
                {m.details?.metadata?.adjustment !== undefined && (
                  <Text style={[
                    styles.movementDelta,
                    { color: m.details.metadata.adjustment > 0 ? colors.success : colors.error },
                  ]}>
                    {m.details.metadata.adjustment > 0 ? '+' : ''}{m.details.metadata.adjustment}
                  </Text>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyMovements}>No recent activity</Text>
          )}
        </Card>

        <PermissionAction
          anyOf={[Permissions.INVENTORY_ADJUST]}
          restrictedTitle="Stock Adjustment Not Allowed"
          restrictedMessage="Your current role can view inventory levels, but does not have permission to adjust stock quantities. Contact your business administrator if you need access."
          onPress={() => router.push(`/inventory/${productId}/adjust`)}
          style={{
            marginTop: spacing[3],
            backgroundColor: colors.primary,
            borderRadius: radius.lg || 12,
            paddingVertical: 14,
            paddingHorizontal: 18,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <Plus size={18} color={colors.white} />
          <Text style={{ color: colors.white, fontWeight: '700', fontSize: 15 }}>
            Adjust Stock
          </Text>
        </PermissionAction>
      </ScrollView>
    </Screen>
  );
}

function StatCard({ label, value, accent, highlight }) {
  return (
    <View style={[styles.statCard, highlight && { borderColor: colors.primary, borderWidth: 1 }]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[
        styles.statValue,
        accent && { color: colors.gray[900] },
        highlight && { color: colors.primary },
      ]}>{value}</Text>
    </View>
  );
}

function LocationCell({ label, value }) {
  return (
    <View style={styles.locationCell}>
      <Text style={styles.locationLabel}>{label}</Text>
      <Text style={styles.locationValue}>{value || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  heroCard: { marginBottom: spacing[3] },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconLarge: {
    width: 56, height: 56, borderRadius: radius.lg,
    alignItems: 'center', justifyContent: 'center',
  },
  productName: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  productSku: { fontSize: typography.size.sm, color: colors.gray[500], marginTop: 2 },
  statusBadge: {
    paddingHorizontal: spacing[2], paddingVertical: 4,
    borderRadius: radius.sm,
  },
  statusText: { fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  statCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    alignItems: 'center',
    ...shadows.sm,
  },
  statLabel: { fontSize: typography.size.xs, color: colors.gray[500] },
  statValue: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: spacing[1],
  },
  card: { marginBottom: spacing[3] },
  cardHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing[2],
    marginBottom: spacing[3],
  },
  cardTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  locationGrid: { flexDirection: 'row', gap: spacing[3] },
  locationCell: { flex: 1, alignItems: 'center' },
  locationLabel: { fontSize: typography.size.xs, color: colors.gray[500] },
  locationValue: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: 2,
  },
  movementRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: spacing[2],
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  movementIcon: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.gray[100],
    alignItems: 'center', justifyContent: 'center',
    marginRight: spacing[2],
  },
  movementAction: { fontSize: typography.size.sm, color: colors.gray[900] },
  movementTime: { fontSize: typography.size.xs, color: colors.gray[500] },
  movementDelta: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold },
  emptyMovements: {
    fontSize: typography.size.sm, color: colors.gray[400],
    textAlign: 'center', paddingVertical: spacing[4],
  },
});