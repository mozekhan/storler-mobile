// // app/(app)/(stacks)/subscription/plans.jsx
// import React, { useEffect, useState } from "react";
// import {
//   View,
//   Text,
//   ScrollView,
//   TouchableOpacity,
//   ActivityIndicator,
//   Alert,
//   StyleSheet,
// } from "react-native";
// import { useRouter } from "expo-router";
// import { Check } from "lucide-react-native";
// import CustomHeader from "../../../../components/ui/CustomHeader";
// import { useSubscription } from "../../../../hooks/useSubscription";
// import { usePurchase } from "../../../../hooks/usePurchase";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
//   Shadows,
// } from "../../../../constants/theme";

// export default function PlansScreen() {
//   const router = useRouter();
//   const { plan: currentPlan, refresh: refreshSubscription } = useSubscription();
//   const { loading, plans, products, packages, loadProducts, purchase } =
//     usePurchase();
//   const [selectedPlanCode, setSelectedPlanCode] = useState(null);
//   const [purchasing, setPurchasing] = useState(false);

//   useEffect(() => {
//     loadProducts();
//   }, [loadProducts]);

//   const findPackageForPlan = (planCode) => {
//     // Find the RC package whose product identifier maps to this plan code.
//     // The mapping is set up in backend REVENUECAT_PRODUCT_MAP.
//     // RevenueCat package metadata carries the product identifier — we
//     // match it against the plan code by convention (plan code lowercased).
//     const pkg = packages.find((p) =>
//       p.product.identifier.toLowerCase().includes(planCode.toLowerCase()),
//     );
//     return pkg;
//   };

//   const handlePurchase = async (planCode) => {
//     if (planCode === currentPlan?.code) return;
//     const pkg = findPackageForPlan(planCode);
//     if (!pkg) {
//       Alert.alert(
//         "Not available",
//         "This plan is not yet available in the app store. Please try again later.",
//       );
//       return;
//     }
//     setPurchasing(true);
//     try {
//       const result = await purchase(pkg.identifier);
//       if (result.success) {
//         Alert.alert("Success", `You are now on the ${planCode} plan.`, [
//           {
//             text: "OK",
//             onPress: () => {
//               refreshSubscription();
//               router.back();
//             },
//           },
//         ]);
//       } else if (result.cancelled) {
//         // User cancelled — no alert needed
//       } else {
//         Alert.alert("Purchase failed", result.error || "Unknown error");
//       }
//     } finally {
//       setPurchasing(false);
//     }
//   };

//   return (
//     <View style={styles.container}>
//       <CustomHeader title="Choose a Plan" showBack />
//       <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
//         {loading && plans.length === 0 && (
//           <View style={styles.centered}>
//             <ActivityIndicator size="large" color={Colors.primary} />
//           </View>
//         )}

//         {plans.map((p) => {
//           const isCurrent = p.code === currentPlan?.code;
//           const isSelected = p.code === selectedPlanCode;
//           const storeProduct =
//             products?.[findPackageForPlan(p.code)?.product.identifier];

//           return (
//             <TouchableOpacity
//               key={p.code}
//               style={[
//                 styles.planCard,
//                 isCurrent && styles.planCardCurrent,
//                 isSelected && styles.planCardSelected,
//               ]}
//               onPress={() => setSelectedPlanCode(p.code)}
//               activeOpacity={0.8}
//             >
//               <View style={styles.planCardHeader}>
//                 <View>
//                   <Text style={styles.planCode}>{p.code}</Text>
//                   <Text style={styles.planName}>{p.name}</Text>
//                 </View>
//                 {isCurrent && (
//                   <View style={styles.currentBadge}>
//                     <Text style={styles.currentBadgeText}>Current</Text>
//                   </View>
//                 )}
//               </View>

