export type CommentAuthorRow = {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
};

export type CommentRow = {
  id: string;
  body: string;
  createdAt: Date;
  author: CommentAuthorRow;
};

export type ListCommentsInput = {
  postId: string;
  limit: number;
};

export type ListCommentsResult =
  | { status: 'found'; comments: CommentRow[] }
  | { status: 'post-not-found' };

export type CreateCommentInput = {
  postId: string;
  userId: string;
  body: string;
};

export type CreateCommentResult =
  | {
      status: 'created';
      comment: CommentRow;
      commentCount: number;
    }
  | { status: 'post-not-found' }
  | { status: 'user-not-found' };

export type CommentsRepository = {
  listForPost(input: ListCommentsInput): Promise<ListCommentsResult>;
  createForPost(input: CreateCommentInput): Promise<CreateCommentResult>;
};

export type PrismaCommentsTransaction = {
  post: {
    findUnique(args: {
      where: { id: string };
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  user: {
    findUnique(args: {
      where: { id: string };
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  comment: {
    create(args: {
      data: { postId: string; authorId: string; body: string };
      select: {
        id: true;
        body: true;
        createdAt: true;
        author: {
          select: {
            id: true;
            displayName: true;
            username: true;
            avatarUrl: true;
          };
        };
      };
    }): Promise<CommentRow>;
    count(args: { where: { postId: string } }): Promise<number>;
  };
};

export type PrismaCommentsClient = {
  post: {
    findUnique(args: {
      where: { id: string };
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  comment: {
    findMany(args: {
      where: { postId: string };
      orderBy: Array<{ createdAt: 'asc' } | { id: 'asc' }>;
      take: number;
      select: {
        id: true;
        body: true;
        createdAt: true;
        author: {
          select: {
            id: true;
            displayName: true;
            username: true;
            avatarUrl: true;
          };
        };
      };
    }): Promise<CommentRow[]>;
  };
  $transaction<T>(
    callback: (transaction: PrismaCommentsTransaction) => Promise<T>,
  ): Promise<T>;
};

export type CommentDto = {
  id: string;
  body: string;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
  };
  createdAt: string;
};

export type CommentsListDto = {
  items: CommentDto[];
};

export type CreateCommentDto = {
  comment: CommentDto;
  commentCount: number;
};
