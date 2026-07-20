import { Router } from 'express';
import { AppError } from '../../lib/app-error';
import type { SuccessEnvelope } from '../../lib/http';
import { verifyDatabase } from './health.service';
import type { ReadinessDatabase } from './health.types';

export function createHealthRouter(database: ReadinessDatabase): Router {
  const router = Router();

  router.get('/live', (_request, response) => {
    const payload: SuccessEnvelope<{ status: 'ok'; timestamp: string }> = {
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
      },
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  router.get('/ready', async (_request, response) => {
    try {
      await verifyDatabase(database);
    } catch {
      throw new AppError(
        503,
        'DATABASE_UNAVAILABLE',
        'The API is running, but the database is not ready.',
      );
    }

    const payload: SuccessEnvelope<{
      status: 'ok';
      database: 'connected';
      timestamp: string;
    }> = {
      data: {
        status: 'ok',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
      meta: { requestId: response.locals.requestId as string },
    };

    response.status(200).json(payload);
  });

  return router;
}
