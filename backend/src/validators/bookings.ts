import { z } from 'zod';

export const bookTicketsSchema = z.object({
  tickets: z.coerce
    .number({ invalid_type_error: 'Number of tickets must be a number' })
    .int('Number of tickets must be a whole number')
    .min(1, 'At least 1 ticket is required'),
});

export const addSeatsSchema = z.object({
  seats: z.coerce
    .number({ invalid_type_error: 'Number of seats must be a number' })
    .int('Number of seats must be a whole number')
    .min(1, 'At least 1 seat is required'),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
export type AddSeatsInput = z.infer<typeof addSeatsSchema>;
