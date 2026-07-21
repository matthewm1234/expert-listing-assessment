import { fireEvent, render } from '@testing-library/react-native';
import type { FeedPost } from '@/api/posts';
import { FeedListView } from '../feed-screen';

const post: FeedPost = {
  id: '10000000-0000-4000-8000-000000000001',
  type: 'PROPERTY',
  body: 'Newly serviced 3-bedroom apartment with steady power.',
  location: 'Lekki Phase 1, Lagos',
  community: 'Lekki Property Circle',
  listingStatus: 'FOR_RENT',
  propertyType: 'Apartment',
  priceAmount: 3500000,
  currency: 'NGN',
  bedrooms: 3,
  bathrooms: 3,
  image: {
    url: 'http://localhost:4000/images/properties/property-modern-house.webp',
    width: 960,
    height: 720,
    placeholder: null,
  },
  author: {
    id: '00000000-0000-4000-8000-000000000003',
    displayName: 'Boyd From',
    username: 'boyd.from',
    avatarUrl: 'http://localhost:4000/images/avatars/boyd.webp',
    roleLabel: 'Developer',
  },
  likeCount: 8,
  commentCount: 2,
  viewerHasLiked: false,
  createdAt: '2026-07-20T21:00:00.000Z',
};

const defaultProps = {
  postType: 'PROPERTY' as const,
  posts: [post],
  isInitialLoading: false,
  isInitialError: false,
  isRefreshing: false,
  isFetchingNextPage: false,
  isNextPageError: false,
  hasNextPage: true,
  onRetry: jest.fn(),
  onRefresh: jest.fn(),
  onLoadMore: jest.fn(),
  onRetryLoadMore: jest.fn(),
  onToggleLike: jest.fn(),
  onOpenComments: jest.fn(),
};

describe('FeedListView', () => {
  it('renders a real API-backed post summary', async () => {
    const view = await render(<FeedListView {...defaultProps} />);

    expect(view.getByText('Boyd From')).toBeTruthy();
    expect(view.getByText(/Newly serviced 3-bedroom apartment/)).toBeTruthy();
    expect(view.getByText('Lekki Phase 1, Lagos')).toBeTruthy();
    expect(view.getByText('For Rent')).toBeTruthy();
    expect(view.getByLabelText('Boyd From profile photo')).toBeTruthy();
    expect(view.getByLabelText('Property image posted by Boyd From')).toBeTruthy();

    await view.unmount();
  });



  it('requests a like-state toggle for a post', async () => {
    const onToggleLike = jest.fn();
    const view = await render(
      <FeedListView {...defaultProps} onToggleLike={onToggleLike} />,
    );

    await fireEvent.press(view.getByRole('button', { name: /like boyd from's post/i }));
    expect(onToggleLike).toHaveBeenCalledWith(post);

    await view.unmount();
  });

  it('opens the comments flow for a post', async () => {
    const onOpenComments = jest.fn();
    const view = await render(
      <FeedListView {...defaultProps} onOpenComments={onOpenComments} />,
    );

    await fireEvent.press(
      view.getByRole('button', { name: /view 2 comments on boyd from's post/i }),
    );
    expect(onOpenComments).toHaveBeenCalledWith(post.id);

    await view.unmount();
  });

  it('requests the next cursor page when the list reaches its threshold', async () => {
    const onLoadMore = jest.fn();
    const view = await render(<FeedListView {...defaultProps} onLoadMore={onLoadMore} />);

    await fireEvent(view.getByTestId('posts-feed-list'), 'onEndReached');
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    await view.unmount();
  });

  it('offers to clear filters when a filtered feed is empty', async () => {
    const onClearFilters = jest.fn();
    const view = await render(
      <FeedListView
        {...defaultProps}
        posts={[]}
        hasActiveFilters
        onClearFilters={onClearFilters}
      />,
    );

    expect(view.getByText('No property posts match these filters')).toBeTruthy();
    await fireEvent.press(
      view.getByRole('button', { name: 'Clear active feed filters' }),
    );
    expect(onClearFilters).toHaveBeenCalledTimes(1);

    await view.unmount();
  });

  it('shows an initial error and retries', async () => {
    const onRetry = jest.fn();
    const view = await render(
      <FeedListView
        {...defaultProps}
        posts={[]}
        isInitialError
        initialErrorMessage="The demo API is unavailable."
        onRetry={onRetry}
      />,
    );

    expect(view.getByText('Unable to load the feed')).toBeTruthy();
    expect(view.getByText('The demo API is unavailable.')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: /retry loading property posts/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await view.unmount();
  });
});
