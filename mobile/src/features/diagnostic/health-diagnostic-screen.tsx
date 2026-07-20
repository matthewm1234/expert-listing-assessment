import { useQuery } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchReadiness, type ReadinessResult } from '@/api/health';
import { colors, spacing } from '@/theme/tokens';

type Props = {
  checkHealth?: (signal?: AbortSignal) => Promise<ReadinessResult>;
};

type HealthDiagnosticViewProps = {
  state: 'pending' | 'success' | 'error';
  timestamp?: string;
  errorMessage?: string;
  isRetrying?: boolean;
  onRetry: () => void;
};

export function HealthDiagnosticView({
  state,
  timestamp,
  errorMessage,
  isRetrying = false,
  onRetry,
}: HealthDiagnosticViewProps) {
  const title =
    state === 'success'
      ? 'API and database connected'
      : state === 'pending'
        ? 'Checking project foundation…'
        : 'Unable to verify the foundation';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.container}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark} />
          <Text style={styles.brand}>Expert Listing</Text>
        </View>

        <View style={styles.card}>
          <View
            accessibilityLabel={
              state === 'success' ? 'Connected' : state === 'error' ? 'Connection failed' : 'Checking'
            }
            style={[
              styles.statusDot,
              state === 'success'
                ? styles.statusSuccess
                : state === 'error'
                  ? styles.statusError
                  : styles.statusPending,
            ]}
          />
          <Text style={styles.title}>{title}</Text>

          {state === 'success' ? (
            <Text style={styles.description}>
              Express reached PostgreSQL successfully{timestamp ? ` at ${timestamp}` : ''}.
            </Text>
          ) : null}

          {state === 'pending' ? (
            <Text style={styles.description}>
              Testing the Expo → Express → Prisma → PostgreSQL path.
            </Text>
          ) : null}

          {state === 'error' ? (
            <>
              <Text style={styles.description}>{errorMessage ?? 'The readiness request failed.'}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry API and database readiness check"
                disabled={isRetrying}
                onPress={onRetry}
                style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
              >
                <Text style={styles.buttonText}>{isRetrying ? 'Retrying…' : 'Retry'}</Text>
              </Pressable>
            </>
          ) : null}
        </View>

        <Text style={styles.footer}>Bootstrap diagnostic · Feed implementation has not started</Text>
      </View>
    </SafeAreaView>
  );
}

export function HealthDiagnosticScreen({ checkHealth = fetchReadiness }: Props) {
  const healthQuery = useQuery({
    queryKey: ['health', 'ready'],
    queryFn: ({ signal }) => checkHealth(signal),
    retry: 1,
    staleTime: 30_000,
  });

  return (
    <HealthDiagnosticView
      state={healthQuery.isSuccess ? 'success' : healthQuery.isError ? 'error' : 'pending'}
      timestamp={healthQuery.data?.timestamp}
      errorMessage={
        healthQuery.error instanceof Error ? healthQuery.error.message : 'The readiness request failed.'
      }
      isRetrying={healthQuery.isFetching}
      onRetry={() => void healthQuery.refetch()}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: spacing.xl,
    gap: spacing.sm,
  },
  brandMark: {
    width: 18,
    height: 18,
    borderRadius: 5,
    backgroundColor: colors.primary,
    transform: [{ rotate: '45deg' }],
  },
  brand: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: '700',
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    alignItems: 'center',
  },
  statusDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginBottom: spacing.md,
  },
  statusSuccess: {
    backgroundColor: colors.primary,
  },
  statusError: {
    backgroundColor: colors.danger,
  },
  statusPending: {
    backgroundColor: colors.warning,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  button: {
    marginTop: spacing.lg,
    minHeight: 48,
    minWidth: 132,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: 24,
    backgroundColor: colors.primary,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 16,
  },
  footer: {
    marginTop: spacing.lg,
    color: colors.textMuted,
    textAlign: 'center',
    fontSize: 12,
  },
});
