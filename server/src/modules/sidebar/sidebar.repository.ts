import type { PrismaClient } from '../../generated/prisma/client';
import type { SidebarRepository } from './sidebar.types';

type SidebarPrismaClient = Pick<PrismaClient, 'post'>;

const HOT_REQUEST_CANDIDATE_LIMIT = 20;
const RANKED_FACET_LIMIT = 5;

export function createPrismaSidebarRepository(
  client: SidebarPrismaClient,
): SidebarRepository {
  return {
    async getSnapshot() {
      const [locationGroups, communityGroups, hotRequestCandidates, filterRows] =
        await Promise.all([
          client.post.groupBy({
            by: ['location'],
            where: { location: { not: null } },
            _count: { _all: true },
            orderBy: [{ _count: { location: 'desc' } }, { location: 'asc' }],
            take: RANKED_FACET_LIMIT,
          }),
          client.post.groupBy({
            by: ['community'],
            where: { community: { not: null } },
            _count: { _all: true },
            orderBy: [{ _count: { community: 'desc' } }, { community: 'asc' }],
            take: RANKED_FACET_LIMIT,
          }),
          client.post.findMany({
            where: { type: 'REQUEST' },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: HOT_REQUEST_CANDIDATE_LIMIT,
            select: {
              id: true,
              body: true,
              location: true,
              community: true,
              createdAt: true,
              _count: {
                select: {
                  likes: true,
                  comments: true,
                },
              },
            },
          }),
          client.post.findMany({
            select: {
              location: true,
              community: true,
              listingStatus: true,
              propertyType: true,
            },
          }),
        ]);

      return {
        trendingLocations: locationGroups.flatMap((row) =>
          row.location === null
            ? []
            : [{ name: row.location, postCount: row._count._all }],
        ),
        topCommunities: communityGroups.flatMap((row) =>
          row.community === null
            ? []
            : [{ name: row.community, postCount: row._count._all }],
        ),
        hotRequestCandidates,
        filterRows,
      };
    },
  };
}
