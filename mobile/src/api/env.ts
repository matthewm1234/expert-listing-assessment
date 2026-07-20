import { z } from 'zod';

const mobileEnvSchema = z.object({
  apiUrl: z.url().transform((value) => value.replace(/\/$/, '')),
  demoUserId: z.uuid(),
});

export type MobileEnv = z.infer<typeof mobileEnvSchema>;

let cachedEnv: MobileEnv | undefined;

export function getMobileEnv(): MobileEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const result = mobileEnvSchema.safeParse({
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
    demoUserId: process.env.EXPO_PUBLIC_DEMO_USER_ID,
  });

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid mobile environment: ${message}`);
  }

  cachedEnv = result.data;
  return cachedEnv;
}
