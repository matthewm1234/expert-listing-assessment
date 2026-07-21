import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchPostsPage, type FeedFilters, type PostType } from '@/api/posts';
import { normalizeFeedFilters } from '@/features/sidebar/feed-filters';

const FEED_PAGE_SIZE = 5;

export const postsFeedQueryKey = (type: PostType, filters: FeedFilters = {}) => [
  'posts',
  { type, ...normalizeFeedFilters(filters) },
] as const;

export function usePostsFeed(type: PostType, filters: FeedFilters = {}) {
  const normalizedFilters = normalizeFeedFilters(filters);

  return useInfiniteQuery({
    queryKey: postsFeedQueryKey(type, normalizedFilters),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      fetchPostsPage({
        type,
        ...normalizedFilters,
        limit: FEED_PAGE_SIZE,
        cursor: pageParam ?? undefined,
        signal,
      }),
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    staleTime: 30_000,
  });
}
