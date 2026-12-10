import { Router } from 'express';
import { bookingsController } from '../controllers/bookingsController';
import { eventsController } from '../controllers/eventsController';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { addSeatsSchema, bookTicketsSchema } from '../validators/bookings';
import {
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/events';

export const eventsRouter = Router();

// Every event endpoint requires an authenticated user.
eventsRouter.use(requireAuth);

// Static path must be registered before the dynamic "/:id" route.
eventsRouter.get('/search', validateQuery(searchEventsSchema), eventsController.search);
eventsRouter.get('/', eventsController.list);
eventsRouter.get('/:id', eventsController.getById);

eventsRouter.post(
  '/',
  requireAdmin,
  validateBody(createEventSchema),
  eventsController.create,
);
eventsRouter.put(
  '/:id',
  requireAdmin,
  validateBody(updateEventSchema),
  eventsController.update,
);
eventsRouter.delete('/:id', requireAdmin, eventsController.remove);

// Booking + seat management, mounted here because they are event-scoped.
eventsRouter.post('/:id/book', validateBody(bookTicketsSchema), bookingsController.book);
eventsRouter.post(
  '/:id/add-seats',
  requireAdmin,
  validateBody(addSeatsSchema),
  eventsController.addSeats,
);
