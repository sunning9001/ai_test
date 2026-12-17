import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { signToken } from '../auth';
import { AppError, asyncHandler } from '../errors';
import { prisma } from '../prisma';
import { validateBody } from '../validate';

export const authRouter = Router();

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

authRouter.post(
  '/admin/login',
  validateBody(loginSchema),
  asyncHandler(async (req, res) => {
    const { username, password } = req.body as z.infer<typeof loginSchema>;
    const admin = await prisma.admin.findUnique({ where: { username } });
    if (!admin || !bcrypt.compareSync(password, admin.passwordHash)) {
      throw new AppError(401, 'UNAUTHORIZED', 'Invalid credentials');
    }
    res.json({ token: signToken({ sub: admin.id, role: 'admin' }) });
  }),
);
