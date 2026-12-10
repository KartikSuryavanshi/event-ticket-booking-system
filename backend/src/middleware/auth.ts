import type { NextFunction, Request, Response } from 'express';
import { ROLES } from '../constants';
import { prisma } from '../db/prisma';
import { asyncHandler } from '../utils/asyncHandler';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';
import { verifyToken } from '../utils/jwt';

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

/** Verifies the JWT and attaches the current user to the request. */
export const requireAuth = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractBearerToken(req);
    if (!token) {
      throw new UnauthorizedError('Authentication token is missing');
    }

    const payload = verifyToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new UnauthorizedError('User associated with this token no longer exists');
    }

    req.user = { id: user.id, email: user.email, role: user.role };
    next();
  },
);

/** Guards a route so only admins may proceed. Must run after `requireAuth`. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  if (req.user.role !== ROLES.ADMIN) {
    throw new ForbiddenError('Admin access required');
  }
  next();
}
