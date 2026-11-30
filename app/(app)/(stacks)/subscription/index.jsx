// // app/(app)/(stacks)/subscription/index.jsx
// import React, { useEffect } from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   ActivityIndicator,
//   RefreshControl,
//   StyleSheet,
// } from "react-native";
// import { useRouter } from "expo-router";
// import {
//   Crown,
//   TrendingUp,
//   Package,
//   Store,
//   Users,
//   ChevronRight,
// } from "lucide-react-native";
// import CustomHeader from "../../../../components/ui/CustomHeader";
// import { useSubscription } from "../../../../hooks/useSubscription";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../../constants/theme";

// export default function SubscriptionScreen() {
//   const router = useRouter();
//   const { subscription, plan, usage, loading, error, refresh } =
//     useSubscription();

//   useEffect(() => {
//     refresh();
//   }, []);

//   if (loading && !plan) {
//     return (
//       <View style={styles.container}>
//         <CustomHeader title="Subscription" showBack />
//         <View style={styles.centered}>
//           <ActivityIndicator size="large" color={Colors.primary} />
//         </View>
//       </View>
//     );
//   }

//   if (error) {
//     return (
//       <View style={styles.container}>
//         <CustomHeader title="Subscription" showBack />
//         <View style={styles.centered}>
//           <Text style={styles.errorText}>
//             {error.message || "Failed to load subscription"}
//           </Text>
//           <TouchableOpacity style={styles.retryButton} onPress={refresh}>
//             <Text style={styles.retryButtonText}>Retry</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     );
//   }

//   const limitRows = [
//     { key: "stores", label: "Stores", icon: Store },
//     { key: "products", label: "Products", icon: Package },
//     { key: "staff", label: "Staff", icon: Users },
//     { key: "warehouses", label: "Warehouses", icon: Package },
//   ];

//   return (
//     <View style={styles.container}>
//       <CustomHeader title="Subscription" showBack />
//       <ScrollView
//         style={styles.scroll}
//         contentContainerStyle={styles.content}
//         refreshControl={
//           <RefreshControl refreshing={loading} onRefresh={refresh} />
//         }
//       >
//         {/* Current Plan Card */}
//         <View style={styles.planCard}>
//           <View style={styles.planHeader}>
//             <Crown size={28} color={Colors.white} />
//             <View style={styles.planHeaderText}>
//               <Text style={styles.planLabel}>Current Plan</Text>
//               <Text style={styles.planName}>{plan?.name || "No plan"}</Text>
//             </View>
//           </View>

//           {subscription && (
//             <>
//               <View style={styles.planMeta}>
//                 <Text style={styles.planMetaLabel}>Status</Text>
//                 <Text style={styles.planMetaValue}>{subscription.status}</Text>
//               </View>
//               <View style={styles.planMeta}>
//                 <Text style={styles.planMetaLabel}>Renews</Text>
//                 <Text style={styles.planMetaValue}>
//                   {subscription.currentPeriodEnd
//                     ? new Date(
//                         subscription.currentPeriodEnd,
//                       ).toLocaleDateString()
//                     : "N/A"}
//                 </Text>
//               </View>
//             </>
//           )}

//           <TouchableOpacity
//             style={styles.upgradeButton}
//             onPress={() => router.push("/subscription/plans")}
//           >
//             <TrendingUp size={18} color={Colors.primary} />
//             <Text style={styles.upgradeButtonText}>
//               {plan?.code === "ENTERPRISE" ? "Manage Plan" : "Upgrade Plan"}
//             </Text>
//             <ChevronRight size={18} color={Colors.primary} />
//           </TouchableOpacity>
//         </View>

//         {/* Usage Card */}
//         <View style={styles.section}>
//           <Text style={styles.sectionTitle}>Usage</Text>
//           {limitRows.map((row) => {
//             const Icon = row.icon;
//             const current = usage?.[row.key]?.current ?? usage?.[row.key] ?? 0;
//             const limit =
//               usage?.[row.key]?.limit ?? plan?.limits?.[row.key] ?? 0;
//             const unlimited = limit === -1;
//             const pct = unlimited
//               ? 0
//               : limit > 0
//                 ? Math.min(100, (current / limit) * 100)
//                 : 0;
//             const isWarning = !unlimited && limit > 0 && current >= limit;
//             const isNear = !unlimited && limit > 0 && pct >= 80 && pct < 100;

