import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AppEnv } from '../src/config/env';
import type {
  CommentRow,
  CommentsRepository,
} from '../src/modules/comments/comments.types';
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

const postsRepository: PostsRepository = {
  findPage: vi.fn().mockResolvedValue([]),
};

const likesRepository: LikesRepository = {
  likePost: vi.fn().mockResolvedValue({ status: 'post-not-found' }),
  unlikePost: vi.fn().mockResolvedValue({ status: 'post-not-found' }),
};

const comment: CommentRow = {
  id: '20000000-0000-4000-8000-000000000001',
  body: 'Is inspection still available?',
  createdAt: new Date('2026-07-20T22:30:00.000Z'),
  author: {
    id: DEMO_USER_ID,
    displayName: 'Matthew Monday',
    username: 'matthew.monday',
    avatarUrl: '/images/avatars/matthew.webp',
  },
};

function createCommentsRepositoryMock() {
  const listForPost = vi.fn().mockResolvedValue({
    status: 'found' as const,
    comments: [comment],
  });
  const createForPost = vi.fn().mockResolvedValue({
    status: 'created' as const,
    comment,
    commentCount: 9,
  });

  return {
    repository: { listForPost, createForPost } as CommentsRepository,
    listForPost,
    createForPost,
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

describe('post comments API', () => {
  it('returns comments in the common response envelope', async () => {
    const { repository, listForPost } = createCommentsRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository: repository,
      sidebarRepository,
    });

    const response = await request(app).get(`/api/posts/${POST_ID}/comments?limit=25`);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toEqual([
      {
        id: comment.id,
        body: comment.body,
        author: {
          ...comment.author,
          avatarUrl: 'http://localhost:4000/images/avatars/matthew.webp',
        },
        createdAt: '2026-07-20T22:30:00.000Z',
      },
    ]);
    expect(listForPost).toHaveBeenCalledWith({ postId: POST_ID, limit: 25 });
  });

  it('creates a trimmed comment for the configured demo user', async () => {
    const { repository, createForPost } = createCommentsRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository: repository,
      sidebarRepository,
    });

    const response = await request(app)
      .post(`/api/posts/${POST_ID}/comments`)
      .send({ body: '  Is inspection still available?  ' });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      comment: {
        id: comment.id,
        body: comment.body,
        author: {
          ...comment.author,
          avatarUrl: 'http://localhost:4000/images/avatars/matthew.webp',
        },
        createdAt: '2026-07-20T22:30:00.000Z',
      },
      commentCount: 9,
    });
    expect(createForPost).toHaveBeenCalledWith({
      postId: POST_ID,
      userId: DEMO_USER_ID,
      body: 'Is inspection still available?',
    });
  });

  it('rejects invalid IDs, limits, and comment bodies before repository access', async () => {
    const { repository, listForPost, createForPost } = createCommentsRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository: repository,
      sidebarRepository,
    });

    const invalidId = await request(app).get('/api/posts/not-a-uuid/comments');
    const invalidLimit = await request(app).get(`/api/posts/${POST_ID}/comments?limit=101`);
    const blankBody = await request(app)
      .post(`/api/posts/${POST_ID}/comments`)
      .send({ body: '   ' });
    const longBody = await request(app)
      .post(`/api/posts/${POST_ID}/comments`)
      .send({ body: 'a'.repeat(501) });

    expect(invalidId.status).toBe(400);
    expect(invalidId.body.error.code).toBe('INVALID_POST_ID');
    expect(invalidLimit.status).toBe(400);
    expect(invalidLimit.body.error.code).toBe('VALIDATION_ERROR');
    expect(blankBody.status).toBe(400);
    expect(blankBody.body.error.code).toBe('VALIDATION_ERROR');
    expect(longBody.status).toBe(400);
    expect(longBody.body.error.code).toBe('VALIDATION_ERROR');
    expect(listForPost).not.toHaveBeenCalled();
    expect(createForPost).not.toHaveBeenCalled();
  });

  it('returns 404 when the requested post does not exist', async () => {
    const repository: CommentsRepository = {
      listForPost: vi.fn().mockResolvedValue({ status: 'post-not-found' }),
      createForPost: vi.fn().mockResolvedValue({ status: 'post-not-found' }),
    };
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository: repository,
      sidebarRepository,
    });

    const getResponse = await request(app).get(`/api/posts/${POST_ID}/comments`);
    const postResponse = await request(app)
      .post(`/api/posts/${POST_ID}/comments`)
      .send({ body: 'Hello' });

    expect(getResponse.status).toBe(404);
    expect(getResponse.body.error.code).toBe('POST_NOT_FOUND');
    expect(postResponse.status).toBe(404);
    expect(postResponse.body.error.code).toBe('POST_NOT_FOUND');
  });

  it('validates an explicit viewer header before creating a comment', async () => {
    const { repository, createForPost } = createCommentsRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository: repository,
      sidebarRepository,
    });

    const response = await request(app)
      .post(`/api/posts/${POST_ID}/comments`)
      .set('x-user-id', 'not-a-uuid')
      .send({ body: 'Hello' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_USER_ID');
    expect(createForPost).not.toHaveBeenCalled();
  });
});
