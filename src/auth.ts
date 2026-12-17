import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './errors';
import { env } from './env';

export interface AuthPayload {
  sub: string;
  role: 'admin' | 'member';
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

export function signToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.JWT_SECRET);
}

export interface RegistrationTokenPayload {
  registrationId: string;
}

export function signRegistrationToken(registrationId: string): string {
  return jwt.sign({ registrationId }, env.JWT_SECRET);
}

export function verifyRegistrationToken(token: string): RegistrationTokenPayload {
  try {
    return jwt.verify(token, env.JWT_SECRET) as RegistrationTokenPayload;
  } catch {
    throw new AppError(400, 'INVALID_TOKEN', 'Invalid registration code');
  }
}

export function verifyToken(token: string): AuthPayload {
  try {
    return jwt.verify(token, env.JWT_SECRET) as AuthPayload;
  } catch {
    throw new AppError(401, 'UNAUTHORIZED', 'Invalid or expired token');
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw new AppError(401, 'UNAUTHORIZED', 'Missing bearer token');
  }
  req.user = verifyToken(header.slice(7));
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (req.user?.role !== 'admin') {
      throw new AppError(403, 'FORBIDDEN', 'Admin only');
    }
    next();
  });
}
