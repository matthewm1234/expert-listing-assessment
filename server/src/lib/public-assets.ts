import path from 'node:path';
import type { AppEnv } from '../config/env';

export function buildPublicAssetUrl(assetPath: string | null, publicBaseUrl: string): string | null {
  if (assetPath === null) {
    return null;
  }

  if (/^https?:\/\//i.test(assetPath)) {
    return assetPath;
  }

  const normalizedBaseUrl = publicBaseUrl.endsWith('/')
    ? publicBaseUrl
    : `${publicBaseUrl}/`;

  return new URL(assetPath, normalizedBaseUrl).toString();
}

export function resolveRequestPublicBaseUrl(
  request: { protocol: string; get(name: 'host'): string | undefined },
  env: Pick<AppEnv, 'NODE_ENV' | 'PUBLIC_BASE_URL'>,
): string {
  if (env.NODE_ENV !== 'development') {
    return env.PUBLIC_BASE_URL;
  }

  const host = request.get('host');
  return host ? `${request.protocol}://${host}` : env.PUBLIC_BASE_URL;
}

export function resolvePublicImagesDirectory(): string {
  return path.resolve(process.cwd(), 'public', 'images');
}
