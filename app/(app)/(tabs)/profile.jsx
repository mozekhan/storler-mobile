import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  Store,
  CreditCard,
  Settings,
  Bell,
  LifeBuoy,
  Shield,
  LogOut,
  ChevronRight,
  Check,
  X,
  Crown,
  Mail,
  Phone,
  Wallet,
  FileText,
  Trash2,
  AlertTriangle,
} from 'lucide-react-native';
import api from '../../../services/api';
import { useAuth } from '../../../hooks/useAuth';
import { useRole } from '../../../hooks/useRole';
import { useBusiness } from '../../../hooks/useBusiness';
import { useSubscription } from '../../../hooks/useSubscription';
import { Permissions } from '../../../constants/roles';
import { colors, spacing, typography, radius } from '../../../constants/tokens';
import Screen from '../../../components/ui/Screen';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import KeyboardAwareModal from '../../../components/ui/KeyboardAwareModal';
import { PremiumFeatureBadge } from '../../../components/subscription';
import useUpgradePromptStore from '../../../stores/upgradePromptStore';
import { getUserFriendlyErrorMessage } from '../../../utils/errorNormalizer';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, currentStore, accessibleStores, switchStore } = useAuth();
  const { isSuperAdmin, isAdmin, isFinanceRole, can } = useRole();
  const { businesses, activeBusiness, switchBusiness } = useBusiness();
  const { plan, hasFeature, getRequiredPlan } = useSubscription();
  const showUpgrade = useUpgradePromptStore((s) => s.showUpgrade);

  const [showBizSwitcher, setShowBizSwitcher] = useState(false);
  const [showStoreSwitcher, setShowStoreSwitcher] = useState(false);
  const [switching, setSwitching] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteReason, setDeleteReason] = useState('');
  const [backupConfirmed, setBackupConfirmed] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleDeleteAccount = async () => {
    if (!backupConfirmed) {
      setDeleteError('Please confirm that you have backed up your business data before continuing.');
      return;
    }
    if (!deletePassword.trim()) {
      setDeleteError('Please enter your current password to confirm.');
      return;
    }
    setDeletingAccount(true);
    setDeleteError('');
    try {
      await api.post('/auth/delete-account', {
        password: deletePassword,
        reason: deleteReason.trim() || undefined,
        backupConfirmed: true,
      });
      setShowDeleteModal(false);
      setDeletePassword('');
      setDeleteReason('');
      setBackupConfirmed(false);
      await logout();
      Alert.alert(
        'Account Deleted',
        'Your Storler account has been permanently deleted.',
        [{ text: 'OK', onPress: () => router.replace('/(auth)/login') }],
      );
    } catch (err) {
      setDeleteError(
        getUserFriendlyErrorMessage(err, 'Could not delete your account. Please verify your password and try again.'),
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  const canSwitchStore = isSuperAdmin || (accessibleStores && accessibleStores.length > 1);
  const canViewExpenses = isFinanceRole || isAdmin || isSuperAdmin || can(Permissions.PAYMENT_PROCESS);
  const canDeleteAccount = isSuperAdmin || user?.role === 'SUPER_ADMIN' || user?.role === 'BUSINESS_OWNER';

  const handleLogout = () => {
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const handleSwitchBusiness = async (businessId) => {
    setSwitching(businessId);
    try {
      await switchBusiness(businessId);
      setShowBizSwitcher(false);
    } catch (err) {
      Alert.alert('Unable to Switch Business', getUserFriendlyErrorMessage(err, 'Could not switch business right now.'));
    } finally {
      setSwitching(null);
    }
  };

  const handleSwitchStore = async (storeId) => {
    setSwitching(storeId);
    try {
      const res = await switchStore(storeId);
      if (res.success) {
        setShowStoreSwitcher(false);
      } else {
        Alert.alert('Error', res.error || 'Failed to switch store');
      }
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to switch store');
    } finally {
      setSwitching(null);
    }
  };

  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || '?';

  return (
    <Screen scroll={false} padded={false} edges={[]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Hero Banner — blended with purple header */}
        <View style={styles.heroCard}>
          <View style={styles.heroOrbTop} pointerEvents="none" />
          <View style={styles.heroOrbBottom} pointerEvents="none" />
          <View style={styles.heroRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>
                {user?.firstName} {user?.lastName}
              </Text>
              <Text style={styles.role}>{user?.role?.replace(/_/g, ' ')}</Text>
            </View>
            {plan && (
              <View style={styles.planBadge}>
                <Crown size={14} color="#FFFFFF" />
                <Text style={styles.planBadgeText}>{plan.code}</Text>
              </View>
            )}
          </View>

          {user?.email && (
            <View style={styles.contactRow}>
              <Mail size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.contactText}>{user.email}</Text>
            </View>
          )}
          {user?.phone && (
            <View style={styles.contactRow}>
              <Phone size={14} color="rgba(255,255,255,0.85)" />
              <Text style={styles.contactText}>{user.phone}</Text>
            </View>
          )}
        </View>

        {/* Non-blocking Email Verification Prompt */}
        {user && user.emailVerified !== true && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => router.push('/(auth)/verify-email')}
            style={{
              marginHorizontal: spacing.md,
              marginTop: spacing.md,
              backgroundColor: '#FFFBEB',
              borderWidth: 1,
              borderColor: '#FDE68A',
              borderRadius: radius.lg,
              padding: 14,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: '#FEF3C7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Mail size={18} color="#D97706" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: '#92400E' }}>
                Verify Your Email Address
              </Text>
              <Text style={{ fontSize: 12, color: '#B45309', marginTop: 2 }}>
                Tap to confirm {user.email} for security &amp; billing alerts.
              </Text>
            </View>
            <ChevronRight size={18} color="#D97706" />
          </TouchableOpacity>
        )}

        {/* Workspace Switchers */}
        <Card padded={false} style={styles.section}>
          <TouchableOpacity
            style={styles.row}
            onPress={() => setShowBizSwitcher(true)}
            activeOpacity={0.7}
          >
            <View style={styles.rowIcon}>
              <Building2 size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Current Business</Text>
              <Text style={styles.rowValue}>{activeBusiness?.name || 'Not set'}</Text>
            </View>
            <ChevronRight size={18} color={colors.gray[400]} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.row, { borderTopWidth: 1, borderTopColor: colors.gray[100] }]}
            onPress={() => canSwitchStore && setShowStoreSwitcher(true)}
            disabled={!canSwitchStore}
            activeOpacity={0.7}
          >
            <View style={styles.rowIcon}>
              <Store size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Current Store</Text>
              <Text style={styles.rowValue}>
                {currentStore?.name || user?.storeId?.name || 'Not assigned'}
              </Text>
            </View>
            {canSwitchStore && <ChevronRight size={18} color={colors.gray[400]} />}
          </TouchableOpacity>
        </Card>

        {/* Navigation Menu (3-tier RBAC: completely unauthorized entries hidden) */}
        <Card padded={false} style={styles.section}>
          {(isSuperAdmin || isAdmin || can(Permissions.ACCOUNTING_READ)) && (
            <MenuItem
              icon={CreditCard}
              label="Subscription"
              subtitle={plan?.name || 'View plan & usage'}
              onPress={() => router.push('/(app)/(stacks)/subscription')}
            />
          )}
          {(can(Permissions.EXPENSE_READ) || can(Permissions.EXPENSE_MANAGE)) && (
            <MenuItem
              icon={Wallet}
              label="Expenses"
              subtitle="Track and manage store expenses"
              onPress={() => router.push('/(app)/(stacks)/expenses')}
            />
          )}
          {(can(Permissions.STORE_MANAGE) || can(Permissions.STORE_VIEW_ALL)) && (
            <MenuItem
              icon={Store}
              label="Stores"
              onPress={() => router.push('/(app)/(stacks)/stores')}
            />
          )}
          {(can(Permissions.CATALOGUE_READ) || can(Permissions.QUOTATION_READ) || can(Permissions.DOCUMENT_TEMPLATE_MANAGE)) && (
            <MenuItem
              icon={FileText}
              label="Business Documents"
              subtitle="Catalogues & Quotations"
              badge={!hasFeature('productCatalogue') ? <PremiumFeatureBadge plan={getRequiredPlan('productCatalogue')} locked /> : null}
              onPress={() => router.push('/(app)/(stacks)/documents')}
            />
          )}
          {(can(Permissions.CUSTOMER_READ) || can(Permissions.CUSTOMER_MANAGE)) && (
            <MenuItem
              icon={Settings}
              label="Customers"
              subtitle="Manage customers & pricing groups"
              onPress={() => router.push('/(app)/(stacks)/customers')}
            />
          )}
          {(can(Permissions.PRICING_READ) || can(Permissions.PRICING_UPDATE)) && (
            <MenuItem
              icon={Settings}
              label="Pricing Engine & Approvals"
              subtitle="Price lists, negotiation limits & approvals"
              badge={!hasFeature('customPricing') ? <PremiumFeatureBadge plan={getRequiredPlan('customPricing')} locked /> : null}
              onPress={() => {
                if (!hasFeature('customPricing')) {
                  showUpgrade({
                    code: 'FEATURE_NOT_INCLUDED',
                    title: 'Unlock Universal Pricing Engine',
                    message: 'Configure retail/wholesale price lists, quantity tiers, negotiation limits, and customer contracts.',
                    feature: 'customPricing',
                    featureLabel: 'Universal Pricing Engine',
                    requiredPlan: getRequiredPlan('customPricing'),
                    currentPlan: plan?.code,
                    returnTo: '/(app)/(stacks)/pricing',
                  });
                  return;
                }
                router.push('/(app)/(stacks)/pricing');
              }}
            />
          )}
          <MenuItem
            icon={Settings}
            label="Notification Preferences"
            subtitle="Email, in-app & marketing preferences"
            onPress={() => router.push('/(app)/(stacks)/notifications/preferences')}
          />
          {(can(Permissions.PRODUCT_UPDATE) || can(Permissions.STORE_MANAGE)) && (
            <MenuItem
              icon={Settings}
              label="Product Fields"
              badge={!hasFeature('customProductFields') ? <PremiumFeatureBadge plan={getRequiredPlan('customProductFields')} locked /> : null}
              onPress={() => {
                if (!hasFeature('customProductFields')) {
                  showUpgrade({
                    code: 'FEATURE_NOT_INCLUDED',
                    title: 'Unlock Custom Product Fields',
                    message: 'Add custom product attributes like batch numbers, expiry dates, sizes, or serial numbers.',
                    feature: 'customProductFields',
                    featureLabel: 'Custom Product Fields',
                    requiredPlan: getRequiredPlan('customProductFields'),
                    currentPlan: plan?.code,
                    returnTo: '/(app)/(stacks)/product-fields',
                  });
                  return;
                }
                router.push('/(app)/(stacks)/product-fields');
              }}
            />
          )}
          {(isSuperAdmin || isAdmin || can(Permissions.STORE_MANAGE)) && (
            <MenuItem
              icon={Settings}
              label="System Settings"
              subtitle="Business configuration, data export & settings"
              onPress={() => router.push('/(admin)/settings')}
            />
          )}
          <MenuItem
            icon={Bell}
            label="Notifications"
            onPress={() => router.push('/(app)/(stacks)/notifications')}
          />
          <MenuItem
            icon={LifeBuoy}
            label="Help & Support"
            subtitle="Contact Storler support & track tickets"
            onPress={() => router.push('/(app)/(stacks)/support')}
          />
          <MenuItem
            icon={Shield}
            label="Change Password"
            onPress={() => router.push('/(auth)/change-password')}
            last
          />
        </Card>

        {/* Session Action — Safe, reversible (neutral styling, clearly distinct from destructive actions) */}
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={handleLogout}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Sign Out"
        >
          <View style={styles.signOutIconBox}>
            <LogOut size={16} color="#334155" />
          </View>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>

        {/* Danger Zone — Visually isolated permanent destructive action */}
        {canDeleteAccount && (
          <View style={styles.dangerZoneWrap}>
            <Text style={styles.dangerZoneLabel}>DANGER ZONE</Text>
            <View style={styles.dangerZoneCard}>
              <Text style={styles.dangerZoneDesc}>
                Permanently delete your account and associated access. Back up your records before proceeding.
              </Text>
              <TouchableOpacity
                style={styles.deleteAccountBtn}
                onPress={() => {
                  setDeletePassword('');
                  setDeleteReason('');
                  setBackupConfirmed(false);
                  setDeleteError('');
                  setShowDeleteModal(true);
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="Delete Account"
              >
                <Trash2 size={15} color="#FFFFFF" />
                <Text style={styles.deleteAccountText}>Delete Account</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={styles.version}>Storler Mobile v1.0.0</Text>
      </ScrollView>

      {/* Business Switcher Modal */}
      <Modal
        visible={showBizSwitcher}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBizSwitcher(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Switch Business</Text>
              <TouchableOpacity onPress={() => setShowBizSwitcher(false)}>
                <X size={22} color={colors.gray[500]} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {businesses.map((b) => {
                const isActive = String(b._id) === String(activeBusiness?._id);
                return (
                  <TouchableOpacity
                    key={b._id}
                    onPress={() => !isActive && handleSwitchBusiness(b._id)}
                    disabled={switching === b._id}
                    style={[styles.pickerItem, isActive && styles.pickerItemActive]}
                  >
                    <View style={styles.pickerIcon}>
                      <Building2 size={20} color={isActive ? colors.primary : colors.gray[500]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickerName}>{b.name}</Text>
                      <Text style={styles.pickerSub}>{b.role}</Text>
                    </View>
                    {isActive && <Check size={20} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Store Switcher Modal */}
      <Modal
        visible={showStoreSwitcher}
        transparent
        animationType="slide"
        onRequestClose={() => setShowStoreSwitcher(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Switch Store</Text>
              <TouchableOpacity onPress={() => setShowStoreSwitcher(false)}>
                <X size={22} color={colors.gray[500]} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.sheetBody}>
              {(accessibleStores || []).map((s) => {
                const isActive = String(s._id) === String(currentStore?._id);
                return (
                  <TouchableOpacity
                    key={s._id}
                    onPress={() => !isActive && handleSwitchStore(s._id)}
                    disabled={switching === s._id}
                    style={[styles.pickerItem, isActive && styles.pickerItemActive]}
                  >
                    <View style={styles.pickerIcon}>
                      <Store size={20} color={isActive ? colors.primary : colors.gray[500]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickerName}>{s.name}</Text>
                      {s.code && <Text style={styles.pickerSub}>Code: {s.code}</Text>}
                    </View>
                    {isActive && <Check size={20} color={colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Delete Account Confirmation Modal — keyboard-aware across iOS & Android */}
      <KeyboardAwareModal
        visible={showDeleteModal}
        onClose={() => !deletingAccount && setShowDeleteModal(false)}
        animationType="fade"
        header={
          <View style={styles.sheetHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={20} color="#DC2626" />
              <Text style={[styles.sheetTitle, { color: '#991B1B' }]}>Delete Account</Text>
            </View>
            <TouchableOpacity
              disabled={deletingAccount}
              onPress={() => setShowDeleteModal(false)}
            >
              <X size={22} color={colors.gray[500]} />
            </TouchableOpacity>
          </View>
        }
        contentContainerStyle={styles.deleteBody}
      >
              <View style={styles.deleteWarnBox}>
                <Text style={[styles.deleteWarnText, { fontWeight: '700', marginBottom: 4 }]}>
                  Important: Back Up Your Data First
                </Text>
                <Text style={styles.deleteWarnText}>
                  Before deleting your account, please export and back up your sales records, receipts, inventory, customer list, and financial reports. Once deleted, your account access is permanently removed and cannot be undone.
                </Text>
              </View>

              {deleteError ? (
                <View style={styles.deleteErrBox}>
                  <Text style={styles.deleteErrText}>{deleteError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.backupCheckRow}
                onPress={() => {
                  setBackupConfirmed((v) => !v);
                  if (!backupConfirmed && deleteError) setDeleteError('');
                }}
                activeOpacity={0.8}
                disabled={deletingAccount}
              >
                <View style={[styles.backupCheckbox, backupConfirmed && styles.backupCheckboxChecked]}>
                  {backupConfirmed && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                </View>
                <Text style={styles.backupCheckText}>
                  I have backed up my important business data and understand that account deletion is permanent.
                </Text>
              </TouchableOpacity>

              <Text style={styles.deleteLabel}>Current Password *</Text>
              <TextInput
                style={styles.deleteInput}
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder="Enter your password to confirm"
                placeholderTextColor={colors.gray[400]}
                secureTextEntry
                editable={!deletingAccount}
              />

              <Text style={[styles.deleteLabel, { marginTop: 12 }]}>Reason (optional)</Text>
              <TextInput
                style={[styles.deleteInput, { height: 72, textAlignVertical: 'top', paddingTop: 10 }]}
                value={deleteReason}
                onChangeText={setDeleteReason}
                placeholder="Tell us why you are leaving"
                placeholderTextColor={colors.gray[400]}
                multiline
                editable={!deletingAccount}
              />

              <View style={styles.deleteActions}>
                <TouchableOpacity
                  style={styles.deleteCancelBtn}
                  disabled={deletingAccount}
                  onPress={() => setShowDeleteModal(false)}
                >
                  <Text style={styles.deleteCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.deleteConfirmBtn,
                    (deletingAccount || !backupConfirmed) && { opacity: 0.55 },
                  ]}
                  disabled={deletingAccount}
                  onPress={handleDeleteAccount}
                >
                  <Trash2 size={15} color="#FFFFFF" />
                  <Text style={styles.deleteConfirmText}>
                    {deletingAccount ? 'Deleting…' : 'Delete Permanently'}
                  </Text>
                </TouchableOpacity>
              </View>
      </KeyboardAwareModal>
    </Screen>
  );
}

function MenuItem({ icon: Icon, label, subtitle, badge, onPress, last }) {
  return (
    <TouchableOpacity
      style={[styles.menuItem, last && { borderBottomWidth: 0 }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.menuIcon}>
        <Icon size={18} color={colors.gray[600]} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.menuLabel}>{label}</Text>
          {badge}
        </View>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      <ChevronRight size={18} color={colors.gray[400]} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 10, paddingTop: spacing[3], paddingBottom: spacing[10] },
  heroCard: {
    marginHorizontal: -10,
    marginTop: -spacing[3],
    marginBottom: spacing[4],
    backgroundColor: '#5B4FE9',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: spacing[2],
    paddingBottom: 22,
    overflow: 'hidden',
    position: 'relative',
  },
  heroOrbTop: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  heroOrbBottom: {
    position: 'absolute',
    bottom: -40,
    left: -24,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
  },
  heroRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing[3] },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  avatarText: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  name: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  role: {
    fontSize: typography.size.xs,
    color: 'rgba(255,255,255,0.82)',
    marginTop: 2,
    textTransform: 'capitalize',
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: radius.sm,
    gap: 4,
  },
  planBadgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  contactText: { fontSize: typography.size.sm, color: 'rgba(255,255,255,0.9)' },
  section: { marginBottom: spacing[4] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    gap: spacing[3],
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { fontSize: typography.size.xs, color: colors.gray[500] },
  rowValue: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.gray[100],
    gap: spacing[3],
  },
  menuIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.md,
    backgroundColor: colors.gray[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  menuSubtitle: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 1 },
  version: {
    textAlign: 'center',
    fontSize: typography.size.xs,
    color: colors.gray[400],
    marginTop: spacing[6],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '70%',
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    backgroundColor: '#F5F3FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  sheetTitle: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  sheetBody: { padding: spacing[4] },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: radius.lg,
    marginBottom: spacing[2],
    gap: spacing[3],
  },
  pickerItemActive: { backgroundColor: colors.primarySoft },
  pickerIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerName: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  pickerSub: { fontSize: typography.size.xs, color: colors.gray[500], marginTop: 2 },
  signOutBtn: {
    marginTop: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: radius.xl,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  signOutIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: {
    fontSize: typography.size.base,
    fontWeight: typography.weight.bold,
    color: '#1E293B',
  },
  dangerZoneWrap: {
    marginTop: spacing[7],
  },
  dangerZoneLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B91C1C',
    letterSpacing: 0.9,
    marginBottom: 8,
    marginLeft: 4,
  },
  dangerZoneCard: {
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: '#FECACA',
    backgroundColor: '#FFF5F5',
    padding: spacing[4],
    gap: 12,
  },
  dangerZoneDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    color: '#7F1D1D',
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
    borderRadius: radius.lg,
    backgroundColor: '#DC2626',
  },
  deleteAccountText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    color: '#FFFFFF',
  },
  deleteSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingBottom: spacing[6],
  },
  deleteBody: {
    padding: spacing[4],
  },
  deleteWarnBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radius.md,
    padding: 12,
    marginBottom: 14,
  },
  deleteWarnText: {
    fontSize: 12.5,
    color: '#991B1B',
    lineHeight: 18,
  },
  backupCheckRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 14,
    padding: 10,
    borderRadius: radius.md,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  backupCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#D97706',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  backupCheckboxChecked: {
    backgroundColor: '#D97706',
    borderColor: '#D97706',
  },
  backupCheckText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: '#92400E',
    fontWeight: '600',
  },
  deleteErrBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: radius.md,
    padding: 10,
    marginBottom: 12,
  },
  deleteErrText: {
    fontSize: 12.5,
    color: '#B91C1C',
    fontWeight: '600',
  },
  deleteLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: colors.gray[700],
    marginBottom: 6,
  },
  deleteInput: {
    borderWidth: 1,
    borderColor: colors.gray[300],
    borderRadius: radius.md,
    backgroundColor: colors.gray[50],
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: colors.gray[900],
  },
  deleteActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  deleteCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.gray[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.gray[700],
  },
  deleteConfirmBtn: {
    flex: 1.3,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: '#DC2626',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
