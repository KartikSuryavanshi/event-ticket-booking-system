import type { Request, Response } from 'express';
import { eventsService } from '../services/eventsService';
import { asyncHandler } from '../utils/asyncHandler';
import type { AddSeatsInput } from '../validators/bookings';
import type {
  CreateEventInput,
  SearchEventsInput,
  UpdateEventInput,
} from '../validators/events';

export const eventsController = {
  list: asyncHandler(async (_req: Request, res: Response) => {
    const events = await eventsService.listUpcoming();
    res.status(200).json(events);
  }),

  search: asyncHandler(async (req: Request, res: Response) => {
    const events = await eventsService.search(req.validatedQuery as SearchEventsInput);
    res.status(200).json(events);
  }),

  getById: asyncHandler(async (req: Request, res: Response) => {
    const event = await eventsService.getById(req.params.id);
    res.status(200).json(event);
  }),

  create: asyncHandler(async (req: Request, res: Response) => {
    const event = await eventsService.create(req.body as CreateEventInput);
    res.status(201).json(event);
  }),

  update: asyncHandler(async (req: Request, res: Response) => {
    const event = await eventsService.update(
      req.params.id,
      req.body as UpdateEventInput,
    );
    res.status(200).json(event);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    await eventsService.remove(req.params.id);
    res.status(204).send();
  }),

  addSeats: asyncHandler(async (req: Request, res: Response) => {
    const { seats } = req.body as AddSeatsInput;
    const event = await eventsService.addSeats(req.params.id, seats);
    res.status(200).json(event);
  }),
};