//               <View style={styles.priceRow}>
//                 <Text style={styles.price}>
//                   {storeProduct?.priceString ||
//                     `${p.priceNGN === 0 ? "Free" : `₦${p.priceNGN.toLocaleString()}`}`}
//                 </Text>
//                 {p.interval && (
//                   <Text style={styles.priceInterval}>
//                     /{p.interval.toLowerCase()}
//                   </Text>
//                 )}
//               </View>

//               <Text style={styles.description}>{p.description}</Text>

//               <View style={styles.features}>
//                 {Object.entries(p.features || {}).map(([key, enabled]) =>
//                   enabled ? (
//                     <View key={key} style={styles.featureRow}>
//                       <Check size={16} color={Colors.success} />
//                       <Text style={styles.featureText}>
//                         {key.replace(/([A-Z])/g, " $1").trim()}
//                       </Text>
//                     </View>
//                   ) : null,
//                 )}
//               </View>

//               {!isCurrent && (
//                 <TouchableOpacity
//                   style={[styles.selectButton, purchasing && { opacity: 0.5 }]}
//                   onPress={() => handlePurchase(p.code)}
//                   disabled={purchasing || purchasing}
//                 >
//                   <Text style={styles.selectButtonText}>
//                     {purchasing && selectedPlanCode === p.code
//                       ? "Processing…"
//                       : `Choose ${p.name}`}
//                   </Text>
//                 </TouchableOpacity>
//               )}
//             </TouchableOpacity>
//           );
//         })}
//       </ScrollView>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   scroll: { flex: 1 },
//   content: { padding: Spacing.md },
//   centered: { paddingVertical: Spacing["4xl"], alignItems: "center" },
//   planCard: {
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.lg,
//     marginBottom: Spacing.md,
//     borderWidth: 2,
//     borderColor: Colors.gray200,
//     ...Shadows.sm,
//   },
//   planCardCurrent: { borderColor: Colors.success },
//   planCardSelected: { borderColor: Colors.primary },
//   planCardHeader: {
//     flexDirection: "row",
//     justifyContent: "space-between",
//     alignItems: "flex-start",
//   },
//   planCode: {
//     fontSize: Typography.xs,
//     color: Colors.primary,
//     fontWeight: "700",
//     textTransform: "uppercase",
//   },
//   planName: {
//     fontSize: Typography.lg,
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   currentBadge: {
//     backgroundColor: Colors.success + "20",
//     paddingHorizontal: Spacing.sm,
//     paddingVertical: 2,
//     borderRadius: BorderRadius.sm,
//   },
//   currentBadgeText: {
//     color: Colors.success,
//     fontSize: Typography.xs,
//     fontWeight: "600",
//   },
//   priceRow: {
//     flexDirection: "row",
//     alignItems: "baseline",
//     marginTop: Spacing.md,
//   },
//   price: {
//     fontSize: Typography["2xl"],
//     fontWeight: "bold",
//     color: Colors.gray900,
//   },
//   priceInterval: {
//     fontSize: Typography.sm,
//     color: Colors.gray500,
//     marginLeft: 4,
//   },
//   description: {
//     fontSize: Typography.sm,
//     color: Colors.gray600,
//     marginTop: Spacing.sm,
//   },
//   features: { marginTop: Spacing.md },
//   featureRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
//   featureText: {
//     marginLeft: Spacing.sm,
//     fontSize: Typography.sm,
//     color: Colors.gray700,
//   },
//   selectButton: {
//     marginTop: Spacing.lg,
//     paddingVertical: Spacing.md,
//     borderRadius: BorderRadius.lg,
//     backgroundColor: Colors.primary,
//     alignItems: "center",
//   },
//   selectButtonText: {
//     color: Colors.white,
//     fontWeight: "600",
//     fontSize: Typography.md,
//   },
// });























// app/(app)/(stacks)/subscription/plans.jsx
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useSubscription } from '../../../../hooks/useSubscription';
import { usePurchase } from '../../../../hooks/usePurchase';
import { colors, spacing, typography, radius, shadows } from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Button from '../../../../components/ui/Button';

