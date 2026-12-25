// // app/(onboarding)/business.jsx
// import React, { useState } from 'react';
// import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
// import { useRouter } from 'expo-router';
// import { ChevronLeft, Briefcase } from 'lucide-react-native';
// import { colors, spacing, typography, radius } from '../../constants/tokens';
// import Screen from '../../components/ui/Screen';
// import Button from '../../components/ui/Button';
// import Input from '../../components/ui/Input';
// import OnboardingProgress from '../../components/OnboardingProgress';

// const CATEGORIES = [
//   { value: 'retail', label: 'Retail Shop', emoji: '🏪' },
//   { value: 'supermarket', label: 'Supermarket', emoji: '🛒' },
//   { value: 'wholesale', label: 'Wholesale', emoji: '📦' },
//   { value: 'pharmacy', label: 'Pharmacy', emoji: '💊' },
//   { value: 'fashion', label: 'Fashion', emoji: '👗' },
//   { value: 'electronics', label: 'Electronics', emoji: '📱' },
//   { value: 'distributor', label: 'Distributor', emoji: '🚚' },
//   { value: 'other', label: 'Other', emoji: '🏢' },
// ];

// const CURRENCIES = [
//   { value: 'NGN', label: 'Nigerian Naira (₦)' },
//   { value: 'USD', label: 'US Dollar ($)' },
//   { value: 'GBP', label: 'British Pound (£)' },
//   { value: 'EUR', label: 'Euro (€)' },
//   { value: 'KES', label: 'Kenyan Shilling' },
//   { value: 'GHS', label: 'Ghanaian Cedi' },
// ];

// export default function OnboardingBusiness() {
//   const router = useRouter();
//   const [form, setForm] = useState({
//     businessName: '',
//     businessCategory: 'retail',
//     currency: 'NGN',
//   });

//   const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

//   const next = () => {
//     if (!form.businessName.trim()) {
//       Alert.alert('Missing info', 'Please enter a business name');
//       return;
//     }
//     router.push({
//       pathname: '/(onboarding)/store',
//       params: {
//         businessName: form.businessName,
//         businessCategory: form.businessCategory,
//         currency: form.currency,
//       },
//     });
//   };

//   return (
//     <Screen>
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
//           <ChevronLeft size={22} color={colors.gray[700]} />
//         </TouchableOpacity>
//         <OnboardingProgress step={0} total={3} />
//       </View>

//       <ScrollView contentContainerStyle={styles.content}>
//         <Text style={styles.title}>Tell us about your business</Text>
//         <Text style={styles.subtitle}>
//           This is your primary business — you can add more later
//         </Text>

//         <Input
//           label="Business Name"
//           value={form.businessName}
//           onChangeText={(v) => set('businessName', v)}
//           placeholder="e.g. ABC Supermarket"
//           autoCapitalize="words"
//           required
//         />

//         <Text style={styles.sectionLabel}>Category</Text>
//         <View style={styles.categories}>
//           {CATEGORIES.map((c) => (
//             <TouchableOpacity
//               key={c.value}
//               style={[
//                 styles.categoryCard,
//                 form.businessCategory === c.value && styles.categoryCardActive,
//               ]}
//               onPress={() => set('businessCategory', c.value)}
//             >
//               <Text style={styles.categoryEmoji}>{c.emoji}</Text>
//               <Text
//                 style={[
//                   styles.categoryLabel,
//                   form.businessCategory === c.value && styles.categoryLabelActive,
//                 ]}
//               >
//                 {c.label}
//               </Text>
//             </TouchableOpacity>
//           ))}
//         </View>

//         <Text style={styles.sectionLabel}>Currency</Text>
//         <View style={styles.currencyList}>
//           {CURRENCIES.map((c) => (
//             <TouchableOpacity
//               key={c.value}
//               style={[
//                 styles.currencyItem,
//                 form.currency === c.value && styles.currencyItemActive,
//               ]}
//               onPress={() => set('currency', c.value)}
//             >
//               <Text
//                 style={[
//                   styles.currencyLabel,
//                   form.currency === c.value && styles.currencyLabelActive,
//                 ]}
//               >
//                 {c.label}
//               </Text>
//             </TouchableOpacity>
//           ))}
//         </View>

