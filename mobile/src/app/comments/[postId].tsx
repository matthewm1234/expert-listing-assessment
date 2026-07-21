import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { CommentsScreen } from '@/features/comments/comments-screen';
import { colors, spacing } from '@/theme/tokens';

export default function CommentsRoute() {
  const { postId } = useLocalSearchParams<{ postId?: string | string[] }>();

  if (typeof postId !== 'string') {
    return (
      <View style={styles.invalidRoute}>
        <Text style={styles.title}>Unable to open comments</Text>
        <Text style={styles.message}>The post identifier is missing.</Text>
      </View>
    );
  }

  return <CommentsScreen postId={postId} />;
}

const styles = StyleSheet.create({
  invalidRoute: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  message: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
