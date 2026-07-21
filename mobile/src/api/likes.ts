import { z } from 'zod';
import { fetchJson } from './client';

const postLikeEnvelopeSchema = z.object({
  data: z.object({
    postId: z.uuid(),
    liked: z.boolean(),
    likeCount: z.number().int().nonnegative(),
  }),
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

export type PostLikeResult = z.infer<typeof postLikeEnvelopeSchema>['data'];

export function parsePostLikeEnvelope(payload: unknown): PostLikeResult {
  return postLikeEnvelopeSchema.parse(payload).data;
}

async function updatePostLike(
  postId: string,
  method: 'POST' | 'DELETE',
  signal?: AbortSignal,
): Promise<PostLikeResult> {
  const payload = await fetchJson<unknown>(`/posts/${encodeURIComponent(postId)}/like`, {
    method,
    signal,
  });

  return parsePostLikeEnvelope(payload);
}

export function likePost(postId: string, signal?: AbortSignal): Promise<PostLikeResult> {
  return updatePostLike(postId, 'POST', signal);
}

export function unlikePost(postId: string, signal?: AbortSignal): Promise<PostLikeResult> {
  return updatePostLike(postId, 'DELETE', signal);
}
