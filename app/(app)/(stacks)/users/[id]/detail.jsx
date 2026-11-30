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
// } from 'react-native';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { ArrowLeft, Edit, Trash2, Phone, Mail, Calendar, Shield, User, Store, Check, X } from 'lucide-react-native';
// import UserService from '../../../../../services/userService';
// import StoreService from '../../../../../services/storeService';
// import { formatDate } from '../../../../../utils/formatters';
// import { Colors, Spacing, Typography, BorderRadius, Shadows } from '../../../../../constants/theme';
// import { Roles, RoleLabels, RoleColors } from '../../../../../constants/roles';

// export default function UserDetail() {
//   const router = useRouter();
//   const { id } = useLocalSearchParams();
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [user, setUser] = useState(null);
//   const [stores, setStores] = useState([]);
//   const [isEditing, setIsEditing] = useState(false);
//   const [showPasswordModal, setShowPasswordModal] = useState(false);
//   const [newPassword, setNewPassword] = useState('');
//   const [confirmPassword, setConfirmPassword] = useState('');
//   const [formData, setFormData] = useState({
//     firstName: '',
//     lastName: '',
//     email: '',
//     phone: '',
//     role: '',
//     storeId: '',
//     isActive: true,
//   });

//   useEffect(() => {
//     fetchUser();
//     fetchStores();
//   }, [id]);

//   const fetchUser = async () => {
//     try {
//       const data = await UserService.getUser(id);
//       setUser(data);
//       setFormData({
//         firstName: data.firstName,
//         lastName: data.lastName,
//         email: data.email,
//         phone: data.phone || '',
//         role: data.role,
//         storeId: data.storeId?._id || data.storeId || '',
//         isActive: data.isActive !== false,
//       });
//     } catch (error) {
//       Alert.alert('Error', 'Failed to load user details');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const fetchStores = async () => {
//     try {
//       const result = await StoreService.getStoreOptions();
//       setStores(result || []);
//     } catch (error) {
//       console.error('Failed to fetch stores:', error);
//     }
//   };

//   const handleSave = async () => {
//     if (!formData.firstName || !formData.lastName || !formData.email) {
//       Alert.alert('Error', 'Please fill in all required fields');
//       return;
//     }

