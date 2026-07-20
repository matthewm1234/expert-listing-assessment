import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type { AppEnv } from './config/env';
import { createCorsOptions } from './config/cors';
import { errorHandler } from './middleware/error-handler';
import { notFound } from './middleware/not-found';
import { requestContext } from './middleware/request-context';
import { requestLogger } from './middleware/request-logger';
import { createHealthRouter } from './modules/health/health.router';
import type { ReadinessDatabase } from './modules/health/health.types';
import { createPostsRouter } from './modules/posts/posts.router';
import type { PostsRepository } from './modules/posts/posts.types';

export type AppDependencies = {
  env: AppEnv;
  database: ReadinessDatabase;
  postsRepository: PostsRepository;
};

export function createApp({ env, database, postsRepository }: AppDependencies): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestContext);
  app.use(requestLogger);
  app.use(helmet());
  app.use(cors(createCorsOptions(env.CORS_ORIGINS)));
  app.use(express.json({ limit: '64kb' }));

  app.use('/api/health', createHealthRouter(database));
  app.use('/api/posts', createPostsRouter(postsRepository, env));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
