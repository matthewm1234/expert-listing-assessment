import { z } from 'zod';
import { fetchJson } from './client';

const commentAuthorSchema = z.object({
  id: z.uuid(),
  displayName: z.string(),
  username: z.string(),
  avatarUrl: z.url().nullable(),
});

export const commentSchema = z.object({
  id: z.uuid(),
  body: z.string(),
  author: commentAuthorSchema,
  createdAt: z.iso.datetime(),
});

const commentsListEnvelopeSchema = z.object({
  data: z.object({
    items: z.array(commentSchema),
  }),
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

const createCommentEnvelopeSchema = z.object({
  data: z.object({
    comment: commentSchema,
    commentCount: z.number().int().nonnegative(),
  }),
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

export type PostComment = z.infer<typeof commentSchema>;
export type CreateCommentResult = z.infer<typeof createCommentEnvelopeSchema>['data'];

export function buildCommentsPath(postId: string, limit = 50): string {
  const searchParams = new URLSearchParams({ limit: String(limit) });
  return `/posts/${encodeURIComponent(postId)}/comments?${searchParams.toString()}`;
}

export function parseCommentsEnvelope(payload: unknown): PostComment[] {
  return commentsListEnvelopeSchema.parse(payload).data.items;
}

export function parseCreateCommentEnvelope(payload: unknown): CreateCommentResult {
  return createCommentEnvelopeSchema.parse(payload).data;
}

export async function fetchPostComments(
  postId: string,
  signal?: AbortSignal,
): Promise<PostComment[]> {
  const payload = await fetchJson<unknown>(buildCommentsPath(postId), { signal });
  return parseCommentsEnvelope(payload);
}

export async function createPostComment(
  postId: string,
  body: string,
): Promise<CreateCommentResult> {
  const payload = await fetchJson<unknown>(`/posts/${encodeURIComponent(postId)}/comments`, {
    method: 'POST',
    body: { body },
  });

  return parseCreateCommentEnvelope(payload);
}
