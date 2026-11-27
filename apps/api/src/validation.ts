import type { Context } from 'hono';
import { z } from 'zod';
import type { $ZodError } from 'zod/v4/core';

type Result = { success: true } | { success: false; error: $ZodError };

/** Hook for zValidator: turns Zod issues into a readable 400. */
export function readableError(what: string) {
  return (result: Result, c: Context) => {
    if (result.success) return;
    return c.json(
      {
        error: `Invalid ${what}`,
        message: z.prettifyError(result.error),
        issues: result.error.issues.map((i) => ({
          path: i.path.map(String).join('.') || '(root)',
          message: i.message,
        })),
      },
      400,
    );
  };
}

/** Like `readableError`, but `message` is plain sentences a form can show as they are. */
export function plainError(what: string) {
  return (result: Result, c: Context) => {
    if (result.success) return;
    const issues = result.error.issues.map((i) => ({
      path: i.path.map(String).join('.') || '(root)',
      message: i.message,
    }));
    return c.json(
      {
        error: `Invalid ${what}`,
        message: issues.map((i) => `${i.message}.`).join(' '),
        issues,
      },
      400,
    );
  };
}
