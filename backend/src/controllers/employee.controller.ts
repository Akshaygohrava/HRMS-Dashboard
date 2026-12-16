import fs from 'fs';
import { Response } from 'express';
import { resolveSafeUploadPath, RESUMES_DIR } from '../config/upload';
import { employeeService } from '../services/employee.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const employeeController = {
  list: asyncHandler(async (req, res: Response) => {
    const query = req.query as unknown as {
      search?: string;
      department?: string;
      role?: string;
      status?: string;
      position?: string;
      page: number;
      limit: number;
    };

    const result = await employeeService.list(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  getById: asyncHandler(async (req, res: Response) => {
    const employee = await employeeService.getById(String(req.params.id));
    res.status(200).json({
      success: true,
      data: employee,
    });
  }),

  create: asyncHandler(async (req, res: Response) => {
    const employee = await employeeService.create(req.body);
    res.status(201).json({
      success: true,
      message: 'Employee added successfully.',
      data: employee,
    });
  }),

  update: asyncHandler(async (req, res: Response) => {
    const employee = await employeeService.update(String(req.params.id), req.body);
    res.status(200).json({
      success: true,
      message: 'Employee details updated successfully.',
      data: employee,
    });
  }),

  remove: asyncHandler(async (req, res: Response) => {
    await employeeService.remove(String(req.params.id));
    res.status(200).json({
      success: true,
      message: 'Employee removed successfully.',
    });
  }),

  downloadResume: asyncHandler(async (req, res: Response) => {
    const employee = await employeeService.getById(String(req.params.id));
    if (!employee.resumePath) {
      throw new AppError('No resume PDF on file for this employee.', 404);
    }

    const filePath = resolveSafeUploadPath(RESUMES_DIR, employee.resumePath);
    if (!fs.existsSync(filePath)) {
      throw new AppError('Resume file is missing on server storage.', 404);
    }

    const safeName = (
      employee.resumeOriginalName || `${employee.fullName.replace(/\s+/g, '_')}_Resume.pdf`
    ).replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    res.sendFile(filePath);
  }),
};
