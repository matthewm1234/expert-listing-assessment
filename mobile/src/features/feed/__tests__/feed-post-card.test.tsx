import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import type { FeedPost } from '@/api/posts';
import { FeedPostCard, formatRelativePostTime } from '../feed-post-card';

const propertyPost: FeedPost = {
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
  post: propertyPost,
  isLikePending: false,
  onToggleLike: jest.fn(),
  onOpenComments: jest.fn(),
};

describe('FeedPostCard', () => {
  it('renders the Figma-aligned property card hierarchy', async () => {
    const view = await render(<FeedPostCard {...defaultProps} />);

    expect(view.getByText('Boyd From')).toBeTruthy();
    expect(view.getByText('Developer')).toBeTruthy();
    expect(view.getByText('Property', { exact: false })).toBeTruthy();
    expect(view.getByText('Lekki Phase 1, Lagos')).toBeTruthy();
    expect(view.getByTestId(`location-pin-icon-${propertyPost.id}`)).toBeTruthy();
    expect(view.getByText('For Rent')).toBeTruthy();
    expect(view.getByTestId(`listing-key-icon-${propertyPost.id}`)).toBeTruthy();

    const locationStatusStyle = StyleSheet.flatten(
      view.getByTestId(`location-status-row-${propertyPost.id}`).props.style,
    );
    const locationStyle = StyleSheet.flatten(
      view.getByTestId(`location-row-${propertyPost.id}`).props.style,
    );

    expect(locationStatusStyle).toEqual(
      expect.objectContaining({ flexDirection: 'row', flexWrap: 'wrap' }),
    );
    expect(locationStyle).toEqual(
      expect.objectContaining({ flexShrink: 1, maxWidth: '100%' }),
    );
    expect(locationStyle.flex).toBeUndefined();

    expect(view.getByText('Apartment')).toBeTruthy();
    expect(view.getByText('3 bed')).toBeTruthy();
    expect(view.getByText('3 bath')).toBeTruthy();
    expect(view.getByLabelText('Property image posted by Boyd From')).toBeTruthy();
    expect(view.getByTestId(`heart-icon-${propertyPost.id}`)).toBeTruthy();
    expect(view.getByTestId(`chat-icon-${propertyPost.id}`)).toBeTruthy();
    expect(view.getByTestId(`send-icon-${propertyPost.id}`)).toBeTruthy();
    expect(view.getByTestId(`bookmark-icon-${propertyPost.id}`)).toBeTruthy();

    await view.unmount();
  });

  it('keeps like and comment actions interactive', async () => {
    const onToggleLike = jest.fn();
    const onOpenComments = jest.fn();
    const view = await render(
      <FeedPostCard
        {...defaultProps}
        onToggleLike={onToggleLike}
        onOpenComments={onOpenComments}
      />,
    );

    await fireEvent.press(view.getByRole('button', { name: /like boyd from's post/i }));
    await fireEvent.press(
      view.getByRole('button', { name: /view 2 comments on boyd from's post/i }),
    );

    expect(onToggleLike).toHaveBeenCalledWith(propertyPost);
    expect(onOpenComments).toHaveBeenCalledWith(propertyPost.id);

    await view.unmount();
  });

  it('allows a liked post to be unliked', async () => {
    const likedPost = { ...propertyPost, viewerHasLiked: true, likeCount: 9 };
    const onToggleLike = jest.fn();
    const view = await render(
      <FeedPostCard
        {...defaultProps}
        post={likedPost}
        onToggleLike={onToggleLike}
      />,
    );

    const unlikeButton = view.getByRole('button', {
      name: /unlike boyd from's post/i,
    });

    expect(unlikeButton.props.accessibilityState).toMatchObject({
      selected: true,
      disabled: false,
    });
    await fireEvent.press(unlikeButton);
    expect(onToggleLike).toHaveBeenCalledWith(likedPost);

    await view.unmount();
  });

  it('uses a compact text-only treatment for General posts', async () => {
    const generalPost: FeedPost = {
      ...propertyPost,
      id: '20000000-0000-4000-8000-000000000001',
      type: 'GENERAL',
      listingStatus: null,
      propertyType: null,
      priceAmount: null,
      currency: null,
      bedrooms: null,
      bathrooms: null,
      image: null,
      community: 'Lagos Property Community',
    };
    const view = await render(<FeedPostCard {...defaultProps} post={generalPost} />);

    expect(view.getByText('General', { exact: false })).toBeTruthy();
    expect(view.getByText('Lagos Property Community')).toBeTruthy();
    expect(view.queryByText('For Rent')).toBeNull();
    expect(view.queryByLabelText(/property image posted/i)).toBeNull();

    await view.unmount();
  });

  it('shows the Figma tag icon for properties listed for sale', async () => {
    const salePost: FeedPost = {
      ...propertyPost,
      id: '10000000-0000-4000-8000-000000000002',
      listingStatus: 'FOR_SALE',
    };
    const view = await render(<FeedPostCard {...defaultProps} post={salePost} />);

    expect(view.getByText('For Sale')).toBeTruthy();
    expect(view.getByTestId(`listing-tag-icon-${salePost.id}`)).toBeTruthy();
    expect(view.queryByTestId(`listing-key-icon-${salePost.id}`)).toBeNull();

    await view.unmount();
  });

  it('labels Request posts and their budget clearly', async () => {
    const requestPost: FeedPost = {
      ...propertyPost,
      id: '30000000-0000-4000-8000-000000000001',
      type: 'REQUEST',
      listingStatus: 'REQUESTED',
      image: null,
    };
    const view = await render(<FeedPostCard {...defaultProps} post={requestPost} />);

    expect(view.getAllByText('Request').length).toBeGreaterThanOrEqual(1);
    expect(view.getByText(/Budget/)).toBeTruthy();

    await view.unmount();
  });
});

describe('formatRelativePostTime', () => {
  const now = Date.parse('2026-07-20T22:00:00.000Z');

  it.each([
    ['2026-07-20T21:59:30.000Z', 'Just now'],
    ['2026-07-20T21:45:00.000Z', '15m'],
    ['2026-07-20T20:00:00.000Z', '2h'],
    ['2026-07-18T22:00:00.000Z', '2d'],
  ])('formats %s as %s', (createdAt, expected) => {
    expect(formatRelativePostTime(createdAt, now)).toBe(expected);
  });
});
