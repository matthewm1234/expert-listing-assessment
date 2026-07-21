import {
  type InfiniteData,
  type QueryKey,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { likePost, unlikePost } from '@/api/likes';
import type { PostsPage } from '@/api/posts';

type LikeState = {
  liked: boolean;
  likeCount?: number;
};

export type PostLikeMutationInput = {
  postId: string;
  liked: boolean;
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

export function usePostLikeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['set-post-like'],
    mutationFn: ({ postId, liked }: PostLikeMutationInput) =>
      liked ? likePost(postId) : unlikePost(postId),
    async onMutate({ postId, liked }): Promise<LikeMutationContext> {
      await queryClient.cancelQueries({ queryKey: ['posts'] });

      const snapshots = queryClient.getQueriesData<InfiniteData<PostsPage>>({
        queryKey: ['posts'],
      });

      queryClient.setQueriesData<InfiniteData<PostsPage>>(
        { queryKey: ['posts'] },
        (data) => updatePostLikeState(data, postId, { liked }),
      );

      return { snapshots };
    },
    onError(_error, _input, context) {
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
