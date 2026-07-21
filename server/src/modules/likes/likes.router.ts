import { Router } from 'express';
import { z } from 'zod';
import type { AppEnv } from '../../config/env';
import { AppError } from '../../lib/app-error';
import type { SuccessEnvelope } from '../../lib/http';
import { resolveViewerUserId } from '../posts/posts.query';
import { likePost, unlikePost } from './likes.service';
import type { LikesRepository, PostLikeDto } from './likes.types';

function parsePostId(value: string): string {
  const result = z.uuid().safeParse(value);

  if (!result.success) {
    throw new AppError(400, 'INVALID_POST_ID', 'The post ID must be a valid UUID.');
  }

  return result.data;
}

export function createLikesRouter(repository: LikesRepository, env: AppEnv): Router {
  const router = Router();

  router.post('/:postId/like', async (request, response) => {
    const postId = parsePostId(request.params.postId);
    const userId = resolveViewerUserId(request.header('x-user-id'), env.DEMO_USER_ID);
    const result = await likePost(repository, postId, userId);

    const payload: SuccessEnvelope<PostLikeDto> = {
      data: result,
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  router.delete('/:postId/like', async (request, response) => {
    const postId = parsePostId(request.params.postId);
    const userId = resolveViewerUserId(request.header('x-user-id'), env.DEMO_USER_ID);
    const result = await unlikePost(repository, postId, userId);

    const payload: SuccessEnvelope<PostLikeDto> = {
      data: result,
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  return router;
}
