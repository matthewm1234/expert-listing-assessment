import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required to run the seed.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main(): Promise<void> {
  await prisma.systemMetadata.upsert({
    where: { key: 'demo-seed-version' },
    update: { value: 'bootstrap-v1' },
    create: { key: 'demo-seed-version', value: 'bootstrap-v1' },
  });

  await prisma.systemMetadata.upsert({
    where: { key: 'demo-user-id' },
    update: { value: process.env.DEMO_USER_ID ?? '00000000-0000-4000-8000-000000000001' },
    create: {
      key: 'demo-user-id',
      value: process.env.DEMO_USER_ID ?? '00000000-0000-4000-8000-000000000001',
    },
  });

  console.log('Deterministic bootstrap seed applied.');
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed.', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
