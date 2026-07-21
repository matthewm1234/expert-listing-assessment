import { Router } from 'express';
import type { AppEnv } from '../../config/env';
import type { SuccessEnvelope } from '../../lib/http';
import { resolveRequestPublicBaseUrl } from '../../lib/public-assets';
import { resolveViewerUserId } from '../posts/posts.query';
import { createComment, listComments } from './comments.service';
import type {
  CommentsListDto,
  CommentsRepository,
  CreateCommentDto,
} from './comments.types';
import {
  parseCommentPostId,
  parseCommentsQuery,
  parseCreateCommentBody,
} from './comments.validation';

export function createCommentsRouter(
  repository: CommentsRepository,
  env: AppEnv,
): Router {
  const router = Router();

  router.get('/:postId/comments', async (request, response) => {
    const postId = parseCommentPostId(request.params.postId);
    const { limit } = parseCommentsQuery(request.query);
    const result = await listComments(
      repository,
      postId,
      limit,
      resolveRequestPublicBaseUrl(request, env),
    );

    const payload: SuccessEnvelope<CommentsListDto> = {
      data: result,
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  router.post('/:postId/comments', async (request, response) => {
    const postId = parseCommentPostId(request.params.postId);
    const userId = resolveViewerUserId(request.header('x-user-id'), env.DEMO_USER_ID);
    const { body } = parseCreateCommentBody(request.body);
    const result = await createComment(
      repository,
      postId,
      userId,
      body,
      resolveRequestPublicBaseUrl(request, env),
    );

    const payload: SuccessEnvelope<CreateCommentDto> = {
      data: result,
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(201).json(payload);
  });

  return router;
}
