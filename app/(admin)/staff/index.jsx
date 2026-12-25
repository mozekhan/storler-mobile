// // app/(admin)/staff/index.jsx
// import React, { useState, useEffect } from "react";
// import {
//   View,
//   Text,
//   FlatList,
//   TouchableOpacity,
//   TextInput,
//   ActivityIndicator,
//   Alert,
//   RefreshControl,
//   Modal,
//   ScrollView,
//   StyleSheet,
// } from "react-native";
// import { useRouter } from "expo-router";
// import {
//   Search,
//   Plus,
//   Edit,
//   Trash2,
//   Phone,
//   UserPlus,
//   X,
//   Mail,
//   ChevronRight,
//   Shield,
//   Store,
// } from "lucide-react-native";
// import UserService from "../../../services/userService";
// import StoreService from "../../../services/storeService";
// import { formatDate } from "../../../utils/formatters";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../constants/theme";
// import { Roles } from "../../../constants/roles";
// import CustomHeader from "../../../components/ui/CustomHeader";

// export default function StaffManagement() {
//   const router = useRouter();
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);
//   const [staff, setStaff] = useState([]);
//   const [stores, setStores] = useState([]);
//   const [searchTerm, setSearchTerm] = useState("");
//   const [showModal, setShowModal] = useState(false);
//   const [editingUser, setEditingUser] = useState(null);
//   const [submitting, setSubmitting] = useState(false);
//   const [formData, setFormData] = useState({
//     firstName: "",
//     lastName: "",
//     email: "",
//     password: "",
//     phone: "",
//     role: Roles.SALES_ATTENDANT,
//     storeId: "",
//   });

//   // Track if user is Super Admin
//   const [isSuperAdmin, setIsSuperAdmin] = useState(false);

//   useEffect(() => {
//     fetchData();
//   }, [searchTerm]);

