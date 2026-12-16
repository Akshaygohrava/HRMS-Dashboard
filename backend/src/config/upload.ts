import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { AppError } from '../utils/AppError';

export const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
export const RESUMES_DIR = path.join(UPLOADS_ROOT, 'resumes');
export const LEAVES_DIR = path.join(UPLOADS_ROOT, 'leaves');

fs.mkdirSync(RESUMES_DIR, { recursive: true });
fs.mkdirSync(LEAVES_DIR, { recursive: true });

const createStorage = (targetDir: string) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(targetDir, { recursive: true });
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
      const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

export const uploadResume = multer({
  storage: createStorage(RESUMES_DIR),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';
    if (!isPdfMime && !isPdfExt) {
      return cb(new AppError('Only PDF resume files are allowed.', 400));
    }
    cb(null, true);
  },
});

const ALLOWED_LEAVE_DOC_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_LEAVE_DOC_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.doc', '.docx']);

export const uploadLeaveDocument = multer({
  storage: createStorage(LEAVES_DIR),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_LEAVE_DOC_MIMES.has(file.mimetype) && !ALLOWED_LEAVE_DOC_EXTS.has(ext)) {
      return cb(
        new AppError('Unsupported document format. Allowed: PDF, PNG, JPG, WEBP, DOC, DOCX.', 400)
      );
    }
    cb(null, true);
  },
});

/**
 * Resolves a stored filename safely inside the expected uploads directory,
 * preventing directory traversal attacks.
 */
export const resolveSafeUploadPath = (baseDir: string, storedFileName: string): string => {
  const safeName = path.basename(storedFileName);
  const fullPath = path.resolve(baseDir, safeName);
  if (!fullPath.startsWith(path.resolve(baseDir))) {
    throw new AppError('Invalid file path.', 400);
  }
  return fullPath;
};

export const removeUploadedFileIfExists = (baseDir: string, storedFileName?: string | null) => {
  if (!storedFileName) return;
  try {
    const filePath = resolveSafeUploadPath(baseDir, storedFileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Non-fatal cleanup
  }
};
