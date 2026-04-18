export class ApiError extends Error {
  status: number;
  code: string;
  raw?: unknown;

  constructor(status: number, code: string, message: string, raw?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.raw = raw;
  }
}

export function extractApiError(value: unknown): ApiError {
  if (value instanceof ApiError) {
    return value;
  }

  if (value instanceof Error) {
    return new ApiError(500, 'UNKNOWN_ERROR', value.message, value);
  }

  return new ApiError(500, 'UNKNOWN_ERROR', 'Unexpected error', value);
}
