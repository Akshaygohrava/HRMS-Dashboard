import fs from 'fs';
import { Response } from 'express';
import { LEAVES_DIR, resolveSafeUploadPath } from '../config/upload';
import { leaveService } from '../services/leave.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const leaveController = {
  list: asyncHandler(async (req, res: Response) => {
    const query = req.query as unknown as {
      search?: string;
      status?: string;
      leaveType?: string;
      department?: string;
      employeeId?: string;
      page: number;
      limit: number;
    };

    const result = await leaveService.list(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  getApprovedCalendar: asyncHandler(async (req, res: Response) => {
    const query = req.query as unknown as {
      month?: number;
      year?: number;
      date?: string;
    };

    const result = await leaveService.getApprovedCalendar(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  create: asyncHandler(async (req, res: Response) => {
    const leave = await leaveService.create(req.body, req.file);
    res.status(201).json({
      success: true,
      message: 'Leave request created successfully.',
      data: leave,
    });
  }),

  updateStatus: asyncHandler(async (req, res: Response) => {
    const leave = await leaveService.updateStatus(String(req.params.id), req.body.status);
    res.status(200).json({
      success: true,
      message: `Leave request marked as ${leave.status.toLowerCase()}.`,
      data: leave,
    });
  }),

  remove: asyncHandler(async (req, res: Response) => {
    await leaveService.remove(String(req.params.id));
    res.status(200).json({
      success: true,
      message: 'Leave request deleted successfully.',
    });
  }),

  downloadDocument: asyncHandler(async (req, res: Response) => {
    const leave = await leaveService.getById(String(req.params.id));
    if (!leave.documentPath) {
      throw new AppError('No supporting document attached to this leave request.', 404);
    }

    const filePath = resolveSafeUploadPath(LEAVES_DIR, leave.documentPath);
    if (!fs.existsSync(filePath)) {
      throw new AppError('Supporting document file is missing on server storage.', 404);
    }

    const safeName = (
      leave.documentOriginalName ||
      `Leave_Document_${leave.employee.fullName.replace(/\s+/g, '_')}.pdf`
    ).replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', leave.documentMimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.sendFile(filePath);
  }),
};
