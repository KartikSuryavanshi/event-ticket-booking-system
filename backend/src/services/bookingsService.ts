import { BOOKING_STATUS } from '../constants';
import { prisma } from '../db/prisma';
import type { BookingWithEvent } from '../types';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

/** Money is stored as a float; always round to two decimal places. */
function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

async function findBookingWithEvent(bookingId: string): Promise<BookingWithEvent> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { event: true },
  });
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }
  return booking;
}

export const bookingsService = {
  /**
   * Books tickets for an event inside a transaction. The conditional
   * `updateMany` guarantees seats can never drop below zero, even when two
   * bookings race for the last seats.
   */
  async book(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    const booking = await prisma.$transaction(
      async (tx) => {
        const event = await tx.event.findUnique({ where: { id: eventId } });
        if (!event) {
          throw new NotFoundError('Event not found');
        }
        if (event.dateTime.getTime() <= Date.now()) {
          throw new BadRequestError(
            'Cannot book tickets for an event that has already started',
          );
        }
        if (tickets > event.seatsAvailable) {
          throw new BadRequestError(
            `Only ${event.seatsAvailable} seat(s) available for this event`,
          );
        }

        const seatsUpdate = await tx.event.updateMany({
          where: { id: eventId, seatsAvailable: { gte: tickets } },
          data: { seatsAvailable: { decrement: tickets } },
        });
        if (seatsUpdate.count === 0) {
          throw new BadRequestError('Not enough seats available for this event');
        }

        const totalPrice = roundCurrency(event.ticketPrice * tickets);
        return tx.booking.create({
          data: {
            userId,
            eventId,
            tickets,
            totalPrice,
            status: BOOKING_STATUS.CONFIRMED,
          },
        });
      },
      { maxWait: 5000, timeout: 15000 },
    );

    return findBookingWithEvent(booking.id);
  },

  async listMine(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });
  },

  /**
   * Cancels a booking owned by the user, provided the event has not started.
   * The status guard inside the transaction prevents a double refund of seats.
   */
  async cancel(userId: string, bookingId: string): Promise<BookingWithEvent> {
    const booking = await findBookingWithEvent(bookingId);

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }
    if (booking.status === BOOKING_STATUS.CANCELLED) {
      throw new BadRequestError('This booking is already cancelled');
    }
    if (booking.event.dateTime.getTime() <= Date.now()) {
      throw new BadRequestError(
        'Cannot cancel a booking after the event has started',
      );
    }

    return prisma.$transaction(
      async (tx) => {
        const cancelled = await tx.booking.updateMany({
          where: { id: bookingId, status: BOOKING_STATUS.CONFIRMED },
          data: { status: BOOKING_STATUS.CANCELLED },
        });
        if (cancelled.count === 0) {
          throw new BadRequestError('This booking is already cancelled');
        }
        await tx.event.update({
          where: { id: booking.eventId },
          data: { seatsAvailable: { increment: booking.tickets } },
        });
        const updated = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { event: true },
        });
        return updated!;
      },
      { maxWait: 5000, timeout: 15000 },
    );
  },
};
