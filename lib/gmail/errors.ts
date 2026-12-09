export type GmailErrorCode =
  | "CONFIG_MISSING"
  | "GIS_LOAD_FAILED"
  | "AUTH_POPUP_CLOSED"
  | "AUTH_POPUP_BLOCKED"
  | "AUTH_DENIED"
  | "INSUFFICIENT_SCOPES"
  | "TOKEN_EXPIRED"
  | "FORBIDDEN"
  | "BAD_REQUEST"
  | "RATE_LIMITED"
  | "NETWORK_ERROR"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "ABORTED"
  | "UNKNOWN";

export interface GmailAppErrorOptions {
  code: GmailErrorCode;
  message: string;
  detail?: string;
  status?: number;
  recoverable?: boolean;
  cause?: unknown;
}

export class GmailAppError extends Error {
  readonly code: GmailErrorCode;
  readonly detail?: string;
  readonly status?: number;
  readonly recoverable: boolean;

  constructor({
    code,
    message,
    detail,
    status,
    recoverable = true,
    cause,
  }: GmailAppErrorOptions) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = "GmailAppError";
    this.code = code;
    this.detail = detail;
    this.status = status;
    this.recoverable = recoverable;
  }
}

export function isGmailAppError(err: unknown): err is GmailAppError {
  return err instanceof GmailAppError;
}

export function isAbortLikeError(err: unknown): boolean {
  if (isGmailAppError(err)) {
    return err.code === "ABORTED";
  }
  if (err instanceof Error && err.name === "AbortError") {
    return true;
  }
  if (
    typeof DOMException !== "undefined" &&
    err instanceof DOMException &&
    err.name === "AbortError"
  ) {
    return true;
  }
  return false;
}

export function toGmailAppError(
  err: unknown,
  fallbackMessage = "An unexpected error occurred.",
): GmailAppError {
  if (isGmailAppError(err)) {
    return err;
  }
  if (isAbortLikeError(err)) {
    return new GmailAppError({
      code: "ABORTED",
      message: "The request was cancelled.",
      recoverable: true,
      cause: err,
    });
  }
  if (err instanceof Error) {
    return new GmailAppError({
      code: "UNKNOWN",
      message: fallbackMessage,
      detail: err.message,
      recoverable: true,
      cause: err,
    });
  }
  return new GmailAppError({
    code: "UNKNOWN",
    message: fallbackMessage,
    detail: typeof err === "string" ? err : undefined,
    recoverable: true,
    cause: err,
  });
}
