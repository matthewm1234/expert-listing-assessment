import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AppEnv } from '../src/config/env';
import type { ReadinessDatabase } from '../src/modules/health/health.types';
import type { LikesRepository } from '../src/modules/likes/likes.types';
import type { PostsRepository } from '../src/modules/posts/posts.types';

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

function createLikesRepositoryMock(): LikesRepository {
  return {
    likePost: vi.fn(() =>
      Promise.resolve({
        status: 'liked' as const,
        postId: '10000000-0000-4000-8000-000000000001',
        liked: true as const,
        likeCount: 1,
      }),
    ),
  };
}

describe('API bootstrap', () => {
  it('returns liveness without querying the database', async () => {
    const database = createDatabaseMock();
    const app = createApp({
      env,
      database,
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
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
    });

    const response = await request(app).get('/api/health/ready');

    expect(response.status).toBe(503);
    expect(response.body.error).toMatchObject({
      code: 'DATABASE_UNAVAILABLE',
      message: 'The API is running, but the database is not ready.',
    });
  });

  it('returns the standard envelope for an unknown route', async () => {
    const app = createApp({
      env,
      database: createDatabaseMock(),
      postsRepository: createPostsRepositoryMock(),
      likesRepository: createLikesRepositoryMock(),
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
    });

    const response = await request(app)
      .post('/api/health/live')
      .set('content-type', 'application/json')
      .send('{"invalid"');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_JSON');
  });
});
