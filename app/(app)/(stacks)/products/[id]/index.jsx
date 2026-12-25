// // app/(stacks)/products/[id]/detail.jsx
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
//   Modal,
// } from "react-native";
// import { useLocalSearchParams, usePathname, useRouter } from "expo-router";
// import {
//   Save,
//   X,
//   Package,
//   Edit,
//   Trash2,
//   Plus,
//   Minus,
//   AlertCircle,
//   Info,
//   ArrowRight,
//   History,
// } from "lucide-react-native";
// import ProductService from "../../../../../services/productService";
// import InventoryService from "../../../../../services/inventoryService";
// import { formatCurrency, formatDate } from "../../../../../utils/formatters";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../../../constants/theme";
// import CustomHeader from "../../../../../components/ui/CustomHeader";

// export default function ProductDetail() {
//   // const router = useRouter();
//   // const { id } = useLocalSearchParams();
//   const router = useRouter();
//   const pathname = usePathname();
//   const params = useLocalSearchParams();
//   const { id } = params; // Make sure this matches the route parameter name
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [product, setProduct] = useState(null);
//   const [isEditing, setIsEditing] = useState(false);
//   const [formData, setFormData] = useState({
//     name: "",
//     sku: "",
//     description: "",
//     category: "",
//     subCategory: "",
//     brand: "",
//     unitPrice: "",
//     costPrice: "",
//     taxRate: "",
//     minStockLevel: "",
//     maxStockLevel: "",
//     unitOfMeasure: "",
//   });
//   const [showAdjustModal, setShowAdjustModal] = useState(false);
//   const [adjustQuantity, setAdjustQuantity] = useState(0);
//   const [adjustReason, setAdjustReason] = useState("");

//   useEffect(() => {
//     fetchProduct();
//   }, [id]);

