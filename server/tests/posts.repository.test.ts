import { describe, expect, it, vi } from 'vitest';
import { createPrismaPostsRepository } from '../src/modules/posts/posts.repository';
import type { PrismaPostsClient } from '../src/modules/posts/posts.types';

const VIEWER_ID = '00000000-0000-4000-8000-000000000001';

function createClientMock() {
  const findMany = vi.fn().mockResolvedValue([]);
  const client = { post: { findMany } } as unknown as PrismaPostsClient;
  return { client, findMany };
}

describe('Prisma posts repository', () => {
  it('translates filters, ordering, page size, and viewer state into one Prisma query', async () => {
    const { client, findMany } = createClientMock();
    const repository = createPrismaPostsRepository(client);
    const cursor = Buffer.from(
      JSON.stringify({
        version: 1,
        createdAt: '2026-07-20T20:00:00.000Z',
        id: '10000000-0000-4000-8000-000000000010',
      }),
    ).toString('base64url');

    await repository.findPage({
      viewerUserId: VIEWER_ID,
      query: {
        type: 'PROPERTY',
        location: 'Lekki Phase 1, Lagos',
        community: 'Lekki Property Circle',
        listingStatus: 'FOR_RENT',
        propertyType: 'Apartment',
        cursor,
        limit: 5,
      },
    });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 6,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        where: {
          AND: [
            { type: 'PROPERTY' },
            { location: { equals: 'Lekki Phase 1, Lagos', mode: 'insensitive' } },
            { community: { equals: 'Lekki Property Circle', mode: 'insensitive' } },
            { listingStatus: 'FOR_RENT' },
            { propertyType: { equals: 'Apartment', mode: 'insensitive' } },
            {
              OR: [
                { createdAt: { lt: new Date('2026-07-20T20:00:00.000Z') } },
                {
                  createdAt: new Date('2026-07-20T20:00:00.000Z'),
                  id: { lt: '10000000-0000-4000-8000-000000000010' },
                },
              ],
            },
          ],
        },
        select: expect.objectContaining({
          author: expect.any(Object),
          _count: expect.any(Object),
          likes: {
            where: { userId: VIEWER_ID },
            select: { userId: true },
            take: 1,
          },
        }),
      }),
    );
  });

  it('rejects a malformed cursor before Prisma is called', async () => {
    const { client, findMany } = createClientMock();
    const repository = createPrismaPostsRepository(client);

    await expect(
      repository.findPage({
        viewerUserId: VIEWER_ID,
        query: { cursor: 'not-a-cursor', limit: 10 },
      }),
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_CURSOR' });

    expect(findMany).not.toHaveBeenCalled();
  });
});
