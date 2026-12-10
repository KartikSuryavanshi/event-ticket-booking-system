import type { Event, User } from '@prisma/client';
import request from 'supertest';
import { app } from '../src/app';
import { ROLES } from '../src/constants';
import { prisma } from '../src/db/prisma';
import { signToken } from '../src/utils/jwt';
import { hashPassword } from '../src/utils/password';

export { app, prisma };

export const maybe = () => request(app);

let sequence = 0;
function uniqueSuffix(): string {
  sequence += 1;
  return `${Date.now()}-${sequence}`;
}

export async function resetDb(): Promise<void> {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
}

interface CreateUserOptions {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}

export async function createUser(options: CreateUserOptions = {}): Promise<User> {
  const password = options.password ?? 'Password123!';
  return prisma.user.create({
    data: {
      name: options.name ?? 'Test User',
      email: options.email ?? `user-${uniqueSuffix()}@example.com`,
      password: await hashPassword(password),
      role: options.role ?? ROLES.USER,
    },
  });
}

export function createAdmin(options: CreateUserOptions = {}): Promise<User> {
  return createUser({ ...options, role: ROLES.ADMIN });
}

export function tokenFor(user: Pick<User, 'id' | 'role'>): string {
  return signToken({ sub: user.id, role: user.role });
}

export function authHeader(user: Pick<User, 'id' | 'role'>): {
  Authorization: string;
} {
  return { Authorization: `Bearer ${tokenFor(user)}` };
}

export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

interface CreateEventOptions {
  code?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: number;
  seatsAvailable?: number;
}

export async function createEvent(options: CreateEventOptions = {}): Promise<Event> {
  return prisma.event.create({
    data: {
      code: options.code ?? `EVT-${uniqueSuffix()}`,
      name: options.name ?? 'Test Event',
      venue: options.venue ?? 'Grand Arena',
      category: options.category ?? 'concert',
      dateTime: options.dateTime ?? daysFromNow(7),
      ticketPrice: options.ticketPrice ?? 100,
      seatsAvailable: options.seatsAvailable ?? 50,
    },
  });
}

/** Convenience: register a user through the API and return token + user. */
export async function registerViaApi(overrides: {
  name?: string;
  email?: string;
  password?: string;
} = {}): Promise<{ token: string; user: User }> {
  const email = overrides.email ?? `api-${uniqueSuffix()}@example.com`;
  const response = await request(app).post('/api/auth/register').send({
    name: overrides.name ?? 'API User',
    email,
    password: overrides.password ?? 'Password123!',
  });
  return { token: response.body.token, user: response.body.user };
}
