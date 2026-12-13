import type { ZodError } from "zod";

export interface ServiceErrorShape {
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

export class ServiceError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors?: Record<string, string[]>;

  constructor(
    code: string,
    message: string,
    options?: { status?: number; fieldErrors?: Record<string, string[]> },
  ) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
    this.status = options?.status ?? 400;
    this.fieldErrors = options?.fieldErrors;
  }

  toJSON(): ServiceErrorShape {
    return {
      code: this.code,
      message: this.message,
      ...(this.fieldErrors ? { fieldErrors: this.fieldErrors } : {}),
    };
  }
}

export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: ServiceErrorShape };

export function zodFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    if (!fieldErrors[key]) fieldErrors[key] = [];
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export function fromZodError(
  error: ZodError,
  fallbackMessage?: string,
): ServiceError {
  const firstMessage =
    error.issues[0]?.message ?? fallbackMessage ?? "Input tidak valid.";
  return new ServiceError("VALIDATION_ERROR", firstMessage, {
    status: 400,
    fieldErrors: zodFieldErrors(error),
  });
}

export function toServiceErrorShape(error: unknown): ServiceErrorShape {
  if (error instanceof ServiceError) {
    return error.toJSON();
  }
  if (error instanceof Error && "status" in error && "code" in error) {
    const typed = error as { code: string; message: string };
    return { code: String(typed.code), message: typed.message };
  }
  // Unexpected failures stay opaque to the user but must reach the server logs.
  console.error("Unhandled service error:", error);
  return {
    code: "INTERNAL_ERROR",
    message: "Terjadi kesalahan pada server. Silakan coba lagi.",
  };
}