//   const fetchProduct = async () => {
//     try {
//       const data = await ProductService.getProduct(id);
//       setProduct(data);
//       setFormData({
//         name: data.name,
//         sku: data.sku,
//         description: data.description || "",
//         category: data.category,
//         subCategory: data.subCategory || "",
//         brand: data.brand || "",
//         unitPrice: String(data.unitPrice),
//         costPrice: String(data.costPrice || 0),
//         taxRate: String(data.taxRate || 0),
//         minStockLevel: String(data.minStockLevel || 5),
//         maxStockLevel: String(data.maxStockLevel || 100),
//         unitOfMeasure: data.unitOfMeasure || "each",
//       });
//     } catch (error) {
//       Alert.alert(
//         "Error",
//         error.response?.data?.message || "Failed to load product",
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSave = async () => {
//     setSaving(true);
//     try {
//       await ProductService.updateProduct(id, {
//         ...formData,
//         unitPrice: parseFloat(formData.unitPrice),
//         costPrice: parseFloat(formData.costPrice) || 0,
//         taxRate: parseFloat(formData.taxRate) || 0,
//         minStockLevel: parseInt(formData.minStockLevel) || 5,
//         maxStockLevel: parseInt(formData.maxStockLevel) || 100,
//       });
//       Alert.alert("Success", "Product updated successfully");
//       setIsEditing(false);
//       fetchProduct();
//     } catch (error) {
//       Alert.alert(
//         "Error",
//         error.response?.data?.message || "Failed to update product",
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = async () => {
//     Alert.alert(
//       "Delete Product",
//       "Are you sure you want to delete this product?",
//       [
//         { text: "Cancel", style: "cancel" },
//         {
//           text: "Delete",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               await ProductService.deleteProduct(id);
//               Alert.alert("Success", "Product deleted");
//               router.back();
//             } catch (error) {
//               Alert.alert(
//                 "Error",
//                 error.response?.data?.message || "Failed to delete product",
//               );
//             }
//           },
//         },
//       ],
//     );
//   };

//   const handleAdjustStock = async () => {
//     if (adjustQuantity === 0) {
//       Alert.alert("Error", "Please enter a quantity");
//       return;
//     }
//     if (!adjustReason.trim()) {
//       Alert.alert("Error", "Please enter a reason");
//       return;
//     }

//     setSaving(true);
//     try {
//       const result = await InventoryService.adjustStock(
//         id,
//         adjustQuantity,
//         adjustReason.trim(),
//       );
//       Alert.alert(
//         "Success",
//         `Stock adjusted from ${result.previousQuantity} to ${result.newQuantity}`,
//         [
//           {
//             text: "OK",
//             onPress: () => {
//               setShowAdjustModal(false);
//               setAdjustQuantity(0);
//               setAdjustReason("");
//               fetchProduct();
//             },
//           },
//         ],
//       );
//     } catch (error) {
//       Alert.alert(
//         "Error",
//         error.response?.data?.message || "Failed to adjust stock",
//       );
//     } finally {
//       setSaving(false);
//     }
//   };

//   // Navigation handlers
//   const navigateToInventory = () => {
//     router.push(`/products/${id}/inventory`);
//   };

//   const navigateToMovements = () => {
//     router.push(`/products/${id}/movements`);
//   };

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   if (!product) {
//     return (
//       <View style={styles.errorContainer}>
//         <AlertCircle size={48} color={Colors.gray300} />
//         <Text style={styles.errorText}>Product not found</Text>
//         <TouchableOpacity
//           style={styles.errorButton}
//           onPress={() => router.back()}
//         >
//           <Text style={styles.errorButtonText}>Go Back</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <CustomHeader title="Product Details" />
//       <View style={styles.card}>
//         <View style={styles.header}>
//           <View style={styles.headerLeft}>
//             <View style={styles.iconContainer}>
//               <Package size={24} color={Colors.primary} />
//             </View>
//             <View style={styles.headerInfo}>
//               <Text style={styles.productName}>{product.name}</Text>
//               <Text style={styles.productSku}>SKU: {product.sku}</Text>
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

//         {/* Quick Navigation Links */}
//         <View style={styles.quickNavContainer}>
//           <TouchableOpacity
//             style={styles.quickNavButton}
//             onPress={navigateToInventory}
//           >
//             <Package size={20} color={Colors.primary} />
//             <Text style={styles.quickNavText}>Inventory</Text>
//             <ArrowRight size={16} color={Colors.gray400} />
//           </TouchableOpacity>
//           <TouchableOpacity
//             style={styles.quickNavButton}
//             onPress={navigateToMovements}
//           >
//             <History size={20} color={Colors.primary} />
//             <Text style={styles.quickNavText}>Movements</Text>
//             <ArrowRight size={16} color={Colors.gray400} />
//           </TouchableOpacity>
//         </View>

//         <View style={styles.inventoryCard}>
//           <View style={styles.inventoryItem}>
//             <Text style={styles.inventoryLabel}>Current Stock</Text>
//             <Text style={styles.inventoryValue}>
//               {product.inventory?.quantity || 0}
//             </Text>
//           </View>
//           <View style={styles.inventoryItem}>
//             <Text style={styles.inventoryLabel}>Reserved</Text>
//             <Text style={styles.inventoryValue}>
//               {product.inventory?.reservedQuantity || 0}
//             </Text>
//           </View>
//           <View style={styles.inventoryItem}>
//             <Text style={styles.inventoryLabel}>Available</Text>
//             <Text style={styles.inventoryValue}>
//               {(product.inventory?.quantity || 0) -
//                 (product.inventory?.reservedQuantity || 0)}
//             </Text>
//           </View>
//           <View style={styles.inventoryItem}>
//             <Text style={styles.inventoryLabel}>Unit Price</Text>
//             <Text style={[styles.inventoryValue, styles.priceValue]}>
//               {formatCurrency(product.unitPrice)}
//             </Text>
//           </View>
//         </View>

//         {product.inventory && (
//           <View style={styles.initialStockInfo}>
//             <Info size={16} color={Colors.primary} />
//             <Text style={styles.initialStockText}>
//               Initial Stock: {product.inventory.quantity || 0} units
//               {product.inventory.lastCounted &&
//                 ` • Last Counted: ${formatDate(product.inventory.lastCounted)}`}
//             </Text>
//           </View>
//         )}

//         <TouchableOpacity
//           style={styles.adjustButton}
//           onPress={() => setShowAdjustModal(true)}
//         >
//           <Text style={styles.adjustButtonText}>Adjust Stock</Text>
//         </TouchableOpacity>

//         {isEditing ? (
//           <View style={styles.editForm}>
//             <View style={styles.field}>
//               <Text style={styles.label}>Name *</Text>
//               <TextInput
//                 style={styles.input}
//                 value={formData.name}
//                 onChangeText={(text) =>
//                   setFormData({ ...formData, name: text })
//                 }
//               />
//             </View>
//             <View style={styles.field}>
//               <Text style={styles.label}>SKU *</Text>
//               <TextInput
//                 style={styles.input}
//                 value={formData.sku}
//                 onChangeText={(text) =>
//                   setFormData({ ...formData, sku: text.toUpperCase() })
//                 }
//               />
//             </View>
//             <View style={styles.field}>
//               <Text style={styles.label}>Description</Text>
//               <TextInput
//                 style={[styles.input, styles.textArea]}
//                 value={formData.description}
//                 onChangeText={(text) =>
//                   setFormData({ ...formData, description: text })
//                 }
//                 multiline
//                 numberOfLines={3}
//               />
//             </View>
//             <View style={styles.row}>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Category *</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.category}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, category: text })
//                   }
//                 />
//               </View>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Sub Category</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.subCategory}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, subCategory: text })
//                   }
//                 />
//               </View>
//             </View>
//             <View style={styles.field}>
//               <Text style={styles.label}>Brand</Text>
//               <TextInput
//                 style={styles.input}
//                 value={formData.brand}
//                 onChangeText={(text) =>
//                   setFormData({ ...formData, brand: text })
//                 }
//               />
//             </View>
//             <View style={styles.row}>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Unit Price *</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.unitPrice}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, unitPrice: text })
//                   }
//                   keyboardType="decimal-pad"
//                 />
//               </View>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Cost Price</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.costPrice}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, costPrice: text })
//                   }
//                   keyboardType="decimal-pad"
//                 />
//               </View>
//             </View>
//             <View style={styles.row}>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Tax Rate %</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.taxRate}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, taxRate: text })
//                   }
//                   keyboardType="numeric"
//                 />
//               </View>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Min Stock Level</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.minStockLevel}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, minStockLevel: text })
//                   }
//                   keyboardType="numeric"
//                 />
//               </View>
//             </View>
//             <View style={styles.row}>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Max Stock Level</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.maxStockLevel}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, maxStockLevel: text })
//                   }
//                   keyboardType="numeric"
//                 />
//               </View>
//               <View style={[styles.field, styles.halfField]}>
//                 <Text style={styles.label}>Unit of Measure</Text>
//                 <TextInput
//                   style={styles.input}
//                   value={formData.unitOfMeasure}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, unitOfMeasure: text })
//                   }
//                 />
//               </View>
//             </View>
//             <View style={styles.buttonRow}>
//               <TouchableOpacity
//                 style={[styles.button, styles.cancelButton]}
//                 onPress={() => {
//                   setIsEditing(false);
//                   fetchProduct();
//                 }}
//               >
//                 <Text style={styles.cancelButtonText}>Cancel</Text>
//               </TouchableOpacity>
//               <TouchableOpacity
//                 style={[
//                   styles.button,
//                   styles.submitButton,
//                   saving && styles.buttonDisabled,
//                 ]}
//                 onPress={handleSave}
//                 disabled={saving}
//               >
//                 <Text style={styles.submitButtonText}>
//                   {saving ? "Saving..." : "Save"}
//                 </Text>
//               </TouchableOpacity>
//             </View>
//           </View>
//         ) : (
//           <View style={styles.detailsContainer}>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Description</Text>
//               <Text style={styles.detailValue}>
//                 {product.description || "No description"}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Category</Text>
//               <Text style={styles.detailValue}>{product.category}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Sub Category</Text>
//               <Text style={styles.detailValue}>
//                 {product.subCategory || "N/A"}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Brand</Text>
//               <Text style={styles.detailValue}>{product.brand || "N/A"}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Cost Price</Text>
//               <Text style={styles.detailValue}>
//                 {product.costPrice ? formatCurrency(product.costPrice) : "N/A"}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Tax Rate</Text>
//               <Text style={styles.detailValue}>{product.taxRate || 0}%</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Unit of Measure</Text>
//               <Text style={styles.detailValue}>
//                 {product.unitOfMeasure || "each"}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Min Stock Level</Text>
//               <Text style={styles.detailValue}>
//                 {product.minStockLevel || 5}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Max Stock Level</Text>
//               <Text style={styles.detailValue}>
//                 {product.maxStockLevel || "N/A"}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Created</Text>
//               <Text style={styles.detailValue}>
//                 {formatDate(product.createdAt)}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Status</Text>
//               <Text
//                 style={[
//                   styles.detailValue,
//                   product.isActive ? styles.activeText : styles.inactiveText,
//                 ]}
//               >
//                 {product.isActive ? "Active" : "Inactive"}
//               </Text>
//             </View>
//           </View>
//         )}
//       </View>

//       {/* Stock Adjustment Modal */}
//       <Modal visible={showAdjustModal} animationType="slide" transparent={true}>
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalContent}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>Adjust Stock</Text>
//               <TouchableOpacity
//                 onPress={() => {
//                   setShowAdjustModal(false);
//                   setAdjustQuantity(0);
//                   setAdjustReason("");
//                 }}
//               >
//                 <X size={24} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>

//             <View style={styles.modalBody}>
//               <View style={styles.modalProductInfo}>
//                 <Text style={styles.modalProductName}>{product?.name}</Text>
//                 <Text style={styles.modalProductSku}>SKU: {product?.sku}</Text>
//                 <View style={styles.modalStockInfo}>
//                   <Text style={styles.modalStockLabel}>Current Stock:</Text>
//                   <Text style={styles.modalStockValue}>
//                     {product?.inventory?.quantity || 0}
//                   </Text>
//                 </View>
//                 <View style={styles.modalStockInfo}>
//                   <Text style={styles.modalStockLabel}>Reserved:</Text>
//                   <Text style={styles.modalStockValue}>
//                     {product?.inventory?.reservedQuantity || 0}
//                   </Text>
//                 </View>
//                 <View style={styles.modalStockInfo}>
//                   <Text style={styles.modalStockLabel}>Available:</Text>
//                   <Text
//                     style={[styles.modalStockValue, styles.modalStockAvailable]}
//                   >
//                     {(product?.inventory?.quantity || 0) -
//                       (product?.inventory?.reservedQuantity || 0)}
//                   </Text>
//                 </View>
//                 <View style={styles.modalStockInfo}>
//                   <Text style={styles.modalStockLabel}>Reorder Point:</Text>
//                   <Text style={styles.modalStockValue}>
//                     {product?.minStockLevel || 5}
//                   </Text>
//                 </View>
//               </View>

//               <View style={styles.field}>
//                 <Text style={styles.label}>Adjustment Quantity</Text>
//                 <View style={styles.quantityRow}>
//                   <TouchableOpacity
//                     style={styles.quantityButton}
//                     onPress={() => setAdjustQuantity((prev) => prev - 1)}
//                   >
//                     <Minus size={20} color={Colors.gray500} />
//                   </TouchableOpacity>
//                   <TextInput
//                     style={styles.quantityInput}
//                     keyboardType="numeric"
//                     value={String(adjustQuantity)}
//                     onChangeText={(text) =>
//                       setAdjustQuantity(parseInt(text) || 0)
//                     }
//                   />
//                   <TouchableOpacity
//                     style={styles.quantityButton}
//                     onPress={() => setAdjustQuantity((prev) => prev + 1)}
//                   >
//                     <Plus size={20} color={Colors.gray500} />
//                   </TouchableOpacity>
//                 </View>
//                 <Text style={styles.helperText}>
//                   ➕ Positive to add, ➖ negative to remove
//                 </Text>
//               </View>

//               <View style={styles.field}>
//                 <Text style={styles.label}>
//                   Reason <Text style={styles.required}>*</Text>
//                 </Text>
//                 <TextInput
//                   style={styles.reasonInput}
//                   placeholder="Enter reason for adjustment"
//                   value={adjustReason}
//                   onChangeText={setAdjustReason}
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
//                     setAdjustQuantity(0);
//                     setAdjustReason("");
//                   }}
//                 >
//                   <Text style={styles.cancelButtonText}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[
//                     styles.button,
//                     styles.submitButton,
//                     saving && styles.buttonDisabled,
//                   ]}
//                   onPress={handleAdjustStock}
//                   disabled={saving}
//                 >
//                   {saving ? (
//                     <ActivityIndicator color={Colors.white} size="small" />
//                   ) : (
//                     <Text style={styles.submitButtonText}>Adjust Stock</Text>
//                   )}
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </View>
//         </View>
//       </Modal>
//     </ScrollView>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   content: { padding: Spacing.md },
//   loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
//   errorContainer: {
//     flex: 1,
//     justifyContent: "center",
//     alignItems: "center",
//     padding: Spacing["2xl"],
//   },
//   errorText: {
//     fontSize: Typography.lg,
//     color: Colors.gray500,
//     marginTop: Spacing.md,
//   },
//   errorButton: {
//     marginTop: Spacing.md,
//     paddingHorizontal: Spacing["2xl"],
//     paddingVertical: Spacing.md,
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//   },
//   errorButtonText: { color: Colors.white, fontWeight: "600" },
//   card: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing["2xl"],
//     ...Shadows.sm,
//   },
//   header: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: Spacing.md,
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
//   productName: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   productSku: { fontSize: Typography.sm, color: Colors.gray500 },
//   headerActions: { flexDirection: "row" },
//   actionButton: { padding: Spacing.sm },
//   quickNavContainer: {
//     flexDirection: "row",
//     gap: Spacing.sm,
//     marginBottom: Spacing.md,
//   },
//   quickNavButton: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "space-between",
//     backgroundColor: Colors.gray50,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.lg,
//     borderWidth: 1,
//     borderColor: Colors.gray200,
//   },
//   quickNavText: {
//     fontSize: Typography.sm,
//     fontWeight: "500",
//     color: Colors.gray700,
//     flex: 1,
//     marginLeft: Spacing.sm,
//   },
//   inventoryCard: {
//     backgroundColor: Colors.gray50,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     flexDirection: "row",
//     flexWrap: "wrap",
//   },
//   inventoryItem: { width: "50%", paddingVertical: Spacing.xs },
//   inventoryLabel: { fontSize: Typography.xs, color: Colors.gray500 },
//   inventoryValue: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   priceValue: { color: Colors.primary },
//   initialStockInfo: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.primary + "10",
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.lg,
//     marginBottom: Spacing.md,
//   },
//   initialStockText: {
//     fontSize: Typography.sm,
//     color: Colors.primary,
//     marginLeft: Spacing.sm,
//     flex: 1,
//   },
//   adjustButton: {
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//     paddingVertical: Spacing.sm,
//     alignItems: "center",
//     marginBottom: Spacing.md,
//   },
//   adjustButtonText: { color: Colors.white, fontWeight: "600" },
//   editForm: { gap: Spacing.md },
//   field: { marginBottom: Spacing.sm },
//   halfField: { flex: 1 },
//   row: { flexDirection: "row", gap: Spacing.sm },
//   label: {
//     fontSize: Typography.sm,
//     fontWeight: "500",
//     color: Colors.gray700,
//     marginBottom: Spacing.xs,
//   },
//   input: {
//     borderWidth: 1,
//     borderColor: Colors.gray300,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     fontSize: Typography.md,
//   },
//   textArea: { height: 80, textAlignVertical: "top" },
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
//   detailsContainer: { gap: Spacing.sm },
//   detailRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     paddingVertical: Spacing.xs,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray100,
//   },
//   detailLabel: { fontSize: Typography.sm, color: Colors.gray600 },
//   detailValue: {
//     fontSize: Typography.sm,
//     color: Colors.gray900,
//     flex: 1,
//     textAlign: "right",
//   },
//   activeText: { color: Colors.success },
//   inactiveText: { color: Colors.error },
//   modalOverlay: {
//     flex: 1,
//     backgroundColor: "rgba(0,0,0,0.5)",
//     justifyContent: "flex-end",
//   },
//   modalContent: {
//     backgroundColor: Colors.white,
//     borderTopLeftRadius: BorderRadius["3xl"],
//     borderTopRightRadius: BorderRadius["3xl"],
//     padding: Spacing["2xl"],
//     maxHeight: "85%",
//   },
//   modalHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginBottom: Spacing.md,
//   },
//   modalTitle: {
//     fontSize: Typography.xl,
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   modalBody: { gap: Spacing.md },
//   modalProductInfo: {
//     backgroundColor: Colors.gray50,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//   },
//   modalProductName: {
//     fontSize: Typography.md,
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   modalProductSku: { fontSize: Typography.sm, color: Colors.gray500 },
//   modalStockInfo: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginTop: 2,
//   },
//   modalStockLabel: { fontSize: Typography.sm, color: Colors.gray500 },
//   modalStockValue: {
//     fontSize: Typography.sm,
//     fontWeight: "500",
//     color: Colors.gray900,
//   },
//   modalStockAvailable: { color: Colors.primary },
//   quantityRow: { flexDirection: "row", alignItems: "center" },
//   quantityButton: {
//     width: 44,
//     height: 44,
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   quantityInput: {
//     flex: 1,
//     textAlign: "center",
//     fontSize: Typography.xl,
//     fontWeight: "bold",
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
//     textAlignVertical: "top",
//   },
//   required: { color: Colors.error },
// });





















// app/(app)/(stacks)/products/[id].jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Package, Edit, Trash2, MapPin, DollarSign, Box, Tag, AlertCircle,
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
import { PermissionAction } from '../../../../../components/rbac/PermissionKit';
import { Permissions } from '../../../../../constants/roles';
import BarcodePreview from '../../../../../components/barcode/BarcodePreview';
import PrintLabelModal from '../../../../../components/barcode/PrintLabelModal';
import BarcodeService from '../../../../../services/barcodeService';
import { useSubscription } from '../../../../../hooks/useSubscription';
import useUpgradePromptStore from '../../../../../stores/upgradePromptStore';
import { Printer, RefreshCw, Barcode, Crown } from 'lucide-react-native';

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { format } = useCurrency();
  const { hasFeature, planCode } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);
  const canConfigureBarcode = hasFeature('barcodeConfiguration');
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [printModalVisible, setPrintModalVisible] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleRegenerateBarcode = () => {
    Alert.alert(
      'Regenerate Product Barcode?',
      'A new unique barcode will be assigned to this product. Existing printed labels with the old barcode will be archived. Historical transactions remain unaffected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Regenerate',
          style: 'destructive',
          onPress: async () => {
            setRegenerating(true);
            try {
              await BarcodeService.regenerateBarcode(id, {
                reason: 'Authorized regeneration from product details',
                keepOldActive: false,
              });
              await loadProduct();
              Alert.alert('Barcode Regenerated', 'A new unique barcode has been assigned.');
            } catch (err) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to regenerate barcode');
            } finally {
              setRegenerating(false);
            }
          },
        },
      ],
    );
  };

  const loadProduct = React.useCallback(async () => {
    try {
      const res = await api.get(`/products/${id}`);
      setProduct(res.data.data);
    } catch {
      Alert.alert('Error', 'Failed to load product');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const { useFocusEffect } = require('expo-router');
  useFocusEffect(
    React.useCallback(() => {
      loadProduct();
    }, [loadProduct]),
  );

  const handleDelete = () => {
    Alert.alert(
      'Delete product',
      `Deactivate "${product.name}"? The product can be reactivated later, but it will be hidden from lists.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await api.delete(`/products/${id}`);
              Alert.alert('Product deactivated', '', [
                { text: 'OK', onPress: () => router.back() },
              ]);
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed to delete');
            } finally {
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Product" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }
  if (!product) {
    return (
      <Screen header={<ScreenHeader title="Product" showBack />}>
        <View style={styles.center}><Text>Product not found</Text></View>
      </Screen>
    );
  }

  const inventory = product.inventory?.quantity ?? 0;
  const reserved = product.inventory?.reservedQuantity ?? 0;
  const available = inventory - reserved;
  const reorder = product.minStockLevel || 5;
  const isOut = inventory === 0;
  const isLow = inventory <= reorder;

  // Custom pricing fields — everything not unitPrice/costPrice/taxRate
  const customPricing = Object.entries(product.customPricing || {})
    .filter(([k]) => !['unitPrice', 'costPrice', 'taxRate'].includes(k))
    .filter(([, v]) => v !== undefined && v !== null);

  // Custom fields
  const customFields = Object.entries(product.customFields || {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '');

  return (
    <Screen
      header={
        <ScreenHeader
          title="Product"
          showBack
          rightAction={
            <PermissionAction
              anyOf={[Permissions.PRODUCT_UPDATE]}
              compact
              restrictedTitle="Cannot Edit Product"
              restrictedMessage="Your current role can view product details, but does not have permission to edit products. Contact your business administrator for assistance."
              onPress={() => router.push(`/products/${id}/edit`)}
              style={styles.headerBtn}
            >
              <Edit size={20} color={colors.primary} />
            </PermissionAction>
          }
        />
      }
    >
      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero */}
        <Card style={styles.heroCard}>
          {(() => {
            const imgUri =
              product.activeImageVersion === 'ORIGINAL'
                ? product.originalImageUrl || product.imageUrl || product.enhancedImageUrl
                : product.enhancedImageUrl || product.originalImageUrl || product.imageUrl;
            return imgUri ? (
              <View
                style={{
                  width: '100%',
                  height: 200,
                  backgroundColor: '#F8FAFC',
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  marginBottom: 12,
                  padding: 8,
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                <Image
                  source={{ uri: imgUri }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="contain"
                />
              </View>
            ) : null;
          })()}
          <View style={styles.heroRow}>
            <View style={styles.heroIcon}>
              <Package size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{product.name}</Text>
              <Text style={styles.sku}>SKU: {product.sku}</Text>
              {product.category && (
                <Text style={styles.category}>{product.category}</Text>
              )}
            </View>
          </View>
          <View style={[
            styles.statusRow,
            { backgroundColor: isOut ? colors.errorSoft : isLow ? colors.warningSoft : colors.successSoft },
          ]}>
            {isOut ? <AlertCircle size={16} color={colors.error} /> : null}
            <Text style={[
              styles.statusText,
              { color: isOut ? colors.error : isLow ? colors.warning : colors.success },
            ]}>
              {isOut ? 'Out of stock' : isLow ? 'Low stock' : 'In stock'}
            </Text>
          </View>
        </Card>

        {/* Barcode Card — full config & label print for Pro/Enterprise; locked Pro prompt for Free/Basic */}
        {canConfigureBarcode ? (
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Barcode size={18} color={colors.gray[600]} />
            <Text style={styles.sectionTitle}>Product Barcode</Text>
          </View>
          <BarcodePreview
            value={product.barcode || product.sku}
            productName={product.name}
            sku={product.sku}
            priceText={format(product.unitPrice)}
          />
          {product.barcodePrintCount > 0 && (
            <Text style={{ fontSize: 11.5, color: colors.gray[500], marginTop: 8, textAlign: 'center' }}>
              Printed {product.barcodePrintCount} {product.barcodePrintCount === 1 ? 'label' : 'labels'}
              {product.lastBarcodePrintedAt
                ? ` · Last printed ${new Date(product.lastBarcodePrintedAt).toLocaleDateString()}`
                : ''}
            </Text>
          )}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <TouchableOpacity
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                height: 42,
                borderRadius: 10,
                backgroundColor: colors.primary,
              }}
              onPress={() => setPrintModalVisible(true)}
            >
              <Printer size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>Print Label</Text>
            </TouchableOpacity>
            <PermissionAction
              anyOf={[Permissions.PRODUCT_UPDATE]}
              compact
              restrictedTitle="Cannot Regenerate Barcode"
              restrictedMessage="Your role does not have permission to regenerate product barcodes."
              onPress={handleRegenerateBarcode}
              disabled={regenerating}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                height: 42,
                paddingHorizontal: 14,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: '#FFFFFF',
              }}
            >
              <RefreshCw size={15} color={colors.gray[700]} />
              <Text style={{ color: colors.gray[700], fontWeight: '600', fontSize: 12.5 }}>
                {regenerating ? 'Updating…' : 'Regenerate'}
              </Text>
            </PermissionAction>
          </View>
        </Card>
        ) : (
          <TouchableOpacity
            onPress={() =>
              showUpgrade({
                code: 'FEATURE_NOT_INCLUDED',
                feature: 'barcodeConfiguration',
                featureLabel: 'Barcode Configuration & Label Printing',
                currentPlan: planCode || 'FREE',
                requiredPlan: 'PRO',
                message: 'Your product already has an auto-generated barcode. Upgrade to Professional to configure barcode formats, print physical labels, and manage bulk labels.',
              })
            }
          >
            <Card style={[styles.section, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A', borderWidth: 1 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Crown size={20} color="#D97706" />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#92400E' }}>
                    Barcode Labels & Configuration · Pro Feature
                  </Text>
                  <Text style={{ fontSize: 11.5, color: '#B45309', marginTop: 2 }}>
                    Tap to unlock custom barcode labels, bulk printing, and format settings on Professional.
                  </Text>
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        )}

        <PrintLabelModal
          visible={printModalVisible}
          product={product}
          priceText={format(product.unitPrice)}
          onClose={() => {
            setPrintModalVisible(false);
            loadProduct();
          }}
        />

        {/* Pricing */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <DollarSign size={18} color={colors.gray[600]} />
            <Text style={styles.sectionTitle}>Pricing</Text>
          </View>
          <PriceRow label="Retail price" value={format(product.unitPrice)} />
          {product.costPrice > 0 && (
            <PriceRow label="Cost price" value={format(product.costPrice)} />
          )}
          <PriceRow label="Tax rate" value={`${product.taxRate || 0}%`} />
          {customPricing.map(([k, v]) => (
            <PriceRow key={k} label={humanize(k)} value={format(v)} />
          ))}
        </Card>

        {/* Inventory */}
        <Card style={styles.section}>
          <View style={styles.sectionHeader}>
            <Box size={18} color={colors.gray[600]} />
            <Text style={styles.sectionTitle}>Inventory</Text>
          </View>
          <View style={styles.statGrid}>
            <StatCell label="In stock" value={inventory} />
            <StatCell label="Reserved" value={reserved} />
            <StatCell label="Available" value={available} highlight />
            <StatCell label="Reorder at" value={reorder} />
          </View>
        </Card>

        {/* Warehouse location */}
        {product.warehouseLocation && (product.warehouseLocation.aisle || product.warehouseLocation.shelf) && (
          <Card style={styles.section}>
            <View style={styles.sectionHeader}>
              <MapPin size={18} color={colors.gray[600]} />
              <Text style={styles.sectionTitle}>Location</Text>
            </View>
            <View style={styles.locationGrid}>
              <LocationCell label="Aisle" value={product.warehouseLocation.aisle} />
              <LocationCell label="Shelf" value={product.warehouseLocation.shelf} />
              <LocationCell label="Bin" value={product.warehouseLocation.bin} />
            </View>
          </Card>
        )}

        {/* Custom fields */}
        {customFields.length > 0 && (
          <Card style={styles.section}>
            <View style={styles.sectionHeader}>
              <Tag size={18} color={colors.gray[600]} />
              <Text style={styles.sectionTitle}>Details</Text>
            </View>
            {customFields.map(([k, v]) => (
              <DetailRow key={k} label={humanize(k)} value={String(v)} />
            ))}
          </Card>
        )}

        {/* Description */}
        {product.description && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={styles.description}>{product.description}</Text>
          </Card>
        )}

        {/* Metadata */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Product info</Text>
          <DetailRow label="Created" value={formatDate(product.createdAt)} />
          {product.updatedAt && <DetailRow label="Updated" value={formatDate(product.updatedAt)} />}
          <DetailRow label="Status" value={product.isActive ? 'Active' : 'Inactive'} />
        </Card>

        {/* Universal Pricing Engine shortcut — mixed-access */}
        <PermissionAction
          anyOf={[Permissions.PRICING_UPDATE, Permissions.PRICING_CREATE, Permissions.PRICING_MANAGE_SETTINGS]}
          restrictedTitle="Pricing Configuration Restricted"
          restrictedMessage="Your current role does not have permission to configure product pricing rules. Contact your business administrator if you need pricing access."
          onPress={() => router.push(`/(app)/(stacks)/products/${id}/pricing`)}
          style={{
            marginTop: spacing[3],
            backgroundColor: colors.primary,
            borderRadius: radius.lg || 12,
            paddingVertical: 14,
            paddingHorizontal: 16,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color: colors.white, fontWeight: '700', fontSize: 14 }}>
            Configure Universal Pricing
          </Text>
        </PermissionAction>

        {/* Danger zone — mixed-access */}
        <PermissionAction
          anyOf={[Permissions.PRODUCT_DELETE]}
          restrictedTitle="Cannot Deactivate Product"
          restrictedMessage="Your current role can view product details, but does not have permission to delete or deactivate products. Contact your business administrator for assistance."
          onPress={handleDelete}
          disabled={deleting}
          style={{
            marginTop: spacing[3],
            backgroundColor: colors.errorSoft || '#FEF2F2',
            borderWidth: 1,
            borderColor: '#FECACA',
            borderRadius: radius.lg || 12,
            paddingVertical: 13,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <Trash2 size={16} color={colors.error} />
          <Text style={{ color: colors.error, fontWeight: '700', fontSize: 14 }}>
            {deleting ? 'Deactivating…' : 'Deactivate Product'}
          </Text>
        </PermissionAction>
      </ScrollView>
    </Screen>
  );
}

function humanize(key) {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^\w/, (c) => c.toUpperCase())
    .trim();
}

function PriceRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

function StatCell({ label, value, highlight }) {
  return (
    <View style={styles.statCell}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[
        styles.statValue,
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
  sku: { fontSize: typography.size.sm, color: colors.gray[500], marginTop: 2 },
  category: { fontSize: typography.size.xs, color: colors.primary, marginTop: 2 },
  statusRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing[2],
    marginTop: spacing[3],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    alignSelf: 'flex-start',
  },
  statusText: { fontSize: typography.size.sm, fontWeight: typography.weight.semibold },
  section: { marginBottom: spacing[3] },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: spacing[2],
    marginBottom: spacing[3],
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: spacing[2],
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  detailLabel: { fontSize: typography.size.sm, color: colors.gray[600] },
  detailValue: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
    textAlign: 'right',
    flex: 1,
    marginLeft: spacing[3],
  },
  description: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
    lineHeight: 20,
    marginTop: spacing[1],
  },
  statGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: spacing[2],
  },
  statCell: {
    width: '48%',
    backgroundColor: colors.gray[50],
    borderRadius: radius.md,
    padding: spacing[3],
    alignItems: 'center',
  },
  statLabel: { fontSize: typography.size.xs, color: colors.gray[500] },
  statValue: {
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: 2,
  },
  locationGrid: { flexDirection: 'row', gap: spacing[2] },
  locationCell: { flex: 1, alignItems: 'center' },
  locationLabel: { fontSize: typography.size.xs, color: colors.gray[500] },
  locationValue: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: 2,
  },
});