import {
  activeFeedFilterCount,
  adaptFeedFiltersToPostType,
  normalizeFeedFilters,
  serializeFeedFilters,
  setSingleFeedFilter,
} from '../feed-filters';

describe('feed filters', () => {
  it('normalizes whitespace and removes empty values', () => {
    expect(
      normalizeFeedFilters({
        location: '  Lekki Phase 1, Lagos  ',
        community: '   ',
        listingStatus: 'FOR_RENT',
        propertyType: ' Apartment ',
      }),
    ).toEqual({
      location: 'Lekki Phase 1, Lagos',
      listingStatus: 'FOR_RENT',
      propertyType: 'Apartment',
    });
  });

  it('uses single-select toggle behavior', () => {
    const selected = setSingleFeedFilter({}, 'location', 'Yaba, Lagos');
    expect(selected).toEqual({ location: 'Yaba, Lagos' });

    expect(setSingleFeedFilter(selected, 'location', 'Yaba, Lagos')).toEqual({});
    expect(setSingleFeedFilter(selected, 'location', 'Ikoyi, Lagos')).toEqual({
      location: 'Ikoyi, Lagos',
    });
  });

  it('removes filters that are incompatible with the selected feed type', () => {
    const filters = {
      location: 'Yaba, Lagos',
      community: 'Lagos Renters Hub',
      listingStatus: 'FOR_RENT' as const,
      propertyType: 'Apartment',
    };

    expect(adaptFeedFiltersToPostType(filters, 'GENERAL')).toEqual({
      location: 'Yaba, Lagos',
      community: 'Lagos Renters Hub',
    });
    expect(adaptFeedFiltersToPostType(filters, 'REQUEST')).toEqual({
      location: 'Yaba, Lagos',
      community: 'Lagos Renters Hub',
      propertyType: 'Apartment',
    });
  });

  it('counts and serializes filters deterministically', () => {
    const filters = {
      community: 'Lagos Renters Hub',
      location: 'Yaba, Lagos',
    };

    expect(activeFeedFilterCount(filters)).toBe(2);
    expect(serializeFeedFilters(filters)).toBe(
      'Yaba, Lagos|Lagos Renters Hub||',
    );
  });
});