//   const fetchData = async () => {
//     try {
//       const [usersResult, storesResult] = await Promise.all([
//         UserService.getUsers({ search: searchTerm }),
//         StoreService.getStoreOptions(),
//       ]);
//       setStaff(usersResult.users || []);
//       setStores(storesResult || []);
//     } catch (error) {
//       Alert.alert("Error", "Failed to load data");
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   const onRefresh = () => {
//     setRefreshing(true);
//     fetchData();
//   };

//   const handleSave = async () => {
//     if (!formData.firstName || !formData.lastName || !formData.email) {
//       Alert.alert("Error", "Please fill in all required fields");
//       return;
//     }

//     // Validate store selection for non-super-admin roles
//     if (formData.role !== Roles.SUPER_ADMIN && !formData.storeId) {
//       Alert.alert("Error", "Please select a store for this user");
//       return;
//     }

//     setSubmitting(true);
//     try {
//       const payload = {
//         firstName: formData.firstName,
//         lastName: formData.lastName,
//         email: formData.email,
//         phone: formData.phone,
//         role: formData.role,
//       };

//       // Only include storeId for non-super-admin roles
//       if (formData.role !== Roles.SUPER_ADMIN) {
//         payload.storeId = formData.storeId;
//       }

//       if (editingUser) {
//         await UserService.updateUser(editingUser._id, payload);
//         Alert.alert("Success", "Staff updated successfully");
//       } else {
//         if (!formData.password) {
//           Alert.alert("Error", "Password is required for new users");
//           setSubmitting(false);
//           return;
//         }
//         payload.password = formData.password;
//         await UserService.createUser(payload);
//         Alert.alert("Success", "Staff created successfully");
//       }
//       setShowModal(false);
//       setEditingUser(null);
//       resetForm();
//       fetchData();
//     } catch (error) {
//       Alert.alert(
//         "Error",
//         error.response?.data?.message || "Failed to save staff"
//       );
//     } finally {
//       setSubmitting(false);
//     }
//   };

//   const resetForm = () => {
//     setFormData({
//       firstName: "",
//       lastName: "",
//       email: "",
//       password: "",
//       phone: "",
//       role: Roles.SALES_ATTENDANT,
//       storeId: "",
//     });
//     setIsSuperAdmin(false);
//   };

//   const handleEdit = (user) => {
//     setEditingUser(user);
//     const isSuperAdminRole = user.role === Roles.SUPER_ADMIN;
//     setIsSuperAdmin(isSuperAdminRole);
    
//     setFormData({
//       firstName: user.firstName,
//       lastName: user.lastName,
//       email: user.email,
//       password: "",
//       phone: user.phone || "",
//       role: user.role,
//       // Super Admin doesn't have a storeId
//       storeId: isSuperAdminRole ? "" : (user.storeId?._id || user.storeId || ""),
//     });
//     setShowModal(true);
//   };

//   const handleDelete = (id) => {
//     Alert.alert(
//       "Deactivate Staff",
//       "Are you sure you want to deactivate this staff member?",
//       [
//         { text: "Cancel", style: "cancel" },
//         {
//           text: "Deactivate",
//           style: "destructive",
//           onPress: async () => {
//             try {
//               await UserService.deleteUser(id);
//               Alert.alert("Success", "Staff deactivated");
//               fetchData();
//             } catch (error) {
//               Alert.alert("Error", "Failed to deactivate staff");
//             }
//           },
//         },
//       ]
//     );
//   };

//   const getRoleColor = (role) => {
//     const colors = {
//       SUPER_ADMIN: styles.roleSuperAdmin,
//       ADMIN: styles.roleAdmin,
//       SALES_MANAGER: styles.roleSalesManager,
//       SALES_ATTENDANT: styles.roleSalesAttendant,
//       FINANCE_MANAGER: styles.roleFinanceManager,
//       FINANCE_CASHIER: styles.roleFinanceCashier,
//       WAREHOUSE_MANAGER: styles.roleWarehouseManager,
//       WAREHOUSE_STAFF: styles.roleWarehouseStaff,
//     };
//     return colors[role] || styles.roleDefault;
//   };

//   const getRoleTextColor = (role) => {
//     const colors = {
//       SUPER_ADMIN: styles.roleSuperAdminText,
//       ADMIN: styles.roleAdminText,
//       SALES_MANAGER: styles.roleSalesManagerText,
//       SALES_ATTENDANT: styles.roleSalesAttendantText,
//       FINANCE_MANAGER: styles.roleFinanceManagerText,
//       FINANCE_CASHIER: styles.roleFinanceCashierText,
//       WAREHOUSE_MANAGER: styles.roleWarehouseManagerText,
//       WAREHOUSE_STAFF: styles.roleWarehouseStaffText,
//     };
//     return colors[role] || styles.roleDefaultText;
//   };

//   const renderStaff = ({ item }) => {
//     const roleStyle = getRoleColor(item.role);
//     const roleTextStyle = getRoleTextColor(item.role);
//     const isActive = item.isActive !== false;
//     const isSuperAdminRole = item.role === Roles.SUPER_ADMIN;

//     return (
//       <TouchableOpacity
//         style={styles.staffItem}
//         onPress={() => router.push(`/(admin)/staff/${item._id}`)}
//         activeOpacity={0.7}
//       >
//         <View style={styles.staffItemRow}>
//           <View style={styles.avatarContainer}>
//             <Text style={styles.avatarText}>
//               {item.firstName?.[0]}
//               {item.lastName?.[0]}
//             </Text>
//           </View>
//           <View style={styles.staffItemInfo}>
//             <Text style={styles.staffItemName}>
//               {item.firstName} {item.lastName}
//             </Text>
//             <View style={styles.staffItemDetails}>
//               <Mail size={14} color={Colors.gray400} />
//               <Text style={styles.staffItemEmail}>{item.email}</Text>
//             </View>
//             <View style={styles.staffItemDetails}>
//               <Phone size={14} color={Colors.gray400} />
//               <Text style={styles.staffItemPhone}>
//                 {item.phone || "No phone"}
//               </Text>
//             </View>
//           </View>
//           <View style={styles.staffItemRight}>
//             <View style={[styles.roleBadge, roleStyle]}>
//               <Text style={[styles.roleBadgeText, roleTextStyle]}>
//                 {item.role.replace("_", " ")}
//               </Text>
//             </View>
//             <View
//               style={[
//                 styles.statusBadge,
//                 isActive ? styles.statusActive : styles.statusInactive,
//               ]}
//             >
//               <Text
//                 style={[
//                   styles.statusText,
//                   isActive
//                     ? styles.statusActiveText
//                     : styles.statusInactiveText,
//                 ]}
//               >
//                 {isActive ? "Active" : "Inactive"}
//               </Text>
//             </View>
//           </View>
//         </View>
//         <View style={styles.staffItemFooter}>
//           <Text style={styles.staffItemStore}>
//             {isSuperAdminRole ? (
//               <View style={styles.allStoresBadge}>
//                 <Shield size={12} color={Colors.primary} />
//                 <Text style={styles.allStoresText}>All Stores</Text>
//               </View>
//             ) : (
//               item.storeId?.name || "No Store"
//             )}
//           </Text>
//           <View style={styles.staffItemActions}>
//             <TouchableOpacity
//               style={styles.actionButton}
//               onPress={(e) => {
//                 e.stopPropagation();
//                 handleEdit(item);
//               }}
//             >
//               <Edit size={18} color={Colors.primary} />
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={styles.actionButton}
//               onPress={(e) => {
//                 e.stopPropagation();
//                 handleDelete(item._id);
//               }}
//             >
//               <Trash2 size={18} color={Colors.error} />
//             </TouchableOpacity>
//             <ChevronRight size={18} color={Colors.gray400} />
//           </View>
//         </View>
//       </TouchableOpacity>
//     );
//   };

//   if (loading && !refreshing) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   return (
//     <View style={styles.container}>
//       <CustomHeader title="Staff Management" showBack={true} />

//       <View style={styles.header}>
//         <View style={styles.searchContainer}>
//           <Search size={20} color={Colors.gray400} />
//           <TextInput
//             style={styles.searchInput}
//             placeholder="Search staff..."
//             value={searchTerm}
//             onChangeText={setSearchTerm}
//             placeholderTextColor={Colors.gray400}
//           />
//         </View>
//         <TouchableOpacity
//           style={styles.addButton}
//           onPress={() => {
//             resetForm();
//             setEditingUser(null);
//             setShowModal(true);
//           }}
//         >
//           <UserPlus size={20} color={Colors.white} />
//         </TouchableOpacity>
//       </View>

//       <FlatList
//         style={styles.list}
//         contentContainerStyle={styles.listContent}
//         data={staff}
//         keyExtractor={(item) => item._id}
//         renderItem={renderStaff}
//         refreshControl={
//           <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
//         }
//         ListEmptyComponent={() => (
//           <View style={styles.emptyContainer}>
//             <Text style={styles.emptyText}>No staff members found</Text>
//           </View>
//         )}
//       />

//       <Modal visible={showModal} animationType="slide" transparent={true}>
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalContent}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>
//                 {editingUser ? "Edit Staff" : "Add Staff"}
//               </Text>
//               <TouchableOpacity
//                 onPress={() => {
//                   setShowModal(false);
//                   setEditingUser(null);
//                   resetForm();
//                 }}
//               >
//                 <X size={24} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>

