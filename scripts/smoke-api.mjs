#!/usr/bin/env node

const DEFAULT_USER_ID = '00000000-0000-4000-8000-000000000001';

function parseArguments(argv) {
  const options = {
    baseUrl: process.env.API_BASE_URL ?? 'http://localhost:4000/api',
    userId: process.env.DEMO_USER_ID ?? DEFAULT_USER_ID,
    mutations: process.env.SMOKE_MUTATIONS === 'true',
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (argument === '--mutations') {
      options.mutations = true;
      continue;
    }

    if (argument === '--base-url') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--base-url requires a value.');
      }
      options.baseUrl = value;
      index += 1;
      continue;
    }

    if (argument === '--user-id') {
      const value = argv[index + 1];
      if (!value) {
        throw new Error('--user-id requires a value.');
      }
      options.userId = value;
      index += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${argument}`);
  }

  options.baseUrl = options.baseUrl.replace(/\/$/, '');
  return options;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      accept: 'application/json',
      ...options.headers,
    },
    signal: AbortSignal.timeout(90_000),
  });

  const rawBody = await response.text();
  let body;

  try {
    body = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    throw new Error(`Expected JSON from ${url}, received: ${rawBody.slice(0, 200)}`);
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} from ${url}: ${JSON.stringify(body)}`);
  }

  return body;
}

