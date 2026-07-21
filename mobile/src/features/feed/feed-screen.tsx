import { useCallback, useMemo, useState } from 'react';
import { type Href, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { FeedFilters, FeedPost, PostType } from '@/api/posts';
import type { SidebarHotRequest } from '@/api/sidebar';
import { usePostLikeMutation } from '@/features/likes/like-mutation';
import { BottomNavigation } from '@/features/navigation/bottom-navigation';
import {
  activeFeedFilterCount,
  adaptFeedFiltersToPostType,
  EMPTY_FEED_FILTERS,
  normalizeFeedFilters,
  serializeFeedFilters,
} from '@/features/sidebar/feed-filters';
import { SidebarDrawer } from '@/features/sidebar/sidebar-drawer';
import { colors, spacing } from '@/theme/tokens';
import { FeedHeader } from './feed-header';
import { FeedPostCard } from './feed-post-card';
import { usePostsFeed } from './feed-query';
import { FeedTypeTabs, feedTypeLabel } from './feed-type-tabs';

type FeedListViewProps = {
  postType: PostType;
  posts: FeedPost[];
  isInitialLoading: boolean;
  isInitialError: boolean;
  initialErrorMessage?: string;
  isRefreshing: boolean;
  isFetchingNextPage: boolean;
  isNextPageError: boolean;
  hasNextPage: boolean;
  onRetry: () => void;
  onRefresh: () => void;
  onLoadMore: () => void;
  onRetryLoadMore: () => void;
  onToggleLike: (post: FeedPost) => void;
  onOpenComments: (postId: string) => void;
  updatingLikePostId?: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
};

export function FeedListView({
  postType,
  posts,
  isInitialLoading,
  isInitialError,
  initialErrorMessage,
  isRefreshing,
  isFetchingNextPage,
  isNextPageError,
  hasNextPage,
  onRetry,
  onRefresh,
  onLoadMore,
  onRetryLoadMore,
  onToggleLike,
  onOpenComments,
  updatingLikePostId,
  hasActiveFilters = false,
  onClearFilters,
}: FeedListViewProps) {
  const feedLabel = feedTypeLabel(postType);
  const feedLabelLower = feedLabel.toLowerCase();
  const renderItem = useCallback<ListRenderItem<FeedPost>>(
    ({ item }) => (
      <FeedPostCard
        post={item}
        isLikePending={updatingLikePostId === item.id}
        onToggleLike={onToggleLike}
        onOpenComments={onOpenComments}
      />
    ),
    [onOpenComments, onToggleLike, updatingLikePostId],
  );

  if (isInitialLoading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator accessibilityLabel={`Loading ${feedLabelLower} posts`} color={colors.primary} />
        <Text style={styles.stateTitle}>Loading {feedLabelLower} posts…</Text>
      </View>
    );
  }

  if (isInitialError) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>Unable to load the feed</Text>
        <Text style={styles.stateMessage}>{initialErrorMessage ?? 'The request failed.'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Retry loading ${feedLabelLower} posts`}
          onPress={onRetry}
          style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      testID="posts-feed-list"
      data={posts}
      keyExtractor={(post) => post.id}
      renderItem={renderItem}
      contentContainerStyle={posts.length === 0 ? styles.emptyList : styles.listContent}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      ListEmptyComponent={
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>
            {hasActiveFilters
              ? `No ${feedLabelLower} posts match these filters`
              : `No ${feedLabelLower} posts yet`}
          </Text>
          <Text style={styles.stateMessage}>
            {hasActiveFilters
              ? 'Clear the active filters or try another combination.'
              : 'The API returned an empty first page.'}
          </Text>
          {hasActiveFilters && onClearFilters ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear active feed filters"
              onPress={onClearFilters}
              style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.retryButtonText}>Clear filters</Text>
            </Pressable>
          ) : null}
        </View>
      }
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={styles.paginationFooter}>
            <ActivityIndicator accessibilityLabel={`Loading more ${feedLabelLower} posts`} color={colors.primary} />
          </View>
        ) : isNextPageError ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Retry loading more ${feedLabelLower} posts`}
            onPress={onRetryLoadMore}
            style={({ pressed }) => [styles.paginationRetry, pressed && styles.buttonPressed]}
          >
            <Text style={styles.paginationRetryText}>Could not load more · Retry</Text>
          </Pressable>
        ) : hasNextPage ? (
          <Text style={styles.paginationHint}>Scroll for more</Text>
        ) : posts.length > 0 ? (
          <Text style={styles.paginationHint}>You have reached the end</Text>
        ) : null
      }
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.35}
      initialNumToRender={5}
      maxToRenderPerBatch={5}
      windowSize={7}
    />
  );
}

