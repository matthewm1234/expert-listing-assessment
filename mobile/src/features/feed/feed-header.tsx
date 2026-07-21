import { memo } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
import { buildPublicAssetUrl } from '@/api/public-assets';
import { AvatarImage } from '@/components/avatar-image';
import { ExpertListingMark } from '@/components/figma-icons';
import { colors, spacing } from '@/theme/tokens';

export type FeedStory = {
  id: string;
  name: string;
  imageUrl: string;
};

export const feedStories: readonly FeedStory[] = [
  { id: 'alex', name: 'Alex', imageUrl: buildPublicAssetUrl('/images/avatars/alex.webp') },
  { id: 'jordan-one', name: 'Jordan', imageUrl: buildPublicAssetUrl('/images/avatars/jordan.webp') },
  { id: 'taylor', name: 'Taylor', imageUrl: buildPublicAssetUrl('/images/avatars/matthew.webp') },
  { id: 'jamie', name: 'Jamie', imageUrl: buildPublicAssetUrl('/images/avatars/jamie.webp') },
  { id: 'jordan-two', name: 'Jordan', imageUrl: buildPublicAssetUrl('/images/avatars/stranger.webp') },
  { id: 'emma', name: 'Emma', imageUrl: buildPublicAssetUrl('/images/avatars/felix.webp') },
] as const;

const StoryAvatar = memo(function StoryAvatar({ story }: { story: FeedStory }) {
  return (
    <View style={styles.storyItem}>
      <AvatarImage
        name={story.name}
        outlined
        size={56}
        testID={`story-avatar-${story.id}`}
        uri={story.imageUrl}
      />
      <Text numberOfLines={1} style={styles.storyName}>
        {story.name}
      </Text>
    </View>
  );
});

export const FeedHeader = memo(function FeedHeader({
  activeFilterCount,
  onOpenSidebar,
}: {
  activeFilterCount: number;
  onOpenSidebar: () => void;
}) {
  const renderStory: ListRenderItem<FeedStory> = ({ item }) => <StoryAvatar story={item} />;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View
          accessible
          accessibilityLabel="Expert Listing"
          accessibilityRole="header"
          style={styles.brandRow}
        >
          <ExpertListingMark size={16} testID="expert-listing-mark" />
          <Text testID="expert-listing-wordmark" style={styles.brandWordmark}>
            Expert Listing
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Text style={styles.signIn}>Sign In</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              activeFilterCount > 0
                ? `Open sidebar, ${activeFilterCount} active filters`
                : 'Open sidebar'
            }
            onPress={onOpenSidebar}
            style={({ pressed }) => [styles.menuButton, pressed && styles.pressed]}
          >
            <Text accessibilityElementsHidden style={styles.menuIcon}>☰</Text>
            {activeFilterCount > 0 ? (
              <View style={styles.filterCountBadge}>
                <Text style={styles.filterCountText}>{activeFilterCount}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>

      <FlatList
        horizontal
        accessibilityLabel="Suggested people"
        contentContainerStyle={styles.storyListContent}
        data={feedStories}
        keyExtractor={(story) => story.id}
        renderItem={renderStory}
        showsHorizontalScrollIndicator={false}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: colors.background,
  },
  topRow: {
    minHeight: 72,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  brandWordmark: {
    color: colors.brand,
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: -0.35,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  signIn: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  menuButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  menuIcon: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 27,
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
  storyListContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: 14,
  },
  storyItem: {
    width: 58,
    alignItems: 'center',
  },
  storyName: {
    marginTop: 5,
    maxWidth: 58,
    color: colors.textMuted,
    fontSize: 11,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
