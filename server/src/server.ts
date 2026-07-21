import { createApp } from './app';
import { createPrismaCommentsRepository } from './modules/comments/comments.repository';
import { createPrismaLikesRepository } from './modules/likes/likes.repository';
import { createPrismaPostsRepository } from './modules/posts/posts.repository';
import { createPrismaSidebarRepository } from './modules/sidebar/sidebar.repository';
import type { PrismaPostsClient } from './modules/posts/posts.types';
import { parseEnv } from './config/env';
import { prisma } from './lib/prisma';

function start(): void {
  const env = parseEnv();
  const postsRepository = createPrismaPostsRepository(prisma as unknown as PrismaPostsClient);
  const likesRepository = createPrismaLikesRepository(prisma);
  const commentsRepository = createPrismaCommentsRepository(prisma);
  const sidebarRepository = createPrismaSidebarRepository(prisma);
  const app = createApp({
    env,
    database: prisma,
    postsRepository,
    likesRepository,
    commentsRepository,
    sidebarRepository,
  });

  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(
      JSON.stringify({
        level: 'info',
        message: 'Expert Listing API started.',
        port: env.PORT,
        environment: env.NODE_ENV,
      }),
    );
  });

  function shutdown(signal: string): void {
    console.log(JSON.stringify({ level: 'info', message: `Received ${signal}; shutting down.` }));

    server.close((error) => {
      void prisma.$disconnect().finally(() => {
        if (error) {
          console.error(error);
          process.exit(1);
        }

        process.exit(0);
      });
    });
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
}

try {
  start();
} catch (error: unknown) {
  console.error('API startup failed.', error);
  void prisma.$disconnect().finally(() => process.exit(1));
}
