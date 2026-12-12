// app/(onboarding)/welcome.jsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles, TrendingUp, Users, Zap } from 'lucide-react-native';
import { colors, spacing, typography, radius, shadows } from '../../constants/tokens';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import StorlerLogo from '../../components/ui/StorlerLogo';

export default function OnboardingWelcome() {
  const router = useRouter();

  return (
    <Screen scroll={false}>
      <View style={styles.content}>
        <View style={styles.hero}>
          <StorlerLogo variant="icon" size={76} showWordmark={false} style={{ marginBottom: 14 }} />
          <Text style={styles.title}>Welcome to Storler!</Text>
          <Text style={styles.subtitle}>
            Let's set up your first business in under 2 minutes
          </Text>
        </View>

        <View style={styles.features}>
          <Feature
            icon={<Zap size={20} color={colors.primary} />}
            title="Fast setup"
            description="Create your first business and store in a single wizard"
          />
          <Feature
            icon={<TrendingUp size={20} color={colors.success} />}
            title="Track everything"
            description="Sales, inventory, customers, and reports — all in one place"
          />
          <Feature
            icon={<Users size={20} color={colors.info} />}
            title="Add your team"
            description="Invite staff members with role-based access"
          />
        </View>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => router.push('/(onboarding)/business')}
        >
          Get Started
        </Button>
      </View>
    </Screen>
  );
}

function Feature({ icon, title, description }) {
  return (
    <View style={styles.feature}>
      <View style={styles.featureIcon}>{icon}</View>
      <View style={styles.featureBody}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    padding: spacing[6],
    justifyContent: 'space-between',
  },
  hero: { alignItems: 'center', marginTop: spacing[8] },
  logo: {
    width: 88, height: 88,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
    ...shadows.lg,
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
    marginTop: spacing[2],
    lineHeight: 22,
  },
  features: {
    gap: spacing[4],
    marginVertical: spacing[8],
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing[4],
    ...shadows.sm,
  },
  featureIcon: {
    width: 40, height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.gray[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  featureBody: { flex: 1 },
  featureTitle: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    color: colors.gray[900],
  },
  featureDescription: {
    fontSize: typography.size.sm,
    color: colors.gray[500],
    marginTop: 2,
    lineHeight: 20,
  },
});