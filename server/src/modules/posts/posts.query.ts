import { z } from 'zod';
import { AppError } from '../../lib/app-error';
import type { PostsQuery } from './posts.types';

const optionalFilter = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() : value),
  z.string().min(1).max(120).optional(),
);

const postsQuerySchema = z.object({
  type: z.enum(['PROPERTY', 'GENERAL', 'REQUEST']).optional(),
  cursor: z.string().trim().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(20).default(10),
  location: optionalFilter,
  community: optionalFilter,
  listingStatus: z.enum(['FOR_RENT', 'FOR_SALE', 'REQUESTED']).optional(),
  propertyType: optionalFilter,
});

export function parsePostsQuery(input: unknown): PostsQuery {
  const result = postsQuerySchema.safeParse(input);

  if (!result.success) {
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      'One or more posts query parameters are invalid.',
      result.error.flatten(),
    );
  }

  return result.data;
}

export function resolveViewerUserId(headerValue: string | undefined, fallbackUserId: string): string {
  const candidate = headerValue?.trim() || fallbackUserId;
  const result = z.uuid().safeParse(candidate);

  if (!result.success) {
    throw new AppError(400, 'INVALID_USER_ID', 'The x-user-id header must be a valid UUID.');
  }

  return result.data;
}
