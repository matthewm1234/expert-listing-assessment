import type { PropsWithChildren } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import {
  type InfiniteData,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { createPostComment } from '@/api/comments';
import type { FeedPost, PostsPage } from '@/api/posts';
import {
  commentsQueryKey,
  updatePostCommentCount,
  useCreatePostCommentMutation,
} from '../comments-query';

jest.mock('@/api/comments', () => ({
  createPostComment: jest.fn(),
  fetchPostComments: jest.fn(),
}));

const mockedCreatePostComment = jest.mocked(createPostComment);

const post: FeedPost = {
  id: '10000000-0000-4000-8000-000000000001',
  type: 'PROPERTY',
  body: 'A property post.',
  location: 'Lekki Phase 1, Lagos',
  community: null,
  listingStatus: 'FOR_RENT',
  propertyType: 'Apartment',
  priceAmount: 3500000,
  currency: 'NGN',
  bedrooms: 3,
  bathrooms: 3,
  image: null,
  author: {
    id: '00000000-0000-4000-8000-000000000003',
    displayName: 'Boyd From',
    username: 'boyd.from',
    avatarUrl: null,
    roleLabel: 'Developer',
  },
  likeCount: 8,
  commentCount: 2,
  viewerHasLiked: false,
  createdAt: '2026-07-20T21:00:00.000Z',
};

function makeData(): InfiniteData<PostsPage> {
  return {
    pages: [
      {
        items: [post],
        pageInfo: { nextCursor: null, hasNextPage: false },
      },
    ],
    pageParams: [null],
  };
}

const createdComment = {
  id: '30000000-0000-4000-8000-000000000001',
  body: 'Is inspection still available?',
  author: {
    id: '00000000-0000-4000-8000-000000000001',
    displayName: 'Matthew Monday',
    username: 'matthew.monday',
    avatarUrl: null,
  },
  createdAt: '2026-07-20T22:10:00.000Z',
};

describe('comment cache updates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('updates the authoritative comment count in a cached feed', () => {
    const updated = updatePostCommentCount(makeData(), post.id, 7);
    expect(updated?.pages[0]?.items[0]?.commentCount).toBe(7);
  });

  it('appends the returned comment and updates every posts cache', async () => {
    const postsKey = ['posts', { type: 'PROPERTY' }] as const;
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: 0 },
      },
    });
    queryClient.setQueryData(postsKey, makeData());
    queryClient.setQueryData(commentsQueryKey(post.id), []);
    mockedCreatePostComment.mockResolvedValueOnce({
      comment: createdComment,
      commentCount: 3,
    });

    function Wrapper({ children }: PropsWithChildren) {
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    }

    const view = await renderHook(() => useCreatePostCommentMutation(post.id), {
      wrapper: Wrapper,
    });

    await act(async () => {
      view.result.current.mutate('Is inspection still available?');
    });

    await waitFor(() => expect(view.result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(commentsQueryKey(post.id))).toEqual([createdComment]);
    expect(
      queryClient.getQueryData<InfiniteData<PostsPage>>(postsKey)?.pages[0]?.items[0]
        ?.commentCount,
    ).toBe(3);

    await view.unmount();
    queryClient.clear();
  });
});
