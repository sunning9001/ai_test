import { Router } from 'express';
import { z } from 'zod';
import { requireAdmin, verifyRegistrationToken } from '../auth';
import { AppError, asyncHandler } from '../errors';
import { prisma } from '../prisma';
import { validateBody } from '../validate';

export const ticketsRouter = Router();

const verifySchema = z.object({ token: z.string().min(1) });

ticketsRouter.post(
  '/verify',
  requireAdmin,
  validateBody(verifySchema),
  asyncHandler(async (req, res) => {
    const { token } = req.body as z.infer<typeof verifySchema>;
    const { registrationId } = verifyRegistrationToken(token);
    const registration = await prisma.registration.findUnique({ where: { id: registrationId } });
    if (!registration) {
      throw new AppError(404, 'NOT_FOUND', 'Registration not found');
    }
    if (registration.checkedIn) {
      res.json({ status: 'already' });
      return;
    }
    await prisma.$transaction([
      prisma.registration.update({
        where: { id: registrationId },
        data: { checkedIn: true, checkedInAt: new Date() },
      }),
      prisma.ticketRedemption.create({ data: { token, registrationId } }),
    ]);
    res.json({ status: 'ok' });
  }),
);
