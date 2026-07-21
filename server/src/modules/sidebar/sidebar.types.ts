export type SidebarLocationRow = {
  name: string;
  postCount: number;
};

export type SidebarCommunityRow = {
  name: string;
  postCount: number;
};

export type SidebarHotRequestRow = {
  id: string;
  body: string;
  location: string | null;
  community: string | null;
  createdAt: Date;
  _count: {
    likes: number;
    comments: number;
  };
};

export type SidebarFilterRow = {
  location: string | null;
  community: string | null;
  listingStatus: 'FOR_RENT' | 'FOR_SALE' | 'REQUESTED' | null;
  propertyType: string | null;
};

export type SidebarSourceData = {
  trendingLocations: SidebarLocationRow[];
  topCommunities: SidebarCommunityRow[];
  hotRequestCandidates: SidebarHotRequestRow[];
  filterRows: SidebarFilterRow[];
};

export type SidebarRepository = {
  getSnapshot(): Promise<SidebarSourceData>;
};

export type SidebarDto = {
  trendingLocations: Array<{
    name: string;
    postCount: number;
  }>;
  hotRequests: Array<{
    postId: string;
    summary: string;
    location: string | null;
    community: string | null;
    engagementCount: number;
  }>;
  topCommunities: Array<{
    name: string;
    postCount: number;
  }>;
  filterOptions: {
    locations: string[];
    communities: string[];
    listingStatuses: Array<'FOR_RENT' | 'FOR_SALE' | 'REQUESTED'>;
    propertyTypes: string[];
  };
};
