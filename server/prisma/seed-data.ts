export const DEMO_USER_ID = '00000000-0000-4000-8000-000000000001';
export const SEED_ANCHOR_KEY = 'demo-seed-anchor';
export const SEED_VERSION_KEY = 'demo-seed-version';
export const SEED_VERSION = 'feed-media-assets-v1';

export type SeedPostType = 'PROPERTY' | 'GENERAL' | 'REQUEST';
export type SeedListingStatus = 'FOR_RENT' | 'FOR_SALE' | 'REQUESTED';

export type SeedUser = {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  roleLabel: string | null;
};

export type SeedPost = {
  id: string;
  authorId: string;
  type: SeedPostType;
  body: string;
  location: string | null;
  community: string | null;
  listingStatus: SeedListingStatus | null;
  propertyType: string | null;
  priceAmount: number | null;
  currency: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  imageUrl: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  imagePlaceholder: string | null;
  createdAt: Date;
};

export type SeedComment = {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  createdAt: Date;
};

export type SeedLike = {
  postId: string;
  userId: string;
  createdAt: Date;
};

export type FeedSeedData = {
  users: SeedUser[];
  posts: SeedPost[];
  comments: SeedComment[];
  likes: SeedLike[];
};

const users: SeedUser[] = [
  {
    id: DEMO_USER_ID,
    displayName: 'Matthew Monday',
    username: 'matthew.monday',
    avatarUrl: '/images/avatars/matthew.webp',
    roleLabel: 'Mobile Developer',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    displayName: 'Maurice U',
    username: 'maurice.u',
    avatarUrl: '/images/avatars/maurice.webp',
    roleLabel: 'Individual',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    displayName: 'Boyd From',
    username: 'boyd.from',
    avatarUrl: '/images/avatars/boyd.webp',
    roleLabel: 'Developer',
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    displayName: 'Stranger Dan',
    username: 'stranger.dan',
    avatarUrl: '/images/avatars/stranger.webp',
    roleLabel: 'Agent',
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    displayName: 'Felix Okon',
    username: 'felix.okon',
    avatarUrl: '/images/avatars/felix.webp',
    roleLabel: 'Broker',
  },
  {
    id: '00000000-0000-4000-8000-000000000006',
    displayName: 'Alex Morgan',
    username: 'alex.morgan',
    avatarUrl: '/images/avatars/alex.webp',
    roleLabel: 'Property Manager',
  },
  {
    id: '00000000-0000-4000-8000-000000000007',
    displayName: 'Jordan Lee',
    username: 'jordan.lee',
    avatarUrl: '/images/avatars/jordan.webp',
    roleLabel: 'Home Seeker',
  },
  {
    id: '00000000-0000-4000-8000-000000000008',
    displayName: 'Jamie Chen',
    username: 'jamie.chen',
    avatarUrl: '/images/avatars/jamie.webp',
    roleLabel: 'Architect',
  },
];

const locations = [
  'Lekki Phase 1, Lagos',
  'Ikoyi, Lagos',
  'Yaba, Lagos',
  'Victoria Island, Lagos',
  'Ajah, Lagos',
  'Ikeja GRA, Lagos',
] as const;

const communities = [
  'Lekki Property Circle',
  'Lagos Renters Hub',
  'Island Professionals',
  'First-Time Buyers NG',
] as const;


const propertyMedia = [
  {
    url: '/images/properties/property-modern-house.webp',
    width: 960,
    height: 720,
  },
  {
    url: '/images/properties/property-modern-house-close.webp',
    width: 960,
    height: 720,
  },
  {
    url: '/images/properties/property-modern-house-alt.webp',
    width: 960,
    height: 720,
  },
  {
    url: '/images/properties/property-interior.webp',
    width: 960,
    height: 720,
  },
] as const;

