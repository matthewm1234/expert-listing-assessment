import { buildPostsPath, parsePostsEnvelope } from '../posts';

const validEnvelope = {
  data: {
    items: [
      {
        id: '10000000-0000-4000-8000-000000000001',
        type: 'PROPERTY',
        body: 'A real property post.',
        location: 'Lekki Phase 1, Lagos',
        community: 'Lekki Property Circle',
        listingStatus: 'FOR_RENT',
        propertyType: 'Apartment',
        priceAmount: 3500000,
        currency: 'NGN',
        bedrooms: 3,
        bathrooms: 3,
        image: {
          url: 'http://localhost:4000/images/properties/property-modern-house.webp',
          width: 960,
          height: 720,
          placeholder: null,
        },
        author: {
          id: '00000000-0000-4000-8000-000000000003',
          displayName: 'Boyd From',
          username: 'boyd.from',
          avatarUrl: 'http://localhost:4000/images/avatars/boyd.webp',
          roleLabel: 'Developer',
        },
        likeCount: 8,
        commentCount: 2,
        viewerHasLiked: true,
        createdAt: '2026-07-20T21:00:00.000Z',
      },
    ],
    pageInfo: {
      nextCursor: 'opaque-cursor',
      hasNextPage: true,
    },
  },
  meta: {
    requestId: 'request-1',
  },
};

describe('posts API contract', () => {
  it('builds a cursor-aware property-feed path', () => {
    expect(
      buildPostsPath({ type: 'PROPERTY', limit: 5, cursor: 'opaque cursor/value' }),
    ).toBe('/posts?type=PROPERTY&limit=5&cursor=opaque+cursor%2Fvalue');
  });

  it('adds sidebar filters to the posts request', () => {
    expect(
      buildPostsPath({
        type: 'PROPERTY',
        limit: 10,
        location: 'Lekki Phase 1, Lagos',
        community: 'Lekki Property Circle',
        listingStatus: 'FOR_RENT',
        propertyType: 'Apartment',
      }),
    ).toBe(
      '/posts?type=PROPERTY&limit=10&location=Lekki+Phase+1%2C+Lagos&community=Lekki+Property+Circle&listingStatus=FOR_RENT&propertyType=Apartment',
    );
  });

  it('parses a valid posts envelope', () => {
    const page = parsePostsEnvelope(validEnvelope);

    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.author.displayName).toBe('Boyd From');
    expect(page.pageInfo.nextCursor).toBe('opaque-cursor');
  });

  it('rejects a malformed posts response', () => {
    expect(() =>
      parsePostsEnvelope({
        data: {
          items: [{ id: 'not-a-uuid' }],
          pageInfo: { nextCursor: null, hasNextPage: false },
        },
      }),
    ).toThrow();
  });
});
