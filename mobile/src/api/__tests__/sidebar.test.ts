import { parseSidebarEnvelope } from '../sidebar';

const validEnvelope = {
  data: {
    trendingLocations: [{ name: 'Lekki Phase 1, Lagos', postCount: 12 }],
    hotRequests: [
      {
        postId: '10000000-0000-4000-8000-000000000025',
        summary: 'Looking for a two-bedroom apartment near reliable transport.',
        location: 'Yaba, Lagos',
        community: 'Lagos Renters Hub',
        engagementCount: 9,
      },
    ],
    topCommunities: [{ name: 'Lekki Property Circle', postCount: 8 }],
    filterOptions: {
      locations: ['Lekki Phase 1, Lagos', 'Yaba, Lagos'],
      communities: ['Lagos Renters Hub', 'Lekki Property Circle'],
      listingStatuses: ['FOR_RENT', 'FOR_SALE', 'REQUESTED'],
      propertyTypes: ['Apartment', 'Duplex'],
    },
  },
  meta: { requestId: 'request-1' },
};

describe('sidebar API contract', () => {
  it('parses discovery sections and filter options', () => {
    const sidebar = parseSidebarEnvelope(validEnvelope);

    expect(sidebar.trendingLocations[0]?.name).toBe('Lekki Phase 1, Lagos');
    expect(sidebar.hotRequests[0]?.engagementCount).toBe(9);
    expect(sidebar.filterOptions.listingStatuses).toEqual([
      'FOR_RENT',
      'FOR_SALE',
      'REQUESTED',
    ]);
  });

  it('rejects malformed sidebar data', () => {
    expect(() =>
      parseSidebarEnvelope({
        data: {
          ...validEnvelope.data,
          hotRequests: [{ postId: 'not-a-uuid' }],
        },
      }),
    ).toThrow();
  });
});
