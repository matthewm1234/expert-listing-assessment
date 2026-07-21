import {
  type InfiniteData,
  type QueryKey,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { likePost } from '@/api/likes';
import type { PostsPage } from '@/api/posts';

type LikeState = {
  liked: boolean;
  likeCount?: number;
};

type LikeMutationContext = {
  snapshots: [QueryKey, InfiniteData<PostsPage> | undefined][];
};

export function updatePostLikeState(
  data: InfiniteData<PostsPage> | undefined,
  postId: string,
  state: LikeState,
): InfiniteData<PostsPage> | undefined {
  if (!data) {
    return data;
  }

  let changed = false;
  const pages = data.pages.map((page) => {
    let pageChanged = false;
    const items = page.items.map((post) => {
      if (post.id !== postId) {
        return post;
      }

      const likeCount =
        state.likeCount ??
        (state.liked === post.viewerHasLiked
          ? post.likeCount
          : Math.max(0, post.likeCount + (state.liked ? 1 : -1)));

      if (post.viewerHasLiked === state.liked && post.likeCount === likeCount) {
        return post;
      }

      changed = true;
      pageChanged = true;
      return {
        ...post,
        viewerHasLiked: state.liked,
        likeCount,
      };
    });

    return pageChanged ? { ...page, items } : page;
  });

  return changed ? { ...data, pages } : data;
}

export function useLikePostMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['like-post'],
    mutationFn: (postId: string) => likePost(postId),
    async onMutate(postId): Promise<LikeMutationContext> {
      await queryClient.cancelQueries({ queryKey: ['posts'] });

      const snapshots = queryClient.getQueriesData<InfiniteData<PostsPage>>({
        queryKey: ['posts'],
      });

      queryClient.setQueriesData<InfiniteData<PostsPage>>(
        { queryKey: ['posts'] },
        (data) => updatePostLikeState(data, postId, { liked: true }),
      );

      return { snapshots };
    },
    onError(_error, _postId, context) {
      context?.snapshots.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
    },
    onSuccess(result) {
      queryClient.setQueriesData<InfiniteData<PostsPage>>(
        { queryKey: ['posts'] },
        (data) =>
          updatePostLikeState(data, result.postId, {
            liked: result.liked,
            likeCount: result.likeCount,
          }),
      );
    },
  });
}
