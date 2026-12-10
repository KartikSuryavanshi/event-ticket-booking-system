import { z } from 'zod';

const code = z
  .string({ required_error: 'Event code is required' })
  .trim()
  .min(1, 'Event code is required')
  .max(40, 'Event code must be at most 40 characters')
  .toUpperCase();

const name = z
  .string({ required_error: 'Event name is required' })
  .trim()
  .min(1, 'Event name is required')
  .max(120);

const venue = z
  .string({ required_error: 'Venue is required' })
  .trim()
  .min(1, 'Venue is required')
  .max(160);

const category = z
  .string({ required_error: 'Category is required' })
  .trim()
  .min(1, 'Category is required')
  .toLowerCase();

const dateTime = z.coerce.date({
  errorMap: () => ({ message: 'A valid date and time is required' }),
});

const ticketPrice = z.coerce
  .number({ invalid_type_error: 'Ticket price must be a number' })
  .nonnegative('Ticket price cannot be negative');

const seatsAvailable = z.coerce
  .number({ invalid_type_error: 'Seats available must be a number' })
  .int('Seats available must be a whole number')
  .nonnegative('Seats available cannot be negative');

export const createEventSchema = z.object({
  code,
  name,
  venue,
  category,
  dateTime,
  ticketPrice,
  seatsAvailable,
});

export const updateEventSchema = z
  .object({
    code: code.optional(),
    name: name.optional(),
    venue: venue.optional(),
    category: category.optional(),
    dateTime: dateTime.optional(),
    ticketPrice: ticketPrice.optional(),
    seatsAvailable: seatsAvailable.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update',
  });

export const searchEventsSchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.string().trim().toLowerCase().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  includePast: z
    .enum(['true', 'false'])
    .optional()
    .transform((value) => value === 'true'),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventsInput = z.infer<typeof searchEventsSchema>;
