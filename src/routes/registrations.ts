import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../auth';
import { AppError, asyncHandler } from '../errors';
import { prisma } from '../prisma';
import { validateBody } from '../validate';

export const registrationsRouter = Router();

const checkinSchema = z.object({
  day: z.number().int().positive(),
  content: z.string(),
  images: z.array(z.string()).default([]),
});

registrationsRouter.post(
  '/:id/checkins',
  requireAuth,
  validateBody(checkinSchema),
  asyncHandler(async (req, res) => {
    const registration = await prisma.registration.findUnique({
      where: { id: req.params.id },
      include: { event: true },
    });
    if (!registration) {
      throw new AppError(404, 'NOT_FOUND', 'Registration not found');
    }
    if (registration.userId !== req.user!.sub) {
      throw new AppError(403, 'FORBIDDEN', 'Not your registration');
    }

    const { day, content, images } = req.body as z.infer<typeof checkinSchema>;
    const event = registration.event;
    const now = new Date();
    if (now < event.checkinStart) {
      throw new AppError(403, 'CHECKIN_NOT_OPEN', 'Checkin window not open yet');
    }
    if (now > event.checkinEnd) {
      throw new AppError(403, 'CHECKIN_CLOSED', 'Checkin window closed');
    }
    if (day < 1 || day > event.checkinDays) {
      throw new AppError(400, 'INVALID_DAY', 'Day out of range');
    }
    if (event.requireText && content.trim() === '') {
      throw new AppError(400, 'CONTENT_REQUIRED', 'Content required');
    }
    if (event.requireImage && images.length === 0) {
      throw new AppError(400, 'IMAGE_REQUIRED', 'Image required');
    }
    if (images.length > event.maxImages) {
      throw new AppError(400, 'TOO_MANY_IMAGES', 'Too many images');
    }

    try {
      const checkin = await prisma.checkin.create({
        data: { registrationId: registration.id, day, content, images: JSON.stringify(images) },
      });
      res.status(201).json(checkin);
    } catch {
      throw new AppError(409, 'ALREADY_CHECKED_IN', 'Already checked in this day');
    }
  }),
);

registrationsRouter.get(
  '/:id/checkins',
  requireAuth,
  asyncHandler(async (req, res) => {
    const registration = await prisma.registration.findUnique({ where: { id: req.params.id } });
    if (!registration) {
      throw new AppError(404, 'NOT_FOUND', 'Registration not found');
    }
    if (registration.userId !== req.user!.sub) {
      throw new AppError(403, 'FORBIDDEN', 'Not your registration');
    }
    const list = await prisma.checkin.findMany({
      where: { registrationId: registration.id },
      orderBy: { day: 'asc' },
    });
    res.json(list);
  }),
);
