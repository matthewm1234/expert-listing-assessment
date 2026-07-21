import { describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '../src/generated/prisma/client';
import { createPrismaSidebarRepository } from '../src/modules/sidebar/sidebar.repository';

describe('Prisma sidebar repository', () => {
  it('loads ranked facets, request candidates, and filter values with bounded queries', async () => {
    const groupBy = vi
      .fn()
      .mockResolvedValueOnce([
        { location: 'Lekki Phase 1, Lagos', _count: { _all: 12 } },
      ])
      .mockResolvedValueOnce([
        { community: 'Lekki Property Circle', _count: { _all: 9 } },
      ]);
    const findMany = vi
      .fn()
      .mockResolvedValueOnce([
        {
          id: '10000000-0000-4000-8000-000000000025',
          body: 'Looking for a clean 2-bedroom apartment.',
          location: 'Lekki Phase 1, Lagos',
          community: 'Island Professionals',
          createdAt: new Date('2026-07-20T21:00:00.000Z'),
          _count: { likes: 7, comments: 4 },
        },
      ])
      .mockResolvedValueOnce([
        {
          location: 'Lekki Phase 1, Lagos',
          community: 'Lekki Property Circle',
          listingStatus: 'FOR_RENT',
          propertyType: 'Apartment',
        },
      ]);
    const client = { post: { groupBy, findMany } } as unknown as Pick<PrismaClient, 'post'>;
    const repository = createPrismaSidebarRepository(client);

    await expect(repository.getSnapshot()).resolves.toMatchObject({
      trendingLocations: [{ name: 'Lekki Phase 1, Lagos', postCount: 12 }],
      topCommunities: [{ name: 'Lekki Property Circle', postCount: 9 }],
      hotRequestCandidates: [
        { id: '10000000-0000-4000-8000-000000000025' },
      ],
      filterRows: [{ propertyType: 'Apartment' }],
    });

    expect(groupBy).toHaveBeenNthCalledWith(1, {
      by: ['location'],
      where: { location: { not: null } },
      _count: { _all: true },
      orderBy: [{ _count: { location: 'desc' } }, { location: 'asc' }],
      take: 5,
    });
    expect(groupBy).toHaveBeenNthCalledWith(2, {
      by: ['community'],
      where: { community: { not: null } },
      _count: { _all: true },
      orderBy: [{ _count: { community: 'desc' } }, { community: 'asc' }],
      take: 5,
    });
    expect(findMany).toHaveBeenNthCalledWith(1, {
      where: { type: 'REQUEST' },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 20,
      select: expect.any(Object),
    });
    expect(findMany).toHaveBeenNthCalledWith(2, {
      select: {
        location: true,
        community: true,
        listingStatus: true,
        propertyType: true,
      },
    });
  });
});
