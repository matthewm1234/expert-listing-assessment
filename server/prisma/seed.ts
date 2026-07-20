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
  throw new Error('DATABASE_URL is required to run the seed.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function resolveSeedAnchor(): Promise<Date> {
  const existing = await prisma.systemMetadata.findUnique({
    where: { key: SEED_ANCHOR_KEY },
  });

  if (existing) {
    const parsed = new Date(existing.value);

    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
  }

  const anchor = new Date();

  await prisma.systemMetadata.upsert({
    where: { key: SEED_ANCHOR_KEY },
    update: { value: anchor.toISOString() },
    create: { key: SEED_ANCHOR_KEY, value: anchor.toISOString() },
  });

  return anchor;
}

async function main(): Promise<void> {
  const anchor = await resolveSeedAnchor();
  const data = buildFeedSeedData(anchor);
  const demoUserId = process.env.DEMO_USER_ID ?? DEMO_USER_ID;

  if (demoUserId !== DEMO_USER_ID) {
    throw new Error(
      `DEMO_USER_ID must remain ${DEMO_USER_ID} while the deterministic assessment seed is used.`,
    );
  }

  await prisma.$transaction(
    async (transaction) => {
      for (const user of data.users) {
        await transaction.user.upsert({
          where: { id: user.id },
          update: {
            displayName: user.displayName,
            username: user.username,
            avatarUrl: user.avatarUrl,
            roleLabel: user.roleLabel,
          },
          create: user,
        });
      }

      for (const post of data.posts) {
        await transaction.post.upsert({
          where: { id: post.id },
          update: {
            authorId: post.authorId,
            type: post.type,
            body: post.body,
            location: post.location,
            community: post.community,
            listingStatus: post.listingStatus,
            propertyType: post.propertyType,
            priceAmount: post.priceAmount,
            currency: post.currency,
            bedrooms: post.bedrooms,
            bathrooms: post.bathrooms,
            imageUrl: post.imageUrl,
            imageWidth: post.imageWidth,
            imageHeight: post.imageHeight,
            imagePlaceholder: post.imagePlaceholder,
            createdAt: post.createdAt,
          },
          create: post,
        });
      }

      for (const comment of data.comments) {
        await transaction.comment.upsert({
          where: { id: comment.id },
          update: {
            postId: comment.postId,
            authorId: comment.authorId,
            body: comment.body,
            createdAt: comment.createdAt,
          },
          create: comment,
        });
      }

      for (const like of data.likes) {
        await transaction.like.upsert({
          where: {
            postId_userId: {
              postId: like.postId,
              userId: like.userId,
            },
          },
          update: { createdAt: like.createdAt },
          create: like,
        });
      }

      await transaction.systemMetadata.upsert({
        where: { key: SEED_VERSION_KEY },
        update: { value: SEED_VERSION },
        create: { key: SEED_VERSION_KEY, value: SEED_VERSION },
      });

      await transaction.systemMetadata.upsert({
        where: { key: 'demo-user-id' },
        update: { value: demoUserId },
        create: { key: 'demo-user-id', value: demoUserId },
      });
    },
    { maxWait: 10_000, timeout: 60_000 },
  );

  console.log(
    `Deterministic feed seed applied: ${data.users.length} users, ${data.posts.length} posts, ${data.comments.length} comments, ${data.likes.length} likes.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
