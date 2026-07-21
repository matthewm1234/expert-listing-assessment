import { AppError } from '../../lib/app-error';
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
}): CommentDto {
  return {
    id: comment.id,
    body: comment.body,
    author: comment.author,
    createdAt: comment.createdAt.toISOString(),
  };
}

export async function listComments(
  repository: CommentsRepository,
  postId: string,
  limit: number,
): Promise<CommentsListDto> {
  const result = await repository.listForPost({ postId, limit });

  if (result.status === 'post-not-found') {
    throw new AppError(404, 'POST_NOT_FOUND', 'The requested post does not exist.');
  }

  return { items: result.comments.map(mapComment) };
}

export async function createComment(
  repository: CommentsRepository,
  postId: string,
  userId: string,
  body: string,
): Promise<CreateCommentDto> {
  const result = await repository.createForPost({ postId, userId, body });

  if (result.status === 'post-not-found') {
    throw new AppError(404, 'POST_NOT_FOUND', 'The requested post does not exist.');
  }

  if (result.status === 'user-not-found') {
    throw new AppError(404, 'USER_NOT_FOUND', 'The current demo user does not exist.');
  }

  return {
    comment: mapComment(result.comment),
    commentCount: result.commentCount,
  };
}