//             <ScrollView
//               style={styles.modalForm}
//               contentContainerStyle={styles.modalFormContent}
//             >
//               <View style={styles.formRow}>
//                 <View style={[styles.formField, styles.halfField]}>
//                   <Text style={styles.formLabel}>First Name *</Text>
//                   <TextInput
//                     style={styles.formInput}
//                     value={formData.firstName}
//                     onChangeText={(text) =>
//                       setFormData({ ...formData, firstName: text })
//                     }
//                     placeholderTextColor={Colors.gray400}
//                   />
//                 </View>
//                 <View style={[styles.formField, styles.halfField]}>
//                   <Text style={styles.formLabel}>Last Name *</Text>
//                   <TextInput
//                     style={styles.formInput}
//                     value={formData.lastName}
//                     onChangeText={(text) =>
//                       setFormData({ ...formData, lastName: text })
//                     }
//                     placeholderTextColor={Colors.gray400}
//                   />
//                 </View>
//               </View>

//               <View style={styles.formField}>
//                 <Text style={styles.formLabel}>Email *</Text>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="email@example.com"
//                   value={formData.email}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, email: text.toLowerCase() })
//                   }
//                   autoCapitalize="none"
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>

//               {!editingUser && (
//                 <View style={styles.formField}>
//                   <Text style={styles.formLabel}>Password *</Text>
//                   <TextInput
//                     style={styles.formInput}
//                     placeholder="Min 8 characters"
//                     value={formData.password}
//                     onChangeText={(text) =>
//                       setFormData({ ...formData, password: text })
//                     }
//                     secureTextEntry
//                     placeholderTextColor={Colors.gray400}
//                   />
//                 </View>
//               )}

