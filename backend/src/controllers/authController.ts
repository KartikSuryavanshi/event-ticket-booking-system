import type { Request, Response } from 'express';
import { authService } from '../services/authService';
import { asyncHandler } from '../utils/asyncHandler';
import type { LoginInput, RegisterInput } from '../validators/auth';

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.register(req.body as RegisterInput);
    res.status(201).json(result);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const result = await authService.login(req.body as LoginInput);
    res.status(200).json(result);
  }),

  me: asyncHandler(async (req: Request, res: Response) => {
    const user = await authService.getById(req.user!.id);
    res.status(200).json({ user });
  }),
};
