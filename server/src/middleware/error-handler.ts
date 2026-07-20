import type { ErrorRequestHandler } from 'express';
import { AppError } from '../lib/app-error';
import type { ErrorEnvelope } from '../lib/http';

function isBodyParserSyntaxError(error: unknown): error is SyntaxError & { status: number; body: string } {
  return (
    error instanceof SyntaxError &&
    'status' in error &&
    (error as { status?: unknown }).status === 400 &&
    'body' in error
  );
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  void next;
  const requestId = (response.locals.requestId as string | undefined) ?? 'unknown';

  let status = 500;
  let code = 'INTERNAL_SERVER_ERROR';
  let message = 'An unexpected server error occurred.';
  let details: unknown;

  if (error instanceof AppError) {
    status = error.status;
    code = error.code;
    message = error.message;
    details = error.details;
  } else if (isBodyParserSyntaxError(error)) {
    status = 400;
    code = 'INVALID_JSON';
    message = 'The request body contains invalid JSON.';
  } else if (error instanceof Error && error.message === 'Origin is not allowed by CORS policy.') {
    status = 403;
    code = 'CORS_ORIGIN_DENIED';
    message = error.message;
  }

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(
      JSON.stringify({
        level: 'error',
        requestId,
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      }),
    );
  }

  const payload: ErrorEnvelope = {
    error: {
      code,
      message,
      requestId,
      ...(details === undefined ? {} : { details }),
    },
  };

  response.status(status).json(payload);
};