//               <View style={styles.formField}>
//                 <Text style={styles.formLabel}>Phone</Text>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="Phone number"
//                   value={formData.phone}
//                   onChangeText={(text) =>
//                     setFormData({ ...formData, phone: text })
//                   }
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>

//               <View style={styles.formField}>
//                 <Text style={styles.formLabel}>Role *</Text>
//                 <View style={styles.rolePicker}>
//                   {Object.values(Roles).map((role) => (
//                     <TouchableOpacity
//                       key={role}
//                       style={[
//                         styles.roleOption,
//                         formData.role === role && styles.roleOptionActive,
//                       ]}
//                       onPress={() => {
//                         setFormData({ ...formData, role });
//                         // If Super Admin is selected, clear storeId
//                         if (role === Roles.SUPER_ADMIN) {
//                           setFormData(prev => ({ ...prev, role, storeId: "" }));
//                           setIsSuperAdmin(true);
//                         } else {
//                           setIsSuperAdmin(false);
//                         }
//                       }}
//                     >
//                       <Text
//                         style={[
//                           styles.roleOptionText,
//                           formData.role === role && styles.roleOptionTextActive,
//                         ]}
//                       >
//                         {role.replace("_", " ")}
//                       </Text>
//                     </TouchableOpacity>
//                   ))}
//                 </View>
//               </View>

//               <View style={styles.formField}>
//                 <Text style={styles.formLabel}>
//                   {formData.role === Roles.SUPER_ADMIN ? "Store Access" : "Store *"}
//                 </Text>
//                 {formData.role === Roles.SUPER_ADMIN ? (
//                   <View style={styles.allStoresContainer}>
//                     <Shield size={20} color={Colors.primary} />
//                     <Text style={styles.allStoresInfo}>
//                       Super Admin has access to <Text style={styles.allStoresHighlight}>ALL stores</Text>
//                     </Text>
//                   </View>
//                 ) : stores.length === 0 ? (
//                   <Text style={styles.noStoreText}>
//                     No stores available. Please create a store first.
//                   </Text>
//                 ) : stores.length === 1 ? (
//                   <Text style={styles.singleStoreText}>
//                     {stores[0].label} (Auto-assigned)
//                   </Text>
//                 ) : (
//                   <View style={styles.storePicker}>
//                     {stores.map((store) => (
//                       <TouchableOpacity
//                         key={store.value}
//                         style={[
//                           styles.storeOption,
//                           formData.storeId === store.value &&
//                             styles.storeOptionActive,
//                         ]}
//                         onPress={() =>
//                           setFormData({ ...formData, storeId: store.value })
//                         }
//                       >
//                         <Text
//                           style={[
//                             styles.storeOptionText,
//                             formData.storeId === store.value &&
//                               styles.storeOptionTextActive,
//                           ]}
//                         >
//                           {store.label}
//                         </Text>
//                       </TouchableOpacity>
//                     ))}
//                   </View>
//                 )}
//               </View>

