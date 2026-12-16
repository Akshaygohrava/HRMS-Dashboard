import jwt from 'jsonwebtoken';
import { env, SESSION_DURATION_MS, SESSION_DURATION_SECONDS } from '../config/env';

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  fullName: string;
  iat?: number;
  exp?: number;
}

export const signAuthToken = (payload: Omit<JwtPayload, 'iat' | 'exp'>) => {
  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: SESSION_DURATION_SECONDS, // Strictly 2 hours (7200s)
  });

  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  return {
    token,
    expiresAt,
    expiresInSeconds: SESSION_DURATION_SECONDS,
  };
};

export const verifyAuthToken = (token: string): JwtPayload => {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
};
