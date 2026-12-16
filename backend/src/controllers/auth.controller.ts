import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { authService } from '../services/auth.service';
import { asyncHandler } from '../utils/asyncHandler';

export const authController = {
  register: asyncHandler(async (req, res: Response) => {
    const result = await authService.register({
      fullName: req.body.fullName,
      email: req.body.email,
      password: req.body.password,
    });

    res.status(201).json({
      success: true,
      message: 'HR account registered successfully.',
      data: result,
    });
  }),

  login: asyncHandler(async (req, res: Response) => {
    const result = await authService.login({
      email: req.body.email,
      password: req.body.password,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful. Your session is valid for 2 hours.',
      data: result,
    });
  }),

  me: asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const user = await authService.getCurrentUser(req.user!.id);
    const expiresAt = req.user?.exp
      ? new Date(req.user.exp * 1000).toISOString()
      : null;

    res.status(200).json({
      success: true,
      data: {
        user,
        expiresAt,
      },
    });
  }),

  logout: asyncHandler(async (_req, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  }),
};
