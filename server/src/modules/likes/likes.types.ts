export type PostLikeResult =
  | {
      status: 'updated';
      postId: string;
      liked: boolean;
      likeCount: number;
    }
  | { status: 'post-not-found' }
  | { status: 'user-not-found' };

export type PostLikeInput = {
  postId: string;
  userId: string;
};

export type LikesRepository = {
  likePost(input: PostLikeInput): Promise<PostLikeResult>;
  unlikePost(input: PostLikeInput): Promise<PostLikeResult>;
};

export type PrismaLikesTransaction = {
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
  like: {
    upsert(args: {
      where: { postId_userId: { postId: string; userId: string } };
      create: { postId: string; userId: string };
      update: Record<string, never>;
      select: { postId: true };
    }): Promise<{ postId: string }>;
    deleteMany(args: {
      where: { postId: string; userId: string };
    }): Promise<{ count: number }>;
    count(args: { where: { postId: string } }): Promise<number>;
  };
};

export type PrismaLikesClient = {
  $transaction<T>(callback: (transaction: PrismaLikesTransaction) => Promise<T>): Promise<T>;
};

export type PostLikeDto = {
  postId: string;
  liked: boolean;
  likeCount: number;
};
