// import React, { useEffect, useState } from 'react';
// import { View, ActivityIndicator } from 'react-native';
// import { useRouter } from 'expo-router';

// import { useAuth } from '../hooks/useAuth';
// import { useBusiness } from '../hooks/useBusiness';
// import { Colors } from '../constants/theme';

// export default function Index() {
//   const router = useRouter();

//   const { user, isLoading } = useAuth();
//   const { businesses, loading: bizLoading } = useBusiness();

//   const [isMounted, setIsMounted] = useState(false);

//   useEffect(() => {
//     setIsMounted(true);
//   }, []);

//   useEffect(() => {
//     if (!isMounted || isLoading) return;

//     // 1. No authenticated user
//     if (!user) {
//       router.replace('/(auth)/login');
//       return;
//     }

//     // 2. Platform administrators bypass business onboarding
//     if (
//       user.role === 'SUPER_ADMIN' ||
//       user.role === 'ADMIN'
//     ) {
//       router.replace('/(app)/(tabs)');
//       return;
//     }

//     // 3. Wait for business information for other users
//     if (bizLoading) return;

//     // 4. Users without a business go through onboarding
//     if (!businesses || businesses.length === 0) {
//       router.replace('/(onboarding)/welcome');
//       return;
//     }

//     // 5. Normal authenticated business users
//     router.replace('/(app)/(tabs)');

//   }, [
//     user,
//     isLoading,
//     bizLoading,
//     businesses,
//     isMounted,
//     router,
//   ]);

//   return (
//     <View
//       style={{
//         flex: 1,
//         justifyContent: 'center',
//         alignItems: 'center',
//         backgroundColor: Colors.white,
//       }}
//     >
//       <ActivityIndicator
//         size="large"
//         color={Colors.primary}
//       />
//     </View>
//   );
// }



















// app/index.jsx
import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuth } from '../hooks/useAuth';
import { useBusiness } from '../hooks/useBusiness';
import { Colors } from '../constants/theme';

export default function Index() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { businesses, loading: bizLoading } = useBusiness();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted || isLoading) return;

    // ── 1. No authenticated session → go to login ──────────────
    if (!user) {
      router.replace('/(auth)/login');
      return;
    }

    // ── 2. Platform admins: skip all onboarding ────────────────
    // SUPER_ADMIN and ADMIN roles are platform-level and always
    // have an accessible business via seed/membership — route them
    // straight in without waiting for the businesses API.
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
      router.replace('/(app)/(tabs)');
      return;
    }

    // ── 3. Completed onboarding: fast-path to the app ──────────
    // `onboardingStep` comes from the JWT decoded in useAuth and is
    // available immediately from AsyncStorage — no extra API call.
    // Trusting it here avoids a startup race where a slow/failing
    // businesses API call would otherwise bounce the user to onboarding.
    if (user.onboardingStep === 'completed') {
      router.replace('/(app)/(tabs)');
      return;
    }

    // ── 4. Incomplete onboarding: wait for businesses list ─────
    // We only need the businesses API when the user is mid-onboarding
    // (step !== 'completed') and hasn't been fast-pathed above.
    if (bizLoading) return;

    const hasBusiness = Array.isArray(businesses) && businesses.length > 0;
    const step = user.onboardingStep || 'registered';

    // ── 4a. No business created yet → start onboarding ────────
    if (!hasBusiness) {
      router.replace('/(onboarding)/business');
      return;
    }

    // ── 4b. Business exists but no store yet ──────────────────
    if (step === 'registered' || step === 'business_created') {
      const currentBiz =
        businesses.find((b) => String(b._id) === String(user.currentBusinessId)) ||
        businesses[0];
      router.replace({
        pathname: '/(onboarding)/store',
        params: {
          businessId: currentBiz?._id || '',
          businessName: currentBiz?.name || '',
        },
      });
      return;
    }

    // ── 4c. Store created, still needs to complete ────────────
    if (step === 'store_created') {
      router.replace('/(onboarding)/complete');
      return;
    }

    // ── 4d. Fallback: everything looks fine → main app ─────────
    router.replace('/(app)/(tabs)');
  }, [user, isLoading, bizLoading, businesses, isMounted, router]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.white,
      }}
    >
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}