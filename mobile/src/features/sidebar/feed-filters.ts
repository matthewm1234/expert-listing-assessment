import type { FeedFilters, PostType } from '@/api/posts';

export const EMPTY_FEED_FILTERS: FeedFilters = {};

export type FeedFilterKey = keyof FeedFilters;

function normalizeOptionalValue(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

export function normalizeFeedFilters(filters: FeedFilters): FeedFilters {
  const location = normalizeOptionalValue(filters.location);
  const community = normalizeOptionalValue(filters.community);
  const propertyType = normalizeOptionalValue(filters.propertyType);

  return {
    ...(location ? { location } : {}),
    ...(community ? { community } : {}),
    ...(filters.listingStatus ? { listingStatus: filters.listingStatus } : {}),
    ...(propertyType ? { propertyType } : {}),
  };
}

export function adaptFeedFiltersToPostType(
  filters: FeedFilters,
  type: PostType,
): FeedFilters {
  const normalized = normalizeFeedFilters(filters);

  if (type === 'GENERAL') {
    return normalizeFeedFilters({
      location: normalized.location,
      community: normalized.community,
    });
  }

  if (type === 'PROPERTY' && normalized.listingStatus === 'REQUESTED') {
    const { listingStatus: _listingStatus, ...rest } = normalized;
    return rest;
  }

  if (
    type === 'REQUEST' &&
    normalized.listingStatus &&
    normalized.listingStatus !== 'REQUESTED'
  ) {
    const { listingStatus: _listingStatus, ...rest } = normalized;
    return rest;
  }

  return normalized;
}

export function activeFeedFilterCount(filters: FeedFilters): number {
  return Object.keys(normalizeFeedFilters(filters)).length;
}

export function setSingleFeedFilter(
  filters: FeedFilters,
  key: FeedFilterKey,
  value: NonNullable<FeedFilters[FeedFilterKey]>,
): FeedFilters {
  const normalized = normalizeFeedFilters(filters);

  if (normalized[key] === value) {
    const next = { ...normalized };
    delete next[key];
    return next;
  }

  return normalizeFeedFilters({ ...normalized, [key]: value });
}

export function serializeFeedFilters(filters: FeedFilters): string {
  const normalized = normalizeFeedFilters(filters);

  return [
    normalized.location ?? '',
    normalized.community ?? '',
    normalized.listingStatus ?? '',
    normalized.propertyType ?? '',
  ].join('|');
}
