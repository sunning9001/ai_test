import { Router } from 'express';
import { requireAdmin } from '../auth';
import { asyncHandler } from '../errors';
import { prisma } from '../prisma';

export const adminRouter = Router();

adminRouter.get(
  '/events/:id/checkins',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const regs = await prisma.registration.findMany({
      where: { eventId: req.params.id },
      select: { id: true },
    });
    const list = await prisma.checkin.findMany({
      where: { registrationId: { in: regs.map((r) => r.id) } },
      orderBy: { createdAt: 'asc' },
    });
    res.json(list);
  }),
);