const propertyBodies = [
  'Newly serviced 3-bedroom apartment with fitted kitchen, parking for 3 cars, and 24/7 power. Inspection opens this Saturday.',
  'Bright 2-bedroom apartment with an ensuite primary room, secure parking, and reliable estate power.',
  'Modern 4-bedroom terrace with a private study, fitted kitchen, and a quiet shared garden.',
  'Compact studio close to major transport links, suitable for a young professional working on the Island.',
  'Renovated 3-bedroom flat with spacious rooms, water treatment, and dedicated parking.',
  'Contemporary 5-bedroom duplex with a cinema room, boys quarters, and controlled estate access.',
  'Tastefully furnished 2-bedroom short-let with fast internet, housekeeping, and backup power.',
  'Newly completed 4-bedroom semi-detached home with family lounge and rooftop terrace.',
  'Affordable mini-flat in a secure compound with prepaid power and easy access to the expressway.',
  'Waterfront 3-bedroom apartment with balcony views, gym access, and two parking spaces.',
  'Well-maintained 2-bedroom bungalow with a private yard and quiet residential surroundings.',
  'Premium 4-bedroom penthouse with elevator access, fitted appliances, and panoramic city views.',
] as const;

const generalBodies = [
  'How is everyone holding up with the flooding in Lekki this week? Stay safe out there, and let me know if anyone needs a temporary place to stay.',
  'Inspection tip: take a short video of every room and confirm the meter numbers before paying a deposit.',
  'Has anyone recently completed a tenancy agreement in Ikoyi? I would appreciate a recommendation for a careful property lawyer.',
  'The community cleanup starts at 8am on Saturday. Gloves and waste bags will be available at the estate gate.',
  'A reminder to verify an agent mandate directly with the property owner before transferring inspection or commitment fees.',
  'Which neighbourhood has worked best for people commuting daily between the Island and the Mainland?',
  'Power has been restored on our street. Thanks to everyone who followed up with the estate management team.',
  'Sharing a simple moving checklist: inventory, meter readings, access cards, service-charge receipts, and emergency contacts.',
  'Does anyone know a reliable technician for servicing split-unit air conditioners around Yaba?',
  'The road beside the market is temporarily closed this evening, so residents should use the northern estate entrance.',
  'I visited two apartments today and noticed that natural ventilation made a bigger difference than the room size on paper.',
  'For first-time renters: budget for agency, legal, caution, service charge, and moving costs before choosing your maximum rent.',
] as const;

const requestBodies = [
  'Looking for a clean 2-bedroom apartment in Lekki Phase 1 with steady power and parking. Move-in is within four weeks.',
  'Need a furnished studio in Victoria Island for a six-month stay, preferably within walking distance of a supermarket.',
  'Searching for a 3-bedroom family apartment in Yaba with good road access and a school nearby.',
  'Client needs a 4-bedroom terrace in Ikoyi with a study and at least three parking spaces.',
  'Looking for an affordable mini-flat around Ajah with prepaid electricity and no flooding history.',
  'Need a serviced 2-bedroom apartment in Ikeja GRA for a corporate tenant.',
  'Searching for a pet-friendly 3-bedroom home with a small garden around Lekki or Ikoyi.',
  'Looking for a short-let apartment on the Island for visiting colleagues next month.',
  'Client request: newly built 5-bedroom detached duplex in a gated estate with strong security.',
  'Need a quiet one-bedroom apartment close to Yaba technology district with reliable internet coverage.',
  'Searching for a 2-bedroom property for sale with verified title documents and flexible inspection times.',
  'Looking for a compact office-ready apartment that can support a small remote team during renovations.',
] as const;

const commentBodies = [
  'Is inspection still available?',
  'Please share the service-charge details.',
  'I know someone who may be interested.',
  'Thanks for sharing this with the community.',
  'Has the title documentation been verified?',
  'What is the nearest major landmark?',
  'Does the estate allow pets?',
  'Please send the available inspection times.',
] as const;

function uuidFor(prefix: '1' | '2', index: number): string {
  return `${prefix}0000000-0000-4000-8000-${index.toString().padStart(12, '0')}`;
}

function minutesBefore(anchor: Date, minutes: number): Date {
  return new Date(anchor.getTime() - minutes * 60_000);
}

