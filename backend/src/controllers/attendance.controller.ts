import { Response } from 'express';
import { attendanceService } from '../services/attendance.service';
import { asyncHandler } from '../utils/asyncHandler';

export const attendanceController = {
  list: asyncHandler(async (req, res: Response) => {
    const query = req.query as unknown as {
      date?: string;
      search?: string;
      department?: string;
      role?: string;
      position?: string;
      status?: string;
    };

    const result = await attendanceService.listByDate(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  upsert: asyncHandler(async (req, res: Response) => {
    const record = await attendanceService.upsert(req.body);
    res.status(200).json({
      success: true,
      message: 'Attendance and task updated successfully.',
      data: record,
    });
  }),

  updateById: asyncHandler(async (req, res: Response) => {
    const record = await attendanceService.updateById(String(req.params.id), req.body);
    res.status(200).json({
      success: true,
      message: 'Attendance updated successfully.',
      data: record,
    });
  }),
};
