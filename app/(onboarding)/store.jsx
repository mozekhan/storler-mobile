// // app/(onboarding)/store.jsx
// import React, { useState } from 'react';
// import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
// import { useLocalSearchParams, useRouter } from 'expo-router';
// import { ChevronLeft, Store } from 'lucide-react-native';
// import { colors, spacing, typography } from '../../constants/tokens';
// import Screen from '../../components/ui/Screen';
// import Button from '../../components/ui/Button';
// import Input from '../../components/ui/Input';
// import OnboardingProgress from '../../components/OnboardingProgress';
// import useOnboarding from '../../hooks/useOnboarding';

// export default function OnboardingStore() {
//   const router = useRouter();
//   const params = useLocalSearchParams();
//   const { createBusiness, loading } = useOnboarding();

//   const [form, setForm] = useState({
//     storeName: '',
//     storeCode: '',
//     phone: '',
//     email: '',
//     street: '',
//     city: '',
//     state: '',
//     country: 'Nigeria',
//   });

//   const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

//   const generateCode = (name) => {
//     if (!name) return '';
//     const words = name.trim().split(/\s+/).filter(Boolean);
//     if (words.length === 1) return name.slice(0, 6).toUpperCase();
//     return words.map((w) => w[0]).join('').toUpperCase() + words[0].slice(1, 4).toUpperCase();
//   };

//   const finish = async () => {
//     if (!form.storeName.trim()) {
//       Alert.alert('Missing info', 'Please enter a store name');
//       return;
//     }
//     const code = form.storeCode || generateCode(form.storeName);
//     try {
//       await createBusiness({
//         businessName: params.businessName,
//         businessCategory: params.businessCategory,
//         currency: params.currency,
//         storeName: form.storeName,
//         storeCode: code,
//         phone: form.phone,
//         email: form.email,
//         address: {
//           street: form.street,
//           city: form.city,
//           state: form.state,
//           country: form.country,
//         },
//       });
//       router.replace('/(onboarding)/complete');
//     } catch (err) {
//       Alert.alert('Setup failed', err.message || 'Please try again');
//     }
//   };

//   return (
//     <Screen>
//       <View style={styles.header}>
//         <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
//           <ChevronLeft size={22} color={colors.gray[700]} />
//         </TouchableOpacity>
//         <OnboardingProgress step={1} total={3} />
//       </View>

//       <ScrollView contentContainerStyle={styles.content}>
//         <Text style={styles.title}>Your first store</Text>
//         <Text style={styles.subtitle}>
//           Add a physical location for {params.businessName}
//         </Text>

//         <Input
//           label="Store Name"
//           value={form.storeName}
//           onChangeText={(v) => {
//             set('storeName', v);
//             if (!form.storeCode) set('storeCode', generateCode(v));
//           }}
//           placeholder="e.g. Main Branch"
//           required
//         />

//         <Input
//           label="Store Code"
//           value={form.storeCode}
//           onChangeText={(v) => set('storeCode', v.toUpperCase())}
//           placeholder="e.g. MAIN"
//           autoCapitalize="characters"
//           helperText="A short code to identify this store"
//           required
//         />

//         <Input
//           label="Phone"
//           value={form.phone}
//           onChangeText={(v) => set('phone', v)}
//           placeholder="+234 801 234 5678"
//           keyboardType="phone-pad"
//         />

//         <Input
//           label="Email"
//           value={form.email}
//           onChangeText={(v) => set('email', v)}
//           placeholder="store@example.com"
//           keyboardType="email-address"
//           autoCapitalize="none"
//         />

//         <Text style={styles.sectionLabel}>Address (optional)</Text>
//         <Input
//           label="Street"
//           value={form.street}
//           onChangeText={(v) => set('street', v)}
//           placeholder="14 Adeola Odeku Street"
//         />
//         <View style={styles.row}>
//           <View style={styles.half}>
//             <Input
//               label="City"
//               value={form.city}
//               onChangeText={(v) => set('city', v)}
//               placeholder="Lagos"
//             />
//           </View>
//           <View style={styles.half}>
//             <Input
//               label="State"
//               value={form.state}
//               onChangeText={(v) => set('state', v)}
//               placeholder="Lagos"
//             />
//           </View>
//         </View>

