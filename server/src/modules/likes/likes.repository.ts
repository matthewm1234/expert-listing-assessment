import type {
  LikePostResult,
  LikesRepository,
  PrismaLikesClient,
} from './likes.types';

export function createPrismaLikesRepository(client: PrismaLikesClient): LikesRepository {
  return {
    async likePost({ postId, userId }): Promise<LikePostResult> {
      return client.$transaction(async (transaction) => {
        const [post, user] = await Promise.all([
          transaction.post.findUnique({ where: { id: postId }, select: { id: true } }),
          transaction.user.findUnique({ where: { id: userId }, select: { id: true } }),
        ]);

        if (!post) {
          return { status: 'post-not-found' };
        }

        if (!user) {
          return { status: 'user-not-found' };
        }

        await transaction.like.upsert({
          where: { postId_userId: { postId, userId } },
          create: { postId, userId },
          update: {},
          select: { postId: true },
        });

        const likeCount = await transaction.like.count({ where: { postId } });

        return {
          status: 'liked',
          postId,
          liked: true,
          likeCount,
        };
      });
    },
  };
}
