import { z } from 'zod';
import { AppError } from '../../lib/app-error';

const commentsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const createCommentSchema = z
  .object({
    body: z.string().trim().min(1).max(500),
  })
  .strict();

export function parseCommentPostId(value: string): string {
  const result = z.uuid().safeParse(value);

  if (!result.success) {
    throw new AppError(400, 'INVALID_POST_ID', 'The post ID must be a valid UUID.');
  }

  return result.data;
}

export function parseCommentsQuery(input: unknown): { limit: number } {
  const result = commentsQuerySchema.safeParse(input);

  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'One or more comments query parameters are invalid.',
      result.error.flatten(),
    );
  }

  return result.data;
}

export function parseCreateCommentBody(input: unknown): { body: string } {
  const result = createCommentSchema.safeParse(input);

  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'The comment body must contain between 1 and 500 characters.',
      result.error.flatten(),
    );
  }

  return result.data;
}
