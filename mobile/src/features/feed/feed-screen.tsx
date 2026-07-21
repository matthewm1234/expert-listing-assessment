import { memo, useCallback, useMemo, useState } from 'react';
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
import { useLikePostMutation } from '@/features/likes/like-mutation';
import {
  activeFeedFilterCount,
  adaptFeedFiltersToPostType,
  EMPTY_FEED_FILTERS,
  normalizeFeedFilters,
  serializeFeedFilters,
} from '@/features/sidebar/feed-filters';
import { SidebarDrawer } from '@/features/sidebar/sidebar-drawer';
import { colors, spacing } from '@/theme/tokens';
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
  onLikePost: (post: FeedPost) => void;
  onOpenComments: (postId: string) => void;
  likingPostId?: string;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
};

function formatPrice(post: FeedPost): string | null {
  if (post.priceAmount === null || post.currency === null) {
    return null;
  }

  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: post.currency,
    maximumFractionDigits: 0,
  }).format(post.priceAmount);
}

function formatListingStatus(status: FeedPost['listingStatus']): string | null {
  if (status === 'FOR_RENT') {
    return 'For Rent';
  }

  if (status === 'FOR_SALE') {
    return 'For Sale';
  }

  if (status === 'REQUESTED') {
    return 'Requested';
  }

  return null;
}

