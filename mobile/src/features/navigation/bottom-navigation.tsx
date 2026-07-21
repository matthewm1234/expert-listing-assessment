import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme/tokens';

type NavigationItem = {
  key: 'feed' | 'search' | 'list' | 'notification' | 'profile';
  label: string;
  icon: string;
};

const navigationItems: readonly NavigationItem[] = [
  { key: 'feed', label: 'Feed', icon: '⌂' },
  { key: 'search', label: 'Search', icon: '⌕' },
  { key: 'list', label: 'List', icon: '⊞' },
  { key: 'notification', label: 'Notification', icon: '♢' },
  { key: 'profile', label: 'Profile', icon: '♙' },
] as const;

export const BottomNavigation = memo(function BottomNavigation() {
  return (
    <SafeAreaView edges={['bottom']} style={styles.safeArea}>
      <View accessibilityRole="tablist" style={styles.navigationRow}>
        {navigationItems.map((item) => {
          const isActive = item.key === 'feed';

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
              <Text
                accessibilityElementsHidden
                style={[styles.navigationIcon, isActive && styles.activeIcon]}
              >
                {item.icon}
              </Text>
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
  navigationIcon: {
    color: colors.textMuted,
    fontSize: 25,
    lineHeight: 26,
  },
  activeIcon: {
    color: colors.primary,
  },
  navigationLabel: {
    color: colors.textMuted,
    fontSize: 10,
  },
  activeLabel: {
    color: colors.primary,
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
