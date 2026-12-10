import type { Booking, Event, User } from '@prisma/client';

export interface AuthUser {
  id: string;
  email: string;
  role: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
      validatedQuery?: unknown;
    }
  }
}

export type PublicUser = Omit<User, 'password' | 'updatedAt'>;

export function toPublicUser(user: User): PublicUser {
  const { password: _password, updatedAt: _updatedAt, ...rest } = user;
  return rest;
}

export type EventView = Event;

export type BookingWithEvent = Booking & { event: Event };

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number };
}
