import fs from 'fs';
import { Response } from 'express';
import { resolveSafeUploadPath, RESUMES_DIR } from '../config/upload';
import { candidateService } from '../services/candidate.service';
import { AppError } from '../utils/AppError';
import { asyncHandler } from '../utils/asyncHandler';

export const candidateController = {
  list: asyncHandler(async (req, res: Response) => {
    const query = req.query as unknown as {
      search?: string;
      status?: string;
      position?: string;
      department?: string;
      minExperience?: number;
      maxExperience?: number;
      page: number;
      limit: number;
    };

    const result = await candidateService.list(query);
    res.status(200).json({
      success: true,
      data: result,
    });
  }),

  getById: asyncHandler(async (req, res: Response) => {
    const candidate = await candidateService.getById(String(req.params.id));
    res.status(200).json({
      success: true,
      data: candidate,
    });
  }),

  create: asyncHandler(async (req, res: Response) => {
    const result = await candidateService.create(req.body, req.file);
    res.status(201).json({
      success: true,
      message: result.movedToEmployee
        ? `${result.employee?.fullName} was created and moved directly to Employees.`
        : 'Candidate added successfully.',
      data: result,
    });
  }),

  update: asyncHandler(async (req, res: Response) => {
    const result = await candidateService.update(String(req.params.id), req.body, req.file);
    res.status(200).json({
      success: true,
      message: result.movedToEmployee
        ? `${result.employee?.fullName} selected and moved to Employee directory!`
        : 'Candidate updated successfully.',
      data: result,
    });
  }),

  selectAndMove: asyncHandler(async (req, res: Response) => {
    const result = await candidateService.selectAndMoveToEmployee(String(req.params.id), req.body);
    res.status(200).json({
      success: true,
      message: `${result.employee.fullName} has been moved to the Employee list with details intact.`,
      data: result,
    });
  }),

  remove: asyncHandler(async (req, res: Response) => {
    await candidateService.remove(String(req.params.id));
    res.status(200).json({
      success: true,
      message: 'Candidate deleted successfully.',
    });
  }),

  downloadResume: asyncHandler(async (req, res: Response) => {
    const candidate = await candidateService.getById(String(req.params.id));
    if (!candidate.resumePath) {
      throw new AppError('No resume PDF has been uploaded for this candidate.', 404);
    }

    const filePath = resolveSafeUploadPath(RESUMES_DIR, candidate.resumePath);
    if (!fs.existsSync(filePath)) {
      throw new AppError('Resume PDF file is missing on server storage.', 404);
    }

    const safeDownloadName = (
      candidate.resumeOriginalName || `${candidate.fullName.replace(/\s+/g, '_')}_Resume.pdf`
    ).replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
    res.sendFile(filePath);
  }),
};
