import type { CorsOptions } from 'cors';

export function createCorsOptions(originsValue: string): CorsOptions {
  const allowedOrigins = originsValue
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (allowedOrigins.includes('*')) {
    return { origin: true };
  }

  return {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origin is not allowed by CORS policy.'));
    },
  };
}
