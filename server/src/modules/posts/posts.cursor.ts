import { z } from 'zod';
import { AppError } from '../../lib/app-error';
import type { DecodedPostsCursor } from './posts.types';

const cursorSchema = z.object({
  version: z.literal(1),
  createdAt: z.iso.datetime({ offset: true }),
  id: z.uuid(),
});

export function encodePostsCursor(cursor: DecodedPostsCursor): string {
  return Buffer.from(
    JSON.stringify({
      version: 1,
      createdAt: cursor.createdAt.toISOString(),
      id: cursor.id,
    }),
    'utf8',
  ).toString('base64url');
}

export function decodePostsCursor(value: string): DecodedPostsCursor {
  try {
    const decoded = Buffer.from(value, 'base64url').toString('utf8');
    const parsedJson: unknown = JSON.parse(decoded);
    const parsed = cursorSchema.safeParse(parsedJson);

    if (!parsed.success) {
      throw new Error('Cursor payload is invalid.');
    }

    return {
      createdAt: new Date(parsed.data.createdAt),
      id: parsed.data.id,
    };
  } catch {
    throw new AppError(400, 'INVALID_CURSOR', 'The posts cursor is invalid or expired.');
  }
}
