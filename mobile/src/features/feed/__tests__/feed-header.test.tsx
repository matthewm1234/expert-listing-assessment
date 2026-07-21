import { fireEvent, render } from '@testing-library/react-native';
import { FeedHeader } from '../feed-header';

describe('FeedHeader', () => {
  it('renders the supplied feed chrome and opens the sidebar', async () => {
    const onOpenSidebar = jest.fn();
    const view = await render(
      <FeedHeader activeFilterCount={2} onOpenSidebar={onOpenSidebar} />,
    );

    expect(view.getByText('Expert Listing')).toBeTruthy();
    expect(view.getByText('Sign In')).toBeTruthy();
    expect(view.getAllByText('Jordan')).toHaveLength(2);

    await fireEvent.press(
      view.getByRole('button', { name: 'Open sidebar, 2 active filters' }),
    );
    expect(onOpenSidebar).toHaveBeenCalledTimes(1);

    await view.unmount();
  });
});
