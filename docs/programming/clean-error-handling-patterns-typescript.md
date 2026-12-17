---
title: 'TypeScript Error Handling: Result Types, Custom Errors, and Boundaries'
date: '2026-12-17'
parent: null
order: 8
author: 'Rafiul Refat'
category: 'programming'
section: 'Frontend'
tags: ['typescript', 'programming', 'error-handling', 'clean-code', 'architecture']
---

Write safer TypeScript applications by separating expected domain errors from unexpected crashes using discriminated Result types, typed custom Error classes, and clean boundaries.

## Why `try / catch` Alone Falls Short in TypeScript

In TypeScript, a `throw` statement is **completely invisible in a function's type signature**. Calling `parseInvoice(raw)` gives callers zero compile-time hint about whether it throws, what error cases exist, or whether `catch (err)` receives an `Error`, a string, or a network timeout.

Great TypeScript codebases draw a sharp line between two kinds of failures:

| Failure Kind | Examples | Best Handling Strategy |
| --- | --- | --- |
| **Expected Domain Failures** | Invalid form input, insufficient balance, duplicate email, `404` resource | Return a typed **discriminated union (`Result<T, E>`)** so callers must handle it |
| **Unexpected / Programmer Faults** | Out of memory, corrupted DB connection, violated invariant, null bug | **Throw an `Error`** (with `cause`) and catch it cleanly at a top-level boundary |

## Modeling Expected Failures with Discriminated `Result` Types

A lightweight `Result` type requires zero external libraries and forces every caller to explicitly check `.ok` before touching `.value`:

```ts
export type Result<T, E> =
  | { ok: true; value: T }
  | { ok: false; error: E };

type PromoError =
  | { code: "NOT_FOUND" }
  | { code: "EXPIRED"; expiredAt: string }
  | { code: "MIN_SPEND_NOT_MET"; requiredCents: number };

export function applyPromoCode(
  code: string,
  subtotalCents: number
): Result<{ discountCents: number }, PromoError> {
  if (code !== "SAVE20") {
    return { ok: false, error: { code: "NOT_FOUND" } };
  }
  if (subtotalCents < 5000) {
    return {
      ok: false,
      error: { code: "MIN_SPEND_NOT_MET", requiredCents: 5000 },
    };
  }
  return { ok: true, value: { discountCents: Math.round(subtotalCents * 0.2) } };
}
```

When the caller switches on `result.error.code`, TypeScript narrows every case exhaustively—adding a new `ALREADY_USED` error variant immediately flags every handler that needs updating.

## Writing Clean Custom Error Classes with `cause`

When throwing unexpected or infrastructure errors, preserve the original stack trace using the standard ES2022 `{ cause }` option and narrow `unknown` caught values safely:

```ts
export class AppError extends Error {
  readonly code: string;
  readonly statusCode: number;

  constructor(
    message: string,
    options: { code: string; statusCode?: number; cause?: unknown }
  ) {
    super(message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode ?? 500;
  }
}

export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "An unexpected error occurred";
}
```

## Five Error-Handling Anti-Patterns to Eliminate

1. **Swallowing errors silently (`catch {}`)**: Unless an exception is genuinely benign (such as `localStorage` blocked in Safari Private Mode—always document *why* in a comment), empty catch blocks hide real outages.
2. **Throwing raw strings (`throw "Invalid token"`)**: Raw strings have no stack trace and break `err instanceof Error` checks across logging and monitoring tools.
3. **Leaking internal details to clients**: Log full SQL errors and stack traces on the server with a `requestId`, but return a safe generic message (`"Unable to process request"`) to external HTTP callers.
4. **Catching too early**: Do not wrap every helper function in `try/catch` just to log and rethrow—handle unexpected crashes once at the **boundary** (HTTP route handler, background job worker, or React Error Boundary).
5. **Typing `catch (err: any)`**: Keep `useUnknownInCatchVariables` enabled (on by default in `strict: true`) so TypeScript forces safe narrowing via `instanceof`.

## Practical Summary

Return **`Result<T, E>`** for predictable business failures you expect callers to handle; **`throw` structured `AppError` instances** (preserving `{ cause }`) for unexpected infrastructure failures; and catch them cleanly at API routes, job runners, and UI Error Boundaries.