//             return (
//               <View key={row.key} style={styles.usageRow}>
//                 <View style={styles.usageHeader}>
//                   <Icon size={16} color={Colors.gray500} />
//                   <Text style={styles.usageLabel}>{row.label}</Text>
//                   <Text style={styles.usageValue}>
//                     {current} / {unlimited ? "∞" : limit}
//                   </Text>
//                 </View>
//                 {!unlimited && (
//                   <View style={styles.progressBar}>
//                     <View
//                       style={[
//                         styles.progressFill,
//                         isWarning && styles.progressFillError,
//                         isNear && styles.progressFillWarning,
//                         { width: `${pct}%` },
//                       ]}
//                     />
//                   </View>
//                 )}
//               </View>
//             );
//           })}
//         </View>

//         {/* Feature list */}
//         {plan?.features && (
//           <View style={styles.section}>
//             <Text style={styles.sectionTitle}>Features</Text>
//             {Object.entries(plan.features).map(([key, enabled]) => (
//               <View key={key} style={styles.featureRow}>
//                 <Text style={styles.featureName}>
//                   {key.replace(/([A-Z])/g, " $1").trim()}
//                 </Text>
//                 <Text
//                   style={[
//                     styles.featureStatus,
//                     enabled ? styles.featureEnabled : styles.featureDisabled,
//                   ]}
//                 >
//                   {enabled ? "Enabled" : "Not available"}
//                 </Text>
//               </View>
//             ))}
//           </View>
//         )}
//       </ScrollView>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   scroll: { flex: 1 },
//   content: { padding: Spacing.md, paddingBottom: Spacing["3xl"] },
//   centered: { flex: 1, justifyContent: "center", alignItems: "center" },
//   errorText: {
//     fontSize: Typography.md,
//     color: Colors.gray700,
//     marginBottom: Spacing.md,
//   },
//   retryButton: {
//     paddingHorizontal: Spacing.lg,
//     paddingVertical: Spacing.md,
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//   },
//   retryButtonText: { color: Colors.white, fontWeight: "600" },
//   planCard: {
//     backgroundColor: Colors.primary,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.lg,
//     marginBottom: Spacing.md,
//     ...Shadows.md,
//   },
//   planHeader: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: Spacing.md,
//   },
//   planHeaderText: { marginLeft: Spacing.md },
//   planLabel: {
//     fontSize: Typography.xs,
//     color: "rgba(255,255,255,0.7)",
//     textTransform: "uppercase",
//   },
//   planName: {
//     fontSize: Typography.xl,
//     fontWeight: "bold",
//     color: Colors.white,
//   },
//   planMeta: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     marginTop: Spacing.xs,
//   },
//   planMetaLabel: { fontSize: Typography.sm, color: "rgba(255,255,255,0.7)" },
//   planMetaValue: {
//     fontSize: Typography.sm,
//     color: Colors.white,
//     fontWeight: "500",
//   },
//   upgradeButton: {
//     flexDirection: "row",
//     alignItems: "center",
//     justifyContent: "center",
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     paddingVertical: Spacing.md,
//     marginTop: Spacing.md,
//     gap: Spacing.sm,
//   },
//   upgradeButtonText: {
//     color: Colors.primary,
//     fontWeight: "600",
//     fontSize: Typography.md,
//   },
//   section: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//   },
//   sectionTitle: {
//     fontSize: Typography.md,
//     fontWeight: "600",
//     color: Colors.gray900,
//     marginBottom: Spacing.sm,
//   },
//   usageRow: { marginBottom: Spacing.md },
//   usageHeader: {
//     flexDirection: "row",
//     alignItems: "center",
//     marginBottom: Spacing.xs,
//   },
//   usageLabel: {
//     flex: 1,
//     marginLeft: Spacing.sm,
//     fontSize: Typography.sm,
//     color: Colors.gray700,
//   },
//   usageValue: { fontSize: Typography.sm, color: Colors.gray700 },
//   progressBar: {
//     height: 6,
//     backgroundColor: Colors.gray200,
//     borderRadius: 3,
//     overflow: "hidden",
//   },
//   progressFill: { height: "100%", backgroundColor: Colors.primary },
//   progressFillWarning: { backgroundColor: Colors.warning },
//   progressFillError: { backgroundColor: Colors.error },
//   featureRow: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     paddingVertical: 4,
//   },
//   featureName: { fontSize: Typography.sm, color: Colors.gray700 },
//   featureStatus: { fontSize: Typography.sm, fontWeight: "500" },
//   featureEnabled: { color: Colors.success },
//   featureDisabled: { color: Colors.gray400 },
// });






















