import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../lib/app-error';

export function notFound(request: Request, _response: Response, next: NextFunction): void {
  next(new AppError(404, 'NOT_FOUND', `No route matches ${request.method} ${request.path}.`));
}