export function buildFeedSeedData(anchor: Date): FeedSeedData {
  const propertyPosts: SeedPost[] = propertyBodies.map((body, index) => {
    const media = propertyMedia[index % propertyMedia.length]!;

    return {
    id: uuidFor('1', index + 1),
    authorId: users[(index % (users.length - 2)) + 2]!.id,
    type: 'PROPERTY',
    body,
    location: locations[index % locations.length]!,
    community: communities[index % communities.length]!,
    listingStatus: index % 3 === 0 ? 'FOR_SALE' : 'FOR_RENT',
    propertyType: ['Apartment', 'Terrace', 'Duplex', 'Studio'][index % 4]!,
    priceAmount: index % 3 === 0 ? 125_000_000 + index * 5_000_000 : 3_500_000 + index * 450_000,
    currency: 'NGN',
    bedrooms: [3, 2, 4, 1][index % 4]!,
    bathrooms: [3, 2, 4, 1][index % 4]!,
    imageUrl: media.url,
    imageWidth: media.width,
    imageHeight: media.height,
    imagePlaceholder: null,
    createdAt: minutesBefore(anchor, 15 + index * 42),
    };
  });

  const generalPosts: SeedPost[] = generalBodies.map((body, index) => ({
    id: uuidFor('1', index + 13),
    authorId: users[(index % (users.length - 1)) + 1]!.id,
    type: 'GENERAL',
    body,
    location: index % 3 === 0 ? locations[index % locations.length]! : null,
    community: communities[(index + 1) % communities.length]!,
    listingStatus: null,
    propertyType: null,
    priceAmount: null,
    currency: null,
    bedrooms: null,
    bathrooms: null,
    imageUrl: null,
    imageWidth: null,
    imageHeight: null,
    imagePlaceholder: null,
    createdAt: minutesBefore(anchor, 8 + index * 47),
  }));

  const requestPosts: SeedPost[] = requestBodies.map((body, index) => ({
    id: uuidFor('1', index + 25),
    authorId: users[(index % (users.length - 1)) + 1]!.id,
    type: 'REQUEST',
    body,
    location: locations[index % locations.length]!,
    community: communities[(index + 2) % communities.length]!,
    listingStatus: 'REQUESTED',
    propertyType: ['Apartment', 'Studio', 'Terrace', 'Duplex'][index % 4]!,
    priceAmount: 2_500_000 + index * 750_000,
    currency: 'NGN',
    bedrooms: [2, 1, 3, 4][index % 4]!,
    bathrooms: null,
    imageUrl: null,
    imageWidth: null,
    imageHeight: null,
    imagePlaceholder: null,
    createdAt: minutesBefore(anchor, 22 + index * 51),
  }));

  const posts = [...propertyPosts, ...generalPosts, ...requestPosts].sort(
    (left, right) => right.createdAt.getTime() - left.createdAt.getTime(),
  );

  const comments: SeedComment[] = posts.slice(0, 24).flatMap((post, postIndex) =>
    [0, 1].map((commentIndex) => ({
      id: uuidFor('2', postIndex * 2 + commentIndex + 1),
      postId: post.id,
      authorId: users[(postIndex + commentIndex + 1) % users.length]!.id,
      body: commentBodies[(postIndex + commentIndex) % commentBodies.length]!,
      createdAt: new Date(post.createdAt.getTime() + (commentIndex + 1) * 4 * 60_000),
    })),
  );

  const likes: SeedLike[] = posts.flatMap((post, postIndex) => {
    const likerCount = 2 + (postIndex % 4);
    const likerIds = Array.from({ length: likerCount }, (_value, likerIndex) => {
      const userIndex = (postIndex + likerIndex + 1) % users.length;
      return users[userIndex]!.id;
    });

    if (postIndex % 3 === 0 && !likerIds.includes(DEMO_USER_ID)) {
      likerIds[likerIds.length - 1] = DEMO_USER_ID;
    }

    return [...new Set(likerIds)].map((userId, likerIndex) => ({
      postId: post.id,
      userId,
      createdAt: new Date(post.createdAt.getTime() + (likerIndex + 1) * 2 * 60_000),
    }));
  });

  return {
    users: users.map((user) => ({ ...user })),
    posts,
    comments,
    likes,
  };
}
