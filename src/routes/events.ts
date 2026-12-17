import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin } from '../auth';
import { AppError, asyncHandler } from '../errors';
import { prisma } from '../prisma';
import { validateBody } from '../validate';

export const eventsRouter = Router();

const createSchema = z.object({
  title: z.string().min(1),
  description: z.string().default(''),
  location: z.string().default(''),
  coverUrl: z.string().optional(),
  checkinStart: z.coerce.date(),
  checkinEnd: z.coerce.date(),
  checkinDays: z.number().int().positive().default(14),
  requireText: z.boolean().default(true),
  requireImage: z.boolean().default(false),
  maxImages: z.number().int().positive().default(9),
  eventDate: z.coerce.date(),
});

eventsRouter.post(
  '/',
  requireAdmin,
  validateBody(createSchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof createSchema>;
    const spanDays = Math.round(
      (data.checkinEnd.getTime() - data.checkinStart.getTime()) / (24 * 3600 * 1000),
    );
    if (data.checkinEnd <= data.checkinStart || spanDays !== data.checkinDays) {
      throw new AppError(400, 'INVALID_CHECKIN_WINDOW', 'checkin window must match checkinDays');
    }
    const event = await prisma.event.create({
      data: { ...data, createdById: req.user!.sub },
    });
    res.status(201).json(event);
  }),
);

eventsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const events = await prisma.event.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(events);
  }),
);

eventsRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) {
      throw new AppError(404, 'NOT_FOUND', 'Event not found');
    }
    res.json(event);
  }),
);
