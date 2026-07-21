import { describe, expect, it, vi } from 'vitest';
import { createPrismaLikesRepository } from '../src/modules/likes/likes.repository';
import type {
  PrismaLikesClient,
  PrismaLikesTransaction,
} from '../src/modules/likes/likes.types';

const POST_ID = '10000000-0000-4000-8000-000000000001';
const USER_ID = '00000000-0000-4000-8000-000000000001';

function createClient(options: { postExists?: boolean; userExists?: boolean; likeCount?: number } = {}) {
  const transaction: PrismaLikesTransaction = {
    post: {
      findUnique: vi.fn().mockResolvedValue(options.postExists === false ? null : { id: POST_ID }),
    },
    user: {
      findUnique: vi.fn().mockResolvedValue(options.userExists === false ? null : { id: USER_ID }),
    },
    like: {
      upsert: vi.fn().mockResolvedValue({ postId: POST_ID }),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      count: vi.fn().mockResolvedValue(options.likeCount ?? 9),
    },
  };

  const transactionSpy = vi.fn();
  const client: PrismaLikesClient = {
    $transaction<T>(callback: (value: PrismaLikesTransaction) => Promise<T>): Promise<T> {
      transactionSpy();
      return callback(transaction);
    },
  };

  return { client, transaction };
}

describe('Prisma likes repository', () => {
  it('upserts the composite like and returns the authoritative count', async () => {
    const { client, transaction } = createClient({ likeCount: 9 });
    const repository = createPrismaLikesRepository(client);

    await expect(repository.likePost({ postId: POST_ID, userId: USER_ID })).resolves.toEqual({
      status: 'updated',
      postId: POST_ID,
      liked: true,
      likeCount: 9,
    });

    expect(transaction.like.upsert).toHaveBeenCalledWith({
      where: { postId_userId: { postId: POST_ID, userId: USER_ID } },
      create: { postId: POST_ID, userId: USER_ID },
      update: {},
      select: { postId: true },
    });
    expect(transaction.like.deleteMany).not.toHaveBeenCalled();
    expect(transaction.like.count).toHaveBeenCalledWith({ where: { postId: POST_ID } });
  });

  it('deletes the viewer like idempotently and returns the authoritative count', async () => {
    const { client, transaction } = createClient({ likeCount: 8 });
    const repository = createPrismaLikesRepository(client);

    await expect(repository.unlikePost({ postId: POST_ID, userId: USER_ID })).resolves.toEqual({
      status: 'updated',
      postId: POST_ID,
      liked: false,
      likeCount: 8,
    });

    expect(transaction.like.deleteMany).toHaveBeenCalledWith({
      where: { postId: POST_ID, userId: USER_ID },
    });
    expect(transaction.like.upsert).not.toHaveBeenCalled();
    expect(transaction.like.count).toHaveBeenCalledWith({ where: { postId: POST_ID } });
  });

  it('does not write a like when the post does not exist', async () => {
    const { client, transaction } = createClient({ postExists: false });
    const repository = createPrismaLikesRepository(client);

    await expect(repository.likePost({ postId: POST_ID, userId: USER_ID })).resolves.toEqual({
      status: 'post-not-found',
    });
    expect(transaction.like.upsert).not.toHaveBeenCalled();
    expect(transaction.like.deleteMany).not.toHaveBeenCalled();
  });
});
