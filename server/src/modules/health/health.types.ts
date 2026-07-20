export type ReadinessDatabase = {
  $queryRawUnsafe<T = unknown>(query: string): Promise<T>;
};
