import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AppEnv } from '../src/config/env';
import type { CommentsRepository } from '../src/modules/comments/comments.types';
import type { ReadinessDatabase } from '../src/modules/health/health.types';
import type { LikesRepository } from '../src/modules/likes/likes.types';
import type { PostsRepository } from '../src/modules/posts/posts.types';
import type { SidebarRepository } from '../src/modules/sidebar/sidebar.types';

const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
const POST_ID = '10000000-0000-4000-8000-000000000001';

const env: AppEnv = {
  NODE_ENV: 'test',
  PORT: 4000,
  DATABASE_URL: 'postgresql://example.invalid/test',
  DIRECT_URL: 'postgresql://example.invalid/test',
  TEST_DATABASE_URL: 'postgresql://example.invalid/test',
  DEMO_USER_ID,
  PUBLIC_BASE_URL: 'http://localhost:4000',
  CORS_ORIGINS: '*',
  LOG_LEVEL: 'error',
};

const database = {
  $queryRawUnsafe: vi.fn(() => Promise.resolve([{ result: 1 }])),
} as unknown as ReadinessDatabase;

const commentsRepository: CommentsRepository = {
  listForPost: vi.fn().mockResolvedValue({ status: 'found', comments: [] }),
  createForPost: vi.fn().mockResolvedValue({ status: 'post-not-found' }),
};

const postsRepository: PostsRepository = {
  findPage: vi.fn().mockResolvedValue([]),
};

function createLikesRepositoryMock() {
  const likePost = vi.fn().mockResolvedValue({
    status: 'updated' as const,
    postId: POST_ID,
    liked: true,
    likeCount: 24,
  });
  const unlikePost = vi.fn().mockResolvedValue({
    status: 'updated' as const,
    postId: POST_ID,
    liked: false,
    likeCount: 23,
  });

  return {
    repository: { likePost, unlikePost } as LikesRepository,
    likePost,
    unlikePost,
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

beforeEach(() => {
  vi.clearAllMocks();
});

describe('post like routes', () => {
  it('returns the authoritative idempotent liked state', async () => {
    const { repository, likePost } = createLikesRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository: repository,
      commentsRepository,
      sidebarRepository,
    });

    const first = await request(app).post(`/api/posts/${POST_ID}/like`);
    const second = await request(app).post(`/api/posts/${POST_ID}/like`);

    expect(first.status).toBe(200);
    expect(first.body.data).toEqual({ postId: POST_ID, liked: true, likeCount: 24 });
    expect(second.status).toBe(200);
    expect(likePost).toHaveBeenNthCalledWith(1, { postId: POST_ID, userId: DEMO_USER_ID });
    expect(likePost).toHaveBeenNthCalledWith(2, { postId: POST_ID, userId: DEMO_USER_ID });
  });

  it('returns the authoritative idempotent unliked state', async () => {
    const { repository, unlikePost } = createLikesRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository: repository,
      commentsRepository,
      sidebarRepository,
    });

    const first = await request(app).delete(`/api/posts/${POST_ID}/like`);
    const second = await request(app).delete(`/api/posts/${POST_ID}/like`);

    expect(first.status).toBe(200);
    expect(first.body.data).toEqual({ postId: POST_ID, liked: false, likeCount: 23 });
    expect(second.status).toBe(200);
    expect(unlikePost).toHaveBeenNthCalledWith(1, { postId: POST_ID, userId: DEMO_USER_ID });
    expect(unlikePost).toHaveBeenNthCalledWith(2, { postId: POST_ID, userId: DEMO_USER_ID });
  });

  it.each(['post', 'delete'] as const)('validates the post ID before %s repository access', async (method) => {
    const { repository, likePost, unlikePost } = createLikesRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository: repository,
      commentsRepository,
      sidebarRepository,
    });

    const response =
      method === 'post'
        ? await request(app).post('/api/posts/not-a-uuid/like')
        : await request(app).delete('/api/posts/not-a-uuid/like');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_POST_ID');
    expect(likePost).not.toHaveBeenCalled();
    expect(unlikePost).not.toHaveBeenCalled();
  });

  it('returns 404 when the post is missing', async () => {
    const likePost = vi.fn().mockResolvedValue({ status: 'post-not-found' as const });
    const unlikePost = vi.fn().mockResolvedValue({ status: 'post-not-found' as const });
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository: { likePost, unlikePost },
      commentsRepository,
      sidebarRepository,
    });

    const response = await request(app).delete(`/api/posts/${POST_ID}/like`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('POST_NOT_FOUND');
  });
});
