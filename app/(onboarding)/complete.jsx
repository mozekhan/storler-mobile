// // app/(onboarding)/complete.jsx
// import React, { useEffect } from 'react';
// import { View, Text, StyleSheet } from 'react-native';
// import { useRouter } from 'expo-router';
// import { CheckCircle2, ArrowRight } from 'lucide-react-native';
// import { colors, spacing, typography, radius } from '../../constants/tokens';
// import Screen from '../../components/ui/Screen';
// import Button from '../../components/ui/Button';
// import useOnboarding from '../../hooks/useOnboarding';
// import useBusiness from '../../hooks/useBusiness';

// export default function OnboardingComplete() {
//   // const router = useRouter();
//   // const { completeOnboarding } = useOnboarding();

//   // useEffect(() => {
//   //   completeOnboarding();
//   // }, [completeOnboarding]);
//   const router = useRouter();
//   const { activeBusiness } = useBusiness();
//   const { completeOnboarding } = useOnboarding();

//   useEffect(() => {
//     if (activeBusiness?._id) {
//       completeOnboarding(activeBusiness._id);
//     }
//   }, [activeBusiness, completeOnboarding]);

//   return (
//     <Screen scroll={false}>
//       <View style={styles.content}>
//         <View style={styles.iconContainer}>
//           <CheckCircle2 size={64} color={colors.success} />
//         </View>
//         <Text style={styles.title}>You're all set!</Text>
//         <Text style={styles.subtitle}>
//           Your business is ready. Start selling, tracking inventory, and managing your team.
//         </Text>

//         <View style={styles.actions}>
//           <Button
//             variant="primary"
//             size="lg"
//             fullWidth
//             onPress={() => router.replace('/(app)/(tabs)')}
//             icon={<ArrowRight size={18} color={colors.white} />}
//             iconPosition="right"
//           >
//             Go to Dashboard
//           </Button>
//         </View>
//       </View>
//     </Screen>
//   );
// }

// const styles = StyleSheet.create({
//   content: {
//     flex: 1,
//     padding: spacing[6],
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   iconContainer: {
//     width: 120,
//     height: 120,
//     borderRadius: radius.full,
//     backgroundColor: colors.successSoft,
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: spacing[6],
//   },
//   title: {
//     fontSize: typography.size['3xl'],
//     fontWeight: typography.weight.bold,
//     color: colors.gray[900],
//     textAlign: 'center',
//   },
//   subtitle: {
//     fontSize: typography.size.md,
//     color: colors.gray[500],
//     textAlign: 'center',
//     marginTop: spacing[3],
//     lineHeight: 22,
//   },
//   actions: {
//     width: '100%',
//     marginTop: spacing[10],
//   },
// });

















import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, ArrowRight } from 'lucide-react-native';
import { colors, spacing, typography, radius } from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import useOnboarding from '../../hooks/useOnboarding';
import useBusiness from '../../hooks/useBusiness';

export default function OnboardingComplete() {
  const router = useRouter();
  const { activeBusiness } = useBusiness();
  const { completeOnboarding } = useOnboarding();
  const ranRef = useRef(false);

  useEffect(() => {
    // Guard: run only once per mount
    if (ranRef.current) return;
    if (!activeBusiness?._id) return;
    ranRef.current = true;
    completeOnboarding(activeBusiness._id);
  }, [activeBusiness?._id, completeOnboarding]);

  return (
    <Screen scroll={false}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <CheckCircle2 size={64} color={colors.success} />
        </View>
        <Text style={styles.title}>You're all set!</Text>
        <Text style={styles.subtitle}>
          Your business is ready. Start selling, tracking inventory, and managing your team.
        </Text>
        <View style={styles.actions}>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onPress={() => router.replace('/(app)/(tabs)')}
            icon={<ArrowRight size={18} color={colors.white} />}
            iconPosition="right"
          >
            Go to Dashboard
          </Button>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: spacing[6],
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: radius.full,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
  },
  title: {
    fontSize: typography.size['3xl'],
    fontWeight: typography.weight.bold,
    color: colors.gray[900],
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.size.md,
    color: colors.gray[500],
    textAlign: 'center',
    marginTop: spacing[3],
    lineHeight: 22,
  },
  actions: { width: '100%', marginTop: spacing[10] },
});