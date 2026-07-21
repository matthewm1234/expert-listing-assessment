import { z } from 'zod';
import { fetchJson } from './client';

export const postTypeSchema = z.enum(['PROPERTY', 'GENERAL', 'REQUEST']);
export const listingStatusSchema = z.enum(['FOR_RENT', 'FOR_SALE', 'REQUESTED']);

const feedPostSchema = z.object({
  id: z.uuid(),
  type: postTypeSchema,
  body: z.string(),
  location: z.string().nullable(),
  community: z.string().nullable(),
  listingStatus: listingStatusSchema.nullable(),
  propertyType: z.string().nullable(),
  priceAmount: z.number().int().nonnegative().nullable(),
  currency: z.string().nullable(),
  bedrooms: z.number().int().nonnegative().nullable(),
  bathrooms: z.number().int().nonnegative().nullable(),
  image: z
    .object({
      url: z.url(),
      width: z.number().int().positive().nullable(),
      height: z.number().int().positive().nullable(),
      placeholder: z.string().nullable(),
    })
    .nullable(),
  author: z.object({
    id: z.uuid(),
    displayName: z.string(),
    username: z.string(),
    avatarUrl: z.url().nullable(),
    roleLabel: z.string().nullable(),
  }),
  likeCount: z.number().int().nonnegative(),
  commentCount: z.number().int().nonnegative(),
  viewerHasLiked: z.boolean(),
  createdAt: z.iso.datetime(),
});

const postsPageSchema = z.object({
  items: z.array(feedPostSchema),
  pageInfo: z.object({
    nextCursor: z.string().nullable(),
    hasNextPage: z.boolean(),
  }),
});

const postsEnvelopeSchema = z.object({
  data: postsPageSchema,
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

export type PostType = z.infer<typeof postTypeSchema>;
export type ListingStatus = z.infer<typeof listingStatusSchema>;
export type FeedPost = z.infer<typeof feedPostSchema>;
export type PostsPage = z.infer<typeof postsPageSchema>;

export type FeedFilters = {
  location?: string;
  community?: string;
  listingStatus?: ListingStatus;
  propertyType?: string;
};

export type FetchPostsInput = FeedFilters & {
  type: PostType;
  limit?: number;
  cursor?: string;
  signal?: AbortSignal;
};

export function buildPostsPath({
  type,
  limit = 5,
  cursor,
  location,
  community,
  listingStatus,
  propertyType,
}: Omit<FetchPostsInput, 'signal'>): string {
  const searchParams = new URLSearchParams({
    type,
    limit: String(limit),
  });

  if (cursor) {
    searchParams.set('cursor', cursor);
  }

  if (location) {
    searchParams.set('location', location);
  }

  if (community) {
    searchParams.set('community', community);
  }

  if (listingStatus) {
    searchParams.set('listingStatus', listingStatus);
  }

  if (propertyType) {
    searchParams.set('propertyType', propertyType);
  }

  return `/posts?${searchParams.toString()}`;
}

export function parsePostsEnvelope(payload: unknown): PostsPage {
  return postsEnvelopeSchema.parse(payload).data;
}

export async function fetchPostsPage(input: FetchPostsInput): Promise<PostsPage> {
  const payload = await fetchJson<unknown>(buildPostsPath(input), { signal: input.signal });
  return parsePostsEnvelope(payload);
}
