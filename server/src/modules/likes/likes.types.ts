export type LikePostResult =
  | {
      status: 'liked';
      postId: string;
      liked: true;
      likeCount: number;
    }
  | { status: 'post-not-found' }
  | { status: 'user-not-found' };

export type LikePostInput = {
  postId: string;
  userId: string;
};

export type LikesRepository = {
  likePost(input: LikePostInput): Promise<LikePostResult>;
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
    count(args: { where: { postId: string } }): Promise<number>;
  };
};

export type PrismaLikesClient = {
  $transaction<T>(callback: (transaction: PrismaLikesTransaction) => Promise<T>): Promise<T>;
};

export type LikePostDto = {
  postId: string;
  liked: true;
  likeCount: number;
};
