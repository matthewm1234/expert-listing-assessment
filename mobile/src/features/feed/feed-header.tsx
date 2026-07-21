import { memo } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
import { colors, spacing } from '@/theme/tokens';

export type FeedStory = {
  id: string;
  name: string;
  initials: string;
  backgroundColor: string;
};

export const feedStories: readonly FeedStory[] = [
  { id: 'alex', name: 'Alex', initials: 'AM', backgroundColor: '#D6C8BD' },
  { id: 'jordan-one', name: 'Jordan', initials: 'JL', backgroundColor: '#B66D4B' },
  { id: 'taylor', name: 'Taylor', initials: 'TK', backgroundColor: '#557C84' },
  { id: 'jamie', name: 'Jamie', initials: 'JC', backgroundColor: '#70574C' },
  { id: 'jordan-two', name: 'Jordan', initials: 'JO', backgroundColor: '#6A7080' },
  { id: 'emma', name: 'Emma', initials: 'EO', backgroundColor: '#8A695E' },
] as const;

const StoryAvatar = memo(function StoryAvatar({ story }: { story: FeedStory }) {
  return (
    <View style={styles.storyItem}>
      <View style={styles.storyRing}>
        <View style={[styles.storyAvatar, { backgroundColor: story.backgroundColor }]}>
          <Text style={styles.storyInitials}>{story.initials}</Text>
        </View>
      </View>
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
        <View accessibilityRole="header" style={styles.brandRow}>
          <Text accessibilityElementsHidden style={styles.brandMark}>↗</Text>
          <Text style={styles.brand}>Expert Listing</Text>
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
    gap: spacing.xs,
  },
  brandMark: {
    color: colors.brand,
    fontSize: 29,
    fontWeight: '800',
    lineHeight: 31,
    transform: [{ rotate: '-4deg' }],
  },
  brand: {
    color: colors.brand,
    fontSize: 23,
    fontWeight: '700',
    letterSpacing: -0.5,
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
  storyRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: colors.primary,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyInitials: {
    color: '#101214',
    fontSize: 13,
    fontWeight: '800',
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
