import { AppError } from '../../lib/app-error';
import type { LikePostDto, LikesRepository } from './likes.types';

export async function likePost(
  repository: LikesRepository,
  postId: string,
  userId: string,
): Promise<LikePostDto> {
  const result = await repository.likePost({ postId, userId });

  if (result.status === 'post-not-found') {
    throw new AppError(404, 'POST_NOT_FOUND', 'The requested post does not exist.');
  }

  if (result.status === 'user-not-found') {
    throw new AppError(404, 'USER_NOT_FOUND', 'The current demo user does not exist.');
  }

  return {
    postId: result.postId,
    liked: result.liked,
    likeCount: result.likeCount,
  };
}
