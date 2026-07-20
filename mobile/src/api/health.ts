import { z } from 'zod';
import { fetchJson } from './client';

const readinessEnvelopeSchema = z.object({
  data: z.object({
    status: z.literal('ok'),
    database: z.literal('connected'),
    timestamp: z.string(),
  }),
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

export type ReadinessResult = z.infer<typeof readinessEnvelopeSchema>['data'];

export async function fetchReadiness(signal?: AbortSignal): Promise<ReadinessResult> {
  const payload = await fetchJson<unknown>('/health/ready', { signal });
  return readinessEnvelopeSchema.parse(payload).data;
}
