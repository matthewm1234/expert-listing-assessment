import { describe, expect, it, vi } from 'vitest';
import { createPrismaCommentsRepository } from '../src/modules/comments/comments.repository';
import type {
  CommentRow,
  PrismaCommentsClient,
  PrismaCommentsTransaction,
} from '../src/modules/comments/comments.types';

const POST_ID = '10000000-0000-4000-8000-000000000001';
const USER_ID = '00000000-0000-4000-8000-000000000001';

const comment: CommentRow = {
  id: '20000000-0000-4000-8000-000000000001',
  body: 'Is inspection still available?',
  createdAt: new Date('2026-07-20T22:30:00.000Z'),
  author: {
    id: USER_ID,
    displayName: 'Matthew Monday',
    username: 'matthew.monday',
    avatarUrl: null,
  },
};

function createClient(options: {
  postExists?: boolean;
  userExists?: boolean;
  comments?: CommentRow[];
  commentCount?: number;
} = {}) {
  const postFindUnique = vi
    .fn()
    .mockResolvedValue(options.postExists === false ? null : { id: POST_ID });
  const commentFindMany = vi.fn().mockResolvedValue(options.comments ?? [comment]);

  const transaction: PrismaCommentsTransaction = {
    post: {
      findUnique: vi
        .fn()
        .mockResolvedValue(options.postExists === false ? null : { id: POST_ID }),
    },
    user: {
      findUnique: vi
        .fn()
        .mockResolvedValue(options.userExists === false ? null : { id: USER_ID }),
    },
    comment: {
      create: vi.fn().mockResolvedValue(comment),
      count: vi.fn().mockResolvedValue(options.commentCount ?? 9),
    },
  };

  const client: PrismaCommentsClient = {
    post: { findUnique: postFindUnique },
    comment: { findMany: commentFindMany },
    $transaction<T>(callback: (value: PrismaCommentsTransaction) => Promise<T>): Promise<T> {
      return callback(transaction);
    },
  };

  return { client, postFindUnique, commentFindMany, transaction };
}

describe('Prisma comments repository', () => {
  it('lists comments in stable chronological order after verifying the post', async () => {
    const { client, commentFindMany } = createClient();
    const repository = createPrismaCommentsRepository(client);

    await expect(repository.listForPost({ postId: POST_ID, limit: 50 })).resolves.toEqual({
      status: 'found',
      comments: [comment],
    });

    expect(commentFindMany).toHaveBeenCalledWith({
      where: { postId: POST_ID },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 50,
      select: expect.any(Object),
    });
  });

  it('returns post-not-found without querying comments', async () => {
    const { client, commentFindMany } = createClient({ postExists: false });
    const repository = createPrismaCommentsRepository(client);

    await expect(repository.listForPost({ postId: POST_ID, limit: 50 })).resolves.toEqual({
      status: 'post-not-found',
    });
    expect(commentFindMany).not.toHaveBeenCalled();
  });

  it('creates the comment and returns the authoritative count in one transaction', async () => {
    const { client, transaction } = createClient({ commentCount: 9 });
    const repository = createPrismaCommentsRepository(client);

    await expect(
      repository.createForPost({
        postId: POST_ID,
        userId: USER_ID,
        body: 'Is inspection still available?',
      }),
    ).resolves.toEqual({
      status: 'created',
      comment,
      commentCount: 9,
    });

    expect(transaction.comment.create).toHaveBeenCalledWith({
      data: {
        postId: POST_ID,
        authorId: USER_ID,
        body: 'Is inspection still available?',
      },
      select: expect.any(Object),
    });
    expect(transaction.comment.count).toHaveBeenCalledWith({ where: { postId: POST_ID } });
  });

  it('does not create a comment when the demo user is missing', async () => {
    const { client, transaction } = createClient({ userExists: false });
    const repository = createPrismaCommentsRepository(client);

    await expect(
      repository.createForPost({ postId: POST_ID, userId: USER_ID, body: 'Hello' }),
    ).resolves.toEqual({ status: 'user-not-found' });
    expect(transaction.comment.create).not.toHaveBeenCalled();
  });
});
