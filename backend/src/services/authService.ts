import { ROLES } from '../constants';
import { prisma } from '../db/prisma';
import type { PublicUser } from '../types';
import { ConflictError, UnauthorizedError } from '../utils/errors';
import { signToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import { toPublicUser } from '../types';
import type { LoginInput, RegisterInput } from '../validators/auth';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const hashed = await hashPassword(input.password);
    const user = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        password: hashed,
        role: ROLES.USER,
      },
    });

    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  },

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    // Always return the same message to avoid leaking which emails exist.
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await verifyPassword(input.password, user.password);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = signToken({ sub: user.id, role: user.role });
    return { token, user: toPublicUser(user) };
  },

  async getById(userId: string): Promise<PublicUser> {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedError('User no longer exists');
    }
    return toPublicUser(user);
  },
};
