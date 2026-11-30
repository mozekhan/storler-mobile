// // app/(app)/(stacks)/product-fields/index.jsx
// import React from "react";
// import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
// import { useRouter } from "expo-router";
// import { Package, DollarSign, ChevronRight } from "lucide-react-native";
// import CustomHeader from "../../../../components/ui/CustomHeader";
// import {
//   Colors,
//   Spacing,
//   Typography,
//   BorderRadius,
// } from "../../../../constants/theme";

// export default function ProductFieldsHub() {
//   const router = useRouter();
//   return (
//     <View style={styles.container}>
//       <CustomHeader title="Custom Fields" showBack />
//       <View style={styles.content}>
//         <TouchableOpacity
//           style={styles.card}
//           onPress={() => router.push("/product-fields/product")}
//         >
//           <Package size={24} color={Colors.primary} />
//           <View style={styles.info}>
//             <Text style={styles.title}>Product Fields</Text>
//             <Text style={styles.subtitle}>
//               Define custom attributes like Brand, Size, Batch Number
//             </Text>
//           </View>
//           <ChevronRight size={20} color={Colors.gray400} />
//         </TouchableOpacity>

//         <TouchableOpacity
//           style={styles.card}
//           onPress={() => router.push("/product-fields/pricing")}
//         >
//           <DollarSign size={24} color={Colors.success} />
//           <View style={styles.info}>
//             <Text style={styles.title}>Pricing Fields</Text>
//             <Text style={styles.subtitle}>
//               Add wholesale, retail, or promotional price fields
//             </Text>
//           </View>
//           <ChevronRight size={20} color={Colors.gray400} />
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: Colors.gray50 },
//   content: { padding: Spacing.md },
//   card: {
//     flexDirection: "row",
//     alignItems: "center",
//     backgroundColor: Colors.white,
//     borderRadius: BorderRadius.lg,
//     padding: Spacing.md,
//     marginBottom: Spacing.md,
//     gap: Spacing.md,
//   },
//   info: { flex: 1 },
//   title: { fontSize: Typography.md, fontWeight: "600", color: Colors.gray900 },
//   subtitle: { fontSize: Typography.sm, color: Colors.gray500, marginTop: 2 },
// });


















// app/(app)/(stacks)/product-fields/index.jsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Package, DollarSign, ChevronRight } from 'lucide-react-native';
import {
  colors, spacing, typography, radius, shadows,
} from '../../../../constants/tokens';
import Screen from '../../../../components/ui/Screen';
import ScreenHeader from '../../../../components/ui/ScreenHeader';
import Card from '../../../../components/ui/Card';

export default function ProductFieldsHubScreen() {
  const router = useRouter();

  return (
    <Screen header={<ScreenHeader title="Custom Fields" showBack />}>
      <View style={styles.content}>
        <Text style={styles.intro}>
          Customize the fields shown when creating or editing products. Add your own
          attributes like Size, Color, Batch Number, or wholesale prices.
        </Text>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/product-fields/product')}
          activeOpacity={0.7}
        >
          <View style={styles.row}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Package size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Product Fields</Text>
              <Text style={styles.subtitle}>
                Define attributes like Brand, Size, Color, Batch Number
              </Text>
            </View>
            <ChevronRight size={18} color={colors.gray[400]} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.card}
          onPress={() => router.push('/product-fields/pricing')}
          activeOpacity={0.7}
        >
          <View style={styles.row}>
            <View style={[styles.iconWrap, { backgroundColor: colors.successSoft }]}>
              <DollarSign size={22} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Pricing Fields</Text>
              <Text style={styles.subtitle}>
                Add price types like Wholesale, Retail, Distributor
              </Text>
            </View>
            <ChevronRight size={18} color={colors.gray[400]} />
          </View>
        </TouchableOpacity>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing[4] },
  intro: {
    fontSize: typography.size.sm,
    color: colors.gray[600],
    lineHeight: 20,
    marginBottom: spacing[5],
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  iconWrap: {
    width: 48, height: 48, borderRadius: radius.md,
    alignItems: 'center', justifyContent: 'center',
  },
  title: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  subtitle: {
    fontSize: typography.size.xs,
    color: colors.gray[500],
    marginTop: 2,
    lineHeight: 16,
  },
});