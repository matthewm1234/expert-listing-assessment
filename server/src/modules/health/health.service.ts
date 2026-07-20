import type { ReadinessDatabase } from './health.types';

export async function verifyDatabase(database: ReadinessDatabase): Promise<void> {
  await database.$queryRawUnsafe<Array<{ result: number }>>('SELECT 1 AS result');
}
