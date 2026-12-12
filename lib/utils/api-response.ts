import { NextResponse } from "next/server";
import { ZodError } from "zod";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>
): NextResponse<ApiSuccessResponse<T>> {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    { status }
  );
}

export function fail(
  message: string,
  status = 400,
  code = "BAD_REQUEST",
  details?: unknown
): NextResponse<ApiErrorResponse> {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status }
  );
}

/**
 * Centralized API error handler that sanitizes internal/database errors
 * so stack traces, SQL, or credentials are never exposed to clients.
 */
export function handleApiError(error: unknown): NextResponse<ApiErrorResponse> {
  if (error instanceof AppError) {
    return fail(error.message, error.statusCode, error.code, error.details);
  }

  if (error instanceof ZodError) {
    return fail(
      "Invalid request input.",
      400,
      "VALIDATION_ERROR",
      error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  // Handle Prisma known error codes safely without exposing schema details
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as { code: unknown }).code === "string"
  ) {
    const prismaCode = (error as { code: string }).code;
    if (prismaCode === "P2002") {
      return fail(
        "A record with this unique identifier already exists.",
        409,
        "CONFLICT"
      );
    }
    if (prismaCode === "P2025") {
      return fail("The requested record was not found.", 404, "NOT_FOUND");
    }
  }

  console.error("[Legal360 API Error]", error instanceof Error ? error.message : "Unknown error");
  return fail(
    "An unexpected server error occurred. Please try again.",
    500,
    "INTERNAL_SERVER_ERROR"
  );
}
