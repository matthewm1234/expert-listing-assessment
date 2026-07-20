export type SuccessEnvelope<T> = {
  data: T;
  meta?: {
    requestId: string;
  };
};

export type ErrorEnvelope = {
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId: string;
  };
};
