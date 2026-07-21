import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AppEnv } from '../src/config/env';
import type { CommentsRepository } from '../src/modules/comments/comments.types';
import type { ReadinessDatabase } from '../src/modules/health/health.types';
import type { LikesRepository } from '../src/modules/likes/likes.types';
import { decodePostsCursor } from '../src/modules/posts/posts.cursor';
import type { FeedPostRow, PostsRepository } from '../src/modules/posts/posts.types';
import type { SidebarRepository } from '../src/modules/sidebar/sidebar.types';

const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';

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

const likesRepository: LikesRepository = {
  likePost: vi.fn().mockResolvedValue({
    status: 'updated',
    postId: '10000000-0000-4000-8000-000000000001',
    liked: true,
    likeCount: 1,
  }),
  unlikePost: vi.fn().mockResolvedValue({
    status: 'updated',
    postId: '10000000-0000-4000-8000-000000000001',
    liked: false,
    likeCount: 0,
  }),
};

function makePost(overrides: Partial<FeedPostRow> = {}): FeedPostRow {
  return {
    id: '10000000-0000-4000-8000-000000000001',
    type: 'PROPERTY',
    body: 'A seeded property post.',
    location: 'Lekki Phase 1, Lagos',
    community: 'Lekki Property Circle',
    listingStatus: 'FOR_RENT',
    propertyType: 'Apartment',
    priceAmount: 3500000,
    currency: 'NGN',
    bedrooms: 3,
    bathrooms: 3,
    imageUrl: '/images/property-01.webp',
    imageWidth: 1200,
    imageHeight: 900,
    imagePlaceholder: null,
    createdAt: new Date('2026-07-20T21:45:00.000Z'),
    author: {
      id: '00000000-0000-4000-8000-000000000003',
      displayName: 'Boyd From',
      username: 'boyd.from',
      avatarUrl: '/images/avatars/boyd.webp',
      roleLabel: 'Developer',
    },
    _count: { likes: 23, comments: 8 },
    likes: [{ userId: DEMO_USER_ID }],
    ...overrides,
  };
}

function createPostsRepositoryMock(rows: FeedPostRow[] = []) {
  const findPage = vi.fn().mockResolvedValue(rows);
  const repository = { findPage } as unknown as PostsRepository;
  return { repository, findPage };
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

describe('GET /api/posts', () => {
  it('returns a mapped feed page with counts and viewer-like state', async () => {
    const { repository, findPage } = createPostsRepositoryMock([makePost()]);
    const app = createApp({
      env,
      database,
      postsRepository: repository,
      likesRepository,
      commentsRepository,
      sidebarRepository,
    });

    const response = await request(app)
      .get('/api/posts?type=PROPERTY&limit=10')
      .set('x-user-id', DEMO_USER_ID);

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.items[0]).toMatchObject({
      id: '10000000-0000-4000-8000-000000000001',
      type: 'PROPERTY',
      likeCount: 23,
      commentCount: 8,
      viewerHasLiked: true,
      image: {
        url: 'http://localhost:4000/images/property-01.webp',
        width: 1200,
        height: 900,
      },
      author: {
        avatarUrl: 'http://localhost:4000/images/avatars/boyd.webp',
      },
    });
    expect(response.body.data.pageInfo).toEqual({ hasNextPage: false, nextCursor: null });
    expect(findPage).toHaveBeenCalledWith({
      query: { type: 'PROPERTY', limit: 10 },
      viewerUserId: DEMO_USER_ID,
    });
  });

  it('returns an opaque next cursor when the repository returns one extra row', async () => {
    const first = makePost();
    const second = makePost({
      id: '10000000-0000-4000-8000-000000000002',
      createdAt: new Date('2026-07-20T21:00:00.000Z'),
      likes: [],
    });
    const { repository } = createPostsRepositoryMock([first, second]);
    const app = createApp({
      env,
      database,
      postsRepository: repository,
      likesRepository,
      commentsRepository,
      sidebarRepository,
    });

    const response = await request(app).get('/api/posts?limit=1');

    expect(response.status).toBe(200);
    expect(response.body.data.items).toHaveLength(1);
    expect(response.body.data.pageInfo.hasNextPage).toBe(true);
    expect(response.body.data.pageInfo.nextCursor).toEqual(expect.any(String));
    expect(decodePostsCursor(String(response.body.data.pageInfo.nextCursor))).toEqual({
      createdAt: first.createdAt,
      id: first.id,
    });
  });

  it('uses the configured demo user when x-user-id is omitted', async () => {
    const { repository, findPage } = createPostsRepositoryMock([]);
    const app = createApp({
      env,
      database,
      postsRepository: repository,
      likesRepository,
      commentsRepository,
      sidebarRepository,
    });

    const response = await request(app).get('/api/posts?type=GENERAL');

    expect(response.status).toBe(200);
    expect(findPage).toHaveBeenCalledWith({
      query: { type: 'GENERAL', limit: 10 },
      viewerUserId: DEMO_USER_ID,
    });
  });

  it('validates query parameters and the viewer header before repository access', async () => {
    const { repository, findPage } = createPostsRepositoryMock([]);
    const app = createApp({
      env,
      database,
      postsRepository: repository,
      likesRepository,
      commentsRepository,
      sidebarRepository,
    });

    const invalidLimit = await request(app).get('/api/posts?limit=21');
    const invalidUser = await request(app).get('/api/posts').set('x-user-id', 'not-a-uuid');

    expect(invalidLimit.status).toBe(400);
    expect(invalidLimit.body.error.code).toBe('VALIDATION_ERROR');
    expect(invalidUser.status).toBe(400);
    expect(invalidUser.body.error.code).toBe('INVALID_USER_ID');
    expect(findPage).not.toHaveBeenCalled();
  });
});
