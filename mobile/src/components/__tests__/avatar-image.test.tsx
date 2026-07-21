import { render } from '@testing-library/react-native';
import { AvatarImage } from '../avatar-image';

describe('AvatarImage', () => {
  it('renders a cached remote profile image when a URL is available', async () => {
    const view = await render(
      <AvatarImage
        name="Boyd From"
        size={40}
        uri="http://localhost:4000/images/avatars/boyd.webp"
      />,
    );

    expect(view.getByLabelText('Boyd From profile photo')).toBeTruthy();
    await view.unmount();
  });

  it('renders an initial fallback when a profile URL is unavailable', async () => {
    const view = await render(<AvatarImage name="Boyd From" size={40} uri={null} />);

    expect(view.getByLabelText('Boyd From profile fallback')).toBeTruthy();
    expect(view.getByText('B')).toBeTruthy();
    await view.unmount();
  });
});
