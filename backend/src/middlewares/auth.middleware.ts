import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { verifyAuthToken } from '../utils/jwt';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    exp?: number;
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please log in.', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication token is missing.', 401));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        return next(
          new AppError('Your 2-hour HR session has expired. Please log in again.', 401)
        );
      }
      return next(new AppError('Invalid authentication token. Please log in again.', 401));
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, fullName: true, role: true },
    });

    if (!user) {
      return next(new AppError('User account no longer exists.', 401));
    }

    req.user = {
      ...user,
      exp: decoded.exp,
    };

    next();
  } catch (error) {
    next(error);
  }
};
