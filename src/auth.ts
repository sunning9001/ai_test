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

type AuthTokenPayload = AuthPayload & { typ: 'auth' };

export function signToken(payload: AuthPayload): string {
  return jwt.sign({ ...payload, typ: 'auth' }, env.JWT_SECRET, { expiresIn: '7d' });
}

export interface RegistrationTokenPayload {
  registrationId: string;
}

export function signRegistrationToken(registrationId: string): string {
  return jwt.sign({ registrationId, typ: 'registration' }, env.JWT_SECRET);
}

export function verifyRegistrationToken(token: string): RegistrationTokenPayload {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as RegistrationTokenPayload & { typ?: string };
    if (payload.typ !== 'registration' || typeof payload.registrationId !== 'string') {
      throw new Error('wrong token type');
    }
    return { registrationId: payload.registrationId };
  } catch {
    throw new AppError(400, 'INVALID_TOKEN', 'Invalid registration code');
  }
}

export function verifyToken(token: string): AuthPayload {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    if (
      payload.typ !== 'auth' ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      (payload.role !== 'admin' && payload.role !== 'member')
    ) {
      throw new Error('wrong token shape');
    }
    return { sub: payload.sub, role: payload.role };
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
