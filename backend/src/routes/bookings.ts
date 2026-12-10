import { Router } from 'express';
import { bookingsController } from '../controllers/bookingsController';
import { requireAuth } from '../middleware/auth';

export const bookingsRouter = Router();

bookingsRouter.use(requireAuth);

bookingsRouter.get('/me', bookingsController.listMine);
bookingsRouter.post('/:id/cancel', bookingsController.cancel);
