import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import {
  buildFeedSeedData,
  DEMO_USER_ID,
  SEED_ANCHOR_KEY,
  SEED_VERSION,
  SEED_VERSION_KEY,
} from './seed-data';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to verify the seed.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

function assertCondition(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function main(): Promise<void> {
  const metadata = await prisma.systemMetadata.findMany({
    where: { key: { in: [SEED_ANCHOR_KEY, SEED_VERSION_KEY, 'demo-user-id'] } },
  });
  const metadataByKey = new Map(metadata.map((item) => [item.key, item.value]));
  const anchorValue = metadataByKey.get(SEED_ANCHOR_KEY);

  assertCondition(anchorValue !== undefined, `Missing ${SEED_ANCHOR_KEY} metadata.`);

  const anchor = new Date(anchorValue);
  assertCondition(!Number.isNaN(anchor.getTime()), `${SEED_ANCHOR_KEY} is not a valid date.`);
  assertCondition(
    metadataByKey.get(SEED_VERSION_KEY) === SEED_VERSION,
    `Expected seed version ${SEED_VERSION}.`,
  );
  assertCondition(metadataByKey.get('demo-user-id') === DEMO_USER_ID, 'Demo user metadata differs.');

  const expected = buildFeedSeedData(anchor);
  const userIds = expected.users.map((user) => user.id);
  const postIds = expected.posts.map((post) => post.id);
  const commentIds = expected.comments.map((comment) => comment.id);

  const [userCount, postCount, commentCount, seededLikes, groupedPosts, demoUser] =
    await Promise.all([
      prisma.user.count({ where: { id: { in: userIds } } }),
      prisma.post.count({ where: { id: { in: postIds } } }),
      prisma.comment.count({ where: { id: { in: commentIds } } }),
      prisma.like.findMany({
        where: {
          OR: expected.likes.map((like) => ({ postId: like.postId, userId: like.userId })),
        },
        select: { postId: true, userId: true },
      }),
      prisma.post.groupBy({
        by: ['type'],
        where: { id: { in: postIds } },
        _count: { _all: true },
      }),
      prisma.user.findUnique({ where: { id: DEMO_USER_ID } }),
    ]);

  assertCondition(userCount === expected.users.length, 'Seeded user count does not match.');
  assertCondition(postCount === expected.posts.length, 'Seeded post count does not match.');
  assertCondition(commentCount === expected.comments.length, 'Seeded comment count does not match.');
  assertCondition(seededLikes.length === expected.likes.length, 'Seeded like count does not match.');
  assertCondition(demoUser !== null, 'The configured demo user is missing.');

  const countsByType = Object.fromEntries(
    groupedPosts.map((group) => [group.type, group._count._all]),
  );

  assertCondition(countsByType.PROPERTY === 12, 'Expected 12 PROPERTY posts.');
  assertCondition(countsByType.GENERAL === 12, 'Expected 12 GENERAL posts.');
  assertCondition(countsByType.REQUEST === 12, 'Expected 12 REQUEST posts.');

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        seedVersion: SEED_VERSION,
        users: userCount,
        posts: postCount,
        postsByType: countsByType,
        comments: commentCount,
        likes: seededLikes.length,
        anchor: anchor.toISOString(),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed verification failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