const FeedPostCard = memo(function FeedPostCard({
  post,
  isLikePending,
  onLike,
  onOpenComments,
}: {
  post: FeedPost;
  isLikePending: boolean;
  onLike: (post: FeedPost) => void;
  onOpenComments: (postId: string) => void;
}) {
  const price = formatPrice(post);
  const listingStatus = formatListingStatus(post.listingStatus);

  return (
    <View style={styles.card} testID={`feed-post-${post.id}`}>
      <View style={styles.authorRow}>
        <View style={styles.avatarFallback}>
          <Text style={styles.avatarInitial}>{post.author.displayName.slice(0, 1)}</Text>
        </View>
        <View style={styles.authorCopy}>
          <Text style={styles.authorName}>{post.author.displayName}</Text>
          <Text style={styles.metadata}>
            {post.author.roleLabel ?? post.author.username} · {post.type}
          </Text>
        </View>
      </View>

      <Text style={styles.body}>{post.body}</Text>

      {post.location ? <Text style={styles.location}>⌖ {post.location}</Text> : null}

      <View style={styles.detailRow}>
        {listingStatus ? <Text style={styles.badge}>{listingStatus}</Text> : null}
        {post.propertyType ? <Text style={styles.metadata}>{post.propertyType}</Text> : null}
        {price ? <Text style={styles.price}>{price}</Text> : null}
      </View>

      {post.image ? (
        <View style={styles.mediaPlaceholder}>
          <Text style={styles.mediaPlaceholderTitle}>Property image available</Text>
          <Text style={styles.metadata}>
            {post.image.width ?? '?'} × {post.image.height ?? '?'}
          </Text>
        </View>
      ) : null}

      <View style={styles.engagementRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            post.viewerHasLiked
              ? `Liked ${post.author.displayName}'s post`
              : `Like ${post.author.displayName}'s post`
          }
          accessibilityState={{
            selected: post.viewerHasLiked,
            disabled: post.viewerHasLiked || isLikePending,
          }}
          disabled={post.viewerHasLiked || isLikePending}
          onPress={() => onLike(post)}
          style={({ pressed }) => [
            styles.likeButton,
            post.viewerHasLiked && styles.likeButtonSelected,
            pressed && styles.buttonPressed,
          ]}
        >
          {isLikePending ? (
            <ActivityIndicator
              accessibilityLabel="Liking post"
              color={colors.primary}
              size="small"
            />
          ) : (
            <Text style={[styles.likeText, post.viewerHasLiked && styles.likeTextSelected]}>
              {post.viewerHasLiked ? '♥' : '♡'} {post.likeCount}
            </Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${post.commentCount} comments on ${post.author.displayName}'s post`}
          onPress={() => onOpenComments(post.id)}
          style={({ pressed }) => [styles.commentButton, pressed && styles.buttonPressed]}
        >
          <Text style={styles.metadata}>○ {post.commentCount}</Text>
        </Pressable>
        <Text style={styles.metadata}>{post.viewerHasLiked ? 'Liked by you' : 'Not liked'}</Text>
      </View>
    </View>
  );
});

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
  onLikePost,
  onOpenComments,
  likingPostId,
  hasActiveFilters = false,
  onClearFilters,
}: FeedListViewProps) {
  const feedLabel = feedTypeLabel(postType);
  const feedLabelLower = feedLabel.toLowerCase();
  const renderItem = useCallback<ListRenderItem<FeedPost>>(
    ({ item }) => (
      <FeedPostCard
        post={item}
        isLikePending={likingPostId === item.id}
        onLike={onLikePost}
        onOpenComments={onOpenComments}
      />
    ),
    [likingPostId, onLikePost, onOpenComments],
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
  const likeMutation = useLikePostMutation();
  const {
    isError: isLikeError,
    isPending: isLikePending,
    mutate: mutateLike,
    reset: resetLike,
    variables: likingPostId,
  } = likeMutation;
  const posts = useMemo(
    () => postsQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [postsQuery.data],
  );
  const activeFilterCount = activeFeedFilterCount(appliedFilters);
  const feedListKey = `${activeType}:${serializeFeedFilters(appliedFilters)}`;

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = postsQuery;
  const likePost = useCallback(
    (post: FeedPost) => {
      if (!post.viewerHasLiked && !isLikePending) {
        mutateLike(post.id);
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>Expert Listing</Text>
          <Text style={styles.headerSubtitle}>API-backed mobile feed</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            activeFilterCount > 0
              ? `Open sidebar, ${activeFilterCount} active filters`
              : 'Open sidebar'
          }
          onPress={() => setIsSidebarOpen(true)}
          style={({ pressed }) => [styles.menuButton, pressed && styles.buttonPressed]}
        >
          <Text style={styles.menuIcon}>☰</Text>
          {activeFilterCount > 0 ? (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{activeFilterCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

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
          accessibilityLabel="Dismiss like error"
          onPress={resetLike}
          style={styles.likeError}
        >
          <Text style={styles.likeErrorText}>Could not like the post. Tap to dismiss.</Text>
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
        onLikePost={likePost}
        onOpenComments={openComments}
        likingPostId={isLikePending ? likingPostId : undefined}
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
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: '700',
  },
  headerSubtitle: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 12,
  },
  menuButton: {
    minWidth: 48,
    minHeight: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  menuIcon: {
    color: colors.text,
    fontSize: 23,
    lineHeight: 25,
  },
  filterCountBadge: {
    position: 'absolute',
    top: 1,
    right: 0,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  filterCountText: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '700',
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
  card: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  avatarInitial: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 18,
  },
  authorCopy: {
    flex: 1,
  },
  authorName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  metadata: {
    color: colors.textMuted,
    fontSize: 12,
  },
  body: {
    marginTop: spacing.md,
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
  },
  location: {
    marginTop: spacing.md,
    color: colors.textMuted,
    fontSize: 13,
  },
  detailRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  badge: {
    color: colors.primary,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
    fontSize: 12,
  },
  price: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  mediaPlaceholder: {
    marginTop: spacing.md,
    minHeight: 120,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaPlaceholderTitle: {
    color: colors.text,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  engagementRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center',
  },
  likeButton: {
    minWidth: 44,
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentButton: {
    minWidth: 44,
    minHeight: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeButtonSelected: {
    backgroundColor: colors.primaryMuted,
  },
  likeText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  likeTextSelected: {
    color: colors.primary,
    fontWeight: '700',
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
