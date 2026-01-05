export type ServiceErrorCode = "NOT_FOUND" | "CONFLICT" | "VALIDATION" | "INVARIANT_VIOLATION";

export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: ServiceErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.details = details;
  }
}
