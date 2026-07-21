import { describe, expect, it } from 'vitest';
import {
  buildPublicAssetUrl,
  resolveRequestPublicBaseUrl,
} from '../src/lib/public-assets';

describe('public asset URL mapping', () => {
  it('maps repository asset paths onto the configured public API origin', () => {
    expect(
      buildPublicAssetUrl(
        '/images/avatars/boyd.webp',
        'https://expert-listing-api.example.com',
      ),
    ).toBe('https://expert-listing-api.example.com/images/avatars/boyd.webp');
  });

  it('preserves absolute URLs and nullable values', () => {
    expect(
      buildPublicAssetUrl(
        'https://cdn.example.com/property.webp',
        'https://expert-listing-api.example.com',
      ),
    ).toBe('https://cdn.example.com/property.webp');
    expect(buildPublicAssetUrl(null, 'https://expert-listing-api.example.com')).toBeNull();
  });

  it('uses the incoming host during local development so emulator asset URLs remain reachable', () => {
    const request = {
      protocol: 'http',
      get: () => '10.0.2.2:4000',
    };

    expect(
      resolveRequestPublicBaseUrl(request, {
        NODE_ENV: 'development',
        PUBLIC_BASE_URL: 'http://localhost:4000',
      }),
    ).toBe('http://10.0.2.2:4000');

    expect(
      resolveRequestPublicBaseUrl(request, {
        NODE_ENV: 'production',
        PUBLIC_BASE_URL: 'https://expert-listing-api.example.com',
      }),
    ).toBe('https://expert-listing-api.example.com');
  });
});
