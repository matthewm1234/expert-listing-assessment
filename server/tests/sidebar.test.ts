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

const commentsRepository: CommentsRepository = {
  listForPost: vi.fn().mockResolvedValue({ status: 'found', comments: [] }),
  createForPost: vi.fn().mockResolvedValue({ status: 'post-not-found' }),
};

function createSidebarRepositoryMock(): SidebarRepository {
  return {
    getSnapshot: vi.fn().mockResolvedValue({
      trendingLocations: [
        { name: 'Lekki Phase 1, Lagos', postCount: 12 },
        { name: 'Ikoyi, Lagos', postCount: 8 },
      ],
      topCommunities: [
        { name: 'Lekki Property Circle', postCount: 9 },
      ],
      hotRequestCandidates: [
        {
          id: '10000000-0000-4000-8000-000000000025',
          body: 'Looking for a clean 2-bedroom apartment in Lekki Phase 1 with steady power and parking. Move-in is within four weeks, and a verified title is important.',
          location: 'Lekki Phase 1, Lagos',
          community: 'Island Professionals',
          createdAt: new Date('2026-07-20T21:00:00.000Z'),
          _count: { likes: 7, comments: 4 },
        },
        {
          id: '10000000-0000-4000-8000-000000000026',
          body: 'Need a furnished studio in Victoria Island.',
          location: 'Victoria Island, Lagos',
          community: 'Lagos Renters Hub',
          createdAt: new Date('2026-07-20T22:00:00.000Z'),
          _count: { likes: 2, comments: 1 },
        },
      ],
      filterRows: [
        {
          location: 'Lekki Phase 1, Lagos',
          community: 'Lekki Property Circle',
          listingStatus: 'FOR_RENT',
          propertyType: 'Apartment',
        },
        {
          location: 'Ikoyi, Lagos',
          community: 'Island Professionals',
          listingStatus: 'FOR_SALE',
          propertyType: 'Duplex',
        },
        {
          location: 'Lekki Phase 1, Lagos',
          community: 'Island Professionals',
          listingStatus: 'REQUESTED',
          propertyType: 'Apartment',
        },
      ],
    }),
  };
}

describe('GET /api/sidebar', () => {
  it('returns ranked discovery sections and sorted filter options', async () => {
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository,
      sidebarRepository: createSidebarRepositoryMock(),
    });

    const response = await request(app).get('/api/sidebar');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      trendingLocations: [
        { name: 'Lekki Phase 1, Lagos', postCount: 12 },
        { name: 'Ikoyi, Lagos', postCount: 8 },
      ],
      hotRequests: [
        {
          postId: '10000000-0000-4000-8000-000000000025',
          summary:
            'Looking for a clean 2-bedroom apartment in Lekki Phase 1 with steady power and parking. Move-in is within four weeks,…',
          location: 'Lekki Phase 1, Lagos',
          community: 'Island Professionals',
          engagementCount: 11,
        },
        {
          postId: '10000000-0000-4000-8000-000000000026',
          summary: 'Need a furnished studio in Victoria Island.',
          location: 'Victoria Island, Lagos',
          community: 'Lagos Renters Hub',
          engagementCount: 3,
        },
      ],
      topCommunities: [
        { name: 'Lekki Property Circle', postCount: 9 },
      ],
      filterOptions: {
        locations: ['Ikoyi, Lagos', 'Lekki Phase 1, Lagos'],
        communities: ['Island Professionals', 'Lekki Property Circle'],
        listingStatuses: ['FOR_RENT', 'FOR_SALE', 'REQUESTED'],
        propertyTypes: ['Apartment', 'Duplex'],
      },
    });
    expect(response.body.meta.requestId).toEqual(expect.any(String));
  });

  it('returns empty discovery sections when no sidebar data exists', async () => {
    const sidebarRepository: SidebarRepository = {
      getSnapshot: vi.fn().mockResolvedValue({
        trendingLocations: [],
        topCommunities: [],
        hotRequestCandidates: [],
        filterRows: [],
      }),
    };
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository,
      sidebarRepository,
    });

    const response = await request(app).get('/api/sidebar');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      trendingLocations: [],
      hotRequests: [],
      topCommunities: [],
      filterOptions: {
        locations: [],
        communities: [],
        listingStatuses: [],
        propertyTypes: [],
      },
    });
  });

  it('does not require a viewer user header', async () => {
    const repository = createSidebarRepositoryMock();
    const app = createApp({
      env,
      database,
      postsRepository,
      likesRepository,
      commentsRepository,
      sidebarRepository: repository,
    });

    await request(app).get('/api/sidebar').expect(200);

    expect(repository.getSnapshot).toHaveBeenCalledOnce();
  });
});
