import { z } from 'zod';

const schema = z.object({
  JWT_SECRET: z.string().min(1).default('dev-secret-change-me'),
  DATABASE_URL: z.string().min(1).default('file:./dev.db'),
  PORT: z.coerce.number().int().positive().default(3000),
  UPLOAD_DIR: z.string().min(1).default('uploads/'),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(20 * 1024 * 1024),
  WECHAT_APPID: z.string().default(''),
  WECHAT_SECRET: z.string().default(''),
});

export const env = schema.parse(process.env);
