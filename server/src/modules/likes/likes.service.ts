import { AppError } from '../../lib/app-error';
import type { LikesRepository, PostLikeDto, PostLikeResult } from './likes.types';

function mapPostLikeResult(result: PostLikeResult): PostLikeDto {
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

export async function likePost(
  repository: LikesRepository,
  postId: string,
  userId: string,
): Promise<PostLikeDto> {
  return mapPostLikeResult(await repository.likePost({ postId, userId }));
}

export async function unlikePost(
  repository: LikesRepository,
  postId: string,
  userId: string,
): Promise<PostLikeDto> {
  return mapPostLikeResult(await repository.unlikePost({ postId, userId }));
}
