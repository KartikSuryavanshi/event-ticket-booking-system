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

const validPayload = () => ({
  code: 'SUMMER-2026',
  name: 'Summer Music Festival',
  venue: 'Central Park Arena',
  category: 'concert',
  dateTime: daysFromNow(14).toISOString(),
  ticketPrice: 75.5,
  seatsAvailable: 200,
});

describe('Events API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe('POST /api/events', () => {
    it('lets an admin create an event', async () => {
      const admin = await createAdmin();

      const response = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send(validPayload());

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        code: 'SUMMER-2026',
        name: 'Summer Music Festival',
        venue: 'Central Park Arena',
        category: 'concert',
        ticketPrice: 75.5,
        seatsAvailable: 200,
      });
      expect(response.body).toEqual(
        expect.objectContaining({ id: expect.any(String), dateTime: expect.any(String) }),
      );

      const stored = await prisma.event.findUnique({ where: { code: 'SUMMER-2026' } });
      expect(stored).not.toBeNull();
    });

    it('normalises the event code to uppercase', async () => {
      const admin = await createAdmin();
      const response = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({ ...validPayload(), code: 'lower-code' });

      expect(response.status).toBe(201);
      expect(response.body.code).toBe('LOWER-CODE');
    });

    it('rejects duplicate event codes with 409 (case-insensitive)', async () => {
      const admin = await createAdmin();
      await createEvent({ code: 'DUP-CODE' });

      const response = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({ ...validPayload(), code: 'dup-code' });

      expect(response.status).toBe(409);
      expect(response.body.message).toMatch(/code/i);
    });

    it('allows creating an event dated in the past', async () => {
      const admin = await createAdmin();
      const response = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send({ ...validPayload(), dateTime: daysFromNow(-3).toISOString() });

      expect(response.status).toBe(201);
    });

    it('requires authentication', async () => {
      const response = await request(app).post('/api/events').send(validPayload());
      expect(response.status).toBe(401);
    });

    it('forbids non-admin users', async () => {
      const user = await createUser();
      const response = await request(app)
        .post('/api/events')
        .set(authHeader(user))
        .send(validPayload());
      expect(response.status).toBe(403);
    });

    it.each([
      [{ ...validPayload(), code: '' }, 'empty code'],
      [{ ...validPayload(), name: '' }, 'empty name'],
      [{ ...validPayload(), venue: '' }, 'empty venue'],
      [{ ...validPayload(), category: '' }, 'empty category'],
      [{ ...validPayload(), dateTime: 'not-a-date' }, 'invalid date'],
      [{ ...validPayload(), ticketPrice: -5 }, 'negative price'],
      [{ ...validPayload(), seatsAvailable: -1 }, 'negative seats'],
      [{ ...validPayload(), seatsAvailable: 1.5 }, 'fractional seats'],
      [{ ...validPayload(), ticketPrice: 'free' }, 'non-numeric price'],
    ])('rejects invalid payload %# (%s)', async (payload, _label) => {
      const admin = await createAdmin();
      const response = await request(app)
        .post('/api/events')
        .set(authHeader(admin))
        .send(payload as object);
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered by date', async () => {
      const user = await createUser();
      const soon = await createEvent({ name: 'Soon', dateTime: daysFromNow(2) });
      const later = await createEvent({ name: 'Later', dateTime: daysFromNow(10) });
      await createEvent({ name: 'Past', dateTime: daysFromNow(-1) });

      const response = await request(app).get('/api/events').set(authHeader(user));

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.map((e: { name: string }) => e.name)).toEqual([
        soon.name,
        later.name,
      ]);
    });

    it('requires authentication', async () => {
      const response = await request(app).get('/api/events');
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent({
        code: 'ROCK-1',
        name: 'Rock Legends',
        venue: 'Madison Square',
        category: 'concert',
        ticketPrice: 120,
        dateTime: daysFromNow(5),
      });
      await createEvent({
        code: 'TECH-1',
        name: 'Tech Summit',
        venue: 'Convention Center',
        category: 'conference',
        ticketPrice: 300,
        dateTime: daysFromNow(20),
      });
      await createEvent({
        code: 'MATCH-1',
        name: 'Championship Match',
        venue: 'Madison Square',
        category: 'sports',
        ticketPrice: 90,
        dateTime: daysFromNow(40),
      });
      await createEvent({
        code: 'OLD-1',
        name: 'Old Concert',
        venue: 'Madison Square',
        category: 'concert',
        ticketPrice: 60,
        dateTime: daysFromNow(-10),
      });
    });

    it('filters by name (case-insensitive partial match)', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ name: 'rock' })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].code).toBe('ROCK-1');
    });

    it('filters by venue', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ venue: 'madison' })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.map((e: { code: string }) => e.code).sort()).toEqual([
        'MATCH-1',
        'ROCK-1',
      ]);
    });

    it('filters by category', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ category: 'conference' })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].code).toBe('TECH-1');
    });

    it('filters by date range', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({
          dateFrom: daysFromNow(1).toISOString(),
          dateTo: daysFromNow(25).toISOString(),
        })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.map((e: { code: string }) => e.code).sort()).toEqual([
        'ROCK-1',
        'TECH-1',
      ]);
    });

    it('filters by price range', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 90, maxPrice: 200 })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.map((e: { code: string }) => e.code).sort()).toEqual([
        'MATCH-1',
        'ROCK-1',
      ]);
    });

    it('combines multiple filters with AND semantics', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ venue: 'madison', category: 'sports' })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].code).toBe('MATCH-1');
    });

    it('excludes past events by default but can include them', async () => {
      const user = await createUser();

      const upcoming = await request(app)
        .get('/api/events/search')
        .query({ category: 'concert' })
        .set(authHeader(user));
      expect(upcoming.body.map((e: { code: string }) => e.code)).toEqual(['ROCK-1']);

      const withPast = await request(app)
        .get('/api/events/search')
        .query({ category: 'concert', includePast: 'true' })
        .set(authHeader(user));
      expect(withPast.body.map((e: { code: string }) => e.code).sort()).toEqual([
        'OLD-1',
        'ROCK-1',
      ]);
    });

    it('returns an empty array when nothing matches', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ name: 'does-not-exist' })
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it('rejects an invalid price filter', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 'not-a-number' })
        .set(authHeader(user));
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/events/:id', () => {
    it('returns a single event', async () => {
      const user = await createUser();
      const event = await createEvent();

      const response = await request(app)
        .get(`/api/events/${event.id}`)
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(event.id);
    });

    it('returns 404 for an unknown id', async () => {
      const user = await createUser();
      const response = await request(app)
        .get('/api/events/does-not-exist')
        .set(authHeader(user));
      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update event details', async () => {
      const admin = await createAdmin();
      const event = await createEvent({ name: 'Old Name', ticketPrice: 50 });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ name: 'New Name', ticketPrice: 99.99, seatsAvailable: 10 });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: event.id,
        name: 'New Name',
        ticketPrice: 99.99,
        seatsAvailable: 10,
      });
    });

    it('rejects changing to a code that already exists', async () => {
      const admin = await createAdmin();
      await createEvent({ code: 'TAKEN' });
      const event = await createEvent({ code: 'MINE' });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ code: 'taken' });

      expect(response.status).toBe(409);
    });

    it('allows keeping the same code while updating other fields', async () => {
      const admin = await createAdmin();
      const event = await createEvent({ code: 'SAME-CODE' });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ code: 'SAME-CODE', name: 'Updated' });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Updated');
    });

    it('forbids non-admin users', async () => {
      const user = await createUser();
      const event = await createEvent();
      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(user))
        .send({ name: 'Hacked' });
      expect(response.status).toBe(403);
    });

    it('returns 404 for an unknown id', async () => {
      const admin = await createAdmin();
      const response = await request(app)
        .put('/api/events/unknown')
        .set(authHeader(admin))
        .send({ name: 'Nope' });
      expect(response.status).toBe(404);
    });

    it('rejects invalid updates', async () => {
      const admin = await createAdmin();
      const event = await createEvent();
      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set(authHeader(admin))
        .send({ ticketPrice: -1 });
      expect(response.status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const admin = await createAdmin();
      const event = await createEvent();

      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set(authHeader(admin));

      expect(response.status).toBe(204);
      const stored = await prisma.event.findUnique({ where: { id: event.id } });
      expect(stored).toBeNull();
    });

    it('forbids non-admin users', async () => {
      const user = await createUser();
      const event = await createEvent();
      const response = await request(app)
        .delete(`/api/events/${event.id}`)
        .set(authHeader(user));
      expect(response.status).toBe(403);
    });

    it('returns 404 for an unknown id', async () => {
      const admin = await createAdmin();
      const response = await request(app)
        .delete('/api/events/unknown')
        .set(authHeader(admin));
      expect(response.status).toBe(404);
    });
  });
});
