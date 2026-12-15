import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Building2,
  Store,
  CreditCard,
  Settings,
  Bell,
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
} from 'lucide-react-native';
import { useAuth } from '../../../hooks/useAuth';
import { useRole } from '../../../hooks/useRole';
import { useBusiness } from '../../../hooks/useBusiness';
import { useSubscription } from '../../../hooks/useSubscription';
import { Permissions } from '../../../constants/roles';
import { colors, spacing, typography, radius } from '../../../constants/tokens';
import Screen from '../../../components/ui/Screen';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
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

  const canSwitchStore = isSuperAdmin || (accessibleStores && accessibleStores.length > 1);
  const canViewExpenses = isFinanceRole || isAdmin || isSuperAdmin || can(Permissions.PAYMENT_PROCESS);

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
        {/* User Hero */}
        <Card style={styles.heroCard}>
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
              <Mail size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.contactText}>{user.email}</Text>
            </View>
          )}
          {user?.phone && (
            <View style={styles.contactRow}>
              <Phone size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.contactText}>{user.phone}</Text>
            </View>
          )}
        </Card>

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

        {/* Navigation Menu */}
        <Card padded={false} style={styles.section}>
          <MenuItem
            icon={CreditCard}
            label="Subscription"
            subtitle={plan?.name || 'View plan & usage'}
            onPress={() => router.push('/(app)/(stacks)/subscription')}
          />
          {canViewExpenses && (
            <MenuItem
              icon={Wallet}
              label="Expenses"
              subtitle="Track and manage store expenses"
              onPress={() => router.push('/(app)/(stacks)/expenses')}
            />
          )}
          <MenuItem
            icon={Store}
            label="Stores"
            onPress={() => router.push('/(app)/(stacks)/stores')}
          />
          <MenuItem
            icon={FileText}
            label="Business Documents"
            subtitle="Catalogues & Quotations"
            badge={!hasFeature('productCatalogue') ? <PremiumFeatureBadge plan={getRequiredPlan('productCatalogue')} locked /> : null}
            onPress={() => router.push('/(app)/(stacks)/documents')}
          />
          <MenuItem
            icon={Settings}
            label="Customers"
            subtitle="Manage customers & pricing groups"
            onPress={() => router.push('/(app)/(stacks)/customers')}
          />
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
          <MenuItem
            icon={Settings}
            label="Notification Preferences"
            subtitle="Email, in-app & marketing preferences"
            onPress={() => router.push('/(app)/(stacks)/notifications/preferences')}
          />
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
          <MenuItem
            icon={Bell}
            label="Notifications"
            onPress={() => router.push('/(app)/(stacks)/notifications')}
          />
          <MenuItem
            icon={Shield}
            label="Change Password"
            onPress={() => router.push('/(auth)/change-password')}
            last
          />
        </Card>

        <Button
          variant="secondary"
          fullWidth
          onPress={handleLogout}
          icon={<LogOut size={16} color={colors.error} />}
          textStyle={{ color: colors.error }}
          style={{ marginTop: spacing[2] }}
        >
          Sign Out
        </Button>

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
    marginBottom: spacing[4],
    backgroundColor: colors.primary,
    borderColor: colors.primary,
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
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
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
});