//         <Button
//           variant="primary"
//           size="lg"
//           fullWidth
//           onPress={next}
//           icon={<Briefcase size={18} color={colors.white} />}
//           style={{ marginTop: spacing[6] }}
//         >
//           Continue
//         </Button>
//       </ScrollView>
//     </Screen>
//   );
// }

// const styles = StyleSheet.create({
//   header: {
//     paddingHorizontal: spacing[4],
//     paddingTop: spacing[2],
//     paddingBottom: spacing[4],
//   },
//   backButton: {
//     width: 40, height: 40,
//     justifyContent: 'center',
//     marginBottom: spacing[3],
//   },
//   content: { padding: spacing[6] },
//   title: {
//     fontSize: typography.size['2xl'],
//     fontWeight: typography.weight.bold,
//     color: colors.gray[900],
//     marginBottom: spacing[1],
//   },
//   subtitle: {
//     fontSize: typography.size.md,
//     color: colors.gray[500],
//     marginBottom: spacing[6],
//   },
//   sectionLabel: {
//     fontSize: typography.size.md,
//     fontWeight: typography.weight.semibold,
//     color: colors.gray[900],
//     marginTop: spacing[4],
//     marginBottom: spacing[3],
//   },
//   categories: {
//     flexDirection: 'row',
//     flexWrap: 'wrap',
//     gap: spacing[3],
//   },
//   categoryCard: {
//     width: '48%',
//     backgroundColor: colors.white,
//     borderRadius: radius.lg,
//     padding: spacing[4],
//     alignItems: 'center',
//     borderWidth: 2,
//     borderColor: colors.border,
//   },
//   categoryCardActive: {
//     borderColor: colors.primary,
//     backgroundColor: colors.primarySoft,
//   },
//   categoryEmoji: { fontSize: 28, marginBottom: spacing[2] },
//   categoryLabel: {
//     fontSize: typography.size.sm,
//     fontWeight: typography.weight.medium,
//     color: colors.gray[700],
//     textAlign: 'center',
//   },
//   categoryLabelActive: { color: colors.primary },
//   currencyList: { gap: spacing[2] },
//   currencyItem: {
//     backgroundColor: colors.white,
//     borderRadius: radius.md,
//     padding: spacing[4],
//     borderWidth: 2,
//     borderColor: colors.border,
//   },
//   currencyItemActive: {
//     borderColor: colors.primary,
//     backgroundColor: colors.primarySoft,
//   },
//   currencyLabel: {
//     fontSize: typography.size.md,
//     color: colors.gray[700],
//   },
//   currencyLabelActive: {
//     color: colors.primary,
//     fontWeight: typography.weight.semibold,
//   },
// });
















// app/(onboarding)/business.jsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft, Briefcase } from 'lucide-react-native';
import { colors, spacing, typography, radius } from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import OnboardingProgress from '../../components/OnboardingProgress';
import useOnboarding from '../../hooks/useOnboarding';

const CATEGORIES = [
  { value: 'retail', label: 'Retail Shop', emoji: '🏪' },
  { value: 'supermarket', label: 'Supermarket', emoji: '🛒' },
  { value: 'wholesale', label: 'Wholesale', emoji: '📦' },
  { value: 'pharmacy', label: 'Pharmacy', emoji: '💊' },
  { value: 'fashion', label: 'Fashion', emoji: '👗' },
  { value: 'electronics', label: 'Electronics', emoji: '📱' },
  { value: 'distributor', label: 'Distributor', emoji: '🚚' },
  { value: 'other', label: 'Other', emoji: '🏢' },
];

