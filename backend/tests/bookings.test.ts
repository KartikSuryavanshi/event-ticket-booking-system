import request from 'supertest';
import {
  app,
  authHeader,
  createAdmin,
  createEvent,
  createUser,
  daysFromNow,
  prisma,
  resetDb,
} from './helpers';

async function book(
  userId: string,
  role: string,
  eventId: string,
  tickets: number,
) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set(authHeader({ id: userId, role }))
    .send({ tickets });
}

describe('Bookings API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decrements seats and snapshots the total price', async () => {
      const user = await createUser();
      const event = await createEvent({ ticketPrice: 100, seatsAvailable: 10 });

      const response = await book(user.id, user.role, event.id, 2);

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        userId: user.id,
        eventId: event.id,
        tickets: 2,
        totalPrice: 200,
        status: 'CONFIRMED',
      });
      expect(response.body).toEqual(
        expect.objectContaining({ id: expect.any(String), bookedAt: expect.any(String) }),
      );

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored!.seatsAvailable).toBe(8);
    });

    it('rounds decimal totals to two places', async () => {
      const user = await createUser();
      const event = await createEvent({ ticketPrice: 19.99, seatsAvailable: 10 });

      const response = await book(user.id, user.role, event.id, 3);

      expect(response.status).toBe(201);
      expect(response.body.totalPrice).toBe(59.97);
    });

    it('keeps the price snapshot even if the event price changes later', async () => {
      const user = await createUser();
      const event = await createEvent({ ticketPrice: 100, seatsAvailable: 10 });
      const created = await book(user.id, user.role, event.id, 2);

      await prisma.event.update({ where: { id: event.id }, data: { ticketPrice: 250 } });

      const stored = await prisma.booking.findUnique({ where: { id: created.body.id } });
      expect(stored!.totalPrice).toBe(200);
    });

    it('can sell out all remaining seats', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 3 });

      const response = await book(user.id, user.role, event.id, 3);
      expect(response.status).toBe(201);

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored!.seatsAvailable).toBe(0);
    });

    it.each([0, -1, 1.5])(
      'rejects an invalid ticket count (%s) without changing seats',
      async (tickets) => {
        const user = await createUser();
        const event = await createEvent({ seatsAvailable: 10 });

        const response = await book(user.id, user.role, event.id, tickets);

        expect(response.status).toBe(400);
        const stored = await prisma.event.findUnique({ where: { id: event.id } });
        expect(stored!.seatsAvailable).toBe(10);
        expect(await prisma.booking.count()).toBe(0);
      },
    );

    it('rejects missing/invalid ticket values', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });

      const missing = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(user))
        .send({});
      expect(missing.status).toBe(400);

      const notANumber = await book(user.id, user.role, event.id, Number.NaN);
      expect(notANumber.status).toBe(400);
    });

    it('rejects booking more tickets than available without leaking seats', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 5 });

      const response = await book(user.id, user.role, event.id, 6);

      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/available/i);
      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored!.seatsAvailable).toBe(5);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('rejects booking an event that has already started', async () => {
      const user = await createUser();
      const event = await createEvent({ dateTime: daysFromNow(-1) });

      const response = await book(user.id, user.role, event.id, 1);

      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/already|past|started/i);
      expect(await prisma.booking.count()).toBe(0);
    });

    it('returns 404 for an unknown event', async () => {
      const user = await createUser();
      const response = await book(user.id, user.role, 'unknown-event', 1);
      expect(response.status).toBe(404);
    });

    it('requires authentication', async () => {
      const event = await createEvent();
      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .send({ tickets: 1 });
      expect(response.status).toBe(401);
    });

    it('keeps seats consistent under concurrent bookings', async () => {
      const userA = await createUser();
      const userB = await createUser();
      const event = await createEvent({ seatsAvailable: 5 });

      const [first, second] = await Promise.all([
        book(userA.id, userA.role, event.id, 5),
        book(userB.id, userB.role, event.id, 5),
      ]);

      const statuses = [first.status, second.status].sort();
      expect(statuses).toEqual([201, 400]);

      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored!.seatsAvailable).toBe(0);
      expect(await prisma.booking.count()).toBe(1);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('lets an admin add seats', async () => {
      const admin = await createAdmin();
      const event = await createEvent({ seatsAvailable: 10 });

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(authHeader(admin))
        .send({ seats: 50 });

      expect(response.status).toBe(200);
      expect(response.body.seatsAvailable).toBe(60);
    });

    it('forbids non-admin users', async () => {
      const user = await createUser();
      const event = await createEvent();
      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(authHeader(user))
        .send({ seats: 50 });
      expect(response.status).toBe(403);
    });

    it.each([0, -5, 2.5])('rejects invalid seat count (%s)', async (seats) => {
      const admin = await createAdmin();
      const event = await createEvent({ seatsAvailable: 10 });
      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(authHeader(admin))
        .send({ seats });
      expect(response.status).toBe(400);
      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored!.seatsAvailable).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      const admin = await createAdmin();
      const response = await request(app)
        .post('/api/events/unknown/add-seats')
        .set(authHeader(admin))
        .send({ seats: 5 });
      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the current user bookings, newest first, with event data', async () => {
      const userA = await createUser();
      const userB = await createUser();
      const eventA = await createEvent({ name: 'Alpha', seatsAvailable: 10 });
      const eventB = await createEvent({ name: 'Beta', seatsAvailable: 10 });

      const firstBooking = await book(userA.id, userA.role, eventA.id, 1);
      const secondBooking = await book(userA.id, userA.role, eventB.id, 2);
      await book(userB.id, userB.role, eventA.id, 1);

      const response = await request(app)
        .get('/api/bookings/me')
        .set(authHeader(userA));

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      const ids = response.body.map((b: { id: string }) => b.id);
      expect(ids).toEqual([secondBooking.body.id, firstBooking.body.id]);
      expect(response.body[0].event).toMatchObject({ name: 'Beta' });
    });

    it('requires authentication', async () => {
      const response = await request(app).get('/api/bookings/me');
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('cancels a booking and returns the seats', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });
      const created = await book(user.id, user.role, event.id, 3);

      const response = await request(app)
        .post(`/api/bookings/${created.body.id}/cancel`)
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('CANCELLED');

      const storedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(storedEvent!.seatsAvailable).toBe(10);
    });

    it('cannot cancel the same booking twice', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });
      const created = await book(user.id, user.role, event.id, 2);

      await request(app)
        .post(`/api/bookings/${created.body.id}/cancel`)
        .set(authHeader(user));
      const second = await request(app)
        .post(`/api/bookings/${created.body.id}/cancel`)
        .set(authHeader(user));

      expect(second.status).toBe(400);
      expect(second.body.message).toMatch(/already cancelled/i);
      const storedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(storedEvent!.seatsAvailable).toBe(10);
    });

    it('forbids cancelling another user booking', async () => {
      const owner = await createUser();
      const other = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });
      const created = await book(owner.id, owner.role, event.id, 2);

      const response = await request(app)
        .post(`/api/bookings/${created.body.id}/cancel`)
        .set(authHeader(other));

      expect(response.status).toBe(403);
      const stored = await prisma.booking.findUnique({ where: { id: created.body.id } });
      expect(stored!.status).toBe('CONFIRMED');
    });

    it('cannot cancel after the event has started', async () => {
      const user = await createUser();
      const event = await createEvent({ seatsAvailable: 10 });
      const created = await book(user.id, user.role, event.id, 2);

      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: daysFromNow(-1) },
      });

      const response = await request(app)
        .post(`/api/bookings/${created.body.id}/cancel`)
        .set(authHeader(user));

      expect(response.status).toBe(400);
      expect(response.body.message).toMatch(/started|past/i);
    });

    it('returns 404 for an unknown booking', async () => {
      const user = await createUser();
      const response = await request(app)
        .post('/api/bookings/unknown/cancel')
        .set(authHeader(user));
      expect(response.status).toBe(404);
    });

    it('requires authentication', async () => {
      const response = await request(app).post('/api/bookings/unknown/cancel');
      expect(response.status).toBe(401);
    });
  });
});
