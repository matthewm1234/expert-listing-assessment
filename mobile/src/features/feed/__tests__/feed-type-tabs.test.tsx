import { fireEvent, render } from '@testing-library/react-native';
import { FeedTypeTabs, feedTypeLabel } from '../feed-type-tabs';

describe('FeedTypeTabs', () => {
  it('marks the active type and selects another feed', async () => {
    const onSelectType = jest.fn();
    const view = await render(
      <FeedTypeTabs activeType="PROPERTY" onSelectType={onSelectType} />,
    );

    expect(
      view.getByRole('tab', { name: 'Show Property posts' }).props.accessibilityState,
    ).toEqual({ selected: true });
    expect(
      view.getByRole('tab', { name: 'Show General posts' }).props.accessibilityState,
    ).toEqual({ selected: false });

    await fireEvent.press(view.getByRole('tab', { name: 'Show Request posts' }));
    expect(onSelectType).toHaveBeenCalledWith('REQUEST');

    await view.unmount();
  });

  it('provides user-facing labels for every API post type', () => {
    expect(feedTypeLabel('PROPERTY')).toBe('Property');
    expect(feedTypeLabel('GENERAL')).toBe('General');
    expect(feedTypeLabel('REQUEST')).toBe('Request');
  });
});
