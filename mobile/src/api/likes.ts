import { z } from 'zod';
import { fetchJson } from './client';

const likePostEnvelopeSchema = z.object({
  data: z.object({
    postId: z.uuid(),
    liked: z.literal(true),
    likeCount: z.number().int().nonnegative(),
  }),
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

export type LikePostResult = z.infer<typeof likePostEnvelopeSchema>['data'];

export function parseLikePostEnvelope(payload: unknown): LikePostResult {
  return likePostEnvelopeSchema.parse(payload).data;
}

export async function likePost(postId: string, signal?: AbortSignal): Promise<LikePostResult> {
  const payload = await fetchJson<unknown>(`/posts/${encodeURIComponent(postId)}/like`, {
    method: 'POST',
    signal,
  });

  return parseLikePostEnvelope(payload);
}