//               <View style={styles.formButtons}>
//                 <TouchableOpacity
//                   style={[styles.formButton, styles.cancelButton]}
//                   onPress={() => {
//                     setShowModal(false);
//                     setEditingUser(null);
//                     resetForm();
//                   }}
//                 >
//                   <Text style={styles.cancelButtonText}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[
//                     styles.formButton,
//                     styles.submitButton,
//                     submitting && styles.buttonDisabled,
//                   ]}
//                   onPress={handleSave}
//                   disabled={submitting}
//                 >
//                   {submitting ? (
//                     <ActivityIndicator color={Colors.white} size="small" />
//                   ) : (
//                     <Text style={styles.submitButtonText}>
//                       {editingUser ? "Update" : "Create"}
//                     </Text>
//                   )}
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
//   loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
//   header: {
//     backgroundColor: Colors.white,
//     padding: Spacing.md,
//     flexDirection: "row",
//     alignItems: "center",
//     ...Shadows.sm,
//   },
//   searchContainer: {
//     flex: 1,
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.gray100,
//     borderRadius: BorderRadius.lg,
//     paddingHorizontal: Spacing.md,
//   },
//   searchInput: {
//     flex: 1,
//     paddingVertical: Spacing.sm,
//     paddingHorizontal: Spacing.sm,
//     fontSize: Typography.md,
//   },
//   addButton: {
//     marginLeft: Spacing.sm,
//     backgroundColor: Colors.primary,
//     padding: Spacing.md,
//     borderRadius: BorderRadius.lg,
//   },
//   list: { flex: 1 },
//   listContent: { padding: Spacing.md },
//   staffItem: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     ...Shadows.sm,
//   },
//   staffItemRow: { flexDirection: "row", alignItems: "center" },
//   avatarContainer: {
//     width: 48,
//     height: 48,
//     borderRadius: BorderRadius.full,
//     backgroundColor: Colors.primary + "10",
//     alignItems: "center",
//     justifyContent: "center",
//   },
//   avatarText: {
//     color: Colors.primary,
//     fontWeight: "bold",
//     fontSize: Typography.lg,
//   },
//   staffItemInfo: { flex: 1, marginLeft: Spacing.md },
//   staffItemName: {
//     fontSize: Typography.md,
//     fontWeight: "500",
//     color: Colors.gray900,
//   },
//   staffItemDetails: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginTop: 2,
//   },
//   staffItemEmail: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//     marginLeft: 4,
//   },
//   staffItemPhone: {
//     fontSize: Typography.xs,
//     color: Colors.gray500,
//     marginLeft: 4,
//   },
//   staffItemRight: { alignItems: "flex-end" },
//   roleBadge: {
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//     borderRadius: BorderRadius.sm,
//   },
//   roleBadgeText: { fontSize: Typography.xs, fontWeight: "500" },
//   roleSuperAdmin: { backgroundColor: "#8B5CF6" + "20" },
//   roleSuperAdminText: { color: "#8B5CF6" },
//   roleAdmin: { backgroundColor: Colors.primary + "20" },
//   roleAdminText: { color: Colors.primary },
//   roleSalesManager: { backgroundColor: Colors.success + "20" },
//   roleSalesManagerText: { color: Colors.success },
//   roleSalesAttendant: { backgroundColor: "#14B8A6" + "20" },
//   roleSalesAttendantText: { color: "#14B8A6" },
//   roleFinanceManager: { backgroundColor: "#8B5CF6" + "20" },
//   roleFinanceManagerText: { color: "#8B5CF6" },
//   roleFinanceCashier: { backgroundColor: "#06B6D4" + "20" },
//   roleFinanceCashierText: { color: "#06B6D4" },
//   roleWarehouseManager: { backgroundColor: "#F59E0B" + "20" },
//   roleWarehouseManagerText: { color: "#F59E0B" },
//   roleWarehouseStaff: { backgroundColor: "#FCD34D" + "20" },
//   roleWarehouseStaffText: { color: "#92400E" },
//   roleDefault: { backgroundColor: Colors.gray200 },
//   roleDefaultText: { color: Colors.gray700 },
//   statusBadge: {
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//     borderRadius: BorderRadius.sm,
//     marginTop: 4,
//   },
//   statusActive: { backgroundColor: Colors.success + "20" },
//   statusActiveText: { color: Colors.success },
//   statusInactive: { backgroundColor: Colors.error + "20" },
//   statusInactiveText: { color: Colors.error },
//   statusText: { fontSize: Typography.xs, fontWeight: "500" },
//   staffItemFooter: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     marginTop: Spacing.sm,
//     paddingTop: Spacing.sm,
//     borderTopWidth: 1,
//     borderTopColor: Colors.gray100,
//   },
//   staffItemStore: { fontSize: Typography.xs, color: Colors.gray500 },
//   staffItemActions: { flexDirection: "row", alignItems: "center" },
//   actionButton: { padding: Spacing.sm },
//   allStoresBadge: {
//     flexDirection: "row",
//     alignItems: "center",
//     gap: 4,
//   },
//   allStoresText: {
//     fontSize: Typography.xs,
//     color: Colors.primary,
//     fontWeight: "500",
//   },
//   emptyContainer: { paddingVertical: Spacing["4xl"], alignItems: "center" },
//   emptyText: { color: Colors.gray500 },
//   modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)" },
//   modalContent: {
//     flex: 1,
//     marginTop: 60,
//     backgroundColor: Colors.white,
//     borderTopLeftRadius: BorderRadius["3xl"],
//     borderTopRightRadius: BorderRadius["3xl"],
//   },
//   modalHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "center",
//     padding: Spacing.md,
//     borderBottomWidth: 1,
//     borderBottomColor: Colors.gray200,
//   },
//   modalTitle: {
//     fontSize: Typography.lg,
//     fontWeight: "600",
//     color: Colors.gray900,
//   },
//   modalForm: { flex: 1 },
//   modalFormContent: { padding: Spacing.md, paddingBottom: Spacing["3xl"] },
//   formRow: { flexDirection: "row", gap: Spacing.sm },
//   formField: { marginBottom: Spacing.md },
//   halfField: { flex: 1 },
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
//   rolePicker: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
//   roleOption: {
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.sm,
//     backgroundColor: Colors.gray100,
//     minWidth: "30%",
//     alignItems: "center",
//   },
//   roleOptionActive: { backgroundColor: Colors.primary },
//   roleOptionText: { fontSize: Typography.sm, color: Colors.gray700 },
//   roleOptionTextActive: { color: Colors.white },
//   storePicker: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
//   storeOption: {
//     paddingHorizontal: Spacing.md,
//     paddingVertical: Spacing.sm,
//     borderRadius: BorderRadius.sm,
//     backgroundColor: Colors.gray100,
//     minWidth: "45%",
//     alignItems: "center",
//   },
//   storeOptionActive: { backgroundColor: Colors.primary },
//   storeOptionText: { fontSize: Typography.sm, color: Colors.gray700 },
//   storeOptionTextActive: { color: Colors.white },
//   noStoreText: { fontSize: Typography.sm, color: Colors.error },
//   singleStoreText: {
//     fontSize: Typography.sm,
//     color: Colors.primary,
//     fontWeight: "500",
//   },
//   allStoresContainer: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.primary + "10",
//     padding: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     gap: Spacing.sm,
//   },
//   allStoresInfo: {
//     fontSize: Typography.sm,
//     color: Colors.gray700,
//     flex: 1,
//   },
//   allStoresHighlight: {
//     color: Colors.primary,
//     fontWeight: "600",
//   },
//   formButtons: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.md },
//   formButton: {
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
// });























