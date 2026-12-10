import request from 'supertest';
import { ROLES } from '../src/constants';
import {
  app,
  authHeader,
  createUser,
  prisma,
  resetDb,
} from './helpers';

describe('Auth API', () => {
  beforeEach(async () => {
    await resetDb();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a token with a sanitised user', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'Jane.Doe@Example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane.doe@example.com',
        role: ROLES.USER,
      });
      expect(response.body.user).toEqual(
        expect.objectContaining({ id: expect.any(String) }),
      );
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('persists the user with a hashed password', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Hashed User',
        email: 'hashed@example.com',
        password: 'Password123!',
      });

      const stored = await prisma.user.findUnique({
        where: { email: 'hashed@example.com' },
      });
      expect(stored).not.toBeNull();
      expect(stored!.password).not.toBe('Password123!');
      expect(stored!.password.length).toBeGreaterThan(20);
    });

    it('rejects a duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First',
        email: 'dup@example.com',
        password: 'Password123!',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second',
        email: 'dup@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(409);
      expect(response.body.message).toMatch(/already/i);
    });

    it.each([
      [{ email: 'x@example.com', password: 'Password123!' }, 'missing name'],
      [{ name: 'No Email', password: 'Password123!' }, 'missing email'],
      [{ name: 'No Password', email: 'x@example.com' }, 'missing password'],
      [
        { name: 'Bad Email', email: 'not-an-email', password: 'Password123!' },
        'invalid email',
      ],
      [
        { name: 'Short Pass', email: 'x@example.com', password: 'short' },
        'short password',
      ],
      [
        { name: 'A', email: 'x@example.com', password: 'Password123!' },
        'too short name',
      ],
    ])('rejects invalid payload %# (%s)', async (payload, _label) => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(payload as object);
      expect(response.status).toBe(400);
      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user and returns a token', async () => {
      await createUser({ email: 'login@example.com', password: 'Password123!' });

      const response = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user.email).toBe('login@example.com');
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('is case-insensitive for the email', async () => {
      await createUser({ email: 'casetest@example.com', password: 'Password123!' });

      const response = await request(app).post('/api/auth/login').send({
        email: 'CaseTest@Example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(200);
    });

    it('rejects a wrong password with 401', async () => {
      await createUser({ email: 'wrong@example.com', password: 'Password123!' });

      const response = await request(app).post('/api/auth/login').send({
        email: 'wrong@example.com',
        password: 'WrongPassword!',
      });

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/invalid/i);
    });

    it('rejects an unknown email with 401', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'ghost@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the current user for a valid token', async () => {
      const user = await createUser({ email: 'me@example.com' });

      const response = await request(app)
        .get('/api/auth/me')
        .set(authHeader(user));

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({
        id: user.id,
        email: 'me@example.com',
      });
      expect(response.body.user).not.toHaveProperty('password');
    });

    it('rejects a request without a token', async () => {
      const response = await request(app).get('/api/auth/me');
      expect(response.status).toBe(401);
    });

    it('rejects an invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-real-token');
      expect(response.status).toBe(401);
    });
  });
});
