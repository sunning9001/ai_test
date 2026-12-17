import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, requireAuth, signRegistrationToken } from '../auth';
import { AppError, asyncHandler } from '../errors';
import { prisma } from '../prisma';
import { validateBody } from '../validate';
import { signSceneToken, verifySceneToken } from '../services/ticket';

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

function assertValidWindow(data: z.infer<typeof createSchema>): void {
  const spanDays = Math.round(
    (data.checkinEnd.getTime() - data.checkinStart.getTime()) / (24 * 3600 * 1000),
  );
  if (data.checkinEnd <= data.checkinStart || spanDays !== data.checkinDays) {
    throw new AppError(400, 'INVALID_CHECKIN_WINDOW', 'checkin window must match checkinDays');
  }
}

eventsRouter.post(
  '/',
  requireAdmin,
  validateBody(createSchema),
  asyncHandler(async (req, res) => {
    const data = req.body as z.infer<typeof createSchema>;
    assertValidWindow(data);
    const event = await prisma.event.create({
      data: { ...data, createdById: req.user!.sub },
    });
    res.status(201).json(event);
  }),
);

eventsRouter.put(
  '/:id',
  requireAdmin,
  validateBody(createSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'NOT_FOUND', 'Event not found');
    }
    const data = req.body as z.infer<typeof createSchema>;
    assertValidWindow(data);
    const event = await prisma.event.update({ where: { id: req.params.id }, data });
    res.json(event);
  }),
);

eventsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const events = await prisma.event.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(events);
  }),
);

const registerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().default(''),
});

eventsRouter.post(
  '/:id/register',
  requireAuth,
  validateBody(registerSchema),
  asyncHandler(async (req, res) => {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) {
      throw new AppError(404, 'NOT_FOUND', 'Event not found');
    }
    const { name, phone } = req.body as z.infer<typeof registerSchema>;
    try {
      const registration = await prisma.registration.create({
        data: { eventId: event.id, userId: req.user!.sub, name, phone },
      });
      res.status(201).json({
        registration,
        qrToken: signRegistrationToken(registration.id),
      });
    } catch {
      throw new AppError(409, 'ALREADY_REGISTERED', 'Already registered');
    }
  }),
);

eventsRouter.get(
  '/:id/registrations',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const list = await prisma.registration.findMany({
      where: { eventId: req.params.id },
      orderBy: { createdAt: 'asc' },
    });
    res.json(list);
  }),
);

eventsRouter.get(
  '/:id/checkins',
  requireAuth,
  asyncHandler(async (req, res) => {
    const eventId = req.params.id;
    const registration = await prisma.registration.findFirst({
      where: { eventId, userId: req.user!.sub },
    });
    if (!registration) {
      throw new AppError(403, 'NOT_THIS_EVENT', 'Not a member of this event');
    }
    const regs = await prisma.registration.findMany({ where: { eventId }, select: { id: true } });
    const list = await prisma.checkin.findMany({
      where: { registrationId: { in: regs.map((r) => r.id) } },
      orderBy: { createdAt: 'asc' },
    });
    res.json(list);
  }),
);

const sceneCodeSchema = z.object({ minutes: z.number().int().positive().default(15) });

eventsRouter.post(
  '/:id/scene-code',
  requireAdmin,
  validateBody(sceneCodeSchema),
  asyncHandler(async (req, res) => {
    const event = await prisma.event.findUnique({ where: { id: req.params.id } });
    if (!event) {
      throw new AppError(404, 'NOT_FOUND', 'Event not found');
    }
    const { minutes } = req.body as z.infer<typeof sceneCodeSchema>;
    const expiresAt = new Date(Date.now() + minutes * 60 * 1000);
    res.json({ sceneToken: signSceneToken(event.id, expiresAt), expiresAt });
  }),
);

const scanInSchema = z.object({ sceneToken: z.string().min(1) });

eventsRouter.post(
  '/:id/scan-in',
  requireAuth,
  validateBody(scanInSchema),
  asyncHandler(async (req, res) => {
    const eventId = req.params.id;
    const { sceneToken } = req.body as z.infer<typeof scanInSchema>;
    const payload = verifySceneToken(sceneToken);
    if (payload.eventId !== eventId) {
      throw new AppError(403, 'WRONG_EVENT', 'Scene code is for another event');
    }
    const registration = await prisma.registration.findFirst({
      where: { eventId, userId: req.user!.sub },
    });
    if (!registration) {
      throw new AppError(403, 'NOT_REGISTERED', 'Not registered for this event');
    }
    if (!registration.checkedIn) {
      await prisma.registration.update({
        where: { id: registration.id },
        data: { checkedIn: true, checkedInAt: new Date() },
      });
    }
    res.json({ status: 'ok' });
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
