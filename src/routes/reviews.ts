import { Router, NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { requireAdmin, requireAuth } from '../auth';
import { AppError, asyncHandler } from '../errors';
import { prisma } from '../prisma';
import { upload } from '../services/file';
import { validateBody } from '../validate';

export const reviewsRouter = Router();

const reviewSchema = z.object({
  photos: z.array(z.string()).default([]),
  pptFiles: z.array(z.string()).default([]),
  processText: z.string().default(''),
});

reviewsRouter.put(
  '/:id/review',
  requireAdmin,
  validateBody(reviewSchema),
  asyncHandler(async (req, res) => {
    const eventId = req.params.id;
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) {
      throw new AppError(404, 'NOT_FOUND', 'Event not found');
    }
    const data = req.body as z.infer<typeof reviewSchema>;
    const existing = await prisma.review.findFirst({ where: { eventId } });
    const review = existing
      ? await prisma.review.update({
          where: { id: existing.id },
          data: {
            photos: JSON.stringify(data.photos),
            pptFiles: JSON.stringify(data.pptFiles),
            processText: data.processText,
          },
        })
      : await prisma.review.create({
          data: {
            eventId,
            photos: JSON.stringify(data.photos),
            pptFiles: JSON.stringify(data.pptFiles),
            processText: data.processText,
          },
        });
    res.json(review);
  }),
);

reviewsRouter.get(
  '/:id/review',
  asyncHandler(async (req, res) => {
    const review = await prisma.review.findFirst({ where: { eventId: req.params.id } });
    if (!review) {
      res.json({ photos: [], pptFiles: [], processText: '' });
      return;
    }
    res.json({
      ...review,
      photos: JSON.parse(review.photos) as string[],
      pptFiles: JSON.parse(review.pptFiles) as string[],
    });
  }),
);

export const uploadRouter = Router();

const runUpload = upload.array('files');
const uploadMiddleware = (req: Request, res: Response, next: NextFunction) => {
  runUpload(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      next(new AppError(400, 'UPLOAD_ERROR', err.message));
      return;
    }
    next(err);
  });
};

const respondWithUrls = asyncHandler(async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const urls = files.map((f) => `/uploads/${f.filename}`);
  res.json({ urls });
});

uploadRouter.post('/', requireAdmin, uploadMiddleware, respondWithUrls);
uploadRouter.post('/member', requireAuth, uploadMiddleware, respondWithUrls);
