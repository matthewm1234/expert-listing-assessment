import { fireEvent, render } from '@testing-library/react-native';
import type { SidebarData } from '@/api/sidebar';
import { SidebarDrawerView } from '../sidebar-drawer';

const data: SidebarData = {
  trendingLocations: [{ name: 'Lekki Phase 1, Lagos', postCount: 12 }],
  hotRequests: [
    {
      postId: '10000000-0000-4000-8000-000000000025',
      summary: 'Looking for a two-bedroom apartment in Yaba.',
      location: 'Yaba, Lagos',
      community: 'Lagos Renters Hub',
      engagementCount: 9,
    },
  ],
  topCommunities: [{ name: 'Lagos Renters Hub', postCount: 8 }],
  filterOptions: {
    locations: ['Lekki Phase 1, Lagos', 'Yaba, Lagos'],
    communities: ['Lagos Renters Hub'],
    listingStatuses: ['FOR_RENT', 'FOR_SALE', 'REQUESTED'],
    propertyTypes: ['Apartment', 'Duplex'],
  },
};

const defaultProps = {
  visible: true,
  activeType: 'PROPERTY' as const,
  appliedFilters: {},
  data,
  isLoading: false,
  isError: false,
  onClose: jest.fn(),
  onRetry: jest.fn(),
  onApply: jest.fn(),
  onClear: jest.fn(),
  onSelectHotRequest: jest.fn(),
};

describe('SidebarDrawerView', () => {
  it('keeps draft selections separate until Apply is pressed', async () => {
    const onApply = jest.fn();
    const view = await render(<SidebarDrawerView {...defaultProps} onApply={onApply} />);

    await fireEvent.press(
      view.getByRole('button', { name: 'Select location Yaba, Lagos' }),
    );
    await fireEvent.press(
      view.getByRole('button', { name: 'Select listing status For Rent' }),
    );

    expect(onApply).not.toHaveBeenCalled();

    await fireEvent.press(view.getByRole('button', { name: 'Apply 2 filters' }));
    expect(onApply).toHaveBeenCalledWith({
      location: 'Yaba, Lagos',
      listingStatus: 'FOR_RENT',
    });

    await view.unmount();
  });

  it('clears filters and opens a hot request', async () => {
    const onClear = jest.fn();
    const onSelectHotRequest = jest.fn();
    const view = await render(
      <SidebarDrawerView
        {...defaultProps}
        onClear={onClear}
        onSelectHotRequest={onSelectHotRequest}
      />,
    );

    await fireEvent.press(view.getByRole('button', { name: 'Clear all filters' }));
    expect(onClear).toHaveBeenCalledTimes(1);

    await fireEvent.press(
      view.getByRole('button', {
        name: 'Open hot request: Looking for a two-bedroom apartment in Yaba.',
      }),
    );
    expect(onSelectHotRequest).toHaveBeenCalledWith(data.hotRequests[0]);

    await view.unmount();
  });
});
