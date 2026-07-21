import { render } from '@testing-library/react-native';
import { PostMedia } from '../post-media';

describe('PostMedia', () => {
  it('renders a cached API image inside a stable aspect-ratio container', async () => {
    const view = await render(
      <PostMedia
        authorName="Boyd From"
        image={{
          url: 'http://localhost:4000/images/properties/property-modern-house.webp',
          width: 960,
          height: 720,
          placeholder: null,
        }}
      />,
    );

    expect(view.getByLabelText('Property image posted by Boyd From')).toBeTruthy();
    expect(view.getByTestId('post-media-container')).toBeTruthy();
    await view.unmount();
  });
});
