import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { PostType } from '@/api/posts';
import { colors, spacing } from '@/theme/tokens';

export const feedTypes: readonly PostType[] = ['PROPERTY', 'GENERAL', 'REQUEST'];

export function feedTypeLabel(type: PostType): string {
  if (type === 'PROPERTY') {
    return 'Property';
  }

  if (type === 'GENERAL') {
    return 'General';
  }

  return 'Request';
}

export const FeedTypeTabs = memo(function FeedTypeTabs({
  activeType,
  onSelectType,
}: {
  activeType: PostType;
  onSelectType: (type: PostType) => void;
}) {
  return (
    <View accessibilityRole="tablist" style={styles.container}>
      {feedTypes.map((type) => {
        const label = feedTypeLabel(type);
        const isActive = type === activeType;

        return (
          <Pressable
            key={type}
            accessibilityRole="tab"
            accessibilityLabel={`Show ${label} posts`}
            accessibilityState={{ selected: isActive }}
            onPress={() => onSelectType(type)}
            style={({ pressed }) => [
              styles.tab,
              isActive && styles.activeTab,
              pressed && styles.pressedTab,
            ]}
          >
            <Text style={[styles.label, isActive && styles.activeLabel]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.lg,
  },
  tab: {
    minHeight: 48,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    borderBottomColor: colors.primary,
  },
  pressedTab: {
    opacity: 0.72,
  },
  label: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '600',
  },
  activeLabel: {
    color: colors.primary,
  },
});
