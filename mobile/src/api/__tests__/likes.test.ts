import { parseLikePostEnvelope } from '../likes';

describe('like API contract', () => {
  it('parses the authoritative liked state and count', () => {
    expect(
      parseLikePostEnvelope({
        data: {
          postId: '10000000-0000-4000-8000-000000000001',
          liked: true,
          likeCount: 24,
        },
        meta: { requestId: 'request-1' },
      }),
    ).toEqual({
      postId: '10000000-0000-4000-8000-000000000001',
      liked: true,
      likeCount: 24,
    });
  });

  it('rejects a malformed like response', () => {
    expect(() =>
      parseLikePostEnvelope({
        data: {
          postId: 'not-a-uuid',
          liked: false,
          likeCount: -1,
        },
      }),
    ).toThrow();
  });
});
