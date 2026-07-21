import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AppEnv } from '../src/config/env';
import type { CommentsRepository } from '../src/modules/comments/comments.types';
import type { ReadinessDatabase } from '../src/modules/health/health.types';
import type { LikesRepository } from '../src/modules/likes/likes.types';
import type { PostsRepository } from '../src/modules/posts/posts.types';
import type { SidebarRepository } from '../src/modules/sidebar/sidebar.types';

const env: AppEnv = {
  NODE_ENV: 'test',
  PORT: 4000,
  DATABASE_URL: 'postgresql://example.invalid/test',
  DIRECT_URL: 'postgresql://example.invalid/test',
  TEST_DATABASE_URL: 'postgresql://example.invalid/test',
  DEMO_USER_ID: '00000000-0000-4000-8000-000000000001',
  PUBLIC_BASE_URL: 'http://localhost:4000',
  CORS_ORIGINS: '*',
  LOG_LEVEL: 'error',
};

function createDatabaseMock(implementation?: () => Promise<unknown>): ReadinessDatabase {
  return {
    $queryRawUnsafe: vi.fn(implementation ?? (() => Promise.resolve([{ result: 1 }]))),
  } as unknown as ReadinessDatabase;
}

function createPostsRepositoryMock(): PostsRepository {
  return { findPage: vi.fn(() => Promise.resolve([])) };
}


function createCommentsRepositoryMock(): CommentsRepository {
  return {
    listForPost: vi.fn(() => Promise.resolve({ status: 'found' as const, comments: [] })),
    createForPost: vi.fn(() =>
      Promise.resolve({
        status: 'created' as const,
        comment: {
          id: '20000000-0000-4000-8000-000000000001',
          body: 'A comment.',
          createdAt: new Date('2026-07-20T22:00:00.000Z'),
          author: {
            id: '00000000-0000-4000-8000-000000000001',
            displayName: 'Matthew Monday',
            username: 'matthew.monday',
            avatarUrl: null,
          },
        },
        commentCount: 1,
      }),
    ),
  };
}

function createLikesRepositoryMock(): LikesRepository {
  return {
    likePost: vi.fn(() =>
      Promise.resolve({
        status: 'updated' as const,
        postId: '10000000-0000-4000-8000-000000000001',
        liked: true,
        likeCount: 1,
      }),
    ),
    unlikePost: vi.fn(() =>
      Promise.resolve({
        status: 'updated' as const,
        postId: '10000000-0000-4000-8000-000000000001',
        liked: false,
        likeCount: 0,
      }),
    ),
  };
}


const sidebarRepository: SidebarRepository = {
  getSnapshot: vi.fn().mockResolvedValue({
    trendingLocations: [],
    topCommunities: [],
    hotRequestCandidates: [],
    filterRows: [],
  }),
};

describe('API bootstrap', () => {
  it('returns liveness without querying the database', async () => {
    const database = createDatabaseMock();
    const app = createApp({
      env,
      database,
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
      commentsRepository: createCommentsRepositoryMock(),
      sidebarRepository,
    });

    const response = await request(app).get('/api/health/live');

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ok');
    expect(database.$queryRawUnsafe).not.toHaveBeenCalled();
    expect(response.headers['x-request-id']).toBeTruthy();
  });

  it('returns readiness when the database responds', async () => {
    const database = createDatabaseMock();
    const app = createApp({
      env,
      database,
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
      commentsRepository: createCommentsRepositoryMock(),
      sidebarRepository,
    });

    const response = await request(app).get('/api/health/ready');

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ status: 'ok', database: 'connected' });
    expect(database.$queryRawUnsafe).toHaveBeenCalledWith('SELECT 1 AS result');
  });

  it('returns a recoverable readiness error when the database is unavailable', async () => {
    const database = createDatabaseMock(() => Promise.reject(new Error('connection refused')));
    const app = createApp({
      env,
      database,
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
      commentsRepository: createCommentsRepositoryMock(),
      sidebarRepository,
    });

    const response = await request(app).get('/api/health/ready');

    expect(response.status).toBe(503);
    expect(response.body.error).toMatchObject({
      code: 'DATABASE_UNAVAILABLE',
      message: 'The API is running, but the database is not ready.',
    });
  });


  it('serves the committed feed media through the API origin', async () => {
    const app = createApp({
      env,
      database: createDatabaseMock(),
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
      commentsRepository: createCommentsRepositoryMock(),
      sidebarRepository,
    });

    const response = await request(app).get(
      '/images/properties/property-modern-house.webp',
    );

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('image/webp');
    expect(response.body).toBeInstanceOf(Buffer);
  });

  it('returns the standard envelope for an unknown route', async () => {
    const app = createApp({
      env,
      database: createDatabaseMock(),
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
      commentsRepository: createCommentsRepositoryMock(),
      sidebarRepository,
    });

    const response = await request(app).get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.requestId).toBeTruthy();
  });

  it('returns the standard envelope for invalid JSON', async () => {
    const app = createApp({
      env,
      database: createDatabaseMock(),
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
      commentsRepository: createCommentsRepositoryMock(),
      sidebarRepository,
    });

    const response = await request(app)
      .post('/api/health/live')
      .set('content-type', 'application/json')
      .send('{"invalid"');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});
