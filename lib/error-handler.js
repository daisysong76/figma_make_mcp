export class AppError extends Error {
  constructor(message, { code = 'ERR_GENERIC', status = 500, cause } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    if (cause) this.cause = cause;
  }
}

export function toAppError(err, fallback = 'ERR_GENERIC') {
  if (!err) return new AppError('Unknown error', { code: fallback });
  if (err instanceof AppError) return err;
  const message = err?.message || String(err);
  return new AppError(message, { code: fallback, cause: err });
}

export function asErrorResponse(err) {
  const appErr = toAppError(err);
  return {
    ok: false,
    error: {
      code: appErr.code,
      message: appErr.message,
    },
  };
}


