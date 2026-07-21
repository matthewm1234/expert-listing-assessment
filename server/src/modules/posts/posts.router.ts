import { Router } from 'express';
import type { AppEnv } from '../../config/env';
import type { SuccessEnvelope } from '../../lib/http';
import { resolveRequestPublicBaseUrl } from '../../lib/public-assets';
import { parsePostsQuery, resolveViewerUserId } from './posts.query';
import { listPosts } from './posts.service';
import type { PostsPage, PostsRepository } from './posts.types';

export function createPostsRouter(repository: PostsRepository, env: AppEnv): Router {
  const router = Router();

  router.get('/', async (request, response) => {
    const query = parsePostsQuery(request.query);
    const viewerUserId = resolveViewerUserId(request.header('x-user-id'), env.DEMO_USER_ID);
    const page = await listPosts(
      repository,
      query,
      viewerUserId,
      resolveRequestPublicBaseUrl(request, env),
    );

    const payload: SuccessEnvelope<PostsPage> = {
      data: page,
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  return router;
}
