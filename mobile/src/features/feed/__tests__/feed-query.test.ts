import { postsFeedQueryKey } from '../feed-query';

describe('postsFeedQueryKey', () => {
  it('keeps each feed type in an independent TanStack Query cache', () => {
    expect(postsFeedQueryKey('PROPERTY')).toEqual(['posts', { type: 'PROPERTY' }]);
    expect(postsFeedQueryKey('GENERAL')).toEqual(['posts', { type: 'GENERAL' }]);
    expect(postsFeedQueryKey('REQUEST')).toEqual(['posts', { type: 'REQUEST' }]);
  });

  it('creates independent cache entries for applied filters', () => {
    expect(
      postsFeedQueryKey('PROPERTY', {
        location: 'Lekki Phase 1, Lagos',
        listingStatus: 'FOR_RENT',
      }),
    ).toEqual([
      'posts',
      {
        type: 'PROPERTY',
        location: 'Lekki Phase 1, Lagos',
        listingStatus: 'FOR_RENT',
      },
    ]);
  });
});
