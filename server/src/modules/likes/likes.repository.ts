import type {
  LikesRepository,
  PostLikeInput,
  PostLikeResult,
  PrismaLikesClient,
} from './likes.types';

export function createPrismaLikesRepository(client: PrismaLikesClient): LikesRepository {
  async function setLikeState(
    { postId, userId }: PostLikeInput,
    liked: boolean,
  ): Promise<PostLikeResult> {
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

      if (liked) {
        await transaction.like.upsert({
          where: { postId_userId: { postId, userId } },
          create: { postId, userId },
          update: {},
          select: { postId: true },
        });
      } else {
        await transaction.like.deleteMany({ where: { postId, userId } });
      }

      const likeCount = await transaction.like.count({ where: { postId } });

      return {
        status: 'updated',
        postId,
        liked,
        likeCount,
      };
    });
  }

  return {
    likePost(input) {
      return setLikeState(input, true);
    },
    unlikePost(input) {
      return setLikeState(input, false);
    },
  };
}
