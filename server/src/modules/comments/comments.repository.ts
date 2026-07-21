import type {
  CommentsRepository,
  PrismaCommentsClient,
} from './comments.types';

const commentSelect = {
  id: true,
  body: true,
  createdAt: true,
  author: {
    select: {
      id: true,
      displayName: true,
      username: true,
      avatarUrl: true,
    },
  },
} as const;

export function createPrismaCommentsRepository(
  client: PrismaCommentsClient,
): CommentsRepository {
  return {
    async listForPost({ postId, limit }) {
      const post = await client.post.findUnique({
        where: { id: postId },
        select: { id: true },
      });

      if (!post) {
        return { status: 'post-not-found' };
      }

      const comments = await client.comment.findMany({
        where: { postId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        take: limit,
        select: commentSelect,
      });

      return { status: 'found', comments };
    },

    async createForPost({ postId, userId, body }) {
      return client.$transaction(async (transaction) => {
        const [post, user] = await Promise.all([
          transaction.post.findUnique({
            where: { id: postId },
            select: { id: true },
          }),
          transaction.user.findUnique({
            where: { id: userId },
            select: { id: true },
          }),
        ]);

        if (!post) {
          return { status: 'post-not-found' };
        }

        if (!user) {
          return { status: 'user-not-found' };
        }

        const comment = await transaction.comment.create({
          data: { postId, authorId: userId, body },
          select: commentSelect,
        });
        const commentCount = await transaction.comment.count({ where: { postId } });

        return {
          status: 'created',
          comment,
          commentCount,
        };
      });
    },
  };
}
