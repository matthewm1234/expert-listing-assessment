import {
  type InfiniteData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  createPostComment,
  fetchPostComments,
  type PostComment,
} from '@/api/comments';
import type { PostsPage } from '@/api/posts';

export const commentsQueryKey = (postId: string) => ['comments', postId] as const;

export function updatePostCommentCount(
  data: InfiniteData<PostsPage> | undefined,
  postId: string,
  commentCount: number,
): InfiniteData<PostsPage> | undefined {
  if (!data) {
    return data;
  }

  let changed = false;
  const pages = data.pages.map((page) => {
    let pageChanged = false;
    const items = page.items.map((post) => {
      if (post.id !== postId || post.commentCount === commentCount) {
        return post;
      }

      changed = true;
      pageChanged = true;
      return { ...post, commentCount };
    });

    return pageChanged ? { ...page, items } : page;
  });

  return changed ? { ...data, pages } : data;
}

export function usePostComments(postId: string) {
  return useQuery({
    queryKey: commentsQueryKey(postId),
    queryFn: ({ signal }) => fetchPostComments(postId, signal),
    staleTime: 30_000,
  });
}

export function useCreatePostCommentMutation(postId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['create-comment', postId],
    mutationFn: (body: string) => createPostComment(postId, body),
    onSuccess(result) {
      queryClient.setQueryData<PostComment[]>(commentsQueryKey(postId), (comments = []) => {
        if (comments.some((comment) => comment.id === result.comment.id)) {
          return comments;
        }

        return [...comments, result.comment];
      });

      queryClient.setQueriesData<InfiniteData<PostsPage>>(
        { queryKey: ['posts'] },
        (data) => updatePostCommentCount(data, postId, result.commentCount),
      );
    },
  });
}