// app/(app)/(stacks)/subscription/index.jsx
import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Crown, ArrowRight, CheckCircle, XCircle } from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';
import Button from '../../../../components/ui/Button';

export default function SubscriptionScreen() {
  const router = useRouter();
  const { subscription, plan, usage, loading, refresh } = useSubscription();

  return (
    <Screen header={<ScreenHeader title="Subscription" showBack />}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero plan card */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Crown size={28} color={colors.white} />
          </View>
          <Text style={styles.heroLabel}>Current Plan</Text>
          <Text style={styles.heroTitle}>{plan?.name || 'Loading…'}</Text>
          {subscription && (
            <Text style={styles.heroMeta}>
              {subscription.status} · Renews {subscription.currentPeriodEnd
                ? new Date(subscription.currentPeriodEnd).toLocaleDateString()
                : 'N/A'}
            </Text>
          )}
          <Button
            variant="secondary"
            size="md"
            onPress={() => router.push('/subscription/plans')}
            icon={<ArrowRight size={16} color={colors.gray[900]} />}
            iconPosition="right"
            style={{ marginTop: spacing[4] }}
          >
            {plan?.code === 'ENTERPRISE' ? 'Manage Plan' : 'Upgrade Plan'}
          </Button>
        </View>

        {/* Usage */}
        <Card style={{ marginTop: spacing[4] }}>
          <Text style={styles.sectionTitle}>Usage</Text>
          {['stores', 'products', 'staff', 'warehouses'].map((key) => {
            const current = usage?.[key]?.current ?? usage?.[key] ?? 0;
            const limit = plan?.limits?.[key] ?? 0;
            const unlimited = limit === -1;
            const pct = unlimited ? 0 : limit > 0 ? Math.min(100, (current / limit) * 100) : 0;
            return (
              <View key={key} style={styles.usageRow}>
                <View style={styles.usageHeader}>
                  <Text style={styles.usageLabel}>{key}</Text>
                  <Text style={styles.usageValue}>
                    {current} / {unlimited ? '∞' : limit}
                  </Text>
                </View>
                {!unlimited && (
                  <View style={styles.usageBar}>
                    <View
                      style={[
                        styles.usageFill,
                        pct >= 100 && { backgroundColor: colors.error },
                        pct >= 80 && pct < 100 && { backgroundColor: colors.warning },
                        { width: `${pct}%` },
                      ]}
                    />
                  </View>
                )}
              </View>
            );
          })}
        </Card>

        {/* Features */}
        <Card style={{ marginTop: spacing[4] }}>
          <Text style={styles.sectionTitle}>Features</Text>
          {Object.entries(plan?.features || {}).map(([key, enabled]) => (
            <View key={key} style={styles.featureRow}>
              {enabled
                ? <CheckCircle size={18} color={colors.success} />
                : <XCircle size={18} color={colors.gray[300]} />}
              <Text
                style={[
                  styles.featureLabel,
                  !enabled && { color: colors.gray[400] },
                ]}
              >
                {key.replace(/([A-Z])/g, ' $1').trim()}
              </Text>
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4], paddingBottom: spacing[8] },
  heroCard: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing[6],
    alignItems: 'center',
    ...shadows.lg,
  },
  heroIcon: {
    width: 56, height: 56,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  heroLabel: {
    fontSize: typography.size.sm,
    color: 'rgba(255,255,255,0.8)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.white,
    marginTop: spacing[1],
  },
  heroMeta: {
    fontSize: typography.size.sm,
    color: 'rgba(255,255,255,0.7)',
    marginTop: spacing[1],
  },
  sectionTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginBottom: spacing[3],
  },
  usageRow: { marginBottom: spacing[3] },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[1],
  },
  usageLabel: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    textTransform: 'capitalize',
  },
  usageValue: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[900],
  },
  usageBar: {
    height: 6,
    backgroundColor: colors.gray[100],
    borderRadius: 3,
    overflow: 'hidden',
  },
  usageFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  featureLabel: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
    marginLeft: spacing[2],
    textTransform: 'capitalize',
  },
});