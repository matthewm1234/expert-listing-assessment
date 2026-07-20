import { ApiError } from './api-error';
import { getMobileEnv } from './env';

type ErrorEnvelope = {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
    requestId?: string;
  };
};

type RequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  timeoutMs?: number;
};

function createAbortController(externalSignal: AbortSignal | null | undefined, timeoutMs: number) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error('Request timed out.')), timeoutMs);

  const abortFromExternal = () => controller.abort(externalSignal?.reason);
  externalSignal?.addEventListener('abort', abortFromExternal, { once: true });

  return {
    controller,
    cleanup() {
      clearTimeout(timeout);
      externalSignal?.removeEventListener('abort', abortFromExternal);
    },
  };
}

export async function fetchJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { apiUrl, demoUserId } = getMobileEnv();
  const { body, headers, signal, timeoutMs = 65_000, ...requestInit } = options;
  const abort = createAbortController(signal, timeoutMs);

  try {
    const response = await fetch(`${apiUrl}${path}`, {
      ...requestInit,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: abort.controller.signal,
      headers: {
        Accept: 'application/json',
        'x-user-id': demoUserId,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
    });

    const contentType = response.headers.get('content-type') ?? '';
    const payload: unknown = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      const envelope = typeof payload === 'object' && payload !== null ? (payload as ErrorEnvelope) : {};
      throw new ApiError({
        status: response.status,
        code: envelope.error?.code ?? 'HTTP_ERROR',
        message: envelope.error?.message ?? `Request failed with status ${response.status}.`,
        details: envelope.error?.details,
        requestId: envelope.error?.requestId,
      });
    }

    return payload as T;
  } catch (error: unknown) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (abort.controller.signal.aborted) {
      throw new ApiError({
        status: 0,
        code: 'REQUEST_TIMEOUT',
        message: 'The demo server took too long to respond. It may be waking up; please retry.',
      });
    }

    throw new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: error instanceof Error ? error.message : 'Unable to reach the API.',
    });
  } finally {
    abort.cleanup();
  }
}