export function FeedScreen() {
  const router = useRouter();
  const [activeType, setActiveType] = useState<PostType>('PROPERTY');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<FeedFilters>(EMPTY_FEED_FILTERS);
  const postsQuery = usePostsFeed(activeType, appliedFilters);
  const likeMutation = usePostLikeMutation();
  const {
    isError: isLikeError,
    isPending: isLikePending,
    mutate: mutateLike,
    reset: resetLike,
    variables: postLikeInput,
  } = likeMutation;
  const posts = useMemo(
    () => postsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [postsQuery.data],
  );
  const activeFilterCount = activeFeedFilterCount(appliedFilters);
  const feedListKey = `${activeType}:${serializeFeedFilters(appliedFilters)}`;

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = postsQuery;
  const togglePostLike = useCallback(
    (post: FeedPost) => {
      if (!isLikePending) {
        mutateLike({ postId: post.id, liked: !post.viewerHasLiked });
      }
    },
    [isLikePending, mutateLike],
  );
  const openComments = useCallback(
    (postId: string) => {
      router.push(`/comments/${postId}` as Href);
    },
    [router],
  );
  const selectFeedType = useCallback(
    (type: PostType) => {
      if (type === activeType) {
        return;
      }

      resetLike();
      setAppliedFilters((current) => adaptFeedFiltersToPostType(current, type));
      setActiveType(type);
    },
    [activeType, resetLike],
  );
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);
  const applyFilters = useCallback((filters: FeedFilters) => {
    resetLike();
    setAppliedFilters(normalizeFeedFilters(filters));
    setIsSidebarOpen(false);
  }, [resetLike]);
  const clearFilters = useCallback(() => {
    resetLike();
    setAppliedFilters(EMPTY_FEED_FILTERS);
    setIsSidebarOpen(false);
  }, [resetLike]);
  const selectHotRequest = useCallback((request: SidebarHotRequest) => {
    resetLike();
    setActiveType('REQUEST');
    setAppliedFilters(
      normalizeFeedFilters({
        ...(request.location ? { location: request.location } : {}),
        ...(request.community ? { community: request.community } : {}),
      }),
    );
    setIsSidebarOpen(false);
  }, [resetLike]);

  return (
    <View style={styles.screen}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar style="light" />
        <FeedHeader
          activeFilterCount={activeFilterCount}
          onOpenSidebar={() => setIsSidebarOpen(true)}
        />

        <FeedTypeTabs activeType={activeType} onSelectType={selectFeedType} />

      {activeFilterCount > 0 ? (
        <View style={styles.appliedFiltersBar}>
          <Text numberOfLines={1} style={styles.appliedFiltersText}>
            {activeFilterCount} active {activeFilterCount === 1 ? 'filter' : 'filters'}
            {appliedFilters.location ? ` · ${appliedFilters.location}` : ''}
            {appliedFilters.community ? ` · ${appliedFilters.community}` : ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear active feed filters"
            onPress={clearFilters}
            style={({ pressed }) => [styles.clearFiltersButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.clearFiltersText}>Clear</Text>
          </Pressable>
        </View>
      ) : null}

      {isLikeError ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss like update error"
          onPress={resetLike}
          style={styles.likeError}
        >
          <Text style={styles.likeErrorText}>Could not update the like. Tap to dismiss.</Text>
        </Pressable>
      ) : null}

      <FeedListView
        key={feedListKey}
        postType={activeType}
        posts={posts}
        isInitialLoading={postsQuery.isPending}
        isInitialError={postsQuery.isError && posts.length === 0}
        initialErrorMessage={postsQuery.error instanceof Error ? postsQuery.error.message : undefined}
        isRefreshing={postsQuery.isRefetching && !postsQuery.isFetchingNextPage}
        isFetchingNextPage={postsQuery.isFetchingNextPage}
        isNextPageError={postsQuery.isFetchNextPageError}
        hasNextPage={Boolean(postsQuery.hasNextPage)}
        onRetry={() => void postsQuery.refetch()}
        onRefresh={() => void postsQuery.refetch()}
        onLoadMore={loadMore}
        onRetryLoadMore={() => void postsQuery.fetchNextPage()}
        onToggleLike={togglePostLike}
        onOpenComments={openComments}
        updatingLikePostId={isLikePending ? postLikeInput?.postId : undefined}
        hasActiveFilters={activeFilterCount > 0}
        onClearFilters={clearFilters}
      />

        <SidebarDrawer
          visible={isSidebarOpen}
          activeType={activeType}
          appliedFilters={appliedFilters}
          onClose={() => setIsSidebarOpen(false)}
          onApply={applyFilters}
          onClear={clearFilters}
          onSelectHotRequest={selectHotRequest}
        />
      </SafeAreaView>
      <BottomNavigation />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  appliedFiltersBar: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  appliedFiltersText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 12,
  },
  clearFiltersButton: {
    minWidth: 48,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearFiltersText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  emptyList: {
    flexGrow: 1,
  },
  likeError: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    borderRadius: 8,
    backgroundColor: '#3A1F22',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  likeErrorText: {
    color: colors.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  centerState: {
    flex: 1,
    minHeight: 320,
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
  buttonPressed: {
    opacity: 0.8,
  },
  paginationFooter: {
    paddingVertical: spacing.lg,
  },
  paginationRetry: {
    alignSelf: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  paginationRetryText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  paginationHint: {
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.lg,
    fontSize: 12,
  },
});
