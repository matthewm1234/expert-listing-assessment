import type { NextFunction, Request, Response } from 'express';

export function requestLogger(request: Request, response: Response, next: NextFunction): void {
  const startedAt = Date.now();

  response.on('finish', () => {
    if (process.env.NODE_ENV === 'test') {
      return;
    }

    const entry = {
      level: response.statusCode >= 500 ? 'error' : response.statusCode >= 400 ? 'warn' : 'info',
      method: request.method,
      path: request.originalUrl,
      status: response.statusCode,
      durationMs: Date.now() - startedAt,
      requestId: response.locals.requestId as string | undefined,
    };

    console.log(JSON.stringify(entry));
  });

  next();
}