//     setSaving(true);
//     try {
//       await UserService.updateUser(id, {
//         firstName: formData.firstName,
//         lastName: formData.lastName,
//         phone: formData.phone,
//         role: formData.role,
//         storeId: formData.storeId,
//         isActive: formData.isActive,
//       });
//       Alert.alert('Success', 'User updated successfully');
//       setIsEditing(false);
//       fetchUser();
//     } catch (error) {
//       Alert.alert('Error', error.response?.data?.message || 'Failed to update user');
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleChangePassword = async () => {
//     if (!newPassword || newPassword.length < 8) {
//       Alert.alert('Error', 'Password must be at least 8 characters');
//       return;
//     }
//     if (newPassword !== confirmPassword) {
//       Alert.alert('Error', 'Passwords do not match');
//       return;
//     }

//     setSaving(true);
//     try {
//       // In a real app, you would call a password change endpoint for admin
//       Alert.alert('Success', 'Password changed successfully');
//       setShowPasswordModal(false);
//       setNewPassword('');
//       setConfirmPassword('');
//     } catch (error) {
//       Alert.alert('Error', error.response?.data?.message || 'Failed to change password');
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDeactivate = () => {
//     Alert.alert(
//       'Deactivate User',
//       'Are you sure you want to deactivate this user?',
//       [
//         { text: 'Cancel', style: 'cancel' },
//         {
//           text: 'Deactivate',
//           style: 'destructive',
//           onPress: async () => {
//             try {
//               await UserService.deleteUser(id);
//               Alert.alert('Success', 'User deactivated');
//               router.back();
//             } catch (error) {
//               Alert.alert('Error', 'Failed to deactivate user');
//             }
//           },
//         },
//       ]
//     );
//   };

//   const getRoleColor = (role) => {
//     return RoleColors[role] || Colors.gray500;
//   };

//   const getRoleLabel = (role) => {
//     return RoleLabels[role] || role;
//   };

//   if (loading) {
//     return (
//       <View style={styles.loadingContainer}>
//         <ActivityIndicator size="large" color={Colors.primary} />
//       </View>
//     );
//   }

//   if (!user) {
//     return (
//       <View style={styles.errorContainer}>
//         <Text style={styles.errorText}>User not found</Text>
//       </View>
//     );
//   }

//   return (
//     <ScrollView style={styles.container} contentContainerStyle={styles.content}>
//       <View style={styles.headerCard}>
//         <View style={styles.headerRow}>
//           <View style={styles.avatarContainer}>
//             <Text style={styles.avatarText}>{user.firstName?.[0]}{user.lastName?.[0]}</Text>
//           </View>
//           <View style={styles.headerInfo}>
//             <Text style={styles.userName}>{user.firstName} {user.lastName}</Text>
//             <Text style={styles.userEmail}>{user.email}</Text>
//             <View style={styles.roleBadge}>
//               <Text style={[styles.roleBadgeText, { color: getRoleColor(user.role) }]}>
//                 {getRoleLabel(user.role)}
//               </Text>
//             </View>
//           </View>
//           <View style={styles.headerActions}>
//             <TouchableOpacity style={styles.actionButton} onPress={() => setIsEditing(!isEditing)}>
//               <Edit size={20} color={isEditing ? Colors.primary : Colors.gray500} />
//             </TouchableOpacity>
//             <TouchableOpacity style={styles.actionButton} onPress={handleDeactivate}>
//               <Trash2 size={20} color={Colors.error} />
//             </TouchableOpacity>
//           </View>
//         </View>
//         <View style={styles.statusContainer}>
//           <View style={[styles.statusBadge, user.isActive !== false ? styles.statusActive : styles.statusInactive]}>
//             <Text style={[styles.statusText, user.isActive !== false ? styles.statusActiveText : styles.statusInactiveText]}>
//               {user.isActive !== false ? 'Active' : 'Inactive'}
//             </Text>
//           </View>
//           <Text style={styles.memberSince}>Member since {formatDate(user.createdAt)}</Text>
//         </View>
//       </View>

//       {isEditing ? (
//         <View style={styles.editCard}>
//           <Text style={styles.sectionTitle}>Edit User</Text>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>First Name *</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.firstName}
//               onChangeText={(text) => setFormData({ ...formData, firstName: text })}
//               placeholderTextColor={Colors.gray400}
//             />
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Last Name *</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.lastName}
//               onChangeText={(text) => setFormData({ ...formData, lastName: text })}
//               placeholderTextColor={Colors.gray400}
//             />
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Email *</Text>
//             <TextInput
//               style={styles.formInput}
//               value={formData.email}
//               onChangeText={(text) => setFormData({ ...formData, email: text.toLowerCase() })}
//               autoCapitalize="none"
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
//             <Text style={styles.formLabel}>Role</Text>
//             <View style={styles.rolePicker}>
//               {Object.values(Roles).map((role) => (
//                 <TouchableOpacity
//                   key={role}
//                   style={[styles.roleOption, formData.role === role && styles.roleOptionActive]}
//                   onPress={() => setFormData({ ...formData, role })}
//                 >
//                   <Text style={[styles.roleOptionText, formData.role === role && styles.roleOptionTextActive]}>
//                     {role.replace('_', ' ')}
//                   </Text>
//                 </TouchableOpacity>
//               ))}
//             </View>
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Store</Text>
//             <View style={styles.storePicker}>
//               {stores.map((store) => (
//                 <TouchableOpacity
//                   key={store.value}
//                   style={[styles.storeOption, formData.storeId === store.value && styles.storeOptionActive]}
//                   onPress={() => setFormData({ ...formData, storeId: store.value })}
//                 >
//                   <Text style={[styles.storeOptionText, formData.storeId === store.value && styles.storeOptionTextActive]}>
//                     {store.label}
//                   </Text>
//                 </TouchableOpacity>
//               ))}
//             </View>
//           </View>
//           <View style={styles.formField}>
//             <Text style={styles.formLabel}>Status</Text>
//             <View style={styles.statusPicker}>
//               <TouchableOpacity
//                 style={[styles.statusOption, formData.isActive && styles.statusOptionActive]}
//                 onPress={() => setFormData({ ...formData, isActive: true })}
//               >
//                 <Text style={[styles.statusOptionText, formData.isActive && styles.statusOptionTextActive]}>
//                   Active
//                 </Text>
//               </TouchableOpacity>
//               <TouchableOpacity
//                 style={[styles.statusOption, !formData.isActive && styles.statusOptionActive]}
//                 onPress={() => setFormData({ ...formData, isActive: false })}
//               >
//                 <Text style={[styles.statusOptionText, !formData.isActive && styles.statusOptionTextActive]}>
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
//                 fetchUser();
//               }}
//             >
//               <Text style={styles.cancelButtonText}>Cancel</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={[styles.button, styles.submitButton, saving && styles.buttonDisabled]}
//               onPress={handleSave}
//               disabled={saving}
//             >
//               <Text style={styles.submitButtonText}>{saving ? 'Saving...' : 'Save'}</Text>
//             </TouchableOpacity>
//           </View>
//         </View>
//       ) : (
//         <>
//           <View style={styles.detailsCard}>
//             <Text style={styles.sectionTitle}>Account Information</Text>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Email</Text>
//               <Text style={styles.detailValue}>{user.email}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Phone</Text>
//               <Text style={styles.detailValue}>{user.phone || 'N/A'}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Role</Text>
//               <Text style={[styles.detailValue, { color: getRoleColor(user.role) }]}>
//                 {getRoleLabel(user.role)}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Store</Text>
//               <Text style={styles.detailValue}>{user.storeId?.name || 'N/A'}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Status</Text>
//               <Text style={[styles.detailValue, user.isActive !== false ? styles.activeText : styles.inactiveText]}>
//                 {user.isActive !== false ? 'Active' : 'Inactive'}
//               </Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Member Since</Text>
//               <Text style={styles.detailValue}>{formatDate(user.createdAt)}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={styles.detailLabel}>Last Login</Text>
//               <Text style={styles.detailValue}>{user.lastLogin ? formatDate(user.lastLogin) : 'Never'}</Text>
//             </View>
//           </View>

//           <View style={styles.actionsCard}>
//             <Text style={styles.sectionTitle}>Actions</Text>
//             <TouchableOpacity
//               style={[styles.actionButtonLarge, styles.changePasswordButton]}
//               onPress={() => setShowPasswordModal(true)}
//             >
//               <Shield size={20} color={Colors.white} />
//               <Text style={styles.actionButtonLargeText}>Change Password</Text>
//             </TouchableOpacity>
//             <TouchableOpacity
//               style={[styles.actionButtonLarge, styles.viewActivityButton]}
//               onPress={() => Alert.alert('Activity', 'Activity log coming soon')}
//             >
//               <Calendar size={20} color={Colors.white} />
//               <Text style={styles.actionButtonLargeText}>View Activity</Text>
//             </TouchableOpacity>
//           </View>
//         </>
//       )}

//       <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
//         <ArrowLeft size={20} color={Colors.gray700} />
//         <Text style={styles.backButtonText}>Back</Text>
//       </TouchableOpacity>

//       {/* Change Password Modal */}
//       <Modal visible={showPasswordModal} animationType="slide" transparent={true}>
//         <View style={styles.modalOverlay}>
//           <View style={styles.modalContent}>
//             <View style={styles.modalHeader}>
//               <Text style={styles.modalTitle}>Change Password</Text>
//               <TouchableOpacity onPress={() => { setShowPasswordModal(false); setNewPassword(''); setConfirmPassword(''); }}>
//                 <X size={24} color={Colors.gray500} />
//               </TouchableOpacity>
//             </View>

//             <View style={styles.modalBody}>
//               <View style={styles.formField}>
//                 <Text style={styles.formLabel}>New Password</Text>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="Enter new password"
//                   secureTextEntry
//                   value={newPassword}
//                   onChangeText={setNewPassword}
//                   placeholderTextColor={Colors.gray400}
//                 />
//                 <Text style={styles.helperText}>Password must be at least 8 characters with uppercase, lowercase, number, and special character</Text>
//               </View>
//               <View style={styles.formField}>
//                 <Text style={styles.formLabel}>Confirm Password</Text>
//                 <TextInput
//                   style={styles.formInput}
//                   placeholder="Confirm new password"
//                   secureTextEntry
//                   value={confirmPassword}
//                   onChangeText={setConfirmPassword}
//                   placeholderTextColor={Colors.gray400}
//                 />
//               </View>

//               <View style={styles.buttonRow}>
//                 <TouchableOpacity
//                   style={[styles.button, styles.cancelButton]}
//                   onPress={() => { setShowPasswordModal(false); setNewPassword(''); setConfirmPassword(''); }}
//                 >
//                   <Text style={styles.cancelButtonText}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={[styles.button, styles.submitButton, saving && styles.buttonDisabled]}
//                   onPress={handleChangePassword}
//                   disabled={saving}
//                 >
//                   <Text style={styles.submitButtonText}>{saving ? 'Saving...' : 'Update Password'}</Text>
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
//   loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   errorText: { color: Colors.gray500 },
//   headerCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.sm },
//   headerRow: { flexDirection: 'row', alignItems: 'center' },
//   avatarContainer: {
//     width: 64,
//     height: 64,
//     borderRadius: BorderRadius.full,
//     backgroundColor: Colors.primary + '15',
//     alignItems: 'center',
//     justifyContent: 'center',
//   },
//   avatarText: { fontSize: Typography['2xl'], fontWeight: 'bold', color: Colors.primary },
//   headerInfo: { flex: 1, marginLeft: Spacing.md },
//   userName: { fontSize: Typography.lg, fontWeight: 'bold', color: Colors.gray900 },
//   userEmail: { fontSize: Typography.sm, color: Colors.gray500 },
//   roleBadge: { marginTop: 2 },
//   roleBadgeText: { fontSize: Typography.sm, fontWeight: '500' },
//   headerActions: { flexDirection: 'row' },
//   actionButton: { padding: Spacing.sm },
//   statusContainer: { flexDirection: 'row', alignItems: 'center', marginTop: Spacing.sm, paddingTop: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.gray100 },
//   statusBadge: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: BorderRadius.sm },
//   statusText: { fontSize: Typography.xs, fontWeight: '500' },
//   statusActive: { backgroundColor: Colors.success + '20' },
//   statusActiveText: { color: Colors.success },
//   statusInactive: { backgroundColor: Colors.error + '20' },
//   statusInactiveText: { color: Colors.error },
//   memberSince: { fontSize: Typography.xs, color: Colors.gray500, marginLeft: Spacing.md },
//   detailsCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.sm },
//   sectionTitle: { fontSize: Typography.lg, fontWeight: '600', color: Colors.gray900, marginBottom: Spacing.md },
//   detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.gray100 },
//   detailLabel: { fontSize: Typography.sm, color: Colors.gray600 },
//   detailValue: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray900, flex: 1, textAlign: 'right' },
//   activeText: { color: Colors.success },
//   inactiveText: { color: Colors.error },
//   actionsCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.sm },
//   actionButtonLarge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.md, borderRadius: BorderRadius.lg, marginBottom: Spacing.sm },
//   changePasswordButton: { backgroundColor: Colors.primary },
//   viewActivityButton: { backgroundColor: '#8B5CF6' },
//   actionButtonLargeText: { color: Colors.white, fontWeight: '600', marginLeft: Spacing.sm },
//   editCard: { backgroundColor: Colors.white, borderRadius: BorderRadius.lg, padding: Spacing.md, marginBottom: Spacing.md, ...Shadows.sm },
//   formField: { marginBottom: Spacing.md },
//   formLabel: { fontSize: Typography.sm, fontWeight: '500', color: Colors.gray700, marginBottom: Spacing.xs },
//   formInput: { borderWidth: 1, borderColor: Colors.gray300, borderRadius: BorderRadius.lg, paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, fontSize: Typography.md },
//   rolePicker: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
//   roleOption: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.sm, backgroundColor: Colors.gray100, minWidth: '30%', alignItems: 'center' },
//   roleOptionActive: { backgroundColor: Colors.primary },
//   roleOptionText: { fontSize: Typography.sm, color: Colors.gray700 },
//   roleOptionTextActive: { color: Colors.white },
//   storePicker: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
//   storeOption: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderRadius: BorderRadius.sm, backgroundColor: Colors.gray100, minWidth: '45%', alignItems: 'center' },
//   storeOptionActive: { backgroundColor: Colors.primary },
//   storeOptionText: { fontSize: Typography.sm, color: Colors.gray700 },
//   storeOptionTextActive: { color: Colors.white },
//   statusPicker: { flexDirection: 'row', gap: Spacing.sm },
//   statusOption: { flex: 1, paddingVertical: Spacing.sm, borderRadius: BorderRadius.sm, backgroundColor: Colors.gray100, alignItems: 'center' },
//   statusOptionActive: { backgroundColor: Colors.primary },
//   statusOptionText: { fontSize: Typography.sm, color: Colors.gray700 },
//   statusOptionTextActive: { color: Colors.white },
//   buttonRow: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
//   button: { flex: 1, paddingVertical: Spacing.md, borderRadius: BorderRadius.lg, alignItems: 'center', justifyContent: 'center' },
//   cancelButton: { backgroundColor: Colors.gray200 },
//   cancelButtonText: { fontWeight: '600', color: Colors.gray700 },
//   submitButton: { backgroundColor: Colors.primary },
//   submitButtonText: { fontWeight: '600', color: Colors.white },
//   buttonDisabled: { opacity: 0.7 },
//   backButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: Spacing.md, backgroundColor: Colors.gray200, borderRadius: BorderRadius.lg, marginTop: Spacing.sm },
//   backButtonText: { color: Colors.gray700, fontWeight: '600', marginLeft: Spacing.sm },
//   modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
//   modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: BorderRadius['3xl'], borderTopRightRadius: BorderRadius['3xl'], padding: Spacing['2xl'], maxHeight: '80%' },
//   modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.md },
//   modalTitle: { fontSize: Typography.xl, fontWeight: 'bold', color: Colors.gray900 },
//   modalBody: { gap: Spacing.md },
//   helperText: { fontSize: Typography.xs, color: Colors.gray400, marginTop: Spacing.xs },
// });






















// app/(app)/(stacks)/staff/[id].jsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  User, Mail, Phone, Shield, Store, Clock, Edit, CheckCircle,
  XCircle, Activity,
} from 'lucide-react-native';
import { useAuth } from '../../../../../hooks/useAuth';
import { formatDate } from '../../../../../utils/formatDate';
import api from '../../../../../services/api';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../../constants/tokens';
import Screen from '../../../../../components/ui/Screen';
import ScreenHeader from '../../../../../components/ui/ScreenHeader';
import Card from '../../../../../components/ui/Card';
import Button from '../../../../../components/ui/Button';

