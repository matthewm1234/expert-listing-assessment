import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PostComment } from '@/api/comments';
import { colors, spacing } from '@/theme/tokens';
import {
  useCreatePostCommentMutation,
  usePostComments,
} from './comments-query';

const MAX_COMMENT_LENGTH = 500;

type CommentsViewProps = {
  comments: PostComment[];
  draft: string;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  isSubmitting: boolean;
  isSubmitError: boolean;
  onDraftChange: (value: string) => void;
  onRetry: () => void;
  onSubmit: () => void;
  onDismissSubmitError: () => void;
  onClose: () => void;
};

function CommentRow({ comment }: { comment: PostComment }) {
  return (
    <View style={styles.commentRow} testID={`comment-${comment.id}`}>
      <View style={styles.avatarFallback}>
        <Text style={styles.avatarInitial}>{comment.author.displayName.slice(0, 1)}</Text>
      </View>
      <View style={styles.commentCopy}>
        <Text style={styles.authorName}>{comment.author.displayName}</Text>
        <Text style={styles.commentBody}>{comment.body}</Text>
      </View>
    </View>
  );
}

export function CommentsView({
  comments,
  draft,
  isLoading,
  isError,
  errorMessage,
  isSubmitting,
  isSubmitError,
  onDraftChange,
  onRetry,
  onSubmit,
  onDismissSubmitError,
  onClose,
}: CommentsViewProps) {
  const trimmedDraft = draft.trim();
  const canSubmit = trimmedDraft.length > 0 && !isSubmitting && !isLoading && !isError;
  const renderItem = useCallback<ListRenderItem<PostComment>>(
    ({ item }) => <CommentRow comment={item} />,
    [],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close comments"
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.closeButtonText}>×</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Comments</Text>
          <View style={styles.headerSpacer} />
        </View>

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator accessibilityLabel="Loading comments" color={colors.primary} />
            <Text style={styles.stateTitle}>Loading comments…</Text>
          </View>
        ) : isError ? (
          <View style={styles.centerState}>
            <Text style={styles.stateTitle}>Unable to load comments</Text>
            <Text style={styles.stateMessage}>{errorMessage ?? 'The request failed.'}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry loading comments"
              onPress={onRetry}
              style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            testID="comments-list"
            data={comments}
            keyExtractor={(comment) => comment.id}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={comments.length === 0 ? styles.emptyList : styles.commentsList}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={
              <View style={styles.centerState}>
                <Text style={styles.stateTitle}>No comments yet</Text>
                <Text style={styles.stateMessage}>Be the first to join the conversation.</Text>
              </View>
            }
          />
        )}

        {isSubmitError ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss comment error"
            onPress={onDismissSubmitError}
            style={styles.submitError}
          >
            <Text style={styles.submitErrorText}>
              Could not add the comment. Your message is still here. Tap to dismiss.
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="Comment text"
            value={draft}
            onChangeText={onDraftChange}
            editable={!isSubmitting && !isLoading && !isError}
            multiline
            maxLength={MAX_COMMENT_LENGTH}
            placeholder="Add a comment…"
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            textAlignVertical="top"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Post comment"
            accessibilityState={{ disabled: !canSubmit }}
            disabled={!canSubmit}
            onPress={onSubmit}
            style={({ pressed }) => [
              styles.submitButton,
              !canSubmit && styles.submitButtonDisabled,
              pressed && canSubmit && styles.buttonPressed,
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator accessibilityLabel="Posting comment" color={colors.text} size="small" />
            ) : (
              <Text style={styles.submitButtonText}>Post</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function CommentsScreen({ postId }: { postId: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState('');
  const commentsQuery = usePostComments(postId);
  const createCommentMutation = useCreatePostCommentMutation(postId);

  const submit = useCallback(() => {
    const body = draft.trim();

    if (!body || createCommentMutation.isPending) {
      return;
    }

    createCommentMutation.mutate(body, {
      onSuccess() {
        setDraft('');
      },
    });
  }, [createCommentMutation, draft]);

  return (
    <CommentsView
      comments={commentsQuery.data ?? []}
      draft={draft}
      isLoading={commentsQuery.isPending}
      isError={commentsQuery.isError}
      errorMessage={commentsQuery.error instanceof Error ? commentsQuery.error.message : undefined}
      isSubmitting={createCommentMutation.isPending}
      isSubmitError={createCommentMutation.isError}
      onDraftChange={(value) => {
        if (createCommentMutation.isError) {
          createCommentMutation.reset();
        }
        setDraft(value);
      }}
      onRetry={() => void commentsQuery.refetch()}
      onSubmit={submit}
      onDismissSubmitError={createCommentMutation.reset}
      onClose={() => router.back()}
    />
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    minHeight: 56,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 30,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 44,
  },
  commentsList: {
    paddingVertical: spacing.sm,
  },
  emptyList: {
    flexGrow: 1,
  },
  commentRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  avatarFallback: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  avatarInitial: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  commentCopy: {
    flex: 1,
  },
  authorName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  commentBody: {
    marginTop: spacing.xs,
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 60,
    backgroundColor: colors.border,
  },
  centerState: {
    flex: 1,
    minHeight: 240,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  stateTitle: {
    marginTop: spacing.md,
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateMessage: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.lg,
    minHeight: 44,
    minWidth: 120,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
  },
  retryButtonText: {
    color: colors.text,
    fontWeight: '700',
  },
  submitError: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    borderRadius: 8,
    backgroundColor: '#3A1F22',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  submitErrorText: {
    color: colors.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: spacing.md,
    paddingTop: 11,
    paddingBottom: 11,
    color: colors.text,
    backgroundColor: colors.surface,
    fontSize: 14,
  },
  submitButton: {
    minWidth: 64,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  submitButtonDisabled: {
    opacity: 0.45,
  },
  submitButtonText: {
    color: colors.text,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.8,
  },
});
