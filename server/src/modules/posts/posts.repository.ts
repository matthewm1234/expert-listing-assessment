import { decodePostsCursor } from './posts.cursor';
import type {
  PostsFindManyArgs,
  PostsQuery,
  PostsRepository,
  PrismaPostsClient,
} from './posts.types';

function buildWhere(query: PostsQuery): Record<string, unknown> {
  const conditions: Array<Record<string, unknown>> = [];

  if (query.type) {
    conditions.push({ type: query.type });
  }

  if (query.location) {
    conditions.push({ location: { equals: query.location, mode: 'insensitive' } });
  }

  if (query.community) {
    conditions.push({ community: { equals: query.community, mode: 'insensitive' } });
  }

  if (query.listingStatus) {
    conditions.push({ listingStatus: query.listingStatus });
  }

  if (query.propertyType) {
    conditions.push({ propertyType: { equals: query.propertyType, mode: 'insensitive' } });
  }

  if (query.cursor) {
    const cursor = decodePostsCursor(query.cursor);
    conditions.push({
      OR: [
        { createdAt: { lt: cursor.createdAt } },
        {
          createdAt: cursor.createdAt,
          id: { lt: cursor.id },
        },
      ],
    });
  }

  return conditions.length === 0 ? {} : { AND: conditions };
}

function buildFindManyArgs(
  query: PostsQuery,
  viewerUserId: string,
): PostsFindManyArgs {
  return {
    where: buildWhere(query),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: query.limit + 1,
    select: {
      id: true,
      type: true,
      body: true,
      location: true,
      community: true,
      listingStatus: true,
      propertyType: true,
      priceAmount: true,
      currency: true,
      bedrooms: true,
      bathrooms: true,
      imageUrl: true,
      imageWidth: true,
      imageHeight: true,
      imagePlaceholder: true,
      createdAt: true,
      author: {
        select: {
          id: true,
          displayName: true,
          username: true,
          avatarUrl: true,
          roleLabel: true,
        },
      },
      _count: {
        select: {
          likes: true,
          comments: true,
        },
      },
      likes: {
        where: { userId: viewerUserId },
        select: { userId: true },
        take: 1,
      },
    },
  };
}

export function createPrismaPostsRepository(client: PrismaPostsClient): PostsRepository {
  return {
    async findPage({ query, viewerUserId }) {
      return client.post.findMany(buildFindManyArgs(query, viewerUserId));
    },
  };
}
