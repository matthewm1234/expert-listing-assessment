import { memo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { FeedPost } from '@/api/posts';
import { AvatarImage } from '@/components/avatar-image';
import {
  BookmarkIcon,
  ChatIcon,
  HeartIcon,
  KeyIcon,
  MapPinIcon,
  SendIcon,
  TagIcon,
} from '@/components/figma-icons';
import { colors, spacing } from '@/theme/tokens';
import { PostMedia } from './post-media';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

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
    return 'Request';
  }

  return null;
}

function postTypeLabel(type: FeedPost['type']): string {
  if (type === 'PROPERTY') {
    return 'Property';
  }

  if (type === 'REQUEST') {
    return 'Request';
  }

  return 'General';
}

export function formatRelativePostTime(
  createdAt: string,
  now = Date.now(),
): string {
  const createdAtMs = Date.parse(createdAt);

  if (Number.isNaN(createdAtMs)) {
    return '';
  }

  const elapsed = Math.max(0, now - createdAtMs);

  if (elapsed < MINUTE_MS) {
    return 'Just now';
  }

  if (elapsed < HOUR_MS) {
    return `${Math.floor(elapsed / MINUTE_MS)}m`;
  }

  if (elapsed < DAY_MS) {
    return `${Math.floor(elapsed / HOUR_MS)}h`;
  }

  if (elapsed < 7 * DAY_MS) {
    return `${Math.floor(elapsed / DAY_MS)}d`;
  }

  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(createdAtMs));
}

function listingBadgeStyle(status: FeedPost['listingStatus']) {
  if (status === 'FOR_SALE') {
    return [styles.listingBadge, styles.saleBadge];
  }

  if (status === 'REQUESTED') {
    return [styles.listingBadge, styles.requestBadge];
  }

  return [styles.listingBadge, styles.rentBadge];
}

function listingBadgeTextStyle(status: FeedPost['listingStatus']) {
  if (status === 'FOR_SALE') {
    return [styles.listingBadgeText, styles.saleBadgeText];
  }

  if (status === 'REQUESTED') {
    return [styles.listingBadgeText, styles.requestBadgeText];
  }

  return [styles.listingBadgeText, styles.rentBadgeText];
}

