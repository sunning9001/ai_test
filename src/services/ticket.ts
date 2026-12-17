import jwt from 'jsonwebtoken';
import { AppError } from '../errors';
import { env } from '../env';

export interface SceneTokenPayload {
  eventId: string;
}

export function signSceneToken(eventId: string, expiresAt: Date): string {
  return jwt.sign(
    { eventId, exp: Math.floor(expiresAt.getTime() / 1000) },
    env.JWT_SECRET,
  );
}

export function verifySceneToken(token: string): SceneTokenPayload {
  try {
    return jwt.verify(token, env.JWT_SECRET) as SceneTokenPayload;
  } catch {
    throw new AppError(400, 'INVALID_SCENE_CODE', 'Invalid or expired scene code');
  }
}
