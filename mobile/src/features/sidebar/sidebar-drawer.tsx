import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { FeedFilters, ListingStatus, PostType } from '@/api/posts';
import type { SidebarData, SidebarHotRequest } from '@/api/sidebar';
import { colors, spacing } from '@/theme/tokens';
import {
  activeFeedFilterCount,
  normalizeFeedFilters,
  setSingleFeedFilter,
  type FeedFilterKey,
} from './feed-filters';
import { useSidebar } from './sidebar-query';

function listingStatusLabel(status: ListingStatus): string {
  if (status === 'FOR_RENT') {
    return 'For Rent';
  }

  if (status === 'FOR_SALE') {
    return 'For Sale';
  }

  return 'Requested';
}

type SidebarDrawerViewProps = {
  visible: boolean;
  activeType: PostType;
  appliedFilters: FeedFilters;
  data?: SidebarData;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
  onClose: () => void;
  onRetry: () => void;
  onApply: (filters: FeedFilters) => void;
  onClear: () => void;
  onSelectHotRequest: (request: SidebarHotRequest) => void;
};

type OptionChipProps = {
  label: string;
  selected: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

function OptionChip({ label, selected, accessibilityLabel, onPress }: OptionChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.optionChip,
        selected && styles.optionChipSelected,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[styles.optionChipText, selected && styles.optionChipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function SidebarDrawerView({
  visible,
  activeType,
  appliedFilters,
  data,
  isLoading,
  isError,
  errorMessage,
  onClose,
  onRetry,
  onApply,
  onClear,
  onSelectHotRequest,
}: SidebarDrawerViewProps) {
  const [draftFilters, setDraftFilters] = useState<FeedFilters>(() =>
    normalizeFeedFilters(appliedFilters),
  );

  useEffect(() => {
    if (visible) {
      setDraftFilters(normalizeFeedFilters(appliedFilters));
    }
  }, [appliedFilters, visible]);

  const selectFilter = (
    key: FeedFilterKey,
    value: NonNullable<FeedFilters[FeedFilterKey]>,
  ) => {
    setDraftFilters((current) => setSingleFeedFilter(current, key, value));
  };

  const draftCount = activeFeedFilterCount(draftFilters);

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss sidebar"
          onPress={onClose}
          style={styles.backdrop}
        />

        <SafeAreaView style={styles.drawer} edges={['top', 'bottom']}>
          <View style={styles.drawerHeader}>
            <View>
              <Text style={styles.drawerTitle}>Discover & filter</Text>
              <Text style={styles.drawerSubtitle}>Refine the {activeType.toLowerCase()} feed</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sidebar"
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </Pressable>
          </View>

          {isLoading ? (
            <View style={styles.stateContainer}>
              <ActivityIndicator accessibilityLabel="Loading sidebar" color={colors.primary} />
              <Text style={styles.stateText}>Loading discovery data…</Text>
            </View>
          ) : isError ? (
            <View style={styles.stateContainer}>
              <Text style={styles.stateTitle}>Unable to load the sidebar</Text>
              <Text style={styles.stateText}>{errorMessage ?? 'The request failed.'}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Retry loading sidebar"
                onPress={onRetry}
                style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </Pressable>
            </View>
          ) : data ? (
            <>
              <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
              >
                <SectionTitle>Trending Locations</SectionTitle>
                <View style={styles.optionWrap}>
                  {data.trendingLocations.map((location) => (
                    <OptionChip
                      key={location.name}
                      label={`${location.name} · ${location.postCount}`}
                      accessibilityLabel={`Filter by ${location.name}`}
                      selected={draftFilters.location === location.name}
                      onPress={() => selectFilter('location', location.name)}
                    />
                  ))}
                </View>

                <SectionTitle>Hot Requests</SectionTitle>
                <View style={styles.requestList}>
                  {data.hotRequests.map((request) => (
                    <Pressable
                      key={request.postId}
                      accessibilityRole="button"
                      accessibilityLabel={`Open hot request: ${request.summary}`}
                      onPress={() => onSelectHotRequest(request)}
                      style={({ pressed }) => [styles.requestCard, pressed && styles.pressed]}
                    >
                      <Text numberOfLines={3} style={styles.requestSummary}>
                        {request.summary}
                      </Text>
                      <Text style={styles.requestMeta}>
                        {request.location ?? request.community ?? 'Request'} · {request.engagementCount}{' '}
                        interactions
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <SectionTitle>Top Communities</SectionTitle>
                <View style={styles.optionWrap}>
                  {data.topCommunities.map((community) => (
                    <OptionChip
                      key={community.name}
                      label={`${community.name} · ${community.postCount}`}
                      accessibilityLabel={`Filter by ${community.name}`}
                      selected={draftFilters.community === community.name}
                      onPress={() => selectFilter('community', community.name)}
                    />
                  ))}
                </View>

                <SectionTitle>Location</SectionTitle>
                <View style={styles.optionWrap}>
                  {data.filterOptions.locations.map((location) => (
                    <OptionChip
                      key={location}
                      label={location}
                      accessibilityLabel={`Select location ${location}`}
                      selected={draftFilters.location === location}
                      onPress={() => selectFilter('location', location)}
                    />
                  ))}
                </View>

                <SectionTitle>Community</SectionTitle>
                <View style={styles.optionWrap}>
                  {data.filterOptions.communities.map((community) => (
                    <OptionChip
                      key={community}
                      label={community}
                      accessibilityLabel={`Select community ${community}`}
                      selected={draftFilters.community === community}
                      onPress={() => selectFilter('community', community)}
                    />
                  ))}
                </View>

                {activeType !== 'GENERAL' ? (
                  <>
                    <SectionTitle>Listing Status</SectionTitle>
                    <View style={styles.optionWrap}>
                      {data.filterOptions.listingStatuses
                        .filter((status) =>
                          activeType === 'PROPERTY'
                            ? status !== 'REQUESTED'
                            : status === 'REQUESTED',
                        )
                        .map((status) => (
                          <OptionChip
                            key={status}
                            label={listingStatusLabel(status)}
                            accessibilityLabel={`Select listing status ${listingStatusLabel(status)}`}
                            selected={draftFilters.listingStatus === status}
                            onPress={() => selectFilter('listingStatus', status)}
                          />
                        ))}
                    </View>

                    <SectionTitle>Property Type</SectionTitle>
                    <View style={styles.optionWrap}>
                      {data.filterOptions.propertyTypes.map((propertyType) => (
                        <OptionChip
                          key={propertyType}
                          label={propertyType}
                          accessibilityLabel={`Select property type ${propertyType}`}
                          selected={draftFilters.propertyType === propertyType}
                          onPress={() => selectFilter('propertyType', propertyType)}
                        />
                      ))}
                    </View>
                  </>
                ) : null}
              </ScrollView>

              <View style={styles.drawerFooter}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear all filters"
                  onPress={onClear}
                  style={({ pressed }) => [styles.clearButton, pressed && styles.pressed]}
                >
                  <Text style={styles.clearButtonText}>Clear</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Apply ${draftCount} filters`}
                  onPress={() => onApply(draftFilters)}
                  style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}
                >
                  <Text style={styles.applyButtonText}>
                    Apply{draftCount > 0 ? ` (${draftCount})` : ''}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function SidebarDrawer({
  visible,
  activeType,
  appliedFilters,
  onClose,
  onApply,
  onClear,
  onSelectHotRequest,
}: Pick<
  SidebarDrawerViewProps,
  | 'visible'
  | 'activeType'
  | 'appliedFilters'
  | 'onClose'
  | 'onApply'
  | 'onClear'
  | 'onSelectHotRequest'
>) {
  const query = useSidebar(visible);

  return (
    <SidebarDrawerView
      visible={visible}
      activeType={activeType}
      appliedFilters={appliedFilters}
      data={query.data}
      isLoading={query.isPending}
      isError={query.isError}
      errorMessage={query.error instanceof Error ? query.error.message : undefined}
      onClose={onClose}
      onRetry={() => void query.refetch()}
      onApply={onApply}
      onClear={onClear}
      onSelectHotRequest={onSelectHotRequest}
    />
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  backdrop: {
    flex: 1,
  },
  drawer: {
    width: '87%',
    maxWidth: 390,
    backgroundColor: colors.background,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: colors.border,
  },
  drawerHeader: {
    minHeight: 72,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawerTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
  },
  drawerSubtitle: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 12,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  closeButtonText: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 32,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl,
  },
  sectionTitle: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  optionWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionChip: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  optionChipText: {
    color: colors.textMuted,
    fontSize: 12,
  },
  optionChipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  requestList: {
    gap: spacing.sm,
  },
  requestCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: spacing.md,
  },
  requestSummary: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  requestMeta: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 11,
  },
  drawerFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  clearButton: {
    minHeight: 48,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearButtonText: {
    color: colors.text,
    fontWeight: '700',
  },
  applyButton: {
    minHeight: 48,
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: colors.primary,
  },
  applyButtonText: {
    color: colors.text,
    fontWeight: '700',
  },
  stateContainer: {
    flex: 1,
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  stateTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    marginTop: spacing.sm,
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.lg,
    minHeight: 44,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  retryButtonText: {
    color: colors.text,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.72,
  },
});