export default function PlansScreen() {
  const router = useRouter();
  const { plan: currentPlan, refresh: refreshSubscription } = useSubscription();
  const { loading, plans, products, packages, loadProducts, purchase } = usePurchase();
  const [purchasing, setPurchasing] = useState(null);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const findPackage = (planCode) =>
    packages.find((p) => p.product.identifier.toLowerCase().includes(planCode.toLowerCase()));

  const handlePurchase = async (planCode) => {
    if (planCode === currentPlan?.code) return;
    const pkg = findPackage(planCode);
    if (!pkg) {
      Alert.alert('Not available', 'This plan is not yet available in the app store.');
      return;
    }
    setPurchasing(planCode);
    try {
      const result = await purchase(pkg.identifier);
      if (result.success) {
        Alert.alert('Success', `You are now on the ${planCode} plan.`, [
          { text: 'OK', onPress: () => { refreshSubscription(); router.back(); } },
        ]);
      } else if (!result.cancelled) {
        Alert.alert('Purchase failed', result.error || 'Unknown error');
      }
    } finally {
      setPurchasing(null);
    }
  };

  return (
    <Screen header={<ScreenHeader title="Choose a Plan" showBack />}>
      <ScrollView contentContainerStyle={styles.content}>
        {plans.map((p) => {
          const isCurrent = p.code === currentPlan?.code;
          const storeProduct = products?.[findPackage(p.code)?.product.identifier];

          return (
            <View
              key={p.code}
              style={[styles.planCard, isCurrent && styles.planCardCurrent]}
            >
              <View style={styles.headerRow}>
                <View>
                  <Text style={styles.planCode}>{p.code}</Text>
                  <Text style={styles.planName}>{p.name}</Text>
                </View>
                {isCurrent && (
                  <View style={styles.currentBadge}>
                    <Text style={styles.currentBadgeText}>Current</Text>
                  </View>
                )}
              </View>

              <View style={styles.priceRow}>
                <Text style={styles.price}>
                  {storeProduct?.priceString ||
                    (p.priceNGN === 0 ? 'Free' : `₦${p.priceNGN.toLocaleString()}`)}
                </Text>
                {p.priceNGN > 0 && (
                  <Text style={styles.interval}>/{p.interval.toLowerCase()}</Text>
                )}
              </View>

              {p.description && <Text style={styles.description}>{p.description}</Text>}

              <View style={styles.features}>
                {Object.entries(p.features || {}).map(([key, enabled]) =>
                  enabled ? (
                    <View key={key} style={styles.featureRow}>
                      <Check size={16} color={colors.success} />
                      <Text style={styles.featureText}>
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </Text>
                    </View>
                  ) : null,
                )}
              </View>

              {!isCurrent && (
                <Button
                  variant={p.code === 'ENTERPRISE' ? 'primary' : 'outline'}
                  fullWidth
                  loading={purchasing === p.code}
                  onPress={() => handlePurchase(p.code)}
                  style={{ marginTop: spacing[4] }}
                >
                  Choose {p.name}
                </Button>
              )}
            </View>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4] },
  planCard: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[5],
    marginBottom: spacing[4],
    borderWidth: 2,
    borderColor: colors.border,
    ...shadows.sm,
  },
  planCardCurrent: {
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  planCode: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold,
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  planName: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginTop: 2,
  },
  currentBadge: {
    backgroundColor: colors.success,
    borderRadius: radius.sm,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
  },
  currentBadgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
    color: colors.white,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: spacing[3],
  },
  price: {
    fontSize: typography.size['3xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
  },
  interval: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginLeft: 2,
  },
  description: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    marginTop: spacing[2],
    lineHeight: 20,
  },
  features: { marginTop: spacing[3] },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[1],
  },
  featureText: {
    fontSize: typography.size.sm,
    color: colors.gray[700],
    marginLeft: spacing[2],
  },
});