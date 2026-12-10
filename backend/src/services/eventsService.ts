import type { Event, Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { ConflictError, NotFoundError } from '../utils/errors';
import type {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from '../validators/events';

async function ensureCodeIsAvailable(code: string, ignoreId?: string): Promise<void> {
  const existing = await prisma.event.findUnique({ where: { code } });
  if (existing && existing.id !== ignoreId) {
    throw new ConflictError(`An event with code "${code}" already exists`);
  }
}

export const eventsService = {
  async listUpcoming(): Promise<Event[]> {
    return prisma.event.findMany({
      where: { dateTime: { gt: new Date() } },
      orderBy: { dateTime: 'asc' },
    });
  },

  async search(filters: SearchEventsInput): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) where.name = { contains: filters.name };
    if (filters.venue) where.venue = { contains: filters.venue };
    if (filters.category) where.category = filters.category;

    const price: Prisma.FloatFilter = {};
    if (filters.minPrice !== undefined) price.gte = filters.minPrice;
    if (filters.maxPrice !== undefined) price.lte = filters.maxPrice;
    if (Object.keys(price).length > 0) where.ticketPrice = price;

    const dateTime: Prisma.DateTimeFilter = {};
    if (!filters.includePast) dateTime.gt = new Date();
    if (filters.dateFrom) dateTime.gte = filters.dateFrom;
    if (filters.dateTo) dateTime.lte = filters.dateTo;
    if (Object.keys(dateTime).length > 0) where.dateTime = dateTime;

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' },
    });
  },

  async getById(id: string): Promise<Event> {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return event;
  },

  async create(input: CreateEventInput): Promise<Event> {
    await ensureCodeIsAvailable(input.code);
    return prisma.event.create({ data: input });
  },

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    if (input.code) {
      await ensureCodeIsAvailable(input.code, id);
    }
    return prisma.event.update({ where: { id }, data: input });
  },

  async remove(id: string): Promise<void> {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    await prisma.event.delete({ where: { id } });
  },

  async addSeats(id: string, seats: number): Promise<Event> {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      throw new NotFoundError('Event not found');
    }
    return prisma.event.update({
      where: { id },
      data: { seatsAvailable: { increment: seats } },
    });
  },
};
