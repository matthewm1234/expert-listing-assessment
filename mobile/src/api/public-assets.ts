import { getMobileEnv } from './env';

export function buildPublicAssetUrl(path: string): string {
  return new URL(path, getMobileEnv().apiUrl).toString();
}
