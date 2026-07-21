import { z } from 'zod';
import { fetchJson } from './client';
import { listingStatusSchema } from './posts';

const rankedFacetSchema = z.object({
  name: z.string().min(1),
  postCount: z.number().int().nonnegative(),
});

const hotRequestSchema = z.object({
  postId: z.uuid(),
  summary: z.string(),
  location: z.string().nullable(),
  community: z.string().nullable(),
  engagementCount: z.number().int().nonnegative(),
});

const sidebarSchema = z.object({
  trendingLocations: z.array(rankedFacetSchema),
  hotRequests: z.array(hotRequestSchema),
  topCommunities: z.array(rankedFacetSchema),
  filterOptions: z.object({
    locations: z.array(z.string()),
    communities: z.array(z.string()),
    listingStatuses: z.array(listingStatusSchema),
    propertyTypes: z.array(z.string()),
  }),
});

const sidebarEnvelopeSchema = z.object({
  data: sidebarSchema,
  meta: z
    .object({
      requestId: z.string(),
    })
    .optional(),
});

export type SidebarData = z.infer<typeof sidebarSchema>;
export type SidebarHotRequest = z.infer<typeof hotRequestSchema>;

export function parseSidebarEnvelope(payload: unknown): SidebarData {
  return sidebarEnvelopeSchema.parse(payload).data;
}

export async function fetchSidebar(signal?: AbortSignal): Promise<SidebarData> {
  const payload = await fetchJson<unknown>('/sidebar', { signal });
  return parseSidebarEnvelope(payload);
}
