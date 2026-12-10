import { Router } from 'express';
import { authRouter } from './auth';
import { bookingsRouter } from './bookings';
import { eventsRouter } from './events';

export const apiRouter = Router();

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventsRouter);
apiRouter.use('/bookings', bookingsRouter);
