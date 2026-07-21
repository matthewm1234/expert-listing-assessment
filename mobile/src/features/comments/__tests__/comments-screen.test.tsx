import { fireEvent, render } from '@testing-library/react-native';
import type { PostComment } from '@/api/comments';
import { CommentsView } from '../comments-screen';

const comment: PostComment = {
  id: '30000000-0000-4000-8000-000000000001',
  body: 'Is inspection still available?',
  author: {
    id: '00000000-0000-4000-8000-000000000001',
    displayName: 'Matthew Monday',
    username: 'matthew.monday',
    avatarUrl: 'http://localhost:4000/images/avatars/matthew.webp',
  },
  createdAt: '2026-07-20T22:10:00.000Z',
};

const defaultProps = {
  comments: [comment],
  draft: '',
  isLoading: false,
  isError: false,
  isSubmitting: false,
  isSubmitError: false,
  onDraftChange: jest.fn(),
  onRetry: jest.fn(),
  onSubmit: jest.fn(),
  onDismissSubmitError: jest.fn(),
  onClose: jest.fn(),
};

describe('CommentsView', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders existing comments and closes', async () => {
    const onClose = jest.fn();
    const view = await render(<CommentsView {...defaultProps} onClose={onClose} />);

    expect(view.getByText('Matthew Monday')).toBeTruthy();
    expect(view.getByText('Is inspection still available?')).toBeTruthy();
    expect(view.getByLabelText('Matthew Monday profile photo')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Close comments' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await view.unmount();
  });

  it('keeps submit disabled for a blank draft', async () => {
    const view = await render(<CommentsView {...defaultProps} draft="   " />);
    expect(view.getByRole('button', { name: 'Post comment' })).toBeDisabled();
    await view.unmount();
  });

  it('submits a non-empty draft', async () => {
    const onSubmit = jest.fn();
    const view = await render(
      <CommentsView {...defaultProps} draft="A useful comment" onSubmit={onSubmit} />,
    );

    await fireEvent.press(view.getByRole('button', { name: 'Post comment' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    await view.unmount();
  });

  it('shows a recoverable list error', async () => {
    const onRetry = jest.fn();
    const view = await render(
      <CommentsView
        {...defaultProps}
        comments={[]}
        isError
        errorMessage="The API is unavailable."
        onRetry={onRetry}
      />,
    );

    expect(view.getByText('Unable to load comments')).toBeTruthy();
    await fireEvent.press(view.getByRole('button', { name: 'Retry loading comments' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    await view.unmount();
  });
});
