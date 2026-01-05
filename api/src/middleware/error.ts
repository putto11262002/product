import { Context } from "hono";
import { ServiceError } from "../services/errors";

/**
 * Global error handler middleware for Hono.
 * Handles ServiceError from local services and unexpected errors.
 */
export function errorHandler(error: unknown, c: Context) {
  console.error("API Error:", error);

  if (error instanceof ServiceError) {
    const status =
      error.code === "NOT_FOUND"
        ? 404
        : error.code === "VALIDATION"
          ? 400
          : error.code === "INVARIANT_VIOLATION"
            ? 409
            : 400;
    return c.json(
      {
        error: error.message,
        code: error.code,
        details: error.details ?? null,
      },
      status
    );
  }

  // Unexpected errors
  return c.json(
    {
      error: "Internal Server Error",
      code: "INTERNAL_ERROR",
      details: null,
    },
    500
  );
}
