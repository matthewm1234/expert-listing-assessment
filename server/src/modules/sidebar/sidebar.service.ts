import type {
  SidebarDto,
  SidebarFilterRow,
  SidebarHotRequestRow,
  SidebarRepository,
} from './sidebar.types';

const HOT_REQUEST_LIMIT = 5;
const SUMMARY_LIMIT = 120;
const listingStatusOrder = ['FOR_RENT', 'FOR_SALE', 'REQUESTED'] as const;

function summarize(body: string): string {
  const normalized = body.trim();

  if (normalized.length <= SUMMARY_LIMIT) {
    return normalized;
  }

  const truncated = normalized.slice(0, SUMMARY_LIMIT - 1).trimEnd();
  const lastSpace = truncated.lastIndexOf(' ');
  const summary = lastSpace >= 80 ? truncated.slice(0, lastSpace) : truncated;

  return `${summary}…`;
}

function compareHotRequests(
  left: SidebarHotRequestRow,
  right: SidebarHotRequestRow,
): number {
  const leftEngagement = left._count.likes + left._count.comments;
  const rightEngagement = right._count.likes + right._count.comments;

  if (leftEngagement !== rightEngagement) {
    return rightEngagement - leftEngagement;
  }

  const createdAtDifference = right.createdAt.getTime() - left.createdAt.getTime();

  if (createdAtDifference !== 0) {
    return createdAtDifference;
  }

  return right.id.localeCompare(left.id);
}

function uniqueSorted(
  rows: SidebarFilterRow[],
  selector: (row: SidebarFilterRow) => string | null,
): string[] {
  return [...new Set(rows.map(selector).filter((value): value is string => value !== null))].sort(
    (left, right) => left.localeCompare(right),
  );
}

export async function getSidebar(
  repository: SidebarRepository,
): Promise<SidebarDto> {
  const source = await repository.getSnapshot();
  const availableStatuses = new Set(
    source.filterRows
      .map((row) => row.listingStatus)
      .filter((value): value is NonNullable<typeof value> => value !== null),
  );

  return {
    trendingLocations: source.trendingLocations,
    hotRequests: [...source.hotRequestCandidates]
      .sort(compareHotRequests)
      .slice(0, HOT_REQUEST_LIMIT)
      .map((post) => ({
        postId: post.id,
        summary: summarize(post.body),
        location: post.location,
        community: post.community,
        engagementCount: post._count.likes + post._count.comments,
      })),
    topCommunities: source.topCommunities,
    filterOptions: {
      locations: uniqueSorted(source.filterRows, (row) => row.location),
      communities: uniqueSorted(source.filterRows, (row) => row.community),
      listingStatuses: listingStatusOrder.filter((status) => availableStatuses.has(status)),
      propertyTypes: uniqueSorted(source.filterRows, (row) => row.propertyType),
    },
  };
}
