import { memo, type ComponentType } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  FeedIcon,
  ListIcon,
  NotificationIcon,
  ProfileIcon,
  SearchIcon,
  type FigmaIconProps,
} from '@/components/figma-icons';
import { colors, spacing } from '@/theme/tokens';

type NavigationItem = {
  key: 'feed' | 'search' | 'list' | 'notification' | 'profile';
  label: string;
  Icon: ComponentType<FigmaIconProps>;
};

const navigationItems: readonly NavigationItem[] = [
  { key: 'feed', label: 'Feed', Icon: FeedIcon },
  { key: 'search', label: 'Search', Icon: SearchIcon },
  { key: 'list', label: 'List', Icon: ListIcon },
  { key: 'notification', label: 'Notification', Icon: NotificationIcon },
  { key: 'profile', label: 'Profile', Icon: ProfileIcon },
] as const;

export const BottomNavigation = memo(function BottomNavigation() {
  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <View accessibilityRole="tablist" style={styles.navigationRow}>
        {navigationItems.map((item) => {
          const isActive = item.key === 'feed';
          const iconColor = isActive ? colors.navigationActive : colors.icon;

          return (
            <Pressable
              key={item.key}
              accessibilityRole="tab"
              accessibilityLabel={item.label}
              accessibilityHint={isActive ? 'Current screen' : 'Not included in this assessment'}
              accessibilityState={{ selected: isActive, disabled: !isActive }}
              disabled={!isActive}
              style={styles.navigationItem}
            >
              <item.Icon
                color={iconColor}
                testID={`bottom-navigation-${item.key}-icon`}
              />
              <Text style={[styles.navigationLabel, isActive && styles.activeLabel]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Create listing"
        accessibilityHint="Listing creation is outside this assessment"
        style={({ pressed }) => [styles.createButton, pressed && styles.pressed]}
      >
        <Text accessibilityElementsHidden style={styles.createButtonText}>＋</Text>
      </Pressable>
    </SafeAreaView>
  );
});

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    position: 'relative',
    zIndex: 10,
  },
  navigationRow: {
    minHeight: 64,
    paddingHorizontal: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  navigationItem: {
    minWidth: 64,
    minHeight: 58,
    paddingTop: 7,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navigationLabel: {
    color: colors.textMuted,
    fontSize: 10,
  },
  activeLabel: {
    color: colors.navigationActive,
    fontWeight: '700',
  },
  createButton: {
    position: 'absolute',
    right: spacing.md,
    top: -44,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 7,
  },
  createButtonText: {
    color: colors.text,
    fontSize: 35,
    lineHeight: 38,
    fontWeight: '300',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.97 }],
  },
});
