export type PostTypeValue = 'PROPERTY' | 'GENERAL' | 'REQUEST';
export type ListingStatusValue = 'FOR_RENT' | 'FOR_SALE' | 'REQUESTED';

export type PostsQuery = {
  type?: PostTypeValue;
  cursor?: string;
  limit: number;
  location?: string;
  community?: string;
  listingStatus?: ListingStatusValue;
  propertyType?: string;
};

export type DecodedPostsCursor = {
  createdAt: Date;
  id: string;
};

export type PostsFindManyArgs = {
  where: Record<string, unknown>;
  orderBy: Array<Record<string, 'asc' | 'desc'>>;
  take: number;
  select: Record<string, unknown>;
};

export type FeedPostRow = {
  id: string;
  type: PostTypeValue;
  body: string;
  location: string | null;
  community: string | null;
  listingStatus: ListingStatusValue | null;
  propertyType: string | null;
  priceAmount: number | null;
  currency: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  imageUrl: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  imagePlaceholder: string | null;
  createdAt: Date;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
    roleLabel: string | null;
  };
  _count: {
    likes: number;
    comments: number;
  };
  likes: Array<{ userId: string }>;
};

export type PrismaPostsClient = {
  post: {
    findMany(args: PostsFindManyArgs): Promise<FeedPostRow[]>;
  };
};

export type PostsRepositoryInput = {
  query: PostsQuery;
  viewerUserId: string;
};

export type PostsRepository = {
  findPage(input: PostsRepositoryInput): Promise<FeedPostRow[]>;
};

export type FeedPostDto = {
  id: string;
  type: PostTypeValue;
  body: string;
  location: string | null;
  community: string | null;
  listingStatus: ListingStatusValue | null;
  propertyType: string | null;
  priceAmount: number | null;
  currency: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  image: {
    url: string;
    width: number | null;
    height: number | null;
    placeholder: string | null;
  } | null;
  author: {
    id: string;
    displayName: string;
    username: string;
    avatarUrl: string | null;
    roleLabel: string | null;
  };
  likeCount: number;
  commentCount: number;
  viewerHasLiked: boolean;
  createdAt: string;
};

export type PostsPage = {
  items: FeedPostDto[];
  pageInfo: {
    nextCursor: string | null;
    hasNextPage: boolean;
  };
};