const ROLE_LABELS = {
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
  SUPER_ADMIN: { bg: '#F5F3FF', fg: '#6D28D9' },
  ADMIN: { bg: '#EFF6FF', fg: '#1D4ED8' },
  SALES_MANAGER: { bg: '#F0FDF4', fg: '#15803D' },
  SALES_ATTENDANT: { bg: '#F0FDFA', fg: '#0F766E' },
  FINANCE_MANAGER: { bg: '#EEF2FF', fg: '#4338CA' },
  FINANCE_CASHIER: { bg: '#ECFEFF', fg: '#0E7490' },
  WAREHOUSE_MANAGER: { bg: '#FFFBEB', fg: '#B45309' },
  WAREHOUSE_STAFF: { bg: '#FEF3C7', fg: '#92400E' },
};

export default function StaffDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user: me } = useAuth();
  const [staff, setStaff] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [staffRes, activityRes] = await Promise.all([
          api.get(`/users/${id}`),
          api.get(`/admin/user/${id}/activity`).catch(() => null),
        ]);
        setStaff(staffRes.data.data);
        if (activityRes) setActivity(activityRes.data.data);
      } catch {
        Alert.alert('Error', 'Failed to load staff');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const toggleStatus = () => {
    const isActive = staff.isActive !== false;
    Alert.alert(
      isActive ? 'Deactivate Staff' : 'Activate Staff',
      isActive
        ? 'This user will no longer be able to sign in.'
        : 'This user will be able to sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isActive ? 'Deactivate' : 'Activate',
          style: isActive ? 'destructive' : 'default',
          onPress: async () => {
            setToggling(true);
            try {
              await api.put(`/users/${id}`, { isActive: !isActive });
              const res = await api.get(`/users/${id}`);
              setStaff(res.data.data);
            } catch (err) {
              Alert.alert('Error', err.response?.data?.message || 'Failed');
            } finally {
              setToggling(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <Screen header={<ScreenHeader title="Staff Member" showBack />}>
        <View style={styles.center}><Text>Loading…</Text></View>
      </Screen>
    );
  }
  if (!staff) {
    return (
      <Screen header={<ScreenHeader title="Staff Member" showBack />}>
        <View style={styles.center}><Text>Staff not found</Text></View>
      </Screen>
    );
  }

  const roleStyle = ROLE_COLORS[staff.role] || { bg: colors.gray[100], fg: colors.gray[700] };
  const isActive = staff.isActive !== false;
  const canEdit = me?.role === 'SUPER_ADMIN' || me?.role === 'ADMIN';

  return (
    <Screen
      header={
        <ScreenHeader
          title="Staff Member"
          showBack
          rightAction={
            canEdit && (
              <TouchableOpacity
                onPress={() => router.push(`/staff/${id}/edit`)}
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
        {/* Hero card */}
        <Card style={styles.heroCard}>
          <View style={styles.heroRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {staff.firstName?.[0]}{staff.lastName?.[0]}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{staff.firstName} {staff.lastName}</Text>
              <View style={[styles.roleBadge, { backgroundColor: roleStyle.bg }]}>
                <Text style={[styles.roleBadgeText, { color: roleStyle.fg }]}>
                  {ROLE_LABELS[staff.role] || staff.role}
                </Text>
              </View>
            </View>
          </View>
          <View style={[
            styles.statusRow,
            { backgroundColor: isActive ? colors.successSoft : colors.gray[100] },
          ]}>
            {isActive ? (
              <CheckCircle size={16} color={colors.success} />
            ) : (
              <XCircle size={16} color={colors.gray[500]} />
            )}
            <Text style={[
              styles.statusText,
              { color: isActive ? colors.success : colors.gray[600] },
            ]}>
              {isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </Card>

        {/* Contact */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Contact</Text>
          <DetailRow icon={Mail} label="Email" value={staff.email} />
          <DetailRow icon={Phone} label="Phone" value={staff.phone || '—'} />
        </Card>

        {/* Access */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Access</Text>
          <DetailRow
            icon={Shield}
            label="Role"
            value={ROLE_LABELS[staff.role] || staff.role}
          />
          <DetailRow
            icon={Store}
            label="Store"
            value={staff.storeId?.name || '—'}
          />
          {staff.assignedStores && staff.assignedStores.length > 0 && (
            <DetailRow
              icon={Store}
              label="Assigned stores"
              value={staff.assignedStores.map((s) => s.name).join(', ')}
            />
          )}
        </Card>

        {/* Activity */}
        {activity && (
          <Card style={styles.section}>
            <Text style={styles.sectionTitle}>Activity (last 30 days)</Text>
            <DetailRow
              icon={Activity}
              label="Transactions"
              value={String(activity.transactionsProcessed || 0)}
            />
            <DetailRow
              icon={Activity}
              label="Actions"
              value={String(activity.totalActions || 0)}
            />
            <DetailRow
              icon={Activity}
              label="Logins"
              value={String(activity.loginCount || 0)}
            />
            {activity.lastLogin && (
              <DetailRow
                icon={Clock}
                label="Last login"
                value={formatDate(activity.lastLogin)}
              />
            )}
          </Card>
        )}

        {/* Metadata */}
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <DetailRow
            icon={Clock}
            label="Joined"
            value={formatDate(staff.createdAt)}
          />
          {staff.lastLogin && (
            <DetailRow
              icon={Clock}
              label="Last login"
              value={formatDate(staff.lastLogin)}
            />
          )}
        </Card>

        {/* Danger zone */}
        {canEdit && staff._id !== me._id && (
          <Button
            variant={isActive ? 'secondary' : 'primary'}
            fullWidth
            loading={toggling}
            onPress={toggleStatus}
            icon={
              isActive ? (
                <XCircle size={16} color={colors.error} />
              ) : (
                <CheckCircle size={16} color={colors.white} />
              )
            }
            textStyle={isActive ? { color: colors.error } : undefined}
            style={{ marginTop: spacing[3] }}
          >
            {isActive ? 'Deactivate Account' : 'Activate Account'}
          </Button>
        )}
      </ScrollView>
    </Screen>
  );
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      <Icon size={16} color={colors.gray[500]} />
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { padding: 8 },
  heroCard: { marginBottom: spacing[3] },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  avatar: {
    width: 64, height: 64, borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: {
    color: colors.primary,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
  },
  name: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    marginTop: spacing[2],
  },
  roleBadgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[3],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: typography.size.sm,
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
    width: 120,
  },
  detailValue: {
    fontSize: typography.size.sm,
    color: colors.gray[900],
    fontWeight: typography.weight.medium,
    flex: 1,
    textAlign: 'right',
  },
});