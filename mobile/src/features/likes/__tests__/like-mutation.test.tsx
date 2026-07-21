import type { PropsWithChildren } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import {
  type InfiniteData,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { likePost } from '@/api/likes';
import type { FeedPost, PostsPage } from '@/api/posts';
import { updatePostLikeState, useLikePostMutation } from '../like-mutation';

jest.mock('@/api/likes', () => ({
  likePost: jest.fn(),
}));

const mockedLikePost = jest.mocked(likePost);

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

describe('optimistic like cache updates', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('increments once when an unliked post is liked optimistically', () => {
    const updated = updatePostLikeState(makeData(), post.id, { liked: true });
    const updatedPost = updated?.pages[0]?.items[0];

    expect(updatedPost).toMatchObject({ viewerHasLiked: true, likeCount: 9 });
  });

  it('uses the authoritative server count without incrementing twice', () => {
    const optimistic = updatePostLikeState(makeData(), post.id, { liked: true });
    const authoritative = updatePostLikeState(optimistic, post.id, {
      liked: true,
      likeCount: 11,
    });

    expect(authoritative?.pages[0]?.items[0]).toMatchObject({
      viewerHasLiked: true,
      likeCount: 11,
    });
  });

  it('restores the cached feed when the request fails', async () => {
    const queryKey = ['posts', { type: 'PROPERTY' }] as const;
    const original = makeData();
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: Infinity },
        mutations: { retry: false, gcTime: 0 },
      },
    });
    queryClient.setQueryData(queryKey, original);
    mockedLikePost.mockRejectedValueOnce(new Error('network unavailable'));

    function Wrapper({ children }: PropsWithChildren) {
      return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
    }

    const view = await renderHook(() => useLikePostMutation(), { wrapper: Wrapper });

    await act(async () => {
      view.result.current.mutate(post.id);
    });

    await waitFor(() => expect(view.result.current.isError).toBe(true));
    expect(queryClient.getQueryData(queryKey)).toEqual(original);

    await view.unmount();
    queryClient.clear();
  });
});
