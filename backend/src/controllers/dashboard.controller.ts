import { Response } from 'express';
import { dashboardService } from '../services/dashboard.service';
import { asyncHandler } from '../utils/asyncHandler';

export const dashboardController = {
  getOverview: asyncHandler(async (_req, res: Response) => {
    const data = await dashboardService.getOverview();
    res.status(200).json({
      success: true,
      data,
    });
  }),
};
