import type { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { env } from '../config/env';
import { AppError } from '../utils/errors';

interface ErrorBody {
  message: string;
  code: string;
  details?: unknown;
  stack?: string;
}

/** Centralised error translation. Serialises every failure into one shape. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const body: ErrorBody = {
      message: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    };
    res.status(err.statusCode).json(body);
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'field';
      res.status(409).json({ message: `A record with this ${target} already exists`, code: 'CONFLICT' });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ message: 'Resource not found', code: 'NOT_FOUND' });
      return;
    }
  }

  // Body-parser raises this when the incoming JSON is malformed.
  if (
    err instanceof SyntaxError &&
    'type' in err &&
    (err as SyntaxError & { type?: string }).type === 'entity.parse.failed'
  ) {
    res.status(400).json({ message: 'Invalid JSON body', code: 'BAD_REQUEST' });
    return;
  }

  // Unexpected error: log and hide internals outside development.
  // eslint-disable-next-line no-console
  console.error('[UnhandledError]', err);
  const body: ErrorBody = {
    message: 'Internal server error',
    code: 'INTERNAL_ERROR',
  };
  if (env.nodeEnv !== 'production' && err instanceof Error) {
    body.stack = err.stack;
  }
  res.status(500).json(body);
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    message: `Route ${req.method} ${req.originalUrl} not found`,
    code: 'NOT_FOUND',
  });
}
