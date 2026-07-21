import { fetchJson } from '../client';
import {
  likePost,
  parsePostLikeEnvelope,
  unlikePost,
} from '../likes';

jest.mock('../client', () => ({
  fetchJson: jest.fn(),
}));

const mockedFetchJson = jest.mocked(fetchJson);
const postId = '10000000-0000-4000-8000-000000000001';

describe('post like API contract', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each([true, false])('parses the authoritative liked=%s state and count', (liked) => {
    expect(
      parsePostLikeEnvelope({
        data: {
          postId,
          liked,
          likeCount: liked ? 24 : 23,
        },
        meta: { requestId: 'request-1' },
      }),
    ).toEqual({
      postId,
      liked,
      likeCount: liked ? 24 : 23,
    });
  });

  it('uses POST to like and DELETE to unlike the same resource', async () => {
    mockedFetchJson
      .mockResolvedValueOnce({ data: { postId, liked: true, likeCount: 24 } })
      .mockResolvedValueOnce({ data: { postId, liked: false, likeCount: 23 } });

    await expect(likePost(postId)).resolves.toMatchObject({ liked: true });
    await expect(unlikePost(postId)).resolves.toMatchObject({ liked: false });

    expect(mockedFetchJson).toHaveBeenNthCalledWith(
      1,
      `/posts/${postId}/like`,
      expect.objectContaining({ method: 'POST' }),
    );
    expect(mockedFetchJson).toHaveBeenNthCalledWith(
      2,
      `/posts/${postId}/like`,
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('rejects a malformed like response', () => {
    expect(() =>
      parsePostLikeEnvelope({
        data: {
          postId: 'not-a-uuid',
          liked: 'yes',
          likeCount: -1,
        },
      }),
    ).toThrow();
  });
});