const CURRENCIES = [
  { value: 'NGN', label: 'Nigerian Naira (₦)' },
  { value: 'USD', label: 'US Dollar ($)' },
  { value: 'GBP', label: 'British Pound (£)' },
  { value: 'EUR', label: 'Euro (€)' },
  { value: 'KES', label: 'Kenyan Shilling' },
  { value: 'GHS', label: 'Ghanaian Cedi' },
];

export default function OnboardingBusiness() {
  const router = useRouter();
  const { createBusiness, loading } = useOnboarding();

  const [form, setForm] = useState({
    businessName: '',
    businessCategory: 'retail',
    currency: 'NGN',
  });

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const next = async () => {
    if (!form.businessName.trim()) {
      Alert.alert('Missing info', 'Please enter a business name');
      return;
    }
    try {
      // STEP 1 — create business only
      const business = await createBusiness({
        businessName: form.businessName,
        businessCategory: form.businessCategory,
        currency: form.currency,
      });

      // STEP 2 screen — pass businessId so /store knows where to attach
      router.push({
        pathname: '/(onboarding)/store',
        params: {
          businessId: business._id,
          businessName: business.name,
        },
      });
    } catch (err) {
      Alert.alert('Setup failed', err.message || 'Please try again');
    }
  };

  return (
    <Screen scroll={false} keyboardAvoiding>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={22} color={colors.gray[700]} />
        </TouchableOpacity>
        <OnboardingProgress step={0} total={3} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.title}>Tell us about your business</Text>
        <Text style={styles.subtitle}>
          This is your primary business — you can add more later
        </Text>

        <Input
          label="Business Name"
          value={form.businessName}
          onChangeText={(v) => set('businessName', v)}
          placeholder="e.g. ABC Supermarket"
          autoCapitalize="words"
          required
        />

        <Text style={styles.sectionLabel}>Category</Text>
        <View style={styles.categories}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.value}
              style={[
                styles.categoryCard,
                form.businessCategory === c.value && styles.categoryCardActive,
              ]}
              onPress={() => set('businessCategory', c.value)}
            >
              <Text style={styles.categoryEmoji}>{c.emoji}</Text>
              <Text
                style={[
                  styles.categoryLabel,
                  form.businessCategory === c.value && styles.categoryLabelActive,
                ]}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Currency</Text>
        <View style={styles.currencyList}>
          {CURRENCIES.map((c) => (
            <TouchableOpacity
              key={c.value}
              style={[
                styles.currencyItem,
                form.currency === c.value && styles.currencyItemActive,
              ]}
              onPress={() => set('currency', c.value)}
            >
              <Text
                style={[
                  styles.currencyLabel,
                  form.currency === c.value && styles.currencyLabelActive,
                ]}
              >
                {c.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={next}
          icon={<Briefcase size={18} color={colors.white} />}
          style={{ marginTop: spacing[6] }}
        >
          Continue
        </Button>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[4],
  },
  backButton: {
    width: 40, height: 40,
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  content: { padding: spacing[6] },
  title: {
    fontSize: typography.size['2xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    marginBottom: spacing[1],
  },
  subtitle: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    marginBottom: spacing[6],
  },
  sectionLabel: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
    marginTop: spacing[4],
    marginBottom: spacing[3],
  },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  categoryCard: {
    width: '48%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.border,
  },
  categoryCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  categoryEmoji: { fontSize: 28, marginBottom: spacing[2] },
  categoryLabel: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
    color: colors.gray[700],
    textAlign: 'center',
  },
  categoryLabelActive: { color: colors.primary },
  currencyList: { gap: spacing[2] },
  currencyItem: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    padding: spacing[4],
    borderWidth: 2,
    borderColor: colors.border,
  },
  currencyItemActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  currencyLabel: { fontSize: typography.size.md, color: colors.gray[700] },
  currencyLabelActive: {
    color: colors.primary,
    fontWeight: typography.weight.semibold,
  },
});