async function requestAsset(url) {
  const response = await fetch(url, {
    method: 'HEAD',
    signal: AbortSignal.timeout(90_000),
  });

  if (!response.ok) {
    throw new Error(`Asset returned HTTP ${response.status}: ${url}`);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.startsWith('image/')) {
    throw new Error(`Asset did not return an image content type: ${contentType}`);
  }

  return contentType;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function assertPostsOrdered(posts) {
  for (let index = 1; index < posts.length; index += 1) {
    const previous = posts[index - 1];
    const current = posts[index];
    const previousTime = new Date(previous.createdAt).getTime();
    const currentTime = new Date(current.createdAt).getTime();

    assert(
      currentTime < previousTime ||
        (currentTime === previousTime && current.id < previous.id),
      'Posts are not ordered by createdAt DESC, id DESC.',
    );
  }
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  const headers = { 'x-user-id': options.userId };

  const live = await requestJson(`${options.baseUrl}/health/live`);
  assert(live.data?.status === 'ok', 'Liveness endpoint did not report ok.');

  const ready = await requestJson(`${options.baseUrl}/health/ready`);
  assert(ready.data?.database === 'connected', 'Readiness endpoint did not report a connected database.');

  const sidebar = await requestJson(`${options.baseUrl}/sidebar`);
  assert(Array.isArray(sidebar.data?.trendingLocations), 'Sidebar trendingLocations is missing.');
  assert(Array.isArray(sidebar.data?.hotRequests), 'Sidebar hotRequests is missing.');
  assert(Array.isArray(sidebar.data?.topCommunities), 'Sidebar topCommunities is missing.');

  const firstPageUrl = new URL(`${options.baseUrl}/posts`);
  firstPageUrl.searchParams.set('type', 'PROPERTY');
  firstPageUrl.searchParams.set('limit', '5');

  const firstPage = await requestJson(firstPageUrl, { headers });
  const firstItems = firstPage.data?.items ?? [];
  assert(firstItems.length > 0, 'Property feed returned no posts.');
  assert(firstItems.every((post) => post.type === 'PROPERTY'), 'Property feed contained another post type.');
  assertPostsOrdered(firstItems);

  let secondPageCount = 0;
  const nextCursor = firstPage.data?.pageInfo?.nextCursor;

  if (nextCursor) {
    const secondPageUrl = new URL(`${options.baseUrl}/posts`);
    secondPageUrl.searchParams.set('type', 'PROPERTY');
    secondPageUrl.searchParams.set('limit', '5');
    secondPageUrl.searchParams.set('cursor', nextCursor);

    const secondPage = await requestJson(secondPageUrl, { headers });
    const secondItems = secondPage.data?.items ?? [];
    const firstIds = new Set(firstItems.map((post) => post.id));
    const duplicates = secondItems.filter((post) => firstIds.has(post.id));

    assert(duplicates.length === 0, 'Cursor pagination returned duplicate posts across pages.');
    assertPostsOrdered([...firstItems, ...secondItems]);
    secondPageCount = secondItems.length;
  }

  const firstPost = firstItems[0];
  assert(firstPost.id, 'First post did not contain an ID.');

  if (firstPost.location) {
    const filteredUrl = new URL(`${options.baseUrl}/posts`);
    filteredUrl.searchParams.set('type', 'PROPERTY');
    filteredUrl.searchParams.set('location', firstPost.location);
    filteredUrl.searchParams.set('limit', '20');

    const filtered = await requestJson(filteredUrl, { headers });
    assert(
      filtered.data.items.every((post) => post.location === firstPost.location),
      'Server-side location filter returned a mismatched post.',
    );
  }

  const commentsBefore = await requestJson(
    `${options.baseUrl}/posts/${firstPost.id}/comments?limit=100`,
    { headers },
  );
  assert(Array.isArray(commentsBefore.data?.items), 'Comments endpoint did not return an items array.');

  let propertyImageContentType = null;
  let avatarContentType = null;

  if (firstPost.image?.url) {
    propertyImageContentType = await requestAsset(firstPost.image.url);
  }

  if (firstPost.author?.avatarUrl) {
    avatarContentType = await requestAsset(firstPost.author.avatarUrl);
  }

  let mutationSummary = null;

  if (options.mutations) {
    const beforeLikeCount = firstPost.likeCount;
    const initiallyLiked = firstPost.viewerHasLiked;
    const firstLike = await requestJson(`${options.baseUrl}/posts/${firstPost.id}/like`, {
      method: 'POST',
      headers,
    });
    const repeatedLike = await requestJson(`${options.baseUrl}/posts/${firstPost.id}/like`, {
      method: 'POST',
      headers,
    });

    assert(firstLike.data?.liked === true, 'Like endpoint did not return liked=true.');
    assert(
      repeatedLike.data?.likeCount === firstLike.data?.likeCount,
      'Repeated like request changed the count and is not idempotent.',
    );

    const firstUnlike = await requestJson(`${options.baseUrl}/posts/${firstPost.id}/like`, {
      method: 'DELETE',
      headers,
    });
    const repeatedUnlike = await requestJson(`${options.baseUrl}/posts/${firstPost.id}/like`, {
      method: 'DELETE',
      headers,
    });

    assert(firstUnlike.data?.liked === false, 'Unlike endpoint did not return liked=false.');
    assert(
      repeatedUnlike.data?.likeCount === firstUnlike.data?.likeCount,
      'Repeated unlike request changed the count and is not idempotent.',
    );

    let restoredLikeCount = firstUnlike.data.likeCount;
    if (initiallyLiked) {
      const restoredLike = await requestJson(`${options.baseUrl}/posts/${firstPost.id}/like`, {
        method: 'POST',
        headers,
      });
      assert(restoredLike.data?.liked === true, 'The original liked state was not restored.');
      restoredLikeCount = restoredLike.data.likeCount;
    }

    const commentBody = `Hosted release smoke test ${new Date().toISOString()}`;
    const createdComment = await requestJson(
      `${options.baseUrl}/posts/${firstPost.id}/comments`,
      {
        method: 'POST',
        headers: {
          ...headers,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ body: commentBody }),
      },
    );

    assert(createdComment.data?.comment?.body === commentBody, 'Created comment body did not match.');
    assert(
      createdComment.data?.commentCount === commentsBefore.data.items.length + 1,
      'Created comment did not return the expected authoritative count.',
    );

    const commentsAfter = await requestJson(
      `${options.baseUrl}/posts/${firstPost.id}/comments?limit=100`,
      { headers },
    );
    assert(
      commentsAfter.data.items.some((comment) => comment.body === commentBody),
      'Created comment was not returned by the following GET request.',
    );

    mutationSummary = {
      initiallyLiked,
      beforeLikeCount,
      afterLikeCount: firstLike.data.likeCount,
      repeatedLikeCount: repeatedLike.data.likeCount,
      afterUnlikeCount: firstUnlike.data.likeCount,
      repeatedUnlikeCount: repeatedUnlike.data.likeCount,
      restoredLikeCount,
      createdCommentId: createdComment.data.comment.id,
      commentCount: createdComment.data.commentCount,
    };
  }

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        apiBaseUrl: options.baseUrl,
        live: live.data.status,
        database: ready.data.database,
        sidebar: {
          trendingLocations: sidebar.data.trendingLocations.length,
          hotRequests: sidebar.data.hotRequests.length,
          topCommunities: sidebar.data.topCommunities.length,
        },
        feed: {
          firstPageCount: firstItems.length,
          secondPageCount,
          firstPostId: firstPost.id,
          commentsRead: commentsBefore.data.items.length,
        },
        assets: {
          propertyImageContentType,
          avatarContentType,
        },
        mutations: mutationSummary,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error(`Smoke test failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
