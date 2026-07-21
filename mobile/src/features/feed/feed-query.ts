import { useInfiniteQuery } from '@tanstack/react-query';
import { fetchPostsPage, type PostType } from '@/api/posts';

const FEED_PAGE_SIZE = 5;

export const postsFeedQueryKey = (type: PostType) => ['posts', { type }] as const;

export function usePostsFeed(type: PostType) {
  return useInfiniteQuery({
    queryKey: postsFeedQueryKey(type),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) =>
      fetchPostsPage({
        type,
        limit: FEED_PAGE_SIZE,
        cursor: pageParam ?? undefined,
        signal,
      }),
    getNextPageParam: (lastPage) => lastPage.pageInfo.nextCursor ?? undefined,
    staleTime: 30_000,
  });
}
