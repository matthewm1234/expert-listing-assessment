import { AppError } from '../../lib/app-error';
import { buildPublicAssetUrl } from '../../lib/public-assets';
import type {
  CommentDto,
  CommentsListDto,
  CommentsRepository,
  CreateCommentDto,
} from './comments.types';

function mapComment(comment: {
  id: string;
  body: string;
  createdAt: Date;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
}, publicBaseUrl: string): CommentDto {
  return {
    id: comment.id,
    body: comment.body,
    author: {
      ...comment.author,
      avatarUrl: buildPublicAssetUrl(comment.author.avatarUrl, publicBaseUrl),
    },
    createdAt: comment.createdAt.toISOString(),
  };
}

export async function listComments(
  repository: CommentsRepository,
  postId: string,
  limit: number,
  publicBaseUrl: string,
): Promise<CommentsListDto> {
  const result = await repository.listForPost({ postId, limit });

  if (result.status === 'post-not-found') {
    throw new AppError(404, 'POST_NOT_FOUND', 'The requested post does not exist.');
  }

  return {
    items: result.comments.map((comment) => mapComment(comment, publicBaseUrl)),
  };
}

export async function createComment(
  repository: CommentsRepository,
  postId: string,
  userId: string,
  body: string,
  publicBaseUrl: string,
): Promise<CreateCommentDto> {
  const result = await repository.createForPost({ postId, userId, body });

  if (result.status === 'post-not-found') {
    throw new AppError(404, 'POST_NOT_FOUND', 'The requested post does not exist.');
  }

  if (result.status === 'user-not-found') {
    throw new AppError(404, 'USER_NOT_FOUND', 'The current demo user does not exist.');
  }

  return {
    comment: mapComment(result.comment, publicBaseUrl),
    commentCount: result.commentCount,
  };
}
