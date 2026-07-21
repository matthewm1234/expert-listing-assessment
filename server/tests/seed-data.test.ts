import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildFeedSeedData, DEMO_USER_ID } from '../prisma/seed-data';

const anchor = new Date('2026-07-20T18:00:00.000Z');
const seed = buildFeedSeedData(anchor);

describe('deterministic feed seed data', () => {
  it('creates the required assessment data volume', () => {
    expect(seed.users).toHaveLength(8);
    expect(seed.posts).toHaveLength(36);
    expect(seed.comments).toHaveLength(48);
    expect(seed.likes).toHaveLength(126);
  });

  it('creates exactly twelve posts for each feed type', () => {
    const counts = seed.posts.reduce<Record<string, number>>((result, post) => {
      result[post.type] = (result[post.type] ?? 0) + 1;
      return result;
    }, {});

    expect(counts).toEqual({
      GENERAL: 12,
      PROPERTY: 12,
      REQUEST: 12,
    });
  });

  it('uses unique stable identifiers and usernames', () => {
    expect(new Set(seed.users.map((user) => user.id)).size).toBe(seed.users.length);
    expect(new Set(seed.users.map((user) => user.username)).size).toBe(seed.users.length);
    expect(new Set(seed.posts.map((post) => post.id)).size).toBe(seed.posts.length);
    expect(new Set(seed.comments.map((comment) => comment.id)).size).toBe(seed.comments.length);
    expect(seed.users.some((user) => user.id === DEMO_USER_ID)).toBe(true);
  });

  it('keeps every relationship inside the deterministic fixture', () => {
    const userIds = new Set(seed.users.map((user) => user.id));
    const postIds = new Set(seed.posts.map((post) => post.id));

    expect(seed.posts.every((post) => userIds.has(post.authorId))).toBe(true);
    expect(
      seed.comments.every(
        (comment) => postIds.has(comment.postId) && userIds.has(comment.authorId),
      ),
    ).toBe(true);
    expect(
      seed.likes.every((like) => postIds.has(like.postId) && userIds.has(like.userId)),
    ).toBe(true);
  });

  it('covers property and request filters needed by the mobile assessment', () => {
    const propertyPosts = seed.posts.filter((post) => post.type === 'PROPERTY');
    const requestPosts = seed.posts.filter((post) => post.type === 'REQUEST');

    expect(new Set(propertyPosts.map((post) => post.location)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(propertyPosts.map((post) => post.community)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(propertyPosts.map((post) => post.propertyType)).size).toBeGreaterThanOrEqual(3);
    expect(new Set(propertyPosts.map((post) => post.listingStatus))).toEqual(
      new Set(['FOR_RENT', 'FOR_SALE']),
    );
    expect(
      propertyPosts.every(
        (post) =>
          post.imageUrl !== null &&
          post.imageWidth !== null &&
          post.imageHeight !== null &&
          post.priceAmount !== null,
      ),
    ).toBe(true);
    expect(requestPosts.every((post) => post.listingStatus === 'REQUESTED')).toBe(true);
  });


  it('references committed avatar and property media assets', () => {
    const propertyPosts = seed.posts.filter((post) => post.type === 'PROPERTY');

    for (const user of seed.users) {
      expect(user.avatarUrl).not.toBeNull();
      expect(existsSync(resolve('public', user.avatarUrl!.replace(/^\//, '')))).toBe(true);
    }

    for (const post of propertyPosts) {
      expect(post.imageUrl).not.toBeNull();
      expect(existsSync(resolve('public', post.imageUrl!.replace(/^\//, '')))).toBe(true);
    }
  });

  it('returns the same content and timestamps for the same anchor', () => {
    expect(buildFeedSeedData(anchor)).toEqual(seed);
  });
});
