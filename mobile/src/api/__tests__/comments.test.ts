import {
  buildCommentsPath,
  parseCommentsEnvelope,
  parseCreateCommentEnvelope,
} from '../comments';

const comment = {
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

describe('comments API contracts', () => {
  it('builds the required comments path', () => {
    expect(buildCommentsPath('10000000-0000-4000-8000-000000000001')).toBe(
      '/posts/10000000-0000-4000-8000-000000000001/comments?limit=50',
    );
  });

  it('parses the comments list envelope', () => {
    expect(
      parseCommentsEnvelope({
        data: { items: [comment] },
        meta: { requestId: 'request-1' },
      }),
    ).toEqual([comment]);
  });

  it('parses the created comment and authoritative count', () => {
    expect(
      parseCreateCommentEnvelope({
        data: { comment, commentCount: 3 },
        meta: { requestId: 'request-2' },
      }),
    ).toEqual({ comment, commentCount: 3 });
  });
});
