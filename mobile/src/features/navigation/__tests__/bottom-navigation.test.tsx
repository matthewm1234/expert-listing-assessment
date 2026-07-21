import { render } from '@testing-library/react-native';
import { BottomNavigation } from '../bottom-navigation';

describe('BottomNavigation', () => {
  it('marks Feed as active and exposes the supplied navigation chrome', async () => {
    const view = await render(<BottomNavigation />);

    expect(view.getByRole('tab', { name: 'Feed' }).props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    expect(view.getByRole('tab', { name: 'Search' }).props.accessibilityState).toEqual({
      selected: false,
      disabled: true,
    });
    expect(view.getByRole('button', { name: 'Create listing' })).toBeTruthy();

    await view.unmount();
  });
});
