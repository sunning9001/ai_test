import jwt from 'jsonwebtoken';
import { AppError } from '../errors';
import { env } from '../env';

export interface SceneTokenPayload {
  eventId: string;
}

export function signSceneToken(eventId: string, expiresAt: Date): string {
  return jwt.sign(
    { eventId, typ: 'scene', exp: Math.floor(expiresAt.getTime() / 1000) },
    env.JWT_SECRET,
  );
}

export function verifySceneToken(token: string): SceneTokenPayload {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as SceneTokenPayload & { typ?: string };
    if (payload.typ !== 'scene' || typeof payload.eventId !== 'string') {
      throw new Error('wrong token type');
    }
    return { eventId: payload.eventId };
  } catch {
    throw new AppError(400, 'INVALID_SCENE_CODE', 'Invalid or expired scene code');
  }
}
