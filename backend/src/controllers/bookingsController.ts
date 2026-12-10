import type { Request, Response } from 'express';
import { bookingsService } from '../services/bookingsService';
import { asyncHandler } from '../utils/asyncHandler';
import type { BookTicketsInput } from '../validators/bookings';

export const bookingsController = {
  book: asyncHandler(async (req: Request, res: Response) => {
    const { tickets } = req.body as BookTicketsInput;
    const booking = await bookingsService.book(req.user!.id, req.params.id, tickets);
    res.status(201).json(booking);
  }),

  listMine: asyncHandler(async (req: Request, res: Response) => {
    const bookings = await bookingsService.listMine(req.user!.id);
    res.status(200).json(bookings);
  }),

  cancel: asyncHandler(async (req: Request, res: Response) => {
    const booking = await bookingsService.cancel(req.user!.id, req.params.id);
    res.status(200).json(booking);
  }),
};
