import { z } from 'zod';

const isTest = process.env.NODE_ENV === 'test';

const schema = z.object({
  JWT_SECRET: isTest
    ? z.string().min(1).default('test-secret-not-for-production')
    : z.string().min(16, 'JWT_SECRET must be at least 16 chars in production'),
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  PORT: z.coerce.number().int().positive().default(3000),
  UPLOAD_DIR: z.string().min(1).default('uploads/'),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(20 * 1024 * 1024),
  WECHAT_APPID: z.string().default(''),
  WECHAT_SECRET: z.string().default(''),
  ALLOW_DEV_WECHAT_LOGIN: z.string().default(''),
});

export const env = schema.parse(process.env);