// app/(app)/(stacks)/staff/index.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
  RefreshControl, ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  Search, Plus, Users, ChevronRight, CheckCircle, XCircle,
} from 'lucide-react-native';
import { useBusiness } from '../../../hooks/useBusiness';
import { useAuth } from '../../../hooks/useAuth';
import api from '../../../services/api';
import { UsageLimitIndicator } from '../../../components/subscription';
import { useSubscriptionStore } from '../../../stores/subscriptionStore';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../constants/tokens';
import Screen from '../../../components/ui/Screen';
import ScreenHeader from '../../../components/ui/ScreenHeader';
import EmptyState from '../../../components/ui/EmptyState';

const ROLE_LABELS = {
  BUSINESS_OWNER: 'Business Owner',
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SALES_MANAGER: 'Sales Manager',
  SALES_ATTENDANT: 'Sales Attendant',
  FINANCE_MANAGER: 'Finance Manager',
  FINANCE_CASHIER: 'Finance Cashier',
  WAREHOUSE_MANAGER: 'Warehouse Manager',
  WAREHOUSE_STAFF: 'Warehouse Staff',
};

const ROLE_COLORS = {
  BUSINESS_OWNER: { bg: '#F5F3FF', fg: '#6D28D9' },
  SUPER_ADMIN: { bg: '#F5F3FF', fg: '#6D28D9' },
  ADMIN: { bg: '#EFF6FF', fg: '#1D4ED8' },
  SALES_MANAGER: { bg: '#F0FDF4', fg: '#15803D' },
  SALES_ATTENDANT: { bg: '#F0FDFA', fg: '#0F766E' },
  FINANCE_MANAGER: { bg: '#EEF2FF', fg: '#4338CA' },
  FINANCE_CASHIER: { bg: '#ECFEFF', fg: '#0E7490' },
  WAREHOUSE_MANAGER: { bg: '#FFFBEB', fg: '#B45309' },
  WAREHOUSE_STAFF: { bg: '#FEF3C7', fg: '#92400E' },
};