//         <Button
//           variant="primary"
//           size="lg"
//           fullWidth
//           loading={loading}
//           onPress={finish}
//           icon={<Store size={18} color={colors.white} />}
//           style={{ marginTop: spacing[6] }}
//         >
//           Create Business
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
//     fontSize: typography.size.sm,
//     fontWeight: typography.weight.semibold,
//     color: colors.gray[700],
//     textTransform: 'uppercase',
//     letterSpacing: 0.5,
//     marginTop: spacing[4],
//     marginBottom: spacing[2],
//   },
//   row: { flexDirection: 'row', gap: spacing[3] },
//   half: { flex: 1 },
// });















// app/(onboarding)/store.jsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronLeft, Store } from 'lucide-react-native';
import { colors, spacing, typography } from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import OnboardingProgress from '../../components/OnboardingProgress';
import useOnboarding from '../../hooks/useOnboarding';

export default function OnboardingStore() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { createStore, loading } = useOnboarding();

  const [form, setForm] = useState({
    storeName: '',
    storeCode: '',
    phone: '',
    email: '',
    street: '',
    city: '',
    state: '',
    country: 'Nigeria',
  });

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const generateCode = (name) => {
    if (!name) return '';
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length === 1) return name.slice(0, 6).toUpperCase();
    return words.map((w) => w[0]).join('').toUpperCase() + words[0].slice(1, 4).toUpperCase();
  };

  const finish = async () => {
    if (!form.storeName.trim()) {
      Alert.alert('Missing info', 'Please enter a store name');
      return;
    }
    if (!params.businessId) {
      Alert.alert('Setup error', 'Business information missing. Please restart onboarding.');
      router.replace('/(onboarding)/business');
      return;
    }
    const code = form.storeCode || generateCode(form.storeName);

    try {
      // STEP 2 — create the store only
      await createStore(params.businessId, {
        storeName: form.storeName,
        storeCode: code,
        storePhone: form.phone,
        storeEmail: form.email,
        storeAddress: {
          street: form.street,
          city: form.city,
          state: form.state,
          country: form.country,
        },
      });

      router.replace('/(onboarding)/complete');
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
        <OnboardingProgress step={1} total={3} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.title}>Your first store</Text>
        <Text style={styles.subtitle}>
          Add a physical location{params.businessName ? ` for ${params.businessName}` : ''}
        </Text>

        <Input
          label="Store Name"
          value={form.storeName}
          onChangeText={(v) => {
            set('storeName', v);
            if (!form.storeCode) set('storeCode', generateCode(v));
          }}
          placeholder="e.g. Main Branch"
          required
        />

        <Input
          label="Store Code"
          value={form.storeCode}
          onChangeText={(v) => set('storeCode', v.toUpperCase())}
          placeholder="e.g. MAIN"
          autoCapitalize="characters"
          helperText="A short code to identify this store"
          required
        />

        <Input
          label="Phone"
          value={form.phone}
          onChangeText={(v) => set('phone', v)}
          placeholder="+234 801 234 5678"
          keyboardType="phone-pad"
        />

        <Input
          label="Email"
          value={form.email}
          onChangeText={(v) => set('email', v)}
          placeholder="store@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Text style={styles.sectionLabel}>Address (optional)</Text>
        <Input
          label="Street"
          value={form.street}
          onChangeText={(v) => set('street', v)}
          placeholder="14 Adeola Odeku Street"
        />
        <View style={styles.row}>
          <View style={styles.half}>
            <Input
              label="City"
              value={form.city}
              onChangeText={(v) => set('city', v)}
              placeholder="Lagos"
            />
          </View>
          <View style={styles.half}>
            <Input
              label="State"
              value={form.state}
              onChangeText={(v) => set('state', v)}
              placeholder="Lagos"
            />
          </View>
        </View>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={loading}
          onPress={finish}
          icon={<Store size={18} color={colors.white} />}
          style={{ marginTop: spacing[6] }}
        >
          Create Store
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
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
    color: colors.gray[700],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
  row: { flexDirection: 'row', gap: spacing[3] },
  half: { flex: 1 },
});