export const FeedPostCard = memo(function FeedPostCard({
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
  const relativeTime = formatRelativePostTime(post.createdAt);
  const typeLabel = postTypeLabel(post.type);
  const likeSummary = post.viewerHasLiked
    ? post.likeCount === 1
      ? 'Liked by you'
      : `Liked by you and ${Math.max(0, post.likeCount - 1)} others`
    : post.likeCount === 1
      ? '1 person liked this'
      : `${post.likeCount} people liked this`;

  return (
    <View style={styles.card} testID={`feed-post-${post.id}`}>
      <View style={styles.authorRow}>
        <View style={styles.authorAvatar}>
          <AvatarImage
            name={post.author.displayName}
            size={38}
            testID={`post-author-avatar-${post.id}`}
            uri={post.author.avatarUrl}
          />
        </View>

        <View style={styles.authorCopy}>
          <View style={styles.authorNameLine}>
            <Text numberOfLines={1} style={styles.authorName}>
              {post.author.displayName}
            </Text>
            <Text style={styles.metadataDot}>•</Text>
            <Text numberOfLines={1} style={styles.authorRole}>
              {post.author.roleLabel ?? post.author.username}
            </Text>
          </View>
          <Text style={styles.postMetadata}>
            {typeLabel}{relativeTime ? ` • ${relativeTime}` : ''}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More options for ${post.author.displayName}'s post`}
          accessibilityHint="Additional post actions are outside this assessment"
          disabled
          style={styles.moreButton}
        >
          <Text accessibilityElementsHidden style={styles.moreGlyph}>•••</Text>
        </Pressable>
      </View>

      <View style={styles.contentColumn}>
        <Text style={styles.body}>{post.body}</Text>

        {post.location || listingStatus ? (
          <View
            style={styles.locationStatusRow}
            testID={`location-status-row-${post.id}`}
          >
            {post.location ? (
              <View
                style={styles.locationRow}
                testID={`location-row-${post.id}`}
              >
                <MapPinIcon
                  color={colors.icon}
                  testID={`location-pin-icon-${post.id}`}
                />
                <Text numberOfLines={1} style={styles.locationText}>
                  {post.location}
                </Text>
              </View>
            ) : null}

            {listingStatus ? (
              <View style={listingBadgeStyle(post.listingStatus)}>
                {post.listingStatus === 'FOR_RENT' ? (
                  <KeyIcon
                    color={colors.rentIcon}
                    testID={`listing-key-icon-${post.id}`}
                  />
                ) : post.listingStatus === 'FOR_SALE' ? (
                  <TagIcon
                    color={colors.saleIcon}
                    testID={`listing-tag-icon-${post.id}`}
                  />
                ) : null}
                <Text style={listingBadgeTextStyle(post.listingStatus)}>
                  {listingStatus}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {post.propertyType || post.bedrooms !== null || post.bathrooms !== null || price ? (
          <View style={styles.factsRow}>
            <View style={styles.factsCopy}>
              {post.propertyType ? (
                <Text style={styles.factText}>{post.propertyType}</Text>
              ) : null}
              {post.bedrooms !== null ? (
                <Text style={styles.factText}>{post.bedrooms} bed</Text>
              ) : null}
              {post.bathrooms !== null ? (
                <Text style={styles.factText}>{post.bathrooms} bath</Text>
              ) : null}
            </View>
            {price ? (
              <Text numberOfLines={1} style={styles.price}>
                {post.type === 'REQUEST' ? `Budget ${price}` : price}
              </Text>
            ) : null}
          </View>
        ) : post.community ? (
          <Text style={styles.communityText}>{post.community}</Text>
        ) : null}

        {post.image ? (
          <PostMedia image={post.image} authorName={post.author.displayName} />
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
            hitSlop={8}
            style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}
          >
            {isLikePending ? (
              <ActivityIndicator
                accessibilityLabel="Liking post"
                color={colors.primary}
                size="small"
              />
            ) : (
              <HeartIcon
                color={post.viewerHasLiked ? colors.primary : colors.icon}
                testID={`heart-icon-${post.id}`}
              />
            )}
            <Text
              style={[
                styles.actionCount,
                post.viewerHasLiked && styles.actionCountSelected,
              ]}
            >
              {post.likeCount}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${post.commentCount} comments on ${post.author.displayName}'s post`}
            onPress={() => onOpenComments(post.id)}
            hitSlop={8}
            style={({ pressed }) => [styles.actionButton, pressed && styles.buttonPressed]}
          >
            <ChatIcon color={colors.icon} testID={`chat-icon-${post.id}`} />
            <Text style={styles.actionCount}>{post.commentCount}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share post"
            accessibilityHint="Sharing is outside this assessment"
            disabled
            style={styles.iconOnlyButton}
          >
            <SendIcon color={colors.icon} testID={`send-icon-${post.id}`} />
          </Pressable>

          <View style={styles.actionSpacer} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save post"
            accessibilityHint="Saving is outside this assessment"
            disabled
            style={styles.iconOnlyButton}
          >
            <BookmarkIcon color={colors.icon} testID={`bookmark-icon-${post.id}`} />
          </Pressable>
        </View>

        {post.likeCount > 0 ? (
          <Text style={styles.likeSummary}>{likeSummary}</Text>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: 14,
    backgroundColor: colors.background,
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  authorAvatar: {
    marginRight: 10,
  },
  authorCopy: {
    flex: 1,
    minHeight: 40,
    justifyContent: 'center',
  },
  authorNameLine: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  authorName: {
    maxWidth: '58%',
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  metadataDot: {
    marginHorizontal: 6,
    color: colors.textMuted,
    fontSize: 12,
  },
  authorRole: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 13,
  },
  postMetadata: {
    marginTop: 1,
    color: colors.textMuted,
    fontSize: 12,
  },
  moreButton: {
    width: 36,
    height: 36,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  moreGlyph: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 20,
    letterSpacing: 1,
  },
  contentColumn: {
    marginLeft: 48,
  },
  body: {
    marginTop: 10,
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
  },
  locationStatusRow: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing.sm,
    rowGap: spacing.xs,
  },
  locationRow: {
    maxWidth: '100%',
    minWidth: 0,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    flexShrink: 1,
    color: colors.textMuted,
    fontSize: 12,
  },
  listingBadge: {
    flexShrink: 0,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  rentBadge: {
    backgroundColor: colors.primaryMuted,
  },
  saleBadge: {
    backgroundColor: colors.infoMuted,
  },
  requestBadge: {
    backgroundColor: colors.requestMuted,
  },
  listingBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rentBadgeText: {
    color: colors.primary,
  },
  saleBadgeText: {
    color: colors.info,
  },
  requestBadgeText: {
    color: colors.request,
  },
  factsRow: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  factsCopy: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  factText: {
    color: colors.textMuted,
    fontSize: 11,
  },
  price: {
    maxWidth: '52%',
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'right',
  },
  communityText: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 11,
  },
  engagementRow: {
    marginTop: 10,
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionButton: {
    minWidth: 44,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  iconOnlyButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCount: {
    color: colors.textMuted,
    fontSize: 12,
  },
  actionCountSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  actionSpacer: {
    flex: 1,
  },
  likeSummary: {
    marginTop: 3,
    color: colors.textMuted,
    fontSize: 11,
  },
  buttonPressed: {
    opacity: 0.72,
  },
});
