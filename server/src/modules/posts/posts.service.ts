import { encodePostsCursor } from './posts.cursor';
import type {
  FeedPostDto,
  FeedPostRow,
  PostsPage,
  PostsQuery,
  PostsRepository,
} from './posts.types';

function buildAbsoluteAssetUrl(path: string, publicBaseUrl: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return new URL(path, publicBaseUrl.endsWith('/') ? publicBaseUrl : `${publicBaseUrl}/`).toString();
}

function mapFeedPost(row: FeedPostRow, publicBaseUrl: string): FeedPostDto {
  return {
    id: row.id,
    type: row.type,
    body: row.body,
    location: row.location,
    community: row.community,
    listingStatus: row.listingStatus,
    propertyType: row.propertyType,
    priceAmount: row.priceAmount,
    currency: row.currency,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    image:
      row.imageUrl === null
        ? null
        : {
            url: buildAbsoluteAssetUrl(row.imageUrl, publicBaseUrl),
            width: row.imageWidth,
            height: row.imageHeight,
            placeholder: row.imagePlaceholder,
          },
    author: row.author,
    likeCount: row._count.likes,
    commentCount: row._count.comments,
    viewerHasLiked: row.likes.length > 0,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listPosts(
  repository: PostsRepository,
  query: PostsQuery,
  viewerUserId: string,
  publicBaseUrl: string,
): Promise<PostsPage> {
  const rows = await repository.findPage({ query, viewerUserId });
  const hasNextPage = rows.length > query.limit;
  const pageRows = hasNextPage ? rows.slice(0, query.limit) : rows;
  const lastRow = pageRows.at(-1);

  return {
    items: pageRows.map((row) => mapFeedPost(row, publicBaseUrl)),
    pageInfo: {
      hasNextPage,
      nextCursor:
        hasNextPage && lastRow
          ? encodePostsCursor({ createdAt: lastRow.createdAt, id: lastRow.id })
          : null,
    },
  };
}
