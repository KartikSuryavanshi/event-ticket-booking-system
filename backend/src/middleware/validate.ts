import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { BadRequestError } from '../utils/errors';

/**
 * Validates `req.body` against a Zod schema and replaces it with the parsed,
 * type-safe value. Keeps controllers free of repetitive validation code.
 */
export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(formatZodError(result.error));
    }
    req.body = result.data;
    return next();
  };
}

/**
 * Validates `req.query`. Because Express exposes query values as strings, the
 * schema is responsible for coercing types.
 */
export function validateQuery(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(formatZodError(result.error));
    }
    // Express 5 makes req.query read-only; storing on a custom property is safe.
    (req as Request & { validatedQuery?: unknown }).validatedQuery = result.data;
    return next();
  };
}

function formatZodError(error: ZodError): BadRequestError {
  const details = error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
  const first = details[0];
  const message = first
    ? `Validation failed: ${first.path || 'body'} - ${first.message}`
    : 'Validation failed';
  return new BadRequestError(message, details);
}