// Which roles can the current user create
const CAN_CREATE_ROLES = {
  BUSINESS_OWNER: Object.keys(ROLE_LABELS),
  SUPER_ADMIN: Object.keys(ROLE_LABELS),
  ADMIN: ['SALES_MANAGER', 'SALES_ATTENDANT', 'FINANCE_MANAGER', 'FINANCE_CASHIER', 'WAREHOUSE_MANAGER', 'WAREHOUSE_STAFF'],
  SALES_MANAGER: ['SALES_ATTENDANT'],
  FINANCE_MANAGER: ['FINANCE_CASHIER'],
  WAREHOUSE_MANAGER: ['WAREHOUSE_STAFF'],
};

export default function StaffScreen() {
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const { user, can } = useAuth();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(null);
  const requestIdRef = useRef(0);

  const canCreate = user && (CAN_CREATE_ROLES[user.role]?.length || 0) > 0;

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    const rid = ++requestIdRef.current;
    try {
      const params = { limit: 100 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (roleFilter) params.role = roleFilter;
      const res = await api.get('/users', { params });
      if (rid === requestIdRef.current) {
        setStaff(res.data.data?.users || []);
      }
    } catch {} finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [debouncedSearch, roleFilter]);

  useFocusEffect(
    useCallback(() => {
      if (activeBusiness) {
        load();
        useSubscriptionStore.getState().fetchCurrent({ force: true }).catch(() => {});
      }
    }, [activeBusiness, load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
    useSubscriptionStore.getState().fetchCurrent({ force: true }).catch(() => {});
  };

  const renderStaff = ({ item }) => {
    const roleStyle = ROLE_COLORS[item.role] || { bg: colors.gray[100], fg: colors.gray[700] };
    const isActive = item.isActive !== false;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => router.push(`/(admin)/staff/${item._id}`)}
        activeOpacity={0.7}
      >
        <View style={styles.row}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.firstName?.[0]}{item.lastName?.[0]}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.firstName} {item.lastName}</Text>
            <Text style={styles.email}>{item.email}</Text>
            <View style={styles.roleRow}>
              <View style={[styles.roleBadge, { backgroundColor: roleStyle.bg }]}>
                <Text style={[styles.roleBadgeText, { color: roleStyle.fg }]}>
                  {ROLE_LABELS[item.role] || item.role}
                </Text>
              </View>
              {isActive ? (
                <CheckCircle size={14} color={colors.success} />
              ) : (
                <XCircle size={14} color={colors.gray[400]} />
              )}
            </View>
          </View>
          <ChevronRight size={18} color={colors.gray[400]} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader
          title="Staff"
          showBack
          rightAction={
            canCreate && (
              <TouchableOpacity
                onPress={() => router.push('/(admin)/staff/new')}
                style={styles.addBtn}
              >
                <Plus size={20} color={colors.white} />
              </TouchableOpacity>
            )
          }
        />
      }
    >
      <View style={{ paddingHorizontal: spacing[4], marginBottom: spacing[2] }}>
        <UsageLimitIndicator limitKey="staff" label="Staff Members" returnTo="/(admin)/staff" />
      </View>

      <View style={styles.searchWrap}>
        <Search size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or email…"
          value={search}
          onChangeText={setSearch}
          placeholderTextColor={colors.gray[400]}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={styles.chipsScroll}
      >
        <TouchableOpacity
          style={[styles.chip, !roleFilter && styles.chipActive]}
          onPress={() => setRoleFilter(null)}
        >
          <Text style={[styles.chipText, !roleFilter && styles.chipTextActive]}>
            All
          </Text>
        </TouchableOpacity>
        {Object.entries(ROLE_LABELS).map(([role, label]) => {
          const isActive = roleFilter === role;
          return (
            <TouchableOpacity
              key={role}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setRoleFilter(isActive ? null : role)}
            >
              <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={staff}
        keyExtractor={(s) => s._id}
        renderItem={renderStaff}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !loading && (
            <EmptyState
              icon={<Users size={40} color={colors.gray[400]} />}
              title="No staff members yet"
              description={
                debouncedSearch || roleFilter
                  ? 'Try adjusting your search or filter'
                  : 'Add your first staff member to get started'
              }
              action={
                canCreate && !debouncedSearch && !roleFilter && (
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() => router.push('/(admin)/staff/new')}
                  >
                    <Text style={styles.primaryBtnText}>Add Staff</Text>
                  </TouchableOpacity>
                )
              }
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
  chipsScroll: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
    paddingBottom: spacing[3],
  },
  chip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.full,
    backgroundColor: colors.gray[100],
    marginRight: spacing[2],
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: typography.size.sm, color: colors.gray[700] },
  chipTextActive: { color: colors.white, fontWeight: typography.weight.medium },
  list: { padding: spacing[4], paddingTop: 0 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[3],
    marginBottom: spacing[2],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  avatar: {
    width: 48, height: 48, borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: {
    color: colors.primary,
    fontSize: typography.size.md,
    fontWeight: typography.weight.bold,
  },
  name: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  email: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  roleBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
    borderRadius: radius.sm,
  },
  roleBadgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  primaryBtn: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
  },
  primaryBtnText: {
    color: colors.white,
    fontWeight: typography.weight.semibold,
    fontSize: typography.size.md,
  },